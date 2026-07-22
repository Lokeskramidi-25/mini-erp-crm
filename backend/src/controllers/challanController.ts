import { Request, Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getNextChallanNumber(req: Request, res: Response) {
  try {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `CHN-${today}-`;

    const countResult = await query(
      `SELECT count(*) as count FROM sales_challans WHERE challan_number LIKE ?`,
      [`${prefix}%`]
    );

    const count = (countResult.rows[0]?.count || 0) + 1;
    const challanNumber = `${prefix}${String(count).padStart(4, '0')}`;

    return res.json({ challan_number: challanNumber });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to generate challan number.' });
  }
}

export async function getChallans(req: Request, res: Response) {
  try {
    const status = req.query.status as string;
    const search = req.query.search ? `%${req.query.search}%` : '%';

    let sql = `
      SELECT sc.*, c.name as customer_name, c.company as customer_company
      FROM sales_challans sc
      JOIN customers c ON sc.customer_id = c.id
      WHERE (sc.challan_number LIKE ? OR c.name LIKE ? OR c.company LIKE ?)
    `;
    const params: any[] = [search, search, search];

    if (status) {
      sql += ` AND sc.status = ?`;
      params.push(status);
    }
    sql += ` ORDER BY sc.id DESC`;

    const result = await query(sql, params);
    return res.json({ challans: result.rows });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch sales challans.' });
  }
}

export async function getChallanById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const challanResult = await query(
      `SELECT sc.*, c.name as customer_name, c.company as customer_company, c.email as customer_email, c.phone as customer_phone, c.address as customer_address, c.tax_id as customer_tax_id
       FROM sales_challans sc
       JOIN customers c ON sc.customer_id = c.id
       WHERE sc.id = ?`,
      [id]
    );

    if (challanResult.rows.length === 0) {
      return res.status(404).json({ error: 'Sales Challan not found.' });
    }

    const itemsResult = await query(
      `SELECT * FROM sales_challan_items WHERE challan_id = ?`,
      [id]
    );

    return res.json({
      challan: challanResult.rows[0],
      items: itemsResult.rows
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch sales challan details.' });
  }
}

export async function createChallan(req: AuthenticatedRequest, res: Response) {
  try {
    const { customer_id, notes, items } = req.body;

    if (!customer_id || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Customer ID and at least one item are required.' });
    }

    // Verify Customer
    const custCheck = await query('SELECT id FROM customers WHERE id = ?', [customer_id]);
    if (custCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Selected customer does not exist.' });
    }

    // Generate Auto Challan Number
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `CHN-${today}-`;
    const countResult = await query(
      `SELECT count(*) as count FROM sales_challans WHERE challan_number LIKE ?`,
      [`${prefix}%`]
    );
    const count = (countResult.rows[0]?.count || 0) + 1;
    const challanNumber = `${prefix}${String(count).padStart(4, '0')}`;

    // Process Line Items and Product Snapshots
    let totalAmount = 0;
    const processedItems: any[] = [];

    for (const item of items) {
      if (!item.product_id || !item.quantity || item.quantity <= 0) {
        return res.status(400).json({ error: 'Invalid product or quantity in line items.' });
      }

      const prodRes = await query(
        'SELECT id, name, sku, unit_price, tax_rate, unit FROM products WHERE id = ?',
        [item.product_id]
      );

      if (prodRes.rows.length === 0) {
        return res.status(404).json({ error: `Product ID ${item.product_id} not found.` });
      }

      const prod = prodRes.rows[0];
      const unitPrice = parseFloat(item.unit_price !== undefined ? item.unit_price : prod.unit_price);
      const taxRate = parseFloat(item.tax_rate !== undefined ? item.tax_rate : prod.tax_rate);
      const quantity = parseInt(item.quantity);
      const subtotal = unitPrice * quantity;

      totalAmount += subtotal;

      processedItems.push({
        product_id: prod.id,
        product_name_snapshot: prod.name,
        sku_snapshot: prod.sku,
        unit_price_snapshot: unitPrice,
        tax_rate_snapshot: taxRate,
        unit_snapshot: prod.unit,
        quantity,
        subtotal
      });
    }

    // Create Sales Challan Record
    const challanInsert = await query(
      `INSERT INTO sales_challans 
       (challan_number, customer_id, status, total_amount, notes, created_by) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [challanNumber, customer_id, 'DRAFT', totalAmount, notes || '', req.user?.email || 'System']
    );

    const challanId = challanInsert.insertId;

    // Save Line Items Snapshots
    for (const pi of processedItems) {
      await query(
        `INSERT INTO sales_challan_items 
         (challan_id, product_id, product_name_snapshot, sku_snapshot, unit_price_snapshot, tax_rate_snapshot, unit_snapshot, quantity, subtotal) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          challanId,
          pi.product_id,
          pi.product_name_snapshot,
          pi.sku_snapshot,
          pi.unit_price_snapshot,
          pi.tax_rate_snapshot,
          pi.unit_snapshot,
          pi.quantity,
          pi.subtotal
        ]
      );
    }

    const createdChallan = await query('SELECT * FROM sales_challans WHERE id = ?', [challanId]);
    return res.status(201).json({
      message: 'Sales Challan created successfully in DRAFT mode.',
      challan: createdChallan.rows[0]
    });
  } catch (err: any) {
    console.error('[Create Challan Error]:', err);
    return res.status(500).json({ error: 'Failed to create sales challan.' });
  }
}

/**
 * Confirm Sales Challan Business Logic:
 * - Reduces stock for each product.
 * - Ensures stock never becomes negative.
 * - Logs stock movement OUT for audit history.
 */
export async function confirmChallan(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;

    const challanRes = await query('SELECT * FROM sales_challans WHERE id = ?', [id]);
    if (challanRes.rows.length === 0) {
      return res.status(404).json({ error: 'Sales Challan not found.' });
    }

    const challan = challanRes.rows[0];
    if (challan.status !== 'DRAFT') {
      return res.status(400).json({ error: `Challan is already in '${challan.status}' status.` });
    }

    // Fetch items
    const itemsRes = await query('SELECT * FROM sales_challan_items WHERE challan_id = ?', [id]);
    const items = itemsRes.rows;

    if (items.length === 0) {
      return res.status(400).json({ error: 'Challan has no line items.' });
    }

    // Step 1: Pre-validation of Stock Availability across ALL items
    for (const item of items) {
      const prodRes = await query('SELECT id, name, sku, current_stock FROM products WHERE id = ?', [item.product_id]);
      if (prodRes.rows.length === 0) {
        return res.status(404).json({ error: `Product '${item.product_name_snapshot}' no longer exists.` });
      }
      const prod = prodRes.rows[0];

      if (prod.current_stock < item.quantity) {
        return res.status(400).json({
          error: `Stock validation failed: Product '${prod.name}' (SKU: ${prod.sku}) has insufficient stock. Available stock: ${prod.current_stock}, Requested: ${item.quantity}. Stock cannot become negative!`
        });
      }
    }

    // Step 2: Execute Stock Deductions & Movement Logging
    for (const item of items) {
      // Reduce Stock
      await query('UPDATE products SET current_stock = current_stock - ? WHERE id = ?', [
        item.quantity,
        item.product_id
      ]);

      // Record Stock Movement OUT
      await query(
        `INSERT INTO stock_movements (product_id, type, quantity, reference, notes, created_by) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          item.product_id,
          'OUT',
          item.quantity,
          challan.challan_number,
          `Stock reduced upon Sales Challan confirmation (${challan.challan_number})`,
          req.user?.email || 'System'
        ]
      );
    }

    // Step 3: Mark Challan as CONFIRMED
    const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    await query(
      `UPDATE sales_challans SET status = 'CONFIRMED', confirmed_at = ? WHERE id = ?`,
      [now, id]
    );

    const updated = await query('SELECT * FROM sales_challans WHERE id = ?', [id]);

    return res.json({
      message: `Sales Challan ${challan.challan_number} confirmed successfully. Inventory stock has been updated!`,
      challan: updated.rows[0]
    });
  } catch (err: any) {
    console.error('[Confirm Challan Error]:', err);
    return res.status(500).json({ error: 'Failed to confirm sales challan.' });
  }
}

export async function updateChallanStatus(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['DELIVERED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid target status. Allowed: DELIVERED, CANCELLED' });
    }

    const challanRes = await query('SELECT * FROM sales_challans WHERE id = ?', [id]);
    if (challanRes.rows.length === 0) {
      return res.status(404).json({ error: 'Sales Challan not found.' });
    }

    const challan = challanRes.rows[0];

    // If cancelling a confirmed challan, restock products
    if (status === 'CANCELLED' && challan.status === 'CONFIRMED') {
      const itemsRes = await query('SELECT * FROM sales_challan_items WHERE challan_id = ?', [id]);
      for (const item of itemsRes.rows) {
        await query('UPDATE products SET current_stock = current_stock + ? WHERE id = ?', [
          item.quantity,
          item.product_id
        ]);
        await query(
          `INSERT INTO stock_movements (product_id, type, quantity, reference, notes, created_by) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            item.product_id,
            'IN',
            item.quantity,
            challan.challan_number,
            `Stock reverted due to Sales Challan cancellation (${challan.challan_number})`,
            req.user?.email || 'System'
          ]
        );
      }
    }

    await query('UPDATE sales_challans SET status = ? WHERE id = ?', [status, id]);
    const updated = await query('SELECT * FROM sales_challans WHERE id = ?', [id]);

    return res.json({
      message: `Challan status updated to ${status}.`,
      challan: updated.rows[0]
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update challan status.' });
  }
}

export async function deleteChallan(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const challanRes = await query('SELECT status FROM sales_challans WHERE id = ?', [id]);
    if (challanRes.rows.length === 0) {
      return res.status(404).json({ error: 'Challan not found.' });
    }

    if (challanRes.rows[0].status === 'CONFIRMED') {
      return res.status(400).json({ error: 'Confirmed challans cannot be deleted directly. Cancel them first to restore stock.' });
    }

    await query('DELETE FROM sales_challan_items WHERE challan_id = ?', [id]);
    await query('DELETE FROM sales_challans WHERE id = ?', [id]);

    return res.json({ message: 'Draft Challan deleted successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete sales challan.' });
  }
}

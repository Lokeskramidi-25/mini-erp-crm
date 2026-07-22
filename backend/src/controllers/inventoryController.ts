import { Request, Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getInventoryOverview(req: Request, res: Response) {
  try {
    const products = await query(`
      SELECT 
        p.*, 
        (p.current_stock <= p.reorder_level) as is_low_stock 
      FROM products p
      ORDER BY is_low_stock DESC, p.name ASC
    `);

    const lowStockItems = products.rows.filter((p: any) => p.current_stock <= p.reorder_level);

    return res.json({
      products: products.rows,
      total_items: products.rows.length,
      low_stock_count: lowStockItems.length
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch inventory overview.' });
  }
}

export async function addStockMovement(req: AuthenticatedRequest, res: Response) {
  try {
    const { product_id, type, quantity, reference, notes } = req.body;

    if (!product_id || !type || !quantity || quantity <= 0) {
      return res.status(400).json({ error: 'Valid product ID, movement type (IN, OUT, ADJUSTMENT), and positive quantity are required.' });
    }

    if (!['IN', 'OUT', 'ADJUSTMENT'].includes(type)) {
      return res.status(400).json({ error: 'Invalid stock movement type.' });
    }

    const prodResult = await query('SELECT id, current_stock, name FROM products WHERE id = ?', [product_id]);
    if (prodResult.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const product = prodResult.rows[0];
    const qty = parseInt(quantity);
    let newStock = product.current_stock;

    if (type === 'IN') {
      newStock += qty;
    } else if (type === 'OUT') {
      if (product.current_stock < qty) {
        return res.status(400).json({
          error: `Insufficient stock for '${product.name}'. Available: ${product.current_stock}, Requested: ${qty}`
        });
      }
      newStock -= qty;
    } else if (type === 'ADJUSTMENT') {
      // Adjustment sets total stock or delta; here qty is new total stock or delta. Let's make qty absolute target or relative delta
      // For consistency, if type is ADJUSTMENT, quantity represents the direct new target stock quantity!
      if (qty < 0) {
        return res.status(400).json({ error: 'Stock adjustment target quantity cannot be negative.' });
      }
      newStock = qty;
    }

    // Update Product stock
    await query('UPDATE products SET current_stock = ? WHERE id = ?', [newStock, product_id]);

    // Record Stock Movement log
    await query(
      `INSERT INTO stock_movements (product_id, type, quantity, reference, notes, created_by) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        product_id,
        type,
        qty,
        reference || 'MANUAL',
        notes || '',
        req.user?.email || 'System User'
      ]
    );

    const updatedProduct = await query('SELECT * FROM products WHERE id = ?', [product_id]);

    return res.json({
      message: `Stock movement logged successfully. New stock level: ${newStock}`,
      product: updatedProduct.rows[0]
    });
  } catch (err: any) {
    console.error('[Stock Movement Error]:', err);
    return res.status(500).json({ error: 'Failed to process stock movement.' });
  }
}

export async function getStockMovements(req: Request, res: Response) {
  try {
    const { productId } = req.query;
    let sql = `
      SELECT sm.*, p.name as product_name, p.sku
      FROM stock_movements sm
      JOIN products p ON sm.product_id = p.id
    `;
    const params: any[] = [];

    if (productId) {
      sql += ` WHERE sm.product_id = ?`;
      params.push(productId);
    }

    sql += ` ORDER BY sm.id DESC LIMIT 100`;

    const movements = await query(sql, params);
    return res.json({ movements: movements.rows });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch stock movement audit history.' });
  }
}

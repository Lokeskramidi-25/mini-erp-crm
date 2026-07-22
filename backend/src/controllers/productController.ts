import { Request, Response } from 'express';
import { query } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';

export async function getProducts(req: Request, res: Response) {
  try {
    const search = req.query.search ? `%${req.query.search}%` : '%';
    const category = req.query.category || '';

    let sql = `SELECT * FROM products WHERE (name LIKE ? OR sku LIKE ? OR category LIKE ?)`;
    const params: any[] = [search, search, search];

    if (category) {
      sql += ` AND category = ?`;
      params.push(category);
    }
    sql += ` ORDER BY id DESC`;

    const result = await query(sql, params);
    return res.json({ products: result.rows });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch products.' });
  }
}

export async function getProductById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const result = await query('SELECT * FROM products WHERE id = ?', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    return res.json({ product: result.rows[0] });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch product.' });
  }
}

export async function createProduct(req: AuthenticatedRequest, res: Response) {
  try {
    const { sku, name, category, unit_price, tax_rate, unit, current_stock, reorder_level, description } = req.body;

    if (!sku || !name || unit_price === undefined) {
      return res.status(400).json({ error: 'SKU, name, and unit price are required.' });
    }

    const checkSku = await query('SELECT id FROM products WHERE sku = ?', [sku.trim()]);
    if (checkSku.rows.length > 0) {
      return res.status(400).json({ error: `Product SKU '${sku}' already exists.` });
    }

    const stockVal = Math.max(0, parseInt(current_stock || 0));
    const reorderVal = Math.max(0, parseInt(reorder_level || 10));

    const resInsert = await query(
      `INSERT INTO products 
       (sku, name, category, unit_price, tax_rate, unit, current_stock, reorder_level, description) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sku.trim(),
        name.trim(),
        category || 'General',
        parseFloat(unit_price),
        parseFloat(tax_rate || 0),
        unit || 'Pcs',
        stockVal,
        reorderVal,
        description || ''
      ]
    );

    const productId = resInsert.insertId;

    if (productId && stockVal > 0) {
      await query(
        `INSERT INTO stock_movements (product_id, type, quantity, reference, notes, created_by) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [productId, 'IN', stockVal, 'INITIAL_STOCK', 'Opening stock on product creation', req.user?.email || 'System']
      );
    }

    const newProd = await query('SELECT * FROM products WHERE id = ?', [productId]);
    return res.status(201).json({
      message: 'Product created successfully',
      product: newProd.rows[0]
    });
  } catch (err: any) {
    console.error('[Create Product Error]:', err);
    return res.status(500).json({ error: 'Failed to create product.' });
  }
}

export async function updateProduct(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { sku, name, category, unit_price, tax_rate, unit, reorder_level, description } = req.body;

    const existing = await query('SELECT id FROM products WHERE id = ?', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    await query(
      `UPDATE products 
       SET sku = ?, name = ?, category = ?, unit_price = ?, tax_rate = ?, unit = ?, reorder_level = ?, description = ?
       WHERE id = ?`,
      [sku, name, category, parseFloat(unit_price), parseFloat(tax_rate || 0), unit, parseInt(reorder_level || 10), description, id]
    );

    const updated = await query('SELECT * FROM products WHERE id = ?', [id]);
    return res.json({
      message: 'Product updated successfully',
      product: updated.rows[0]
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update product.' });
  }
}

export async function deleteProduct(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const checkChallans = await query('SELECT id FROM sales_challan_items WHERE product_id = ?', [id]);
    if (checkChallans.rows.length > 0) {
      return res.status(400).json({
        error: 'Cannot delete product because it has associated sales challan history.'
      });
    }

    await query('DELETE FROM stock_movements WHERE product_id = ?', [id]);
    await query('DELETE FROM products WHERE id = ?', [id]);

    return res.json({ message: 'Product deleted successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete product.' });
  }
}

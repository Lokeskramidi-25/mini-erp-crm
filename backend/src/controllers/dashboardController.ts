import { Request, Response } from 'express';
import { query } from '../config/db';

export async function getDashboardStats(req: Request, res: Response) {
  try {
    const customerCountRes = await query('SELECT COUNT(*) as count FROM customers');
    const productCountRes = await query('SELECT COUNT(*) as count FROM products');
    const challanCountRes = await query('SELECT COUNT(*) as count FROM sales_challans');
    const lowStockCountRes = await query('SELECT COUNT(*) as count FROM products WHERE current_stock <= reorder_level');

    // Total sales revenue from CONFIRMED / DELIVERED challans
    const revenueRes = await query(
      `SELECT SUM(total_amount) as total FROM sales_challans WHERE status IN ('CONFIRMED', 'DELIVERED')`
    );

    // Low Stock Items list
    const lowStockItemsRes = await query(
      `SELECT id, sku, name, category, current_stock, reorder_level, unit 
       FROM products 
       WHERE current_stock <= reorder_level 
       ORDER BY current_stock ASC`
    );

    // Recent 5 Sales Challans
    const recentChallansRes = await query(
      `SELECT sc.*, c.name as customer_name 
       FROM sales_challans sc 
       JOIN customers c ON sc.customer_id = c.id 
       ORDER BY sc.id DESC LIMIT 5`
    );

    return res.json({
      stats: {
        total_customers: customerCountRes.rows[0]?.count || 0,
        total_products: productCountRes.rows[0]?.count || 0,
        total_challans: challanCountRes.rows[0]?.count || 0,
        low_stock_alerts: lowStockCountRes.rows[0]?.count || 0,
        total_revenue: revenueRes.rows[0]?.total || 0
      },
      low_stock_products: lowStockItemsRes.rows,
      recent_challans: recentChallansRes.rows
    });
  } catch (err: any) {
    console.error('[Dashboard Stats Error]:', err);
    return res.status(500).json({ error: 'Failed to fetch dashboard statistics.' });
  }
}

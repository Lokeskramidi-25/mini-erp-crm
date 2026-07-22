import { Request, Response } from 'express';
import { query } from '../config/db';

export async function getCustomers(req: Request, res: Response) {
  try {
    const search = req.query.search ? `%${req.query.search}%` : '%';
    const result = await query(
      `SELECT * FROM customers 
       WHERE (name LIKE ? OR company LIKE ? OR email LIKE ? OR phone LIKE ?)
       ORDER BY id DESC`,
      [search, search, search, search]
    );
    return res.json({ customers: result.rows });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch customers.' });
  }
}

export async function getCustomerById(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const result = await query('SELECT * FROM customers WHERE id = ?', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }
    return res.json({ customer: result.rows[0] });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch customer.' });
  }
}

export async function createCustomer(req: Request, res: Response) {
  try {
    const { name, company, email, phone, address, tax_id } = req.body;
    if (!name || !email || !phone) {
      return res.status(400).json({ error: 'Customer name, email, and phone are required.' });
    }

    const resInsert = await query(
      `INSERT INTO customers (name, company, email, phone, address, tax_id) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), company || '', email.trim(), phone.trim(), address || '', tax_id || '']
    );

    const newCustomer = await query('SELECT * FROM customers WHERE id = ?', [resInsert.insertId]);
    return res.status(201).json({
      message: 'Customer created successfully',
      customer: newCustomer.rows[0]
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to create customer.' });
  }
}

export async function updateCustomer(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const { name, company, email, phone, address, tax_id, status } = req.body;

    const existing = await query('SELECT id FROM customers WHERE id = ?', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    await query(
      `UPDATE customers 
       SET name = ?, company = ?, email = ?, phone = ?, address = ?, tax_id = ?, status = ?
       WHERE id = ?`,
      [name, company, email, phone, address, tax_id, status || 'ACTIVE', id]
    );

    const updated = await query('SELECT * FROM customers WHERE id = ?', [id]);
    return res.json({
      message: 'Customer updated successfully',
      customer: updated.rows[0]
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update customer.' });
  }
}

export async function deleteCustomer(req: Request, res: Response) {
  try {
    const { id } = req.params;

    // Check if customer is used in any Sales Challans
    const checkChallans = await query('SELECT id FROM sales_challans WHERE customer_id = ?', [id]);
    if (checkChallans.rows.length > 0) {
      return res.status(400).json({
        error: 'Cannot delete customer because sales challans are linked to this customer account.'
      });
    }

    await query('DELETE FROM customers WHERE id = ?', [id]);
    return res.json({ message: 'Customer deleted successfully.' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete customer.' });
  }
}

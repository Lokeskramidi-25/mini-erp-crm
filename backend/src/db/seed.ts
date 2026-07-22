import bcrypt from 'bcryptjs';
import { initDatabase, query } from '../config/db';

export async function seedDatabase() {
  await initDatabase();

  console.log('[Seed] Seeding default database records...');

  // 1. Seed Users for each Role
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const users = [
    { name: 'Admin Manager', email: 'admin@erp.com', role: 'Admin' },
    { name: 'Sales Representative', email: 'sales@erp.com', role: 'Sales' },
    { name: 'Warehouse Supervisor', email: 'warehouse@erp.com', role: 'Warehouse' },
    { name: 'Accounts Officer', email: 'accounts@erp.com', role: 'Accounts' }
  ];

  for (const u of users) {
    const existing = await query('SELECT id FROM users WHERE email = ?', [u.email]);
    if (existing.rows.length === 0) {
      await query(
        'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
        [u.name, u.email, passwordHash, u.role]
      );
      console.log(`[Seed] Created User (${u.role}): ${u.email}`);
    }
  }

  // 2. Seed Customers
  const customers = [
    { name: 'Apex Solutions Pvt Ltd', company: 'Apex Tech', email: 'procurement@apexsolutions.com', phone: '+1-555-0192', address: '100 Silicon Way, Tech Park', tax_id: 'GSTIN27AAACA0000A1Z5' },
    { name: 'Nexus Logistics Corp', company: 'Nexus Global', email: 'contact@nexuslogistics.org', phone: '+1-555-0144', address: '45 Freight Terminal Road', tax_id: 'GSTIN27BBBCB1111B2Z6' },
    { name: 'Starlight Retailers', company: 'Starlight Group', email: 'billing@starlightstore.com', phone: '+1-555-0831', address: '88 Market Promenade', tax_id: 'GSTIN27CCCC02222C3Z7' },
    { name: 'Zenith Manufacturing', company: 'Zenith Labs', email: 'supplies@zenithmfg.com', phone: '+1-555-0922', address: '12 Industrial Estate Drive', tax_id: 'GSTIN27DDDD03333D4Z8' }
  ];

  for (const c of customers) {
    const existing = await query('SELECT id FROM customers WHERE email = ?', [c.email]);
    if (existing.rows.length === 0) {
      await query(
        'INSERT INTO customers (name, company, email, phone, address, tax_id) VALUES (?, ?, ?, ?, ?, ?)',
        [c.name, c.company, c.email, c.phone, c.address, c.tax_id]
      );
    }
  }

  // 3. Seed Products
  const products = [
    { sku: 'PROD-ELEC-001', name: 'Industrial Servo Controller 500W', category: 'Electronics', unit_price: 450.00, tax_rate: 18.0, unit: 'Pcs', current_stock: 45, reorder_level: 10, description: 'High precision industrial servo motor controller unit.' },
    { sku: 'PROD-ELEC-002', name: 'Fiber Optic Transceiver 10G', category: 'Networking', unit_price: 120.00, tax_rate: 18.0, unit: 'Pcs', current_stock: 8, reorder_level: 15, description: 'Single-mode 10Gbps SFP+ module.' },
    { sku: 'PROD-MECH-001', name: 'Stainless Steel Bearing 50mm', category: 'Hardware', unit_price: 35.50, tax_rate: 12.0, unit: 'Pcs', current_stock: 150, reorder_level: 30, description: 'Corrosion resistant heavy duty ball bearing.' },
    { sku: 'PROD-MECH-002', name: 'Hydraulic Pressure Valve', category: 'Hardware', unit_price: 280.00, tax_rate: 18.0, unit: 'Pcs', current_stock: 4, reorder_level: 10, description: 'High pressure safety relief valve for hydraulic systems.' },
    { sku: 'PROD-CONS-001', name: 'Thermal Printing Roll 80mm', category: 'Supplies', unit_price: 4.50, tax_rate: 5.0, unit: 'Box', current_stock: 300, reorder_level: 50, description: 'Pack of 10 thermal paper rolls for POS receipt printers.' }
  ];

  for (const p of products) {
    const existing = await query('SELECT id FROM products WHERE sku = ?', [p.sku]);
    if (existing.rows.length === 0) {
      const res = await query(
        'INSERT INTO products (sku, name, category, unit_price, tax_rate, unit, current_stock, reorder_level, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [p.sku, p.name, p.category, p.unit_price, p.tax_rate, p.unit, p.current_stock, p.reorder_level, p.description]
      );
      const prodId = res.insertId;
      if (prodId) {
        await query(
          'INSERT INTO stock_movements (product_id, type, quantity, reference, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)',
          [prodId, 'IN', p.current_stock, 'INIT_SEED', 'Initial opening inventory balance', 'System Seed']
        );
      }
    }
  }

  // 4. Seed Initial Sales Challan
  const sampleChallan = await query('SELECT id FROM sales_challans LIMIT 1');
  if (sampleChallan.rows.length === 0) {
    const cust = await query('SELECT id FROM customers LIMIT 1');
    const prods = await query('SELECT id, name, sku, unit_price, tax_rate, unit FROM products LIMIT 2');
    if (cust.rows.length > 0 && prods.rows.length > 1) {
      const p1 = prods.rows[0];
      const p2 = prods.rows[1];
      const subtotal1 = p1.unit_price * 2;
      const subtotal2 = p2.unit_price * 1;
      const total = subtotal1 + subtotal2;

      const challanRes = await query(
        'INSERT INTO sales_challans (challan_number, customer_id, status, total_amount, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        ['CHN-20260722-0001', cust.rows[0].id, 'DRAFT', total, 'Initial sample sales dispatch draft', 'sales@erp.com']
      );

      const challanId = challanRes.insertId;
      if (challanId) {
        await query(
          `INSERT INTO sales_challan_items 
          (challan_id, product_id, product_name_snapshot, sku_snapshot, unit_price_snapshot, tax_rate_snapshot, unit_snapshot, quantity, subtotal) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [challanId, p1.id, p1.name, p1.sku, p1.unit_price, p1.tax_rate, p1.unit, 2, subtotal1]
        );
        await query(
          `INSERT INTO sales_challan_items 
          (challan_id, product_id, product_name_snapshot, sku_snapshot, unit_price_snapshot, tax_rate_snapshot, unit_snapshot, quantity, subtotal) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [challanId, p2.id, p2.name, p2.sku, p2.unit_price, p2.tax_rate, p2.unit, 1, subtotal2]
        );
      }
    }
  }

  console.log('[Seed] Database successfully seeded!');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed Error]:', err);
      process.exit(1);
    });
}

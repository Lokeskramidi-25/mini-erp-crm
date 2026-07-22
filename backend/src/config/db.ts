import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

let mysqlPool: mysql.Pool | null = null;
let isUsingMemoryDb = false;

// Memory storage for offline demo mode if local MySQL server is not running
const memoryDb: Record<string, any[]> = {
  users: [],
  customers: [],
  products: [],
  stock_movements: [],
  sales_challans: [],
  sales_challan_items: []
};
let autoIncrementId = 100;

export interface QueryResult<T = any> {
  rows: T[];
  insertId?: number;
  affectedRows?: number;
}

export async function initDatabase() {
  const driver = process.env.DB_DRIVER || 'mysql';
  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '3306');
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || 'root';
  const database = process.env.DB_NAME || 'mini_erp_db';

  if (driver === 'mysql') {
    try {
      const rootConn = await mysql.createConnection({
        host,
        port,
        user,
        password,
      });
      await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\`;`);
      await rootConn.end();

      mysqlPool = mysql.createPool({
        host,
        port,
        user,
        password,
        database,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });

      await mysqlPool.query('SELECT 1');
      console.log(`[Database] Successfully connected to MySQL server (${host}:${port}/${database})`);
      await runMigrationsMySQL();
      return;
    } catch (err: any) {
      console.warn(`[Database] MySQL connection offline (${err.message}). Using lightweight in-memory data engine for immediate demo evaluation.`);
      isUsingMemoryDb = true;
    }
  } else {
    isUsingMemoryDb = true;
  }
}

async function runMigrationsMySQL() {
  if (!mysqlPool) return;
  const queries = [
    `CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('Admin', 'Sales', 'Warehouse', 'Accounts') NOT NULL DEFAULT 'Sales',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS customers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      company VARCHAR(150),
      email VARCHAR(150) NOT NULL,
      phone VARCHAR(30) NOT NULL,
      address TEXT,
      tax_id VARCHAR(50),
      status ENUM('ACTIVE', 'INACTIVE') DEFAULT 'ACTIVE',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sku VARCHAR(50) NOT NULL UNIQUE,
      name VARCHAR(150) NOT NULL,
      category VARCHAR(100) NOT NULL,
      unit_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      tax_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
      unit VARCHAR(20) NOT NULL DEFAULT 'Pcs',
      current_stock INT NOT NULL DEFAULT 0,
      reorder_level INT NOT NULL DEFAULT 10,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS stock_movements (
      id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      type ENUM('IN', 'OUT', 'ADJUSTMENT') NOT NULL,
      quantity INT NOT NULL,
      reference VARCHAR(100),
      notes TEXT,
      created_by VARCHAR(100),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );`,
    `CREATE TABLE IF NOT EXISTS sales_challans (
      id INT AUTO_INCREMENT PRIMARY KEY,
      challan_number VARCHAR(50) NOT NULL UNIQUE,
      customer_id INT NOT NULL,
      status ENUM('DRAFT', 'CONFIRMED', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'DRAFT',
      total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
      notes TEXT,
      created_by VARCHAR(100),
      confirmed_at DATETIME NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );`,
    `CREATE TABLE IF NOT EXISTS sales_challan_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      challan_id INT NOT NULL,
      product_id INT NOT NULL,
      product_name_snapshot VARCHAR(150) NOT NULL,
      sku_snapshot VARCHAR(50) NOT NULL,
      unit_price_snapshot DECIMAL(12,2) NOT NULL,
      tax_rate_snapshot DECIMAL(5,2) NOT NULL DEFAULT 0.00,
      unit_snapshot VARCHAR(20) DEFAULT 'Pcs',
      quantity INT NOT NULL,
      subtotal DECIMAL(12,2) NOT NULL,
      FOREIGN KEY (challan_id) REFERENCES sales_challans(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );`
  ];

  for (const q of queries) {
    await mysqlPool.query(q);
  }
}

/**
 * Pure Query execution engine supporting native MySQL and memory fallback
 */
export async function query<T = any>(sql: string, params: any[] = []): Promise<QueryResult<T>> {
  if (mysqlPool && !isUsingMemoryDb) {
    const [rows, fields] = await mysqlPool.query(sql, params);
    if (Array.isArray(rows)) {
      return { rows: rows as T[] };
    }
    const result = rows as mysql.ResultSetHeader;
    return {
      rows: [],
      insertId: result.insertId,
      affectedRows: result.affectedRows,
    };
  }

  // Memory Database Fallback Implementation
  const cleanSql = sql.trim();
  const lowerSql = cleanSql.toLowerCase();

  if (lowerSql.startsWith('select')) {
    // Basic table select matching
    let tableName = '';
    if (lowerSql.includes('from users')) tableName = 'users';
    else if (lowerSql.includes('from customers')) tableName = 'customers';
    else if (lowerSql.includes('from products')) tableName = 'products';
    else if (lowerSql.includes('from stock_movements')) tableName = 'stock_movements';
    else if (lowerSql.includes('from sales_challan_items')) tableName = 'sales_challan_items';
    else if (lowerSql.includes('from sales_challans')) tableName = 'sales_challans';

    let list = [...(memoryDb[tableName] || [])];

    // Simple parameter filtering (e.g., WHERE email = ?, WHERE id = ?, WHERE sku = ?)
    if (params.length > 0 && tableName) {
      if (lowerSql.includes('where email = ?')) {
        list = list.filter((r) => r.email === params[0]);
      } else if (lowerSql.includes('where id = ?')) {
        list = list.filter((r) => String(r.id) === String(params[0]));
      } else if (lowerSql.includes('where sku = ?')) {
        list = list.filter((r) => r.sku === params[0]);
      } else if (lowerSql.includes('where customer_id = ?')) {
        list = list.filter((r) => String(r.customer_id) === String(params[0]));
      } else if (lowerSql.includes('where challan_id = ?')) {
        list = list.filter((r) => String(r.challan_id) === String(params[0]));
      } else if (lowerSql.includes('where product_id = ?')) {
        list = list.filter((r) => String(r.product_id) === String(params[0]));
      }
    }

    // Join simulation for sales_challans + customers
    if (tableName === 'sales_challans' && lowerSql.includes('join customers')) {
      list = list.map((ch) => {
        const cust = memoryDb.customers.find((c) => String(c.id) === String(ch.customer_id));
        return {
          ...ch,
          customer_name: cust?.name || 'Customer',
          customer_company: cust?.company || '',
          customer_email: cust?.email || '',
          customer_phone: cust?.phone || '',
          customer_address: cust?.address || '',
          customer_tax_id: cust?.tax_id || ''
        };
      });
    }

    // Count queries
    if (lowerSql.includes('count(*)')) {
      return { rows: [{ count: list.length }] as any };
    }

    // Sum queries
    if (lowerSql.includes('sum(total_amount)')) {
      const total = list.reduce((acc, curr) => acc + Number(curr.total_amount || 0), 0);
      return { rows: [{ total }] as any };
    }

    return { rows: list as T[] };
  }

  if (lowerSql.startsWith('insert into')) {
    let tableName = '';
    if (lowerSql.includes('insert into users')) tableName = 'users';
    else if (lowerSql.includes('insert into customers')) tableName = 'customers';
    else if (lowerSql.includes('insert into products')) tableName = 'products';
    else if (lowerSql.includes('insert into stock_movements')) tableName = 'stock_movements';
    else if (lowerSql.includes('insert into sales_challan_items')) tableName = 'sales_challan_items';
    else if (lowerSql.includes('insert into sales_challans')) tableName = 'sales_challans';

    const newId = ++autoIncrementId;
    const newRecord: any = { id: newId, created_at: new Date().toISOString() };

    if (tableName === 'users') {
      newRecord.name = params[0];
      newRecord.email = params[1];
      newRecord.password_hash = params[2];
      newRecord.role = params[3];
    } else if (tableName === 'customers') {
      newRecord.name = params[0];
      newRecord.company = params[1];
      newRecord.email = params[2];
      newRecord.phone = params[3];
      newRecord.address = params[4];
      newRecord.tax_id = params[5];
      newRecord.status = 'ACTIVE';
    } else if (tableName === 'products') {
      newRecord.sku = params[0];
      newRecord.name = params[1];
      newRecord.category = params[2];
      newRecord.unit_price = Number(params[3]);
      newRecord.tax_rate = Number(params[4]);
      newRecord.unit = params[5];
      newRecord.current_stock = Number(params[6]);
      newRecord.reorder_level = Number(params[7]);
      newRecord.description = params[8];
    } else if (tableName === 'stock_movements') {
      newRecord.product_id = params[0];
      newRecord.type = params[1];
      newRecord.quantity = params[2];
      newRecord.reference = params[3];
      newRecord.notes = params[4];
      newRecord.created_by = params[5];

      const prod = memoryDb.products.find((p) => String(p.id) === String(params[0]));
      if (prod) {
        newRecord.product_name = prod.name;
        newRecord.sku = prod.sku;
      }
    } else if (tableName === 'sales_challans') {
      newRecord.challan_number = params[0];
      newRecord.customer_id = params[1];
      newRecord.status = params[2];
      newRecord.total_amount = params[3];
      newRecord.notes = params[4];
      newRecord.created_by = params[5];
    } else if (tableName === 'sales_challan_items') {
      newRecord.challan_id = params[0];
      newRecord.product_id = params[1];
      newRecord.product_name_snapshot = params[2];
      newRecord.sku_snapshot = params[3];
      newRecord.unit_price_snapshot = params[4];
      newRecord.tax_rate_snapshot = params[5];
      newRecord.unit_snapshot = params[6];
      newRecord.quantity = params[7];
      newRecord.subtotal = params[8];
    }

    if (tableName && memoryDb[tableName]) {
      memoryDb[tableName].push(newRecord);
    }

    return { rows: [], insertId: newId, affectedRows: 1 };
  }

  if (lowerSql.startsWith('update')) {
    if (lowerSql.includes('update products set current_stock')) {
      const prodId = params[params.length - 1];
      const prod = memoryDb.products.find((p) => String(p.id) === String(prodId));
      if (prod) {
        if (lowerSql.includes('current_stock - ?')) {
          prod.current_stock -= Number(params[0]);
        } else if (lowerSql.includes('current_stock + ?')) {
          prod.current_stock += Number(params[0]);
        } else {
          prod.current_stock = Number(params[0]);
        }
      }
    } else if (lowerSql.includes('update sales_challans set status')) {
      const challanId = params[params.length - 1];
      const challan = memoryDb.sales_challans.find((c) => String(c.id) === String(challanId));
      if (challan) {
        challan.status = params[0];
        if (params.length > 1 && params[0] === 'CONFIRMED') {
          challan.confirmed_at = new Date().toISOString();
        }
      }
    } else if (lowerSql.includes('update customers set')) {
      const id = params[params.length - 1];
      const c = memoryDb.customers.find((cust) => String(cust.id) === String(id));
      if (c) {
        c.name = params[0];
        c.company = params[1];
        c.email = params[2];
        c.phone = params[3];
        c.address = params[4];
        c.tax_id = params[5];
        c.status = params[6];
      }
    }
    return { rows: [], affectedRows: 1 };
  }

  if (lowerSql.startsWith('delete')) {
    if (lowerSql.includes('from customers')) {
      memoryDb.customers = memoryDb.customers.filter((c) => String(c.id) !== String(params[0]));
    } else if (lowerSql.includes('from products')) {
      memoryDb.products = memoryDb.products.filter((p) => String(p.id) !== String(params[0]));
    } else if (lowerSql.includes('from sales_challans')) {
      memoryDb.sales_challans = memoryDb.sales_challans.filter((sc) => String(sc.id) !== String(params[0]));
      memoryDb.sales_challan_items = memoryDb.sales_challan_items.filter((sci) => String(sci.challan_id) !== String(params[0]));
    }
    return { rows: [], affectedRows: 1 };
  }

  return { rows: [] };
}

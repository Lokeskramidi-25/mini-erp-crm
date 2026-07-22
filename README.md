# Mini ERP + CRM Operations Portal

A modern, full-stack **Mini ERP + CRM Operations Portal** built with **React**, **TypeScript**, **Node.js/Express**, **MySQL**, and **JWT Authentication with Role-Based Access Control (RBAC)**.

---

## 🚀 Key Features & Business Modules

### 1. Role-Based Access Control (RBAC)
- **Roles**: `Admin`, `Sales`, `Warehouse`, `Accounts`.
- JWT token authentication with role-restricted REST endpoints and conditional UI actions.

### 2. CRM & Customer Management
- Complete CRUD operations for customer records (Name, Company, Email, Phone, Address, Tax ID / GSTIN).
- Instant search and filtering across customer fields.

### 3. Product Catalog Management
- Manage SKUs, product names, categories, pricing, tax rates (%), unit of measure (Pcs, Box, Kg), and reorder threshold levels.
- Low stock threshold flags and reorder level badges.

### 4. Inventory Management & Stock Movements
- Real-time stock balance tracking.
- Stock Movement audit history logging (`IN`, `OUT`, `ADJUSTMENT`).
- Stock adjustment and manual receiving/restock capabilities for Warehouse managers.

### 5. Sales Challan Module
- **Auto-Generated Challan Numbers**: Unique formatting `CHN-YYYYMMDD-XXXX`.
- **Product Snapshot Locking**: Captures product name, SKU, unit price, tax rate, and unit at the exact time of challan creation so future product price edits do not alter historic dispatches.
- **Stock Reduction Business Logic**: Confirming a draft sales challan automatically checks inventory stock availability, reduces product stock levels, and records a stock movement `OUT` audit log.
- **Non-Negative Stock Enforcement**: Stock is guaranteed never to drop below zero. If requested challan item quantity exceeds available stock, confirmation is blocked with a clear warning error.

### 6. Executive Control Dashboard
- Real-time KPI summary cards: Total CRM Customers, Total Products, Total Sales Revenue, and Low Stock Alert counters.
- Low stock item alert list with 1-click restock modal.
- Recent sales dispatches feed.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Lucide Icons, Vanilla CSS Design System with Glassmorphic styling.
- **Backend**: Node.js, Express, TypeScript, JWT (`jsonwebtoken`), Password Hashing (`bcryptjs`), MySQL Driver (`mysql2/promise`).
- **Database**: MySQL (with automatic schema migrations & seed scripts + embedded zero-config fallback connector for out-of-the-box evaluation).

---

## 🔑 Demo Account Credentials

| Role | Email | Password | Allowed Permissions |
|---|---|---|---|
| **Admin** | `admin@erp.com` | `Password123!` | Full admin access across all modules, user deletion, configuration. |
| **Sales** | `sales@erp.com` | `Password123!` | Customer CRUD, Sales Challan Creation, Draft management & Confirmation. |
| **Warehouse** | `warehouse@erp.com` | `Password123!` | Product Catalog management, Stock Movements (IN/OUT/ADJUST), Challan delivery. |
| **Accounts** | `accounts@erp.com` | `Password123!` | Financial view, Customer directory read, Challan audit & reporting. |

---

## ⚙️ Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=mini_erp_crm_super_secret_jwt_key_2026!
JWT_EXPIRES_IN=24h

# MySQL Connection Details
DB_DRIVER=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=mini_erp_db
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 🏁 Quick Start & Setup Instructions

### 1. Backend Setup
```bash
cd backend
npm install
npm run seed     # Populate database tables & seed initial role accounts
npm run dev      # Launch API server on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev      # Launch React app on http://localhost:3000
```

---

## 🗄️ Database Schema (MySQL)

The official MySQL DDL script is located in `backend/src/db/schema.sql`:
- `users`: ID, Name, Email, Password Hash, Role.
- `customers`: ID, Name, Company, Email, Phone, Address, Tax ID, Status.
- `products`: ID, SKU, Name, Category, Unit Price, Tax Rate, Unit, Current Stock, Reorder Level.
- `stock_movements`: ID, Product ID, Type (`IN`/`OUT`/`ADJUSTMENT`), Quantity, Reference, Notes, Created By, Timestamp.
- `sales_challans`: ID, Challan Number, Customer ID, Status (`DRAFT`/`CONFIRMED`/`DELIVERED`/`CANCELLED`), Total Amount, Notes, Confirmed At, Timestamp.
- `sales_challan_items`: ID, Challan ID, Product ID, Product Name Snapshot, SKU Snapshot, Unit Price Snapshot, Tax Rate Snapshot, Quantity, Subtotal.

---

## 📡 REST API Summary

- **Auth**: `POST /api/auth/login`, `GET /api/auth/me`
- **Customers**: `GET /api/customers`, `GET /api/customers/:id`, `POST /api/customers`, `PUT /api/customers/:id`, `DELETE /api/customers/:id`
- **Products**: `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- **Inventory**: `GET /api/inventory`, `GET /api/inventory/movements`, `POST /api/inventory/movement`
- **Sales Challans**: `GET /api/challans`, `GET /api/challans/next-number`, `GET /api/challans/:id`, `POST /api/challans`, `POST /api/challans/:id/confirm`, `PATCH /api/challans/:id/status`, `DELETE /api/challans/:id`
- **Dashboard**: `GET /api/dashboard/stats`

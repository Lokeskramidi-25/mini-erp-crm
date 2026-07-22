export type UserRole = 'Admin' | 'Sales' | 'Warehouse' | 'Accounts';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
}

export interface Customer {
  id: number;
  name: string;
  company?: string;
  email: string;
  phone: string;
  address?: string;
  tax_id?: string;
  status: 'ACTIVE' | 'INACTIVE';
  created_at?: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit_price: number;
  tax_rate: number;
  unit: string;
  current_stock: number;
  reorder_level: number;
  description?: string;
  is_low_stock?: boolean;
  created_at?: string;
}

export interface StockMovement {
  id: number;
  product_id: number;
  product_name?: string;
  sku?: string;
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  reference?: string;
  notes?: string;
  created_by?: string;
  created_at?: string;
}

export interface SalesChallanItem {
  id?: number;
  challan_id?: number;
  product_id: number;
  product_name_snapshot: string;
  sku_snapshot: string;
  unit_price_snapshot: number;
  tax_rate_snapshot: number;
  unit_snapshot?: string;
  quantity: number;
  subtotal: number;
}

export interface SalesChallan {
  id: number;
  challan_number: string;
  customer_id: number;
  customer_name?: string;
  customer_company?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_address?: string;
  customer_tax_id?: string;
  status: 'DRAFT' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED';
  total_amount: number;
  notes?: string;
  created_by?: string;
  confirmed_at?: string;
  created_at?: string;
  items?: SalesChallanItem[];
}

export interface DashboardStats {
  total_customers: number;
  total_products: number;
  total_challans: number;
  low_stock_alerts: number;
  total_revenue: number;
}

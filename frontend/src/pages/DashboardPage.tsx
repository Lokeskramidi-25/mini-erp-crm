import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { DashboardStats, Product, SalesChallan } from '../types';
import { Users, Package, FileSpreadsheet, AlertTriangle, DollarSign, ArrowUpRight, Plus, RefreshCw } from 'lucide-react';
import { StockMovementModal } from '../components/StockMovementModal';

interface Props {
  setActiveTab: (tab: string) => void;
  onViewChallan: (id: number) => void;
}

export const DashboardPage: React.FC<Props> = ({ setActiveTab, onViewChallan }) => {
  const [data, setData] = useState<{
    stats: DashboardStats;
    low_stock_products: Product[];
    recent_challans: SalesChallan[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedProductForRestock, setSelectedProductForRestock] = useState<Product | null>(null);
  const [showRestockModal, setShowRestockModal] = useState(false);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/dashboard/stats');
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading || !data) {
    return <div className="page-body">Loading Operations Dashboard...</div>;
  }

  const { stats, low_stock_products, recent_challans } = data;

  const handleOpenRestock = (prod: Product) => {
    setSelectedProductForRestock(prod);
    setShowRestockModal(true);
  };

  return (
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Executive Control Dashboard</h1>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Real-time overview of CRM customers, product inventory, and sales dispatches</p>
        </div>
        <button onClick={fetchDashboard} className="btn btn-secondary btn-sm">
          <RefreshCw size={16} /> Refresh Metrics
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <div className="glass-card" style={{ borderLeft: '4px solid #818cf8' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: 700 }}>Total CRM Customers</span>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '0.25rem', color: '#f8fafc' }}>{stats.total_customers}</h2>
            </div>
            <div style={{ padding: '0.75rem', background: 'rgba(99, 102, 241, 0.15)', borderRadius: '0.75rem', color: '#818cf8' }}>
              <Users size={24} />
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ borderLeft: '4px solid #38bdf8' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: 700 }}>Products Catalog</span>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '0.25rem', color: '#f8fafc' }}>{stats.total_products}</h2>
            </div>
            <div style={{ padding: '0.75rem', background: 'rgba(56, 189, 248, 0.15)', borderRadius: '0.75rem', color: '#38bdf8' }}>
              <Package size={24} />
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ borderLeft: '4px solid #34d399' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: 700 }}>Total Sales Revenue</span>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '0.25rem', color: '#34d399' }}>${stats.total_revenue.toFixed(2)}</h2>
            </div>
            <div style={{ padding: '0.75rem', background: 'rgba(52, 211, 153, 0.15)', borderRadius: '0.75rem', color: '#34d399' }}>
              <DollarSign size={24} />
            </div>
          </div>
        </div>

        <div className="glass-card" style={{ borderLeft: stats.low_stock_alerts > 0 ? '4px solid #ef4444' : '4px solid #94a3b8' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: stats.low_stock_alerts > 0 ? '#f87171' : '#94a3b8', fontWeight: 700 }}>
                Low Stock Alerts
              </span>
              <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: '0.25rem', color: stats.low_stock_alerts > 0 ? '#f87171' : '#f8fafc' }}>
                {stats.low_stock_alerts}
              </h2>
            </div>
            <div style={{ padding: '0.75rem', background: stats.low_stock_alerts > 0 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(148, 163, 184, 0.1)', borderRadius: '0.75rem', color: stats.low_stock_alerts > 0 ? '#f87171' : '#94a3b8' }}>
              <AlertTriangle size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Low Stock Alert Table + Recent Sales Challans */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        
        {/* Low Stock Alerts Section */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle color="#f87171" size={20} /> Low Stock Warning Items ({low_stock_products.length})
            </h3>
            <button onClick={() => setActiveTab('inventory')} className="btn btn-secondary btn-sm">
              Manage Inventory
            </button>
          </div>

          {low_stock_products.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '0.75rem' }}>
              All inventory levels are above reorder thresholds.
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>SKU / Product</th>
                    <th>Stock / Reorder</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {low_stock_products.map((prod) => (
                    <tr key={prod.id}>
                      <td>
                        <strong style={{ color: '#f8fafc' }}>{prod.name}</strong>
                        <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#94a3b8' }}>{prod.sku}</div>
                      </td>
                      <td>
                        <span className="badge badge-low-stock">
                          {prod.current_stock} / {prod.reorder_level} {prod.unit}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() => handleOpenRestock(prod)}
                          className="btn btn-primary btn-sm"
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                        >
                          <Plus size={12} /> Restock
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Sales Challans */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileSpreadsheet color="#38bdf8" size={20} /> Recent Sales Dispatches
            </h3>
            <button onClick={() => setActiveTab('challans')} className="btn btn-secondary btn-sm">
              View All Challans
            </button>
          </div>

          {recent_challans.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '0.75rem' }}>
              No sales challans recorded yet.
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Challan #</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recent_challans.map((ch) => (
                    <tr
                      key={ch.id}
                      onClick={() => onViewChallan(ch.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ fontFamily: 'var(--font-mono)', color: '#818cf8', fontWeight: 600 }}>
                        {ch.challan_number}
                      </td>
                      <td>{ch.customer_name}</td>
                      <td>
                        <span className={`badge badge-${ch.status.toLowerCase()}`}>
                          {ch.status}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700 }}>${parseFloat(ch.total_amount as any).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {showRestockModal && selectedProductForRestock && (
        <StockMovementModal
          products={[selectedProductForRestock]}
          selectedProduct={selectedProductForRestock}
          onClose={() => { setShowRestockModal(false); setSelectedProductForRestock(null); }}
          onSuccess={fetchDashboard}
        />
      )}
    </div>
  );
};

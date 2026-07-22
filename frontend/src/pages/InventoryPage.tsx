import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { Product, StockMovement } from '../types';
import { useAuth } from '../context/AuthContext';
import { StockMovementModal } from '../components/StockMovementModal';
import { Boxes, ArrowDownRight, ArrowUpRight, RefreshCw, Plus, History, AlertTriangle } from 'lucide-react';

export const InventoryPage: React.FC = () => {
  const { hasRole } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showMovementModal, setShowMovementModal] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const prodRes = await apiRequest<{ products: Product[] }>('/inventory');
      const movRes = await apiRequest<{ movements: StockMovement[] }>('/inventory/movements');
      setProducts(prodRes.products);
      setMovements(movRes.movements);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenMovementModal = (prod?: Product) => {
    setSelectedProduct(prod || null);
    setShowMovementModal(true);
  };

  const getMovementBadge = (type: string) => {
    switch (type) {
      case 'IN': return <span className="badge badge-delivered"><ArrowDownRight size={12} /> Stock IN</span>;
      case 'OUT': return <span className="badge badge-cancelled"><ArrowUpRight size={12} /> Stock OUT</span>;
      case 'ADJUSTMENT': return <span className="badge badge-confirmed"><RefreshCw size={12} /> Adjustment</span>;
      default: return <span className="badge badge-draft">{type}</span>;
    }
  };

  return (
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Inventory & Stock Movements</h1>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Monitor physical stock levels, record warehouse receipts, dispatches & audit history</p>
        </div>

        {hasRole('Admin', 'Warehouse') && (
          <button onClick={() => handleOpenMovementModal()} className="btn btn-primary">
            <Plus size={18} /> Log Stock Movement
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* On-Hand Inventory Balances */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Boxes size={20} color="#818cf8" /> Current Stock Balances
          </h3>

          {loading ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8' }}>Loading inventory...</div>
          ) : (
            <div className="table-container" style={{ maxHeight: '420px', overflowY: 'auto' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Item / SKU</th>
                    <th>Current Stock</th>
                    <th>Status</th>
                    {hasRole('Admin', 'Warehouse') && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const isLow = p.current_stock <= p.reorder_level;
                    return (
                      <tr key={p.id}>
                        <td>
                          <strong style={{ color: '#f8fafc' }}>{p.name}</strong>
                          <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#94a3b8' }}>{p.sku}</div>
                        </td>
                        <td>
                          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: isLow ? '#f87171' : '#38bdf8' }}>
                            {p.current_stock} {p.unit}
                          </span>
                        </td>
                        <td>
                          {isLow ? (
                            <span className="badge badge-low-stock">
                              <AlertTriangle size={12} /> Low Stock (Min {p.reorder_level})
                            </span>
                          ) : (
                            <span className="badge badge-delivered">Healthy</span>
                          )}
                        </td>
                        {hasRole('Admin', 'Warehouse') && (
                          <td>
                            <button
                              onClick={() => handleOpenMovementModal(p)}
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                            >
                              Adjust Stock
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Stock Movement Audit Log */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <History size={20} color="#38bdf8" /> Audit Log & Movement History
          </h3>

          {loading ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8' }}>Loading movement log...</div>
          ) : movements.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>No stock movements recorded yet.</div>
          ) : (
            <div className="table-container" style={{ maxHeight: '420px', overflowY: 'auto' }}>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Ref / Notes</th>
                    <th>User & Time</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td>{getMovementBadge(m.type)}</td>
                      <td>
                        <strong style={{ color: '#f8fafc', fontSize: '0.85rem' }}>{m.product_name}</strong>
                        <div style={{ fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: '#94a3b8' }}>{m.sku}</div>
                      </td>
                      <td style={{ fontWeight: 700 }}>{m.quantity}</td>
                      <td>
                        <span style={{ fontSize: '0.8rem', color: '#818cf8', fontWeight: 600 }}>{m.reference}</span>
                        {m.notes && <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{m.notes}</div>}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                        <div>{m.created_by}</div>
                        <div>{new Date(m.created_at || '').toLocaleTimeString()}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showMovementModal && (
        <StockMovementModal
          products={products}
          selectedProduct={selectedProduct}
          onClose={() => { setShowMovementModal(false); setSelectedProduct(null); }}
          onSuccess={fetchData}
        />
      )}
    </div>
  );
};

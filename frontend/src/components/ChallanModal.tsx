import React, { useState, useEffect } from 'react';
import { Customer, Product } from '../types';
import { apiRequest } from '../services/api';
import { X, Plus, Trash2, Save, AlertCircle } from 'lucide-react';

interface LineItemInput {
  product_id: number;
  unit_price: number;
  tax_rate: number;
  quantity: number;
}

interface Props {
  customers: Customer[];
  products: Product[];
  onClose: () => void;
  onSuccess: () => void;
}

export const ChallanModal: React.FC<Props> = ({ customers, products, onClose, onSuccess }) => {
  const [challanNumber, setChallanNumber] = useState('');
  const [customerId, setCustomerId] = useState<number>(customers[0]?.id || 0);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<LineItemInput[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadNumber() {
      try {
        const res = await apiRequest<{ challan_number: string }>('/challans/next-number');
        setChallanNumber(res.challan_number);
      } catch (err) {
        console.error('Failed to get challan number', err);
      }
    }
    loadNumber();

    if (products.length > 0) {
      const p = products[0];
      setItems([{ product_id: p.id, unit_price: p.unit_price, tax_rate: p.tax_rate, quantity: 1 }]);
    }
  }, [products]);

  const handleAddItem = () => {
    if (products.length === 0) return;
    const p = products[0];
    setItems([...items, { product_id: p.id, unit_price: p.unit_price, tax_rate: p.tax_rate, quantity: 1 }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleProductChange = (index: number, prodId: number) => {
    const prod = products.find((p) => p.id === prodId);
    if (!prod) return;
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      product_id: prod.id,
      unit_price: prod.unit_price,
      tax_rate: prod.tax_rate
    };
    setItems(updated);
  };

  const handleQtyChange = (index: number, qty: number) => {
    const updated = [...items];
    updated[index].quantity = Math.max(1, qty);
    setItems(updated);
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await apiRequest('/challans', 'POST', {
        customer_id: Number(customerId),
        notes,
        items
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create sales challan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '850px' }}>
        <div className="modal-header">
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Create New Sales Challan</h3>
            <span style={{ fontSize: '0.8rem', color: '#818cf8', fontFamily: 'var(--font-mono)' }}>
              Challan #: {challanNumber || 'Generating...'}
            </span>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.85rem' }}>
                {error}
              </div>
            )}

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Select Customer Account *</label>
                <select
                  className="form-control"
                  value={customerId}
                  onChange={(e) => setCustomerId(Number(e.target.value))}
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.company ? `(${c.company})` : ''} — {c.phone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Dispatch / Order Notes</label>
                <input
                  type="text"
                  className="form-control"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reference PO number or delivery instructions..."
                />
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>
                Challan Line Items (Product Snapshots)
              </h4>
              <button type="button" onClick={handleAddItem} className="btn btn-secondary btn-sm">
                <Plus size={14} /> Add Product Line
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {items.map((item, index) => {
                const selectedProd = products.find((p) => p.id === item.product_id);
                const isStockLow = selectedProd && selectedProd.current_stock < item.quantity;
                return (
                  <div
                    key={index}
                    style={{
                      background: 'rgba(15, 23, 42, 0.6)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '0.75rem',
                      padding: '0.85rem 1rem',
                      display: 'grid',
                      gridTemplateColumns: '2fr 1fr 1fr 1fr auto',
                      gap: '0.75rem',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Product</label>
                      <select
                        className="form-control"
                        value={item.product_id}
                        onChange={(e) => handleProductChange(index, Number(e.target.value))}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stock: {p.current_stock} {p.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Unit Price ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control"
                        value={item.unit_price}
                        onChange={(e) => {
                          const updated = [...items];
                          updated[index].unit_price = parseFloat(e.target.value) || 0;
                          setItems(updated);
                        }}
                      />
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Quantity</label>
                      <input
                        type="number"
                        min="1"
                        className="form-control"
                        value={item.quantity}
                        onChange={(e) => handleQtyChange(index, parseInt(e.target.value) || 1)}
                      />
                    </div>

                    <div>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Subtotal</label>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#818cf8', paddingTop: '0.35rem' }}>
                        ${(item.unit_price * item.quantity).toFixed(2)}
                      </div>
                    </div>

                    <div style={{ paddingTop: '1.2rem' }}>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        disabled={items.length === 1}
                        style={{ background: 'none', border: 'none', color: items.length === 1 ? '#475569' : '#ef4444', cursor: items.length === 1 ? 'not-allowed' : 'pointer' }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    {isStockLow && (
                      <div style={{ gridColumn: '1 / -1', color: '#f87171', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <AlertCircle size={14} /> Stock warning: Requested ({item.quantity}) exceeds available stock ({selectedProd?.current_stock}). Confirming will be blocked unless stock is added!
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(99, 102, 241, 0.08)', borderRadius: '0.75rem', border: '1px solid rgba(99, 102, 241, 0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 600, color: '#94a3b8' }}>Total Sales Amount:</span>
              <span style={{ fontSize: '1.3rem', fontWeight: 800, color: '#38bdf8' }}>
                ${calculateTotal().toFixed(2)}
              </span>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              <Save size={16} /> {loading ? 'Saving...' : 'Save Draft Sales Challan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

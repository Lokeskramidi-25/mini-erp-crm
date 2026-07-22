import React, { useState } from 'react';
import { Product } from '../types';
import { apiRequest } from '../services/api';
import { X, ArrowDownRight, ArrowUpRight, RefreshCw, Save } from 'lucide-react';

interface Props {
  products: Product[];
  selectedProduct?: Product | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const StockMovementModal: React.FC<Props> = ({ products, selectedProduct, onClose, onSuccess }) => {
  const [productId, setProductId] = useState<number>(selectedProduct ? selectedProduct.id : (products[0]?.id || 0));
  const [type, setType] = useState<'IN' | 'OUT' | 'ADJUSTMENT'>('IN');
  const [quantity, setQuantity] = useState<number>(10);
  const [reference, setReference] = useState<string>('PO-RECEIPT');
  const [notes, setNotes] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const targetProduct = products.find(p => p.id === Number(productId));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await apiRequest('/inventory/movement', 'POST', {
        product_id: Number(productId),
        type,
        quantity: Number(quantity),
        reference,
        notes
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to process stock movement.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            Log Inventory Stock Movement
          </h3>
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

            <div className="form-group">
              <label className="form-label">Select Target Product *</label>
              <select
                className="form-control"
                value={productId}
                onChange={(e) => setProductId(Number(e.target.value))}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (SKU: {p.sku}) — Available Stock: {p.current_stock} {p.unit}
                  </option>
                ))}
              </select>
            </div>

            {targetProduct && (
              <div style={{ background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.2)', padding: '0.75rem 1rem', borderRadius: '0.6rem', marginBottom: '1.25rem', fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ color: '#94a3b8' }}>Current On-Hand Inventory: </span>
                  <strong style={{ color: '#818cf8', fontSize: '1rem' }}>{targetProduct.current_stock} {targetProduct.unit}</strong>
                </div>
                <div>
                  <span style={{ color: '#94a3b8' }}>Reorder Level: </span>
                  <strong style={{ color: '#f59e0b' }}>{targetProduct.reorder_level} {targetProduct.unit}</strong>
                </div>
              </div>
            )}

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Movement Type *</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${type === 'IN' ? 'btn-success' : 'btn-secondary'}`}
                    onClick={() => { setType('IN'); setReference('PO-RECEIPT'); }}
                  >
                    <ArrowDownRight size={14} /> Stock IN
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${type === 'OUT' ? 'btn-danger' : 'btn-secondary'}`}
                    onClick={() => { setType('OUT'); setReference('DISPATCH'); }}
                  >
                    <ArrowUpRight size={14} /> Stock OUT
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${type === 'ADJUSTMENT' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => { setType('ADJUSTMENT'); setReference('AUDIT'); }}
                  >
                    <RefreshCw size={14} /> Adjust
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  {type === 'ADJUSTMENT' ? 'New Target Stock Level *' : 'Quantity *'}
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  className="form-control"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Reference Ref #</label>
                <input
                  type="text"
                  className="form-control"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. PO-8821 / DISPATCH"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Audit Notes</label>
                <input
                  type="text"
                  className="form-control"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reason for adjustment/movement..."
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              <Save size={16} /> {loading ? 'Logging...' : 'Confirm Stock Movement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

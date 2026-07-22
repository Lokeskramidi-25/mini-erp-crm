import React, { useState, useEffect } from 'react';
import { SalesChallan } from '../types';
import { apiRequest } from '../services/api';
import { X, CheckCircle, Truck, Printer, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Props {
  challanId: number;
  onClose: () => void;
  onRefresh: () => void;
}

export const ChallanViewModal: React.FC<Props> = ({ challanId, onClose, onRefresh }) => {
  const { hasRole } = useAuth();
  const [data, setData] = useState<{ challan: SalesChallan; items: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadDetails = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ challan: SalesChallan; items: any[] }>(`/challans/${challanId}`);
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Failed to load challan details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [challanId]);

  const handleConfirm = async () => {
    if (!window.confirm('Are you sure you want to CONFIRM this Sales Challan? This action will permanently reduce stock levels in inventory.')) {
      return;
    }
    setActionLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await apiRequest(`/challans/${challanId}/confirm`, 'POST');
      setSuccessMsg(res.message);
      loadDetails();
      onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to confirm sales challan.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: 'DELIVERED' | 'CANCELLED') => {
    if (!window.confirm(`Update status of this challan to ${newStatus}?`)) return;
    setActionLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/challans/${challanId}/status`, 'PATCH', { status: newStatus });
      setSuccessMsg(res.message);
      loadDetails();
      onRefresh();
    } catch (err: any) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading || !data) {
    return (
      <div className="modal-overlay">
        <div className="modal-content" style={{ padding: '2rem', textAlign: 'center' }}>
          Loading Challan details...
        </div>
      </div>
    );
  }

  const { challan, items } = data;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'badge-draft';
      case 'CONFIRMED': return 'badge-confirmed';
      case 'DELIVERED': return 'badge-delivered';
      case 'CANCELLED': return 'badge-cancelled';
      default: return 'badge-draft';
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '850px' }}>
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                {challan.challan_number}
              </h3>
              <span className={`badge ${getStatusBadge(challan.status)}`}>{challan.status}</span>
            </div>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Created on: {new Date(challan.created_at || '').toLocaleString()} by {challan.created_by}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button onClick={handlePrint} className="btn btn-secondary btn-sm" title="Print Invoice">
              <Printer size={16} /> Print
            </button>
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {error && (
            <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertTriangle size={18} /> {error}
            </div>
          )}

          {successMsg && (
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#6ee7b7', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle size={18} /> {successMsg}
            </div>
          )}

          {/* Customer & Challan Info Card */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--border-color)', borderRadius: '0.75rem', padding: '1.25rem', marginBottom: '1.5rem' }}>
            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: 700 }}>Customer Details</span>
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc', marginTop: '0.25rem' }}>{challan.customer_name}</h4>
              {challan.customer_company && <p style={{ fontSize: '0.85rem', color: '#818cf8' }}>{challan.customer_company}</p>}
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.35rem' }}>Email: {challan.customer_email}</p>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Phone: {challan.customer_phone}</p>
              {challan.customer_tax_id && <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Tax ID / GSTIN: {challan.customer_tax_id}</p>}
            </div>

            <div>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: 700 }}>Dispatch Metadata</span>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.35rem' }}>
                <strong>Challan ID:</strong> #{challan.id}
              </p>
              <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                <strong>Status:</strong> {challan.status}
              </p>
              {challan.confirmed_at && (
                <p style={{ fontSize: '0.85rem', color: '#34d399' }}>
                  <strong>Confirmed At:</strong> {new Date(challan.confirmed_at).toLocaleString()}
                </p>
              )}
              {challan.notes && (
                <p style={{ fontSize: '0.85rem', color: '#cbd5e1', marginTop: '0.35rem' }}>
                  <strong>Notes:</strong> {challan.notes}
                </p>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem', color: '#f8fafc' }}>
            Item Snapshots & Line Items
          </h4>
          <div className="table-container" style={{ marginBottom: '1.5rem' }}>
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Product Name (Snapshot)</th>
                  <th>SKU</th>
                  <th>Unit Price</th>
                  <th>Tax %</th>
                  <th>Qty</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td>
                      <strong style={{ color: '#f8fafc' }}>{item.product_name_snapshot}</strong>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#94a3b8' }}>
                      {item.sku_snapshot}
                    </td>
                    <td>${parseFloat(item.unit_price_snapshot).toFixed(2)}</td>
                    <td>{item.tax_rate_snapshot}%</td>
                    <td><strong>{item.quantity} {item.unit_snapshot || 'Pcs'}</strong></td>
                    <td style={{ fontWeight: 700, color: '#38bdf8' }}>
                      ${parseFloat(item.subtotal).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '1rem', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '0.75rem', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Grand Total Amount: </span>
              <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#38bdf8', marginLeft: '0.75rem' }}>
                ${parseFloat(challan.total_amount as any).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <div>
            {challan.status === 'CONFIRMED' && hasRole('Admin', 'Warehouse', 'Accounts') && (
              <button
                onClick={() => handleStatusUpdate('DELIVERED')}
                disabled={actionLoading}
                className="btn btn-success"
              >
                <Truck size={16} /> Mark as Delivered
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Close
            </button>

            {challan.status === 'DRAFT' && hasRole('Admin', 'Sales', 'Warehouse') && (
              <button
                onClick={handleConfirm}
                disabled={actionLoading}
                className="btn btn-primary"
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
              >
                <CheckCircle size={16} /> {actionLoading ? 'Processing...' : 'Confirm Challan & Deduct Stock'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

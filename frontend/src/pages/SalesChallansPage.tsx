import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { Customer, Product, SalesChallan } from '../types';
import { useAuth } from '../context/AuthContext';
import { ChallanModal } from '../components/ChallanModal';
import { ChallanViewModal } from '../components/ChallanViewModal';
import { Search, Plus, Eye, Trash2, FileSpreadsheet, CheckCircle } from 'lucide-react';

interface Props {
  viewChallanId?: number | null;
  clearViewChallanId?: () => void;
}

export const SalesChallansPage: React.FC<Props> = ({ viewChallanId, clearViewChallanId }) => {
  const { hasRole } = useAuth();
  const [challans, setChallans] = useState<SalesChallan[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeChallanId, setActiveChallanId] = useState<number | null>(viewChallanId || null);

  useEffect(() => {
    if (viewChallanId) {
      setActiveChallanId(viewChallanId);
    }
  }, [viewChallanId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      let url = `/challans?search=${encodeURIComponent(search)}`;
      if (statusFilter) url += `&status=${statusFilter}`;

      const res = await apiRequest<{ challans: SalesChallan[] }>(url);
      setChallans(res.challans);

      const custRes = await apiRequest<{ customers: Customer[] }>('/customers');
      const prodRes = await apiRequest<{ products: Product[] }>('/products');
      setCustomers(custRes.customers);
      setProducts(prodRes.products);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchData, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const handleDelete = async (id: number, number: string) => {
    if (!window.confirm(`Are you sure you want to delete Draft Challan '${number}'?`)) return;
    try {
      await apiRequest(`/challans/${id}`, 'DELETE');
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete sales challan.');
    }
  };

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
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Sales Challans & Delivery Dispatches</h1>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Create multi-product sales challans, track status lifecycle, and execute stock reduction</p>
        </div>

        {hasRole('Admin', 'Sales') && (
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            <Plus size={18} /> Create Sales Challan
          </button>
        )}
      </div>

      {/* Filters & Status Tabs */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1rem', display: 'flex', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'relative', width: '380px' }}>
          <Search size={18} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: '40px' }}
            placeholder="Search by Challan # or Customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.4rem' }}>
          {['', 'DRAFT', 'CONFIRMED', 'DELIVERED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(st)}
              style={{ fontSize: '0.75rem' }}
            >
              {st === '' ? 'ALL STATUS' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Challan List Table */}
      <div className="glass-card">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading sales challans...</div>
        ) : challans.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
            No sales challan records found matching filters.
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Challan Number</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Total Amount</th>
                  <th>Created By</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {challans.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#818cf8' }}>
                      {c.challan_number}
                    </td>
                    <td>
                      <strong style={{ color: '#f8fafc' }}>{c.customer_name}</strong>
                      {c.customer_company && (
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{c.customer_company}</div>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadge(c.status)}`}>
                        {c.status}
                      </span>
                    </td>
                    <td style={{ fontWeight: 800, color: '#38bdf8' }}>
                      ${parseFloat(c.total_amount as any).toFixed(2)}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                      {c.created_by}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      {new Date(c.created_at || '').toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => setActiveChallanId(c.id)}
                          className="btn btn-secondary btn-sm"
                          title="View / Print Details"
                        >
                          <Eye size={14} /> View
                        </button>
                        {c.status === 'DRAFT' && hasRole('Admin', 'Sales') && (
                          <button
                            onClick={() => handleDelete(c.id, c.challan_number)}
                            className="btn btn-danger btn-sm"
                            title="Delete Draft"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreateModal && (
        <ChallanModal
          customers={customers}
          products={products}
          onClose={() => setShowCreateModal(false)}
          onSuccess={fetchData}
        />
      )}

      {activeChallanId && (
        <ChallanViewModal
          challanId={activeChallanId}
          onClose={() => {
            setActiveChallanId(null);
            if (clearViewChallanId) clearViewChallanId();
          }}
          onRefresh={fetchData}
        />
      )}
    </div>
  );
};

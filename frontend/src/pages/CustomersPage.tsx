import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { Customer } from '../types';
import { useAuth } from '../context/AuthContext';
import { CustomerModal } from '../components/CustomerModal';
import { Search, Plus, Edit2, Trash2, Building, Mail, Phone, MapPin } from 'lucide-react';

export const CustomersPage: React.FC = () => {
  const { hasRole } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showModal, setShowModal] = useState(false);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ customers: Customer[] }>(`/customers?search=${encodeURIComponent(search)}`);
      setCustomers(res.customers);
    } catch (err: any) {
      setError(err.message || 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchCustomers, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete customer '${name}'?`)) return;
    try {
      await apiRequest(`/customers/${id}`, 'DELETE');
      fetchCustomers();
    } catch (err: any) {
      alert(err.message || 'Failed to delete customer.');
    }
  };

  const handleEdit = (cust: Customer) => {
    setSelectedCustomer(cust);
    setShowModal(true);
  };

  const handleCreate = () => {
    setSelectedCustomer(null);
    setShowModal(true);
  };

  return (
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Customer CRM Directory</h1>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Manage client accounts, contact details, tax identifiers, and status</p>
        </div>

        {hasRole('Admin', 'Sales') && (
          <button onClick={handleCreate} className="btn btn-primary">
            <Plus size={18} /> Add Customer
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1rem' }}>
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={18} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: '40px' }}
            placeholder="Search by customer name, company, email, or phone number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Customer List Table */}
      <div className="glass-card">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading customer directory...</div>
        ) : customers.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
            No customer accounts found matching your search.
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Customer / Company</th>
                  <th>Contact Info</th>
                  <th>Address</th>
                  <th>Tax ID / GSTIN</th>
                  <th>Status</th>
                  {hasRole('Admin', 'Sales') && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong style={{ color: '#f8fafc', fontSize: '0.95rem' }}>{c.name}</strong>
                      {c.company && (
                        <div style={{ fontSize: '0.8rem', color: '#818cf8', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.1rem' }}>
                          <Building size={13} /> {c.company}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Mail size={13} color="#94a3b8" /> {c.email}
                      </div>
                      <div style={{ fontSize: '0.85rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.2rem' }}>
                        <Phone size={13} color="#94a3b8" /> {c.phone}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#94a3b8', maxWidth: '220px' }}>
                      {c.address || '—'}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#818cf8' }}>
                      {c.tax_id || 'N/A'}
                    </td>
                    <td>
                      <span className={`badge ${c.status === 'ACTIVE' ? 'badge-delivered' : 'badge-draft'}`}>
                        {c.status}
                      </span>
                    </td>
                    {hasRole('Admin', 'Sales') && (
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleEdit(c)}
                            className="btn btn-secondary btn-sm"
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                          {hasRole('Admin') && (
                            <button
                              onClick={() => handleDelete(c.id, c.name)}
                              className="btn btn-danger btn-sm"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <CustomerModal
          customer={selectedCustomer}
          onClose={() => { setShowModal(false); setSelectedCustomer(null); }}
          onSuccess={fetchCustomers}
        />
      )}
    </div>
  );
};

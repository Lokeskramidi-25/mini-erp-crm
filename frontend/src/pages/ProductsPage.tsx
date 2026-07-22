import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { ProductModal } from '../components/ProductModal';
import { Search, Plus, Edit2, Trash2, Package, AlertTriangle, DollarSign } from 'lucide-react';

export const ProductsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showModal, setShowModal] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      let url = `/products?search=${encodeURIComponent(search)}`;
      if (categoryFilter) url += `&category=${encodeURIComponent(categoryFilter)}`;
      const res = await apiRequest<{ products: Product[] }>(url);
      setProducts(res.products);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 300);
    return () => clearTimeout(timer);
  }, [search, categoryFilter]);

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete product '${name}'?`)) return;
    try {
      await apiRequest(`/products/${id}`, 'DELETE');
      fetchProducts();
    } catch (err: any) {
      alert(err.message || 'Failed to delete product.');
    }
  };

  const handleEdit = (prod: Product) => {
    setSelectedProduct(prod);
    setShowModal(true);
  };

  const handleCreate = () => {
    setSelectedProduct(null);
    setShowModal(true);
  };

  const categories = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));

  return (
    <div className="page-body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Product Master Catalog</h1>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Manage inventory items, SKUs, pricing structures, and reorder levels</p>
        </div>

        {hasRole('Admin', 'Warehouse') && (
          <button onClick={handleCreate} className="btn btn-primary">
            <Plus size={18} /> Add New Product
          </button>
        )}
      </div>

      {/* Filter & Search Controls */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1rem', display: 'flex', gap: '1rem' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={18} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: '40px' }}
            placeholder="Search products by SKU code or item name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-control"
          style={{ width: '220px' }}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Product Catalog Table */}
      <div className="glass-card">
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>Loading product catalog...</div>
        ) : products.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
            No products found matching filters.
          </div>
        ) : (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>SKU Code</th>
                  <th>Product Details</th>
                  <th>Category</th>
                  <th>Unit Price ($)</th>
                  <th>Tax Rate</th>
                  <th>Stock Balance</th>
                  {hasRole('Admin', 'Warehouse') && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const isLow = p.current_stock <= p.reorder_level;
                  return (
                    <tr key={p.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#818cf8' }}>
                        {p.sku}
                      </td>
                      <td>
                        <strong style={{ color: '#f8fafc', fontSize: '0.95rem' }}>{p.name}</strong>
                        {p.description && (
                          <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.1rem' }}>
                            {p.description.length > 50 ? p.description.slice(0, 50) + '...' : p.description}
                          </div>
                        )}
                      </td>
                      <td>
                        <span style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.06)', padding: '0.2rem 0.5rem', borderRadius: '0.4rem', color: '#cbd5e1' }}>
                          {p.category}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: '#38bdf8' }}>
                        ${parseFloat(p.unit_price as any).toFixed(2)} <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 400 }}>/ {p.unit}</span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                        {p.tax_rate}%
                      </td>
                      <td>
                        <span className={`badge ${isLow ? 'badge-low-stock' : 'badge-confirmed'}`}>
                          {isLow && <AlertTriangle size={12} />} {p.current_stock} {p.unit} (Min: {p.reorder_level})
                        </span>
                      </td>
                      {hasRole('Admin', 'Warehouse') && (
                        <td>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                              onClick={() => handleEdit(p)}
                              className="btn btn-secondary btn-sm"
                              title="Edit Product"
                            >
                              <Edit2 size={14} />
                            </button>
                            {hasRole('Admin') && (
                              <button
                                onClick={() => handleDelete(p.id, p.name)}
                                className="btn btn-danger btn-sm"
                                title="Delete Product"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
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

      {showModal && (
        <ProductModal
          product={selectedProduct}
          onClose={() => { setShowModal(false); setSelectedProduct(null); }}
          onSuccess={fetchProducts}
        />
      )}
    </div>
  );
};

import React from 'react';
import { useAuth } from '../context/AuthContext';
import { User, LogOut, ShieldCheck, Bell } from 'lucide-react';
import { UserRole } from '../types';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();

  const getRoleBadgeClass = (role?: UserRole) => {
    switch (role) {
      case 'Admin': return 'badge-admin';
      case 'Sales': return 'badge-sales';
      case 'Warehouse': return 'badge-warehouse';
      case 'Accounts': return 'badge-accounts';
      default: return 'badge-draft';
    }
  };

  return (
    <header className="navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc' }}>
          Operations & Inventory Hub
        </h2>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: 'rgba(255,255,255,0.05)', padding: '0.4rem 0.8rem', borderRadius: '0.6rem', border: '1px solid rgba(255,255,255,0.08)' }}>
          <User size={18} color="#818cf8" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.name || 'User'}</span>
            <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{user?.email}</span>
          </div>
          <span className={`badge ${getRoleBadgeClass(user?.role)}`} style={{ marginLeft: '0.5rem' }}>
            <ShieldCheck size={12} /> {user?.role}
          </span>
        </div>

        <button onClick={logout} className="btn btn-secondary btn-sm" title="Log out">
          <LogOut size={16} /> Logout
        </button>
      </div>
    </header>
  );
};

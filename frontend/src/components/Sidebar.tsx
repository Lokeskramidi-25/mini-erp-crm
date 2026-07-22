import React from 'react';
import { LayoutDashboard, Users, Package, Boxes, FileSpreadsheet, Box } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'customers', label: 'Customers (CRM)', icon: Users },
    { id: 'products', label: 'Product Catalog', icon: Package },
    { id: 'inventory', label: 'Stock & Movements', icon: Boxes },
    { id: 'challans', label: 'Sales Challans', icon: FileSpreadsheet },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <Box size={26} color="#6366f1" />
        <span>MINI ERP + CRM</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <div
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </div>
          );
        })}
      </nav>
    </aside>
  );
};

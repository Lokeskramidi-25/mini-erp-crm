import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CustomersPage } from './pages/CustomersPage';
import { ProductsPage } from './pages/ProductsPage';
import { InventoryPage } from './pages/InventoryPage';
import { SalesChallansPage } from './pages/SalesChallansPage';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [viewChallanId, setViewChallanId] = useState<number | null>(null);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#818cf8', fontSize: '1.2rem', fontFamily: 'var(--font-sans)' }}>
        Initializing Mini ERP + CRM Portal...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const handleInspectChallan = (id: number) => {
    setViewChallanId(id);
    setActiveTab('challans');
  };

  return (
    <div className="app-container">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <div className="main-content">
        <Navbar />
        <main style={{ flex: 1 }}>
          {activeTab === 'dashboard' && (
            <DashboardPage
              setActiveTab={setActiveTab}
              onViewChallan={handleInspectChallan}
            />
          )}
          {activeTab === 'customers' && <CustomersPage />}
          {activeTab === 'products' && <ProductsPage />}
          {activeTab === 'inventory' && <InventoryPage />}
          {activeTab === 'challans' && (
            <SalesChallansPage
              viewChallanId={viewChallanId}
              clearViewChallanId={() => setViewChallanId(null)}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;

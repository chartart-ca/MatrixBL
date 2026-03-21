// src/App.js
import React, { useState } from 'react';
import './styles/global.css';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { Toaster } from 'react-hot-toast';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import AddCustomer from './pages/AddCustomer';
import CustomerProfile from './pages/CustomerProfile';
import ChangePassword from './pages/ChangePassword';
import {
  LayoutDashboard, Users, UserPlus, KeyRound, LogOut, Scissors
} from 'lucide-react';

function Shell() {
  const { isLoggedIn, logout, loading } = useAuth();
  const [page, setPage] = useState('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--obsidian)' }}>
      <div style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: '24px' }}>Loading…</div>
    </div>
  );

  if (!isLoggedIn) return <LoginPage />;

  const nav = (p) => { setPage(p); setSelectedCustomerId(null); };
  const selectCustomer = (id) => { setSelectedCustomerId(id); setPage('profile'); };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard /> },
    { id: 'customers', label: 'All Clients', icon: <Users /> },
    { id: 'add', label: 'Add New Client', icon: <UserPlus /> },
  ];

  const settingsItems = [
    { id: 'password', label: 'Change Password', icon: <KeyRound /> },
  ];

  const renderPage = () => {
    if (page === 'profile' && selectedCustomerId) {
      return <CustomerProfile customerId={selectedCustomerId} onBack={() => nav('customers')} />;
    }
    switch (page) {
      case 'customers': return <Customers onSelectCustomer={selectCustomer} />;
      case 'add': return <AddCustomer onNavigate={nav} />;
      case 'password': return <ChangePassword />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-crown">♛</span>
          <h1>Matrix Beauty Lounge</h1>
          <span>Staff Portal</span>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Main</div>
          {navItems.map(item => (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? 'active' : ''}`}
              onClick={() => nav(item.id)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}

          <div className="nav-section-label">Settings</div>
          {settingsItems.map(item => (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? 'active' : ''}`}
              onClick={() => nav(item.id)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button onClick={logout}>
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        {renderPage()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1a1a',
            color: '#f0e8d8',
            border: '1px solid rgba(201,168,76,0.3)',
            fontFamily: 'Montserrat, sans-serif',
            fontSize: '13px',
          },
          success: { iconTheme: { primary: '#c9a84c', secondary: '#0a0a0a' } },
        }}
      />
    </AuthProvider>
  );
}

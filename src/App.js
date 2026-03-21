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
import Settings from './pages/Settings';
import BirthdayAlerts from './pages/BirthdayAlerts';
import Campaigns from './pages/Campaigns';
import StaffInsights from './pages/StaffInsights';
import { LayoutDashboard, Users, UserPlus, Settings as SettingsIcon, LogOut, Gift, MessageSquare, TrendingUp } from 'lucide-react';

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

  const nav = p => { setPage(p); setSelectedCustomerId(null); };
  const selectCustomer = id => { setSelectedCustomerId(id); setPage('profile'); };

  const renderPage = () => {
    if (page === 'profile' && selectedCustomerId) {
      return <CustomerProfile customerId={selectedCustomerId} onBack={() => nav('customers')} />;
    }
    switch (page) {
      case 'customers': return <Customers onSelectCustomer={selectCustomer} />;
      case 'add': return <AddCustomer onNavigate={nav} />;
      case 'settings': return <Settings />;
      case 'birthday': return <BirthdayAlerts onSelectCustomer={selectCustomer} />;
      case 'campaigns': return <Campaigns />;
      case 'staff-insights': return <StaffInsights />;
      default: return <Dashboard onNavigate={nav} />;
    }
  };

  const activePage = page === 'profile' ? 'customers' : page;

  const sideNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'customers', label: 'All Clients', icon: <Users size={16} /> },
    { id: 'add', label: 'Add New Client', icon: <UserPlus size={16} /> },
    { id: 'birthday', label: 'Birthday Alerts', icon: <Gift size={16} /> },
    { id: 'campaigns', label: 'Campaigns', icon: <MessageSquare size={16} /> },
    { id: 'staff-insights', label: 'Staff Insights', icon: <TrendingUp size={16} /> },
  ];

  const mobileNavItems = [
    { id: 'dashboard', label: 'Home', icon: <LayoutDashboard size={20} /> },
    { id: 'customers', label: 'Clients', icon: <Users size={20} /> },
    { id: 'add', label: 'Add', icon: <UserPlus size={20} /> },
    { id: 'birthday', label: 'B\'days', icon: <Gift size={20} /> },
    { id: 'campaigns', label: 'Campaigns', icon: <MessageSquare size={20} /> },
    { id: 'staff-insights', label: 'Insights', icon: <TrendingUp size={20} /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon size={20} /> },
  ];

  return (
    <div className="app-shell">
      {/* ── Desktop Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span className="logo-crown">♛</span>
          <h1>Matrix Beauty Lounge</h1>
          <span>Staff Portal</span>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section-label">Main</div>
          {sideNavItems.map(item => (
            <button key={item.id} className={`nav-item ${activePage === item.id ? 'active' : ''}`} onClick={() => nav(item.id)}>
              {item.icon}{item.label}
            </button>
          ))}
          <div className="nav-section-label">Settings</div>
          <button className={`nav-item ${page === 'settings' ? 'active' : ''}`} onClick={() => nav('settings')}>
            <SettingsIcon size={16} />Settings
          </button>
        </nav>
        <div className="sidebar-footer">
          <button onClick={logout}><LogOut size={14} />Sign Out</button>
        </div>
      </aside>

      {/* ── Mobile Top Bar ── */}
      <div className="mobile-topbar">
        <div className="mobile-topbar-logo">
          <span>♛</span> Matrix Beauty Lounge
        </div>
        <button onClick={logout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: 'var(--font-body)' }}>
          <LogOut size={14} /> Out
        </button>
      </div>

      {/* ── Main Content ── */}
      <main className="main-content">{renderPage()}</main>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="mobile-nav">
        {mobileNavItems.map(item => (
          <button key={item.id} className={`mobile-nav-item ${activePage === item.id ? 'active' : ''}`} onClick={() => nav(item.id)}>
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
      <Toaster position="top-right" toastOptions={{
        style: { background: '#1a1a1a', color: '#f0e8d8', border: '1px solid rgba(201,168,76,0.3)', fontFamily: 'Montserrat, sans-serif', fontSize: '13px' },
        success: { iconTheme: { primary: '#c9a84c', secondary: '#0a0a0a' } },
      }} />
    </AuthProvider>
  );
}

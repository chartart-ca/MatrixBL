// src/App.js
import React, { useState } from 'react';
import './styles/global.css';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { SubscriptionProvider, useSubscription } from './lib/SubscriptionContext';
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
import Appointments from './pages/Appointments';
import SubscriptionWall from './pages/SubscriptionWall';
import SubscriptionPage from './pages/SubscriptionPage';
import {
  LayoutDashboard, Users, UserPlus, Settings as SettingsIcon,
  LogOut, Gift, MessageSquare, TrendingUp, CreditCard, AlertTriangle, CalendarDays
} from 'lucide-react';

function Shell() {
  const { isLoggedIn, logout, loading: authLoading } = useAuth();
  const { subStatus, loading: subLoading } = useSubscription();
  const [page, setPage] = useState('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  if (authLoading || (isLoggedIn && subLoading)) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--obsidian)' }}>
      <div style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: '24px' }}>Loading…</div>
    </div>
  );

  if (!isLoggedIn) return <LoginPage />;

  // Block access if subscription inactive — but allow subscription page
  if (subStatus && !subStatus.active && page !== 'subscription') {
    return <SubscriptionWall subStatus={subStatus} />;
  }

  const nav = p => { setPage(p); setSelectedCustomerId(null); };
  const selectCustomer = id => { setSelectedCustomerId(id); setPage('profile'); };
  const activePage = page === 'profile' ? 'customers' : page;

  const renderPage = () => {
    if (page === 'profile' && selectedCustomerId)
      return <CustomerProfile customerId={selectedCustomerId} onBack={() => nav('customers')} />;
    switch (page) {
      case 'customers': return <Customers onSelectCustomer={selectCustomer} />;
      case 'add': return <AddCustomer onNavigate={nav} />;
      case 'settings': return <Settings />;
      case 'birthday': return <BirthdayAlerts onSelectCustomer={selectCustomer} />;
      case 'campaigns': return <Campaigns />;
      case 'staff-insights': return <StaffInsights />;
      case 'appointments': return <Appointments />;
      case 'subscription': return <SubscriptionPage />;
      default: return <Dashboard onNavigate={nav} />;
    }
  };

  const sideNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'customers', label: 'All Clients', icon: <Users size={16} /> },
    { id: 'add', label: 'Add New Client', icon: <UserPlus size={16} /> },
    { id: 'birthday', label: 'Birthday Alerts', icon: <Gift size={16} /> },
    { id: 'campaigns', label: 'Campaigns', icon: <MessageSquare size={16} /> },
    { id: 'appointments', label: 'Appointments', icon: <CalendarDays size={16} /> },
    { id: 'staff-insights', label: 'Staff Insights', icon: <TrendingUp size={16} /> },
  ];

  const mobileNavItems = [
    { id: 'dashboard', label: 'Home', icon: <LayoutDashboard size={20} /> },
    { id: 'customers', label: 'Clients', icon: <Users size={20} /> },
    { id: 'add', label: 'Add', icon: <UserPlus size={20} /> },
    { id: 'birthday', label: "B'days", icon: <Gift size={20} /> },
    { id: 'campaigns', label: 'Campaign', icon: <MessageSquare size={20} /> },
    { id: 'appointments', label: 'Calendar', icon: <CalendarDays size={20} /> },
    { id: 'staff-insights', label: 'Insights', icon: <TrendingUp size={20} /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon size={20} /> },
  ];

  // Expiry warning banner (shown when ≤5 days left)
  const showWarning = subStatus?.warningMode || subStatus?.status === 'trial' && subStatus?.daysLeft <= 5;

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
          <button className={`nav-item ${page === 'subscription' ? 'active' : ''}`} onClick={() => nav('subscription')}
            style={{ color: showWarning ? '#f39c12' : undefined }}>
            <CreditCard size={16} />
            Subscription
            {showWarning && <span style={{ marginLeft: 'auto', width: 7, height: 7, borderRadius: '50%', background: '#f39c12', flexShrink: 0 }} />}
          </button>
        </nav>
        <div className="sidebar-footer">
          <button onClick={logout}><LogOut size={14} />Sign Out</button>
        </div>
      </aside>

      {/* ── Mobile Top Bar ── */}
      <div className="mobile-topbar">
        <div className="mobile-topbar-logo"><span>♛</span> Matrix Beauty Lounge</div>
        <button onClick={logout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: 'var(--font-body)' }}>
          <LogOut size={14} /> Out
        </button>
      </div>

      {/* ── Expiry Warning Banner ── */}
      {showWarning && page !== 'subscription' && (
        <div style={{ background: 'rgba(243,156,18,0.1)', borderBottom: '1px solid rgba(243,156,18,0.25)', padding: '10px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={14} style={{ color: '#f39c12' }} />
            <p style={{ color: '#f39c12', fontSize: '12px' }}>
              {subStatus?.status === 'trial'
                ? `Free trial ends in ${subStatus.daysLeft} days.`
                : `Subscription expiring in ${subStatus.daysLeft} days.`}
              {' '}Renew before the 10th to avoid interruption.
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => nav('subscription')} style={{ color: '#f39c12', borderColor: 'rgba(243,156,18,0.4)', flexShrink: 0 }}>
            Renew Now →
          </button>
        </div>
      )}

      {/* ── Main Content ── */}
      <main className="main-content">{renderPage()}</main>

      {/* ── Mobile Bottom Nav ── */}
      <nav className="mobile-nav">
        {mobileNavItems.map(item => (
          <button key={item.id} className={`mobile-nav-item ${activePage === item.id ? 'active' : ''}`} onClick={() => nav(item.id)}>
            {item.icon}<span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SubscriptionProvider>
        <Shell />
        <Toaster position="top-right" toastOptions={{
          style: { background: '#1a1a1a', color: '#f0e8d8', border: '1px solid rgba(201,168,76,0.3)', fontFamily: 'Montserrat, sans-serif', fontSize: '13px' },
          success: { iconTheme: { primary: '#c9a84c', secondary: '#0a0a0a' } },
        }} />
      </SubscriptionProvider>
    </AuthProvider>
  );
}

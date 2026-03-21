// src/pages/Dashboard.js
import React, { useEffect, useState } from 'react';
import { Users, CreditCard, Calendar, Star, Gift, Bell, TrendingUp, AlertCircle } from 'lucide-react';
import { getAllCustomers, getAllTransactions } from '../lib/db';
import { checkBirthdayEligibility, currentMonthName } from '../lib/birthday';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function getDaysUntilBirthday(dobMonth) {
  const now = new Date();
  const monthIdx = MONTHS.indexOf(dobMonth);
  if (monthIdx === -1) return 999;
  const thisYear = now.getFullYear();
  let bday = new Date(thisYear, monthIdx, 1);
  if (bday < now) bday = new Date(thisYear + 1, monthIdx, 1);
  return Math.ceil((bday - now) / (1000 * 60 * 60 * 24));
}

export default function Dashboard({ onNavigate }) {
  const [stats, setStats] = useState({ customers: 0, revenue: 0, visits: 0, points: 0 });
  const [recentTxns, setRecentTxns] = useState([]);
  const [bdayThisMonth, setBdayThisMonth] = useState([]);
  const [bdaySoon, setBdaySoon] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [customers, txns] = await Promise.all([getAllCustomers(), getAllTransactions()]);
        const totalRevenue = txns.reduce((s, t) => s + (t.amountAfterDiscount || 0), 0);
        const totalPoints = customers.reduce((s, c) => s + (c.loyaltyPoints || 0), 0);
        setStats({ customers: customers.length, revenue: totalRevenue, visits: txns.length, points: totalPoints });
        setRecentTxns(txns.slice(0, 6));
        const thisMonth = currentMonthName();
        const eligible = customers.filter(c => c.dobMonth === thisMonth && checkBirthdayEligibility(c).eligible);
        setBdayThisMonth(eligible);
        const soon = customers.filter(c => {
          const days = getDaysUntilBirthday(c.dobMonth);
          return days > 0 && days <= 15 && c.dobMonth !== thisMonth;
        });
        setBdaySoon(soon);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  const fmt = n => new Intl.NumberFormat('en-IN').format(Math.round(n || 0));
  const fmtDate = ts => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <p>Overview</p>
        <h2>Dashboard</h2>
      </div>
      <div className="page-body">

        {/* ── Alert Banners ── */}
        {!loading && bdayThisMonth.length > 0 && (
          <div style={{ background: 'rgba(39,174,96,0.07)', border: '1px solid rgba(39,174,96,0.25)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <Gift size={18} style={{ color: '#2ecc71', flexShrink: 0 }} />
              <div>
                <p style={{ color: '#2ecc71', fontSize: '13px', fontWeight: 500 }}>
                  🎂 {bdayThisMonth.length} client{bdayThisMonth.length > 1 ? 's' : ''} eligible for birthday discount this month!
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>
                  {bdayThisMonth.slice(0, 3).map(c => `${c.firstName} ${c.lastName}`).join(', ')}{bdayThisMonth.length > 3 ? ` +${bdayThisMonth.length - 3} more` : ''}
                </p>
              </div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('birthday')}>View Birthday Alerts →</button>
          </div>
        )}

        {!loading && bdaySoon.length > 0 && (
          <div style={{ background: 'rgba(243,156,18,0.06)', border: '1px solid rgba(243,156,18,0.2)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Bell size={16} style={{ color: '#f39c12', flexShrink: 0 }} />
            <p style={{ color: '#f39c12', fontSize: '12px' }}>
              <strong>{bdaySoon.length} client{bdaySoon.length > 1 ? 's have' : ' has'}</strong> a birthday coming in the next 15 days —&nbsp;
              {bdaySoon.slice(0, 3).map(c => `${c.firstName} (${c.dobMonth})`).join(', ')}
            </p>
          </div>
        )}

        {/* ── Stats ── */}
        <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px,1fr))' }}>
          <div className="stat-card"><div className="stat-icon"><Users /></div><div className="stat-value">{loading ? '—' : fmt(stats.customers)}</div><div className="stat-label">Total Clients</div></div>
          <div className="stat-card"><div className="stat-icon"><CreditCard /></div><div className="stat-value">₹{loading ? '—' : fmt(stats.revenue)}</div><div className="stat-label">Total Revenue</div></div>
          <div className="stat-card"><div className="stat-icon"><Calendar /></div><div className="stat-value">{loading ? '—' : fmt(stats.visits)}</div><div className="stat-label">Total Visits</div></div>
          <div className="stat-card"><div className="stat-icon"><Star /></div><div className="stat-value">{loading ? '—' : fmt(stats.points)}</div><div className="stat-label">Points Issued</div></div>
        </div>

        {/* ── Recent Transactions ── */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display" style={{ fontSize: '22px', fontWeight: 400 }}>Recent Transactions</h3>
            <span className="badge badge-gold">Latest 6</span>
          </div>
          {loading ? <p className="text-muted text-sm">Loading...</p>
            : recentTxns.length === 0 ? (
              <div className="empty-state"><TrendingUp /><p>No transactions yet.</p></div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date</th><th>Customer</th><th>Services</th><th>Amount</th><th>Payment</th><th>Points</th></tr></thead>
                  <tbody>
                    {recentTxns.map(t => (
                      <tr key={t.id}>
                        <td>{fmtDate(t.createdAt)}</td>
                        <td style={{ color: 'var(--text-primary)' }}>{t.customerName || '—'}</td>
                        <td>{(t.services || []).join(', ') || '—'}</td>
                        <td style={{ color: 'var(--gold)' }}>₹{fmt(t.amountAfterDiscount)}</td>
                        <td><span className="badge badge-blue">{t.paymentMethod}</span></td>
                        <td><span className="badge badge-green">+{t.pointsEarned}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

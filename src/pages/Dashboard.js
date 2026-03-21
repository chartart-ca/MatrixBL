// src/pages/Dashboard.js
import React, { useEffect, useState } from 'react';
import { Users, CreditCard, TrendingUp, Star, Calendar } from 'lucide-react';
import { getAllCustomers, getAllTransactions } from '../lib/db';

export default function Dashboard() {
  const [stats, setStats] = useState({ customers: 0, revenue: 0, visits: 0, points: 0 });
  const [recentTxns, setRecentTxns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [customers, txns] = await Promise.all([getAllCustomers(), getAllTransactions()]);
        const totalRevenue = txns.reduce((s, t) => s + (t.amountAfterDiscount || 0), 0);
        const totalPoints = customers.reduce((s, c) => s + (c.loyaltyPoints || 0), 0);
        setStats({ customers: customers.length, revenue: totalRevenue, visits: txns.length, points: totalPoints });
        setRecentTxns(txns.slice(0, 8));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const fmt = (n) => new Intl.NumberFormat('en-IN').format(Math.round(n));
  const fmtDate = (ts) => {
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
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-icon"><Users /></div>
            <div className="stat-value">{loading ? '—' : fmt(stats.customers)}</div>
            <div className="stat-label">Total Clients</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon"><CreditCard /></div>
            <div className="stat-value">₹{loading ? '—' : fmt(stats.revenue)}</div>
            <div className="stat-label">Total Revenue</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon"><Calendar /></div>
            <div className="stat-value">{loading ? '—' : fmt(stats.visits)}</div>
            <div className="stat-label">Total Visits</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon"><Star /></div>
            <div className="stat-value">{loading ? '—' : fmt(stats.points)}</div>
            <div className="stat-label">Points Issued</div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display" style={{ fontSize: '22px', fontWeight: 400 }}>Recent Transactions</h3>
            <span className="badge badge-gold">Latest 8</span>
          </div>
          {loading ? (
            <p className="text-muted text-sm">Loading...</p>
          ) : recentTxns.length === 0 ? (
            <div className="empty-state">
              <TrendingUp />
              <p>No transactions yet. Add a client's first visit to get started.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Customer</th>
                    <th>Services</th>
                    <th>Amount</th>
                    <th>Payment</th>
                    <th>Points</th>
                  </tr>
                </thead>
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

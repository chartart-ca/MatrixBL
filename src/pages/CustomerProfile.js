// src/pages/CustomerProfile.js
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Phone, MessageCircle, Star, Calendar, Plus, Mail } from 'lucide-react';
import { getCustomer, getCustomerTransactions } from '../lib/db';
import AddTransactionModal from '../components/AddTransactionModal';

export default function CustomerProfile({ customerId, onBack }) {
  const [customer, setCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTxnModal, setShowTxnModal] = useState(false);

  const load = async () => {
    const [cust, txns] = await Promise.all([
      getCustomer(customerId),
      getCustomerTransactions(customerId)
    ]);
    setCustomer(cust);
    setTransactions(txns);
    setLoading(false);
  };

  useEffect(() => { load(); }, [customerId]);

  const fmt = (n) => new Intl.NumberFormat('en-IN').format(Math.round(n || 0));
  const fmtDate = (ts) => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const fmtTime = (ts) => {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return (
    <div className="page-body" style={{ paddingTop: 40 }}>
      <p className="text-muted">Loading profile...</p>
    </div>
  );
  if (!customer) return (
    <div className="page-body" style={{ paddingTop: 40 }}>
      <p className="text-muted">Client not found.</p>
    </div>
  );

  const initials = `${customer.firstName?.[0] || ''}${customer.lastName?.[0] || ''}`;

  return (
    <div className="fade-in">
      <div className="page-header">
        <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: '16px' }}>
          <ArrowLeft size={14} /> Back to Clients
        </button>
        <p>Client Profile</p>
        <h2>{customer.firstName} {customer.lastName}</h2>
      </div>

      <div className="page-body">
        {/* Profile Header Card */}
        <div className="profile-header">
          <div className="profile-avatar">{initials}</div>
          <div className="profile-info">
            <h3>{customer.firstName} {customer.lastName}</h3>
            <div className="meta">
              <span><Phone size={13} /> {customer.mobile}</span>
              {customer.whatsapp && customer.whatsapp !== customer.mobile &&
                <span><MessageCircle size={13} /> {customer.whatsapp}</span>}
              {customer.email && <span><Mail size={13} /> {customer.email}</span>}
              {customer.gender && <span>{customer.gender}</span>}
              {customer.dobMonth && <span><Calendar size={13} /> Birthday: {customer.dobMonth} {customer.dobDay}</span>}
              {customer.anniversaryMonth && <span>💍 Anniversary: {customer.anniversaryMonth} {customer.anniversaryDay}</span>}
            </div>
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {customer.hairType && <span className="badge badge-blue">Hair: {customer.hairType}</span>}
              {customer.skinType && <span className="badge badge-blue">Skin: {customer.skinType}</span>}
              {customer.referredBy && <span className="badge badge-gold">Ref: {customer.referredBy}</span>}
            </div>
          </div>
          <div className="profile-stats">
            <div className="profile-stat">
              <span className="val">{customer.visitCount || 0}</span>
              <span className="lbl">Visits</span>
            </div>
            <div className="profile-stat">
              <span className="val">₹{fmt(customer.totalSpent)}</span>
              <span className="lbl">Total Spent</span>
            </div>
            <div className="profile-stat">
              <span className="val" style={{ color: '#2ecc71' }}>{fmt(customer.loyaltyPoints)}</span>
              <span className="lbl">Loyalty Pts</span>
            </div>
          </div>
        </div>

        {customer.notes && (
          <div className="card mb-6" style={{ borderColor: 'rgba(201,168,76,0.2)' }}>
            <p style={{ fontSize: '11px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '8px' }}>Staff Notes</p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{customer.notes}</p>
          </div>
        )}

        {/* Transactions */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display" style={{ fontSize: '22px', fontWeight: 400 }}>Visit History</h3>
            <button className="btn btn-gold btn-sm" onClick={() => setShowTxnModal(true)}>
              <Plus size={14} /> Add Visit
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="empty-state">
              <Star />
              <p>No visits recorded yet. Add the first visit above.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Services</th>
                    <th>Stylist</th>
                    <th>Gross</th>
                    <th>Discount</th>
                    <th>Paid</th>
                    <th>Payment</th>
                    <th>Points</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map(t => (
                    <tr key={t.id}>
                      <td>
                        <div style={{ color: 'var(--text-primary)' }}>{fmtDate(t.createdAt)}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{fmtTime(t.createdAt)}</div>
                      </td>
                      <td style={{ maxWidth: '200px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                          {(t.services || []).map(s => (
                            <span key={s} className="badge badge-blue" style={{ fontSize: '10px', padding: '2px 8px' }}>{s}</span>
                          ))}
                        </div>
                      </td>
                      <td>{t.stylist || '—'}</td>
                      <td>₹{fmt(t.grossAmount)}</td>
                      <td style={{ color: '#e74c3c' }}>{t.discount > 0 ? `-₹${fmt(t.discount)}` : '—'}</td>
                      <td style={{ color: 'var(--gold)', fontWeight: 500 }}>₹{fmt(t.amountAfterDiscount)}</td>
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

      {showTxnModal && (
        <AddTransactionModal
          customer={customer}
          onClose={() => setShowTxnModal(false)}
          onSuccess={() => { setShowTxnModal(false); load(); }}
        />
      )}
    </div>
  );
}

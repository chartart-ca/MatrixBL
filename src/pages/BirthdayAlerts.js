// src/pages/BirthdayAlerts.js
import React, { useEffect, useState } from 'react';
import { Gift, MessageCircle, CheckCircle, Shield, Clock, Check } from 'lucide-react';
import { getAllCustomers } from '../lib/db';
import {
  filterBirthdayCustomers, checkBirthdayEligibility,
  generateBirthdayMessage, currentMonthName, currentYear,
} from '../lib/birthday';
import { openWhatsApp } from '../lib/whatsapp';
import toast from 'react-hot-toast';

export default function BirthdayAlerts({ onSelectCustomer }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sentSet, setSentSet] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem('bday_sent_' + currentYear()) || '[]')); }
    catch { return new Set(); }
  });

  useEffect(() => {
    getAllCustomers().then(all => {
      setCustomers(filterBirthdayCustomers(all));
      setLoading(false);
    });
  }, []);

  const markSent = id => {
    const next = new Set(sentSet);
    next.add(id);
    setSentSet(next);
    localStorage.setItem('bday_sent_' + currentYear(), JSON.stringify([...next]));
  };

  const sendWhatsApp = customer => {
    const msg = generateBirthdayMessage(customer);
    openWhatsApp(customer.whatsapp || customer.mobile, msg);
    markSent(customer.id);
    toast.success(`Birthday wish sent to ${customer.firstName}!`);
  };

  const copyMessage = customer => {
    navigator.clipboard.writeText(generateBirthdayMessage(customer));
    markSent(customer.id);
    toast.success('Message copied!');
  };

  const statusInfo = eligibility => {
    if (eligibility.eligible) return { color: '#2ecc71', bg: 'rgba(39,174,96,0.1)', border: 'rgba(39,174,96,0.3)', label: 'Eligible — discount auto-applies at billing', icon: <CheckCircle size={13} /> };
    if (eligibility.alreadyRedeemed) return { color: '#3498db', bg: 'rgba(52,152,219,0.1)', border: 'rgba(52,152,219,0.3)', label: 'Redeemed this year', icon: <CheckCircle size={13} /> };
    if (eligibility.fraudFlag) return { color: '#e74c3c', bg: 'rgba(231,76,60,0.1)', border: 'rgba(231,76,60,0.3)', label: 'Blocked — see reason below', icon: <Shield size={13} /> };
    return { color: '#f39c12', bg: 'rgba(243,156,18,0.1)', border: 'rgba(243,156,18,0.3)', label: 'Pending — eligibility not met yet', icon: <Clock size={13} /> };
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <p>Loyalty</p>
        <h2>Birthday Alerts — {currentMonthName()}</h2>
      </div>
      <div className="page-body">

        {/* How it works banner */}
        <div style={{ background: 'rgba(201,168,76,0.05)', border: '1px solid rgba(201,168,76,0.18)', borderRadius: 'var(--radius-lg)', padding: '14px 18px', marginBottom: '20px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
          <Gift size={17} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ color: 'var(--gold)', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>How Birthday Discounts Work</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', lineHeight: 1.7 }}>
              No coupon codes needed. When an eligible customer visits during their birthday month, the <strong style={{ color: 'var(--text-secondary)' }}>20% discount is automatically applied</strong> when staff opens their billing form — no action needed from the customer. Send them a WhatsApp wish from here to let them know!
            </p>
            <div style={{ display: 'flex', gap: '16px', marginTop: '8px', flexWrap: 'wrap', fontSize: '11px' }}>
              <span style={{ color: '#2ecc71' }}>● Eligible — auto-applies at billing</span>
              <span style={{ color: '#f39c12' }}>● Pending — 60-day rule</span>
              <span style={{ color: '#3498db' }}>● Already used this year</span>
              <span style={{ color: '#e74c3c' }}>● Blocked — fraud prevention</span>
            </div>
          </div>
        </div>

        {loading ? (
          <p className="text-muted text-sm">Loading...</p>
        ) : customers.length === 0 ? (
          <div className="empty-state"><Gift /><p>No customers have birthdays in {currentMonthName()}.</p></div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {customers.map(customer => {
              const eligibility = checkBirthdayEligibility(customer);
              const status = statusInfo(eligibility);
              const alreadySent = sentSet.has(customer.id);

              return (
                <div key={customer.id} className="card" style={{ position: 'relative', overflow: 'hidden' }}>
                  {eligibility.eligible && (
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg,transparent,#2ecc71,transparent)' }} />
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    {/* Avatar */}
                    <div style={{
                      width: 46, height: 46, borderRadius: '50%', flexShrink: 0,
                      background: eligibility.eligible ? 'linear-gradient(135deg,#1a6640,#2ecc71)' : 'linear-gradient(135deg,var(--gold-dark),var(--gold))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--font-display)', fontSize: '18px', color: '#0a0a0a',
                    }}>
                      {customer.firstName?.[0]}{customer.lastName?.[0]}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: '160px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--text-primary)', cursor: 'pointer' }}
                          onClick={() => onSelectCustomer(customer.id)}>
                          {customer.firstName} {customer.lastName}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: 500, color: status.color, background: status.bg, border: `1px solid ${status.border}` }}>
                          {status.icon} {eligibility.eligible ? 'Eligible' : eligibility.alreadyRedeemed ? 'Redeemed' : eligibility.fraudFlag ? 'Blocked' : 'Pending'}
                        </span>
                        {alreadySent && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10px', color: 'var(--text-muted)' }}>
                            <Check size={11} /> Wish sent
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <span>🎂 {customer.dobMonth} {customer.dobDay}</span>
                        <span>📞 {customer.mobile}</span>
                        {customer.visitCount > 0 && <span>🪑 {customer.visitCount} visits</span>}
                      </div>
                      {/* Status reason for non-eligible */}
                      {!eligibility.eligible && eligibility.reason && (
                        <div style={{ marginTop: '7px', padding: '7px 10px', background: eligibility.fraudFlag ? 'rgba(231,76,60,0.07)' : eligibility.alreadyRedeemed ? 'rgba(52,152,219,0.07)' : 'rgba(243,156,18,0.07)', border: `1px solid ${eligibility.fraudFlag ? 'rgba(231,76,60,0.15)' : eligibility.alreadyRedeemed ? 'rgba(52,152,219,0.15)' : 'rgba(243,156,18,0.15)'}`, borderRadius: 'var(--radius)', fontSize: '11px', color: eligibility.fraudFlag ? '#e74c3c' : eligibility.alreadyRedeemed ? '#3498db' : '#f39c12' }}>
                          {eligibility.reason}
                        </div>
                      )}
                      {/* Eligible — explain auto-apply */}
                      {eligibility.eligible && (
                        <div style={{ marginTop: '6px', fontSize: '11px', color: '#2ecc71', display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <CheckCircle size={11} /> Discount will auto-apply when staff opens billing for this customer
                        </div>
                      )}
                    </div>

                    {/* Actions — WhatsApp wish only, no coupon */}
                    {(eligibility.eligible || !eligibility.fraudFlag) && (
                      <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => copyMessage(customer)}>Copy Msg</button>
                        <button className="btn btn-gold btn-sm" onClick={() => sendWhatsApp(customer)} style={{ gap: '6px' }}>
                          <MessageCircle size={13} /> Send Wish
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

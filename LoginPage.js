// src/pages/BirthdayAlerts.js
import React, { useEffect, useState } from 'react';
import { Gift, MessageCircle, CheckCircle, AlertTriangle, Clock, Shield } from 'lucide-react';
import { getAllCustomers } from '../lib/db';
import {
  filterBirthdayCustomers,
  checkBirthdayEligibility,
  generateBirthdayMessage,
  generateCouponCode,
  currentMonthName,
  currentYear,
} from '../lib/birthday';
import toast from 'react-hot-toast';

export default function BirthdayAlerts({ onSelectCustomer }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sentSet, setSentSet] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem('bday_sent') || '[]')); }
    catch { return new Set(); }
  });

  useEffect(() => {
    getAllCustomers().then(all => {
      setCustomers(filterBirthdayCustomers(all));
      setLoading(false);
    });
  }, []);

  const markSent = (id) => {
    const next = new Set(sentSet);
    next.add(id);
    setSentSet(next);
    localStorage.setItem('bday_sent', JSON.stringify([...next]));
  };

  const openWhatsApp = (customer, coupon) => {
    const msg = generateBirthdayMessage(customer, coupon);
    const number = customer.whatsapp || customer.mobile;
    const cleaned = number.replace(/\D/g, '');
    const indiaNumber = cleaned.startsWith('91') ? cleaned : `91${cleaned}`;
    const url = `https://wa.me/${indiaNumber}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
    markSent(customer.id);
    toast.success(`WhatsApp opened for ${customer.firstName}!`);
  };

  const copyMessage = (customer, coupon) => {
    const msg = generateBirthdayMessage(customer, coupon);
    navigator.clipboard.writeText(msg);
    markSent(customer.id);
    toast.success('Message copied to clipboard!');
  };

  const getStatusInfo = (eligibility) => {
    if (eligibility.eligible) return { icon: <CheckCircle size={14} />, color: '#2ecc71', bg: 'rgba(39,174,96,0.1)', border: 'rgba(39,174,96,0.3)', label: 'Eligible' };
    if (eligibility.alreadyRedeemed) return { icon: <CheckCircle size={14} />, color: '#3498db', bg: 'rgba(52,152,219,0.1)', border: 'rgba(52,152,219,0.3)', label: 'Redeemed' };
    if (eligibility.fraudFlag) return { icon: <Shield size={14} />, color: '#e74c3c', bg: 'rgba(231,76,60,0.1)', border: 'rgba(231,76,60,0.3)', label: 'Blocked' };
    return { icon: <Clock size={14} />, color: '#f39c12', bg: 'rgba(243,156,18,0.1)', border: 'rgba(243,156,18,0.3)', label: 'Pending' };
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <p>Loyalty</p>
        <h2>Birthday Alerts — {currentMonthName()}</h2>
      </div>
      <div className="page-body">

        {/* Info Banner */}
        <div style={{
          background: 'rgba(201,168,76,0.06)',
          border: '1px solid rgba(201,168,76,0.2)',
          borderRadius: 'var(--radius-lg)',
          padding: '16px 20px',
          marginBottom: '24px',
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-start',
        }}>
          <Gift size={18} style={{ color: 'var(--gold)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ color: 'var(--gold)', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>
              Birthday Discount Program — {currentMonthName()} {currentYear()}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', lineHeight: 1.6 }}>
              Customers below have birthdays this month. Eligible customers can receive a <strong style={{ color: 'var(--text-secondary)' }}>20% discount</strong> on all services via their unique coupon code. Send them a WhatsApp message directly from here.
            </p>
            <div style={{ display: 'flex', gap: '20px', marginTop: '10px', flexWrap: 'wrap' }}>
              {[
                { icon: <CheckCircle size={12} />, color: '#2ecc71', label: 'Eligible — can redeem now' },
                { icon: <Clock size={12} />, color: '#f39c12', label: 'Pending — 60-day rule not met' },
                { icon: <CheckCircle size={12} />, color: '#3498db', label: 'Redeemed this year' },
                { icon: <Shield size={12} />, color: '#e74c3c', label: 'Blocked — fraud prevention' },
              ].map(s => (
                <span key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: s.color }}>
                  {s.icon} {s.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <p className="text-muted text-sm">Loading...</p>
        ) : customers.length === 0 ? (
          <div className="empty-state">
            <Gift />
            <p>No customers have birthdays in {currentMonthName()}.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {customers.map(customer => {
              const eligibility = checkBirthdayEligibility(customer);
              const status = getStatusInfo(eligibility);
              const coupon = eligibility.coupon || generateCouponCode(customer.id, currentYear());
              const alreadySent = sentSet.has(customer.id);

              return (
                <div key={customer.id} className="card" style={{ position: 'relative', overflow: 'hidden' }}>
                  {eligibility.eligible && (
                    <div style={{
                      position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
                      background: 'linear-gradient(90deg, transparent, #2ecc71, transparent)'
                    }} />
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>

                    {/* Avatar */}
                    <div style={{
                      width: 48, height: 48, borderRadius: '50%',
                      background: eligibility.eligible
                        ? 'linear-gradient(135deg, #1a6640, #2ecc71)'
                        : 'linear-gradient(135deg, var(--gold-dark), var(--gold))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'var(--font-display)', fontSize: '18px', color: '#0a0a0a',
                      flexShrink: 0,
                    }}>
                      {customer.firstName?.[0]}{customer.lastName?.[0]}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: '160px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{
                          fontFamily: 'var(--font-display)', fontSize: '18px',
                          color: 'var(--text-primary)', cursor: 'pointer'
                        }} onClick={() => onSelectCustomer(customer.id)}>
                          {customer.firstName} {customer.lastName}
                        </span>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: '4px',
                          padding: '2px 8px', borderRadius: '10px', fontSize: '10px',
                          fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase',
                          color: status.color, background: status.bg, border: `1px solid ${status.border}`
                        }}>
                          {status.icon} {status.label}
                        </span>
                        {alreadySent && (
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: '4px',
                            padding: '2px 8px', borderRadius: '10px', fontSize: '10px',
                            color: 'var(--text-muted)', background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.08)'
                          }}>
                            ✓ Message sent
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <span>🎂 {customer.dobMonth} {customer.dobDay}</span>
                        <span>📞 {customer.mobile}</span>
                        {customer.visitCount > 0 && <span>🪑 {customer.visitCount} visits</span>}
                      </div>

                      {/* Reason / restriction message */}
                      {!eligibility.eligible && eligibility.reason && (
                        <div style={{
                          marginTop: '8px', padding: '8px 12px',
                          background: eligibility.fraudFlag ? 'rgba(231,76,60,0.08)' : 'rgba(243,156,18,0.08)',
                          border: `1px solid ${eligibility.fraudFlag ? 'rgba(231,76,60,0.2)' : 'rgba(243,156,18,0.2)'}`,
                          borderRadius: 'var(--radius)', fontSize: '11px',
                          color: eligibility.fraudFlag ? '#e74c3c' : '#f39c12',
                          display: 'flex', gap: '6px', alignItems: 'flex-start'
                        }}>
                          {eligibility.fraudFlag ? <Shield size={12} style={{ flexShrink: 0, marginTop: 1 }} /> : <AlertTriangle size={12} style={{ flexShrink: 0, marginTop: 1 }} />}
                          {eligibility.reason}
                        </div>
                      )}
                    </div>

                    {/* Coupon + Actions */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end', flexShrink: 0 }}>
                      {(eligibility.eligible || eligibility.alreadyRedeemed) && (
                        <div style={{
                          background: 'var(--obsidian-3)',
                          border: '1px dashed rgba(201,168,76,0.4)',
                          borderRadius: 'var(--radius)',
                          padding: '6px 14px',
                          textAlign: 'center',
                        }}>
                          <div style={{ fontSize: '9px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '2px' }}>
                            Coupon Code
                          </div>
                          <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: 'var(--gold)', letterSpacing: '0.08em' }}>
                            {coupon}
                          </div>
                          {eligibility.alreadyRedeemed && (
                            <div style={{ fontSize: '9px', color: '#3498db', marginTop: '2px' }}>Already redeemed</div>
                          )}
                        </div>
                      )}

                      {eligibility.eligible && (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => copyMessage(customer, coupon)}
                            title="Copy message"
                          >
                            Copy Msg
                          </button>
                          <button
                            className="btn btn-gold btn-sm"
                            onClick={() => openWhatsApp(customer, coupon)}
                            style={{ gap: '6px' }}
                          >
                            <MessageCircle size={13} />
                            WhatsApp
                          </button>
                        </div>
                      )}
                    </div>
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

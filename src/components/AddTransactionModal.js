// src/components/AddTransactionModal.js
import React, { useState, useEffect } from 'react';
import { X, Plus, Gift, Shield, Clock, MessageCircle } from 'lucide-react';
import { addTransaction, getServicePrices, getStaff } from '../lib/db';
import { checkBirthdayEligibility, markBirthdayDiscountRedeemed } from '../lib/birthday';
import { generateReceipt, openWhatsApp } from '../lib/whatsapp';
import toast from 'react-hot-toast';

export default function AddTransactionModal({ customer, onClose, onSuccess }) {
  const [servicePrices, setServicePrices] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [form, setForm] = useState({
    paymentMethod: '', stylist: '', notes: '', discount: '0',
    applyBirthdayDiscount: false,
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(null);
  const [bdayEligibility, setBdayEligibility] = useState(null);
  const [staffList, setStaffList] = useState([]);

  useEffect(() => {
    getServicePrices().then(setServicePrices);
    getStaff().then(s => setStaffList(s));
    const e = checkBirthdayEligibility(customer);
    setBdayEligibility(e);
    // Auto-tick birthday discount if eligible
    if (e.eligible) {
      setForm(f => ({ ...f, applyBirthdayDiscount: true }));
    }
  }, [customer]);

  const set = k => e => setForm(p => ({
    ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value
  }));

  const toggleService = svc => {
    setSelectedServices(prev => {
      const exists = prev.find(s => s.name === svc.name);
      if (exists) return prev.filter(s => s.name !== svc.name);
      // Auto-select price based on customer gender
      const service = servicePrices.find(s => s.name === svc);

let price = 0;
if (service) {
  if (customer.gender === 'male') {
    price = service.priceM ?? service.priceF ?? 0;
  } else if (customer.gender === 'female') {
    price = service.priceF ?? service.priceM ?? 0;
  } else {
    price = service.priceF ?? service.priceM ?? 0;
  }
}
      return [...prev, { name: svc.name, price, qty: 1 }];
    });
  };

  const updateQty = (name, qty) => {
    if (qty < 1) return;
    setSelectedServices(prev => prev.map(s => s.name === name ? { ...s, qty } : s));
  };

  const updatePrice = (name, price) => {
    setSelectedServices(prev => prev.map(s => s.name === name ? { ...s, price: parseFloat(price) || 0 } : s));
  };

  const subtotal = selectedServices.reduce((s, svc) => s + (svc.price * (svc.qty || 1)), 0);
  const manualDiscount = parseFloat(form.discount) || 0;
  const bdayDiscountAmt = form.applyBirthdayDiscount
    ? Math.floor((subtotal - manualDiscount) * 0.20) : 0;
  const totalDiscount = manualDiscount + bdayDiscountAmt;
  const afterDiscount = Math.max(0, subtotal - totalDiscount);
  const pointsPreview = Math.floor(afterDiscount * 0.02);

  const handleSubmit = async () => {
    if (selectedServices.length === 0) { toast.error('Select at least one service'); return; }
    if (!form.paymentMethod) { toast.error('Select payment method'); return; }
    if (!form.stylist.trim()) { toast.error('Enter stylist name'); return; }
    setLoading(true);
    try {
      const txnData = {
        services: selectedServices.map(s => s.name),
        serviceItems: selectedServices,
        grossAmount: subtotal,
        discount: manualDiscount,
        birthdayDiscount: bdayDiscountAmt,
        totalDiscount,
        amountAfterDiscount: afterDiscount,
        paymentMethod: form.paymentMethod,
        stylist: form.stylist.trim(),
        notes: form.notes.trim(),
        customerName: `${customer.firstName} ${customer.lastName}`,
        customerMobile: customer.mobile,
        birthdayCouponApplied: form.applyBirthdayDiscount,
      };
      const result = await addTransaction(customer.id, txnData);
      if (form.applyBirthdayDiscount && bdayEligibility?.eligible) {
        await markBirthdayDiscountRedeemed(customer.id);
      }
      setSaved({
        ...txnData,
        id: result.id,
        pointsEarned: result.pointsEarned,
        createdAt: { toDate: () => new Date() }
      });
      toast.success(`Bill saved! +${result.pointsEarned} loyalty points earned.${form.applyBirthdayDiscount ? ' 🎂 Birthday discount applied!' : ''}`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to save transaction');
    } finally { setLoading(false); }
  };

  const sendReceipt = () => {
    const updatedCustomer = {
      ...customer,
      loyaltyPoints: (customer.loyaltyPoints || 0) + (saved?.pointsEarned || 0)
    };
    openWhatsApp(customer.whatsapp || customer.mobile, generateReceipt(updatedCustomer, saved));
    toast.success('Receipt opened in WhatsApp!');
  };

  // ── Receipt screen ────────────────────────────────────────────────────────
  if (saved) {
    return (
      <div className="modal-overlay">
        <div className="modal">
          <div className="modal-header">
            <div className="flex items-center justify-between">
              <h3>Bill Saved ✓</h3>
              <button onClick={() => onSuccess()} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>
          </div>
          <div className="modal-body">
            <div style={{ background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--radius)', padding: '20px', marginBottom: '16px' }}>
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--gold)' }}>♛ Matrix Beauty Lounge</div>
                <div style={{ fontSize: '10px', letterSpacing: '0.2em', color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: '2px' }}>Official Receipt</div>
              </div>
              <div style={{ borderTop: '1px dashed rgba(201,168,76,0.2)', borderBottom: '1px dashed rgba(201,168,76,0.2)', padding: '12px 0', marginBottom: '12px' }}>
                {saved.serviceItems?.map(s => (
                  <div key={s.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{s.name}{s.qty > 1 ? ` ×${s.qty}` : ''}</span>
                    <span style={{ color: 'var(--text-primary)' }}>₹{(s.price * (s.qty || 1)).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: '12px' }}>
                {saved.birthdayDiscount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2ecc71', marginBottom: '4px' }}>
                    <span>🎂 Birthday Discount (20%)</span>
                    <span>-₹{saved.birthdayDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {saved.discount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#e74c3c', marginBottom: '4px' }}>
                    <span>Discount</span><span>-₹{saved.discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--gold)', fontSize: '16px', fontFamily: 'var(--font-display)', marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(201,168,76,0.15)' }}>
                  <span>Total Paid</span><span>₹{saved.amountAfterDiscount.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '11px', marginTop: '6px' }}>
                  <span>Payment: {saved.paymentMethod} · {saved.stylist}</span>
                  <span style={{ color: '#2ecc71' }}>+{saved.pointsEarned} pts</span>
                </div>
              </div>
            </div>
            <button className="btn btn-gold w-full" onClick={sendReceipt} style={{ gap: '8px' }}>
              <MessageCircle size={15} /> Send Receipt on WhatsApp
            </button>
            <p style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
              Opens WhatsApp with receipt pre-filled for {customer.firstName}'s number
            </p>
          </div>
          <div className="modal-footer">
            <button className="btn btn-ghost btn-sm" onClick={() => onSuccess()}>Done</button>
          </div>
        </div>
      </div>
    );
  }

  // ── Billing form ──────────────────────────────────────────────────────────
  const isBday = bdayEligibility?.isBirthdayMonth;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div className="flex items-center justify-between">
            <h3>New Bill — {customer.firstName} {customer.lastName}</h3>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={20} /></button>
          </div>
        </div>
        <div className="modal-body">

          {/* ── Auto Birthday Discount Banner ── */}
          {isBday && bdayEligibility.eligible && (
            <div style={{ background: 'rgba(39,174,96,0.08)', border: '1px solid rgba(39,174,96,0.3)', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <Gift size={16} style={{ color: '#2ecc71', flexShrink: 0 }} />
                  <div>
                    <p style={{ color: '#2ecc71', fontSize: '13px', fontWeight: 500 }}>🎂 Birthday Month — 20% Discount Auto-Applied!</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>Automatically applied for {customer.firstName}. Untick below to remove.</p>
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', flexShrink: 0 }}>
                  <input type="checkbox" checked={form.applyBirthdayDiscount} onChange={set('applyBirthdayDiscount')}
                    style={{ width: 16, height: 16, accentColor: '#2ecc71', cursor: 'pointer' }} />
                  <span style={{ fontSize: '12px', color: '#2ecc71', fontWeight: 500 }}>Apply 20%</span>
                </label>
              </div>
            </div>
          )}

          {/* Already redeemed / fraud / pending notices */}
          {isBday && !bdayEligibility.eligible && bdayEligibility.reason && (
            <div style={{
              background: bdayEligibility.fraudFlag ? 'rgba(231,76,60,0.07)' : bdayEligibility.alreadyRedeemed ? 'rgba(52,152,219,0.07)' : 'rgba(243,156,18,0.07)',
              border: `1px solid ${bdayEligibility.fraudFlag ? 'rgba(231,76,60,0.2)' : bdayEligibility.alreadyRedeemed ? 'rgba(52,152,219,0.2)' : 'rgba(243,156,18,0.2)'}`,
              borderRadius: 'var(--radius)', padding: '10px 12px', marginBottom: '14px',
              display: 'flex', gap: '8px', alignItems: 'flex-start'
            }}>
              {bdayEligibility.fraudFlag ? <Shield size={13} style={{ color: '#e74c3c', flexShrink: 0, marginTop: 1 }} /> : <Clock size={13} style={{ color: bdayEligibility.alreadyRedeemed ? '#3498db' : '#f39c12', flexShrink: 0, marginTop: 1 }} />}
              <p style={{ color: bdayEligibility.fraudFlag ? '#e74c3c' : bdayEligibility.alreadyRedeemed ? '#3498db' : '#f39c12', fontSize: '12px' }}>
                {bdayEligibility.reason}
              </p>
            </div>
          )}

          {/* Services checklist */}
          <div className="form-group mb-4">
            <label style={{ marginBottom: '8px', display: 'block' }}>Services & Pricing <span className="required">*</span></label>
            <div className="bill-service-list">
              {servicePrices.map(svc => {
                const sel = selectedServices.find(s => s.name === svc.name);
                return (
                  <div key={svc.name} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', borderBottom: '1px solid rgba(255,255,255,0.03)', background: sel ? 'rgba(201,168,76,0.05)' : 'transparent' }}>
                    <input type="checkbox" checked={!!sel} onChange={() => toggleService(svc)}
                      style={{ accentColor: 'var(--gold)', width: 14, height: 14, cursor: 'pointer', flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: '13px', color: sel ? 'var(--text-primary)' : 'var(--text-muted)', cursor: 'pointer' }}
                      onClick={() => toggleService(svc)}>{svc.name}</span>
                    {sel ? (
                      <>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Qty</span>
                        <input type="number" min="1" value={sel.qty} onChange={e => updateQty(svc.name, parseInt(e.target.value))}
                          style={{ width: '44px', padding: '3px 6px', background: 'var(--obsidian-4)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: '3px', color: 'var(--text-primary)', fontSize: '12px', textAlign: 'center' }} />
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>₹</span>
                        <input type="number" min="0" value={sel.price} onChange={e => updatePrice(svc.name, e.target.value)}
                          style={{ width: '70px', padding: '3px 6px', background: 'var(--obsidian-4)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: '3px', color: 'var(--gold)', fontSize: '12px', textAlign: 'right' }} />
                      </>
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {getServicePrice(svc, customer.gender) > 0 ? `₹${getServicePrice(svc, customer.gender).toLocaleString('en-IN')}` : '—'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live bill summary */}
          {selectedServices.length > 0 && (
            <div style={{ background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--radius)', padding: '12px 16px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: bdayDiscountAmt > 0 ? '10px' : 0 }}>
                <div>
                  <div style={{ fontSize: '9px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Subtotal</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--text-secondary)' }}>₹{subtotal.toLocaleString('en-IN')}</div>
                </div>
                {totalDiscount > 0 && (
                  <div>
                    <div style={{ fontSize: '9px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Discount</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: '#e74c3c' }}>-₹{totalDiscount.toLocaleString('en-IN')}</div>
                  </div>
                )}
                <div>
                  <div style={{ fontSize: '9px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Total Payable</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: 'var(--gold)' }}>₹{afterDiscount.toLocaleString('en-IN')}</div>
                </div>
                <div>
                  <div style={{ fontSize: '9px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Loyalty Points</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#2ecc71' }}>+{pointsPreview}</div>
                </div>
              </div>
              {bdayDiscountAmt > 0 && (
                <div style={{ fontSize: '11px', color: '#2ecc71', display: 'flex', gap: '5px', alignItems: 'center', borderTop: '1px solid rgba(39,174,96,0.15)', paddingTop: '8px' }}>
                  <Gift size={12} /> Birthday 20% = -₹{bdayDiscountAmt.toLocaleString('en-IN')} auto-applied
                </div>
              )}
            </div>
          )}

          {/* Payment & details */}
          <div className="form-grid">
            <div className="form-group">
              <label>Manual Discount (₹)</label>
              <input type="number" placeholder="0" value={form.discount} onChange={set('discount')} min="0" />
            </div>
            <div className="form-group">
              <label>Payment Method <span className="required">*</span></label>
              <select value={form.paymentMethod} onChange={set('paymentMethod')}>
                <option value="">Select method</option>
                <option>Cash</option><option>Card</option><option>UPI</option><option>Wallet</option>
              </select>
            </div>
            <div className="form-group">
              <label>Stylist / Staff <span className="required">*</span></label>
              <select value={form.stylist} onChange={set('stylist')}>
                <option value="">Select staff member</option>
                {staffList.map(s => (
                  <option key={s.id} value={s.name}>{s.name}{s.role ? ` — ${s.role}` : ''}</option>
                ))}
                <option value="__other__">Other / Not Listed</option>
              </select>
              {form.stylist === '__other__' && (
                <input type="text" placeholder="Enter name" style={{ marginTop: '8px' }}
                  onChange={e => setForm(p => ({ ...p, stylist: e.target.value === '__other__' ? '' : e.target.value }))} />
              )}
            </div>
            <div className="form-group">
              <label>Notes</label>
              <input type="text" placeholder="Any remarks..." value={form.notes} onChange={set('notes')} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-gold btn-sm" onClick={handleSubmit} disabled={loading}>
            <Plus size={14} />{loading ? 'Saving...' : 'Generate Bill'}
          </button>
        </div>
      </div>
    </div>
  );
}

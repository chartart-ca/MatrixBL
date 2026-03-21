// src/pages/CustomerProfile.js
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Phone, MessageCircle, Star, Calendar, Plus, Mail, Edit2, X, Check, AlertTriangle } from 'lucide-react';
import { getCustomer, getCustomerTransactions, updateCustomer } from '../lib/db';
import { updateCustomerDOB } from '../lib/birthday';
import AddTransactionModal from '../components/AddTransactionModal';
import toast from 'react-hot-toast';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export default function CustomerProfile({ customerId, onBack }) {
  const [customer, setCustomer] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTxnModal, setShowTxnModal] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [dobChanged, setDobChanged] = useState(false);

  const load = async () => {
    setLoading(true);
    const [cust, txns] = await Promise.all([
      getCustomer(customerId),
      getCustomerTransactions(customerId)
    ]);
    setCustomer(cust);
    setTransactions(txns);
    setLoading(false);
  };

  useEffect(() => { load(); }, [customerId]);

  const startEdit = () => {
    setEditForm({
      firstName: customer.firstName || '',
      lastName: customer.lastName || '',
      mobile: customer.mobile || '',
      whatsapp: customer.whatsapp || '',
      email: customer.email || '',
      gender: customer.gender || '',
      dobMonth: customer.dobMonth || '',
      dobDay: customer.dobDay || '',
      anniversaryMonth: customer.anniversaryMonth || '',
      anniversaryDay: customer.anniversaryDay || '',
      hairType: customer.hairType || '',
      skinType: customer.skinType || '',
      referredBy: customer.referredBy || '',
      notes: customer.notes || '',
    });
    setDobChanged(false);
    setEditing(true);
  };

  const setField = (k, v) => {
    if (k === 'dobMonth' || k === 'dobDay') {
      const origMonth = customer.dobMonth;
      const origDay = customer.dobDay;
      setDobChanged(
        (k === 'dobMonth' && v !== origMonth) ||
        (k === 'dobDay' && v !== origDay) ||
        (k === 'dobMonth' && editForm.dobDay !== origDay) ||
        (k === 'dobDay' && editForm.dobMonth !== origMonth)
      );
    }
    setEditForm(p => ({ ...p, [k]: v }));
  };

  const handleSave = async () => {
    if (!editForm.firstName.trim() || !editForm.lastName.trim()) {
      toast.error('First and last name are required'); return;
    }
    if (!editForm.mobile.trim()) { toast.error('Mobile number is required'); return; }
    setSaving(true);
    try {
      const dobActuallyChanged =
        editForm.dobMonth !== customer.dobMonth || editForm.dobDay !== customer.dobDay;

      // If DOB changed, use the special function that tracks timestamp
      if (dobActuallyChanged) {
        await updateCustomerDOB(customerId, editForm.dobMonth, editForm.dobDay);
      }

      await updateCustomer(customerId, {
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        mobile: editForm.mobile.trim(),
        whatsapp: editForm.whatsapp.trim(),
        email: editForm.email.trim(),
        gender: editForm.gender,
        anniversaryMonth: editForm.anniversaryMonth,
        anniversaryDay: editForm.anniversaryDay,
        hairType: editForm.hairType,
        skinType: editForm.skinType,
        referredBy: editForm.referredBy.trim(),
        notes: editForm.notes.trim(),
        ...(dobActuallyChanged ? {} : { dobMonth: editForm.dobMonth, dobDay: editForm.dobDay }),
      });

      toast.success('Customer updated successfully!');
      setEditing(false);
      await load();
    } catch (e) {
      console.error(e);
      toast.error('Failed to update. Please try again.');
    } finally { setSaving(false); }
  };

  const fmt = n => new Intl.NumberFormat('en-IN').format(Math.round(n || 0));
  const fmtDate = ts => {
    if (!ts) return '—';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const fmtTime = ts => {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div className="page-body" style={{ paddingTop: 40 }}><p className="text-muted">Loading profile...</p></div>;
  if (!customer) return <div className="page-body" style={{ paddingTop: 40 }}><p className="text-muted">Client not found.</p></div>;

  const initials = `${customer.firstName?.[0] || ''}${customer.lastName?.[0] || ''}`;

  return (
    <div className="fade-in">
      <div className="page-header">
        <button className="btn btn-ghost btn-sm" onClick={onBack} style={{ marginBottom: '16px' }}>
          <ArrowLeft size={14} /> Back to Clients
        </button>
        <p>Client Profile</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <h2>{customer.firstName} {customer.lastName}</h2>
          {!editing && (
            <button className="btn btn-ghost btn-sm" onClick={startEdit} style={{ gap: '6px' }}>
              <Edit2 size={13} /> Edit Profile
            </button>
          )}
        </div>
      </div>

      <div className="page-body">

        {/* ── EDIT FORM ── */}
        {editing && (
          <div className="card mb-6" style={{ borderColor: 'rgba(201,168,76,0.3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 className="font-display" style={{ fontSize: '20px', fontWeight: 400, color: 'var(--gold)' }}>Edit Customer Details</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}><X size={14} /> Cancel</button>
            </div>

            {/* Personal */}
            <p style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '12px' }}>Personal Information</p>
            <div className="form-grid" style={{ marginBottom: '20px' }}>
              <div className="form-group"><label>First Name <span className="required">*</span></label><input value={editForm.firstName} onChange={e => setField('firstName', e.target.value)} /></div>
              <div className="form-group"><label>Last Name <span className="required">*</span></label><input value={editForm.lastName} onChange={e => setField('lastName', e.target.value)} /></div>
              <div className="form-group"><label>Gender</label>
                <select value={editForm.gender} onChange={e => setField('gender', e.target.value)}>
                  <option value="">Select</option><option>Female</option><option>Male</option><option>Non-binary</option><option>Prefer not to say</option>
                </select>
              </div>
              <div className="form-group"><label>Email</label><input type="email" value={editForm.email} onChange={e => setField('email', e.target.value)} /></div>
            </div>

            {/* Contact */}
            <p style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '12px' }}>Contact Details</p>
            <div className="form-grid" style={{ marginBottom: '20px' }}>
              <div className="form-group"><label>Mobile <span className="required">*</span></label><input value={editForm.mobile} onChange={e => setField('mobile', e.target.value)} maxLength={10} /></div>
              <div className="form-group"><label>WhatsApp</label><input value={editForm.whatsapp} onChange={e => setField('whatsapp', e.target.value)} maxLength={10} /></div>
            </div>

            {/* Dates */}
            <p style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '12px' }}>Important Dates</p>
            <div className="form-grid" style={{ marginBottom: '8px' }}>
              <div className="form-group"><label>DOB Month</label>
                <select value={editForm.dobMonth} onChange={e => setField('dobMonth', e.target.value)}>
                  <option value="">Select month</option>{MONTHS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group"><label>DOB Day</label>
                <select value={editForm.dobDay} onChange={e => setField('dobDay', e.target.value)}>
                  <option value="">Select day</option>{DAYS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Anniversary Month</label>
                <select value={editForm.anniversaryMonth} onChange={e => setField('anniversaryMonth', e.target.value)}>
                  <option value="">Optional</option>{MONTHS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group"><label>Anniversary Day</label>
                <select value={editForm.anniversaryDay} onChange={e => setField('anniversaryDay', e.target.value)}>
                  <option value="">Optional</option>{DAYS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
            </div>

            {/* DOB fraud warning */}
            {(editForm.dobMonth !== customer.dobMonth || editForm.dobDay !== customer.dobDay) && (
              <div style={{ background: 'rgba(243,156,18,0.08)', border: '1px solid rgba(243,156,18,0.25)', borderRadius: 'var(--radius)', padding: '10px 14px', marginBottom: '16px', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <AlertTriangle size={14} style={{ color: '#f39c12', flexShrink: 0, marginTop: 1 }} />
                <p style={{ color: '#f39c12', fontSize: '12px', lineHeight: 1.6 }}>
                  <strong>Birthday date changed.</strong> A 60-day waiting period will apply before birthday discount becomes available again. Any previously redeemed discount this year remains unaffected.
                </p>
              </div>
            )}

            {/* Preferences */}
            <p style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '12px' }}>Preferences</p>
            <div className="form-grid three" style={{ marginBottom: '16px' }}>
              <div className="form-group"><label>Hair Type</label>
                <select value={editForm.hairType} onChange={e => setField('hairType', e.target.value)}>
                  <option value="">Select</option><option>Straight</option><option>Wavy</option><option>Curly</option><option>Coily</option><option>Fine</option><option>Thick</option><option>Damaged / Treated</option>
                </select>
              </div>
              <div className="form-group"><label>Skin Type</label>
                <select value={editForm.skinType} onChange={e => setField('skinType', e.target.value)}>
                  <option value="">Select</option><option>Normal</option><option>Oily</option><option>Dry</option><option>Combination</option><option>Sensitive</option>
                </select>
              </div>
              <div className="form-group"><label>Referred By</label><input value={editForm.referredBy} onChange={e => setField('referredBy', e.target.value)} /></div>
              <div className="form-group form-full"><label>Staff Notes</label>
                <textarea value={editForm.notes} onChange={e => setField('notes', e.target.value)} style={{ minHeight: '70px' }} />
              </div>
            </div>

            <div className="flex gap-3">
              <button className="btn btn-gold" onClick={handleSave} disabled={saving}>
                <Check size={14} />{saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        )}

        {/* ── PROFILE HEADER (view mode) ── */}
        {!editing && (
          <>
            <div className="profile-header">
              <div className="profile-avatar">{initials}</div>
              <div className="profile-info">
                <h3>{customer.firstName} {customer.lastName}</h3>
                <div className="meta">
                  <span><Phone size={13} /> {customer.mobile}</span>
                  {customer.whatsapp && customer.whatsapp !== customer.mobile && <span><MessageCircle size={13} /> {customer.whatsapp}</span>}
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
                <div className="profile-stat"><span className="val">{customer.visitCount || 0}</span><span className="lbl">Visits</span></div>
                <div className="profile-stat"><span className="val">₹{fmt(customer.totalSpent)}</span><span className="lbl">Total Spent</span></div>
                <div className="profile-stat"><span className="val" style={{ color: '#2ecc71' }}>{fmt(customer.loyaltyPoints)}</span><span className="lbl">Loyalty Pts</span></div>
              </div>
            </div>

            {customer.notes && (
              <div className="card mb-6" style={{ borderColor: 'rgba(201,168,76,0.2)' }}>
                <p style={{ fontSize: '11px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '8px' }}>Staff Notes</p>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{customer.notes}</p>
              </div>
            )}
          </>
        )}

        {/* ── VISIT HISTORY ── */}
        {!editing && (
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display" style={{ fontSize: '22px', fontWeight: 400 }}>Visit History</h3>
              <button className="btn btn-gold btn-sm" onClick={() => setShowTxnModal(true)}>
                <Plus size={14} /> Add Visit
              </button>
            </div>
            {transactions.length === 0 ? (
              <div className="empty-state"><Star /><p>No visits recorded yet.</p></div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date & Time</th><th>Services</th><th>Stylist</th><th>Gross</th><th>Discount</th><th>Paid</th><th>Payment</th><th>Points</th></tr></thead>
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
                        <td style={{ color: '#e74c3c' }}>
                          {(t.totalDiscount || t.discount || 0) > 0 ? `-₹${fmt(t.totalDiscount || t.discount)}${t.birthdayCouponApplied ? ' 🎂' : ''}` : '—'}
                        </td>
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
        )}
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

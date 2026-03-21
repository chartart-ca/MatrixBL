// src/pages/AddCustomer.js
import React, { useState } from 'react';
import { UserPlus, Check } from 'lucide-react';
import { addCustomer } from '../lib/db';
import toast from 'react-hot-toast';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const ANN_MONTHS = MONTHS;
const ANN_DAYS = DAYS;

export default function AddCustomer({ onNavigate }) {
  const [form, setForm] = useState({
    firstName: '', lastName: '', mobile: '',
    whatsapp: '', sameAsContact: false,
    gender: '', dobMonth: '', dobDay: '',
    email: '', anniversaryMonth: '', anniversaryDay: '',
    hairType: '', skinType: '', referredBy: '', notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSameAs = (e) => {
    const checked = e.target.checked;
    set('sameAsContact', checked);
    if (checked) set('whatsapp', form.mobile);
  };

  const handleMobile = (v) => {
    set('mobile', v);
    if (form.sameAsContact) set('whatsapp', v);
  };

  const validate = () => {
    if (!form.firstName.trim()) return 'First name is required';
    if (!form.lastName.trim()) return 'Last name is required';
    if (!form.mobile.trim() || form.mobile.length < 10) return 'Valid mobile number is required';
    if (!form.whatsapp.trim()) return 'WhatsApp number is required';
    if (!form.gender) return 'Please select gender';
    if (!form.dobMonth || !form.dobDay) return 'Date of birth is required';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) { toast.error(err); return; }
    setLoading(true);
    try {
      const id = await addCustomer({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        mobile: form.mobile.trim(),
        whatsapp: form.whatsapp.trim(),
        gender: form.gender,
        dobMonth: form.dobMonth,
        dobDay: form.dobDay,
        email: form.email.trim(),
        anniversaryMonth: form.anniversaryMonth,
        anniversaryDay: form.anniversaryDay,
        hairType: form.hairType,
        skinType: form.skinType,
        referredBy: form.referredBy.trim(),
        notes: form.notes.trim(),
      });
      setSuccess(id);
      toast.success('Client added successfully!');
    } catch (err) {
      toast.error('Failed to add client. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setForm({
      firstName: '', lastName: '', mobile: '', whatsapp: '',
      sameAsContact: false, gender: '', dobMonth: '', dobDay: '',
      email: '', anniversaryMonth: '', anniversaryDay: '',
      hairType: '', skinType: '', referredBy: '', notes: ''
    });
    setSuccess(null);
  };

  if (success) {
    return (
      <div className="fade-in">
        <div className="page-header">
          <p>Clients</p>
          <h2>New Client Added</h2>
        </div>
        <div className="page-body">
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'rgba(39,160,106,0.15)',
              border: '1px solid rgba(39,160,106,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 24px', color: '#2ecc71'
            }}>
              <Check size={28} />
            </div>
            <h3 className="font-display" style={{ fontSize: '28px', fontWeight: 400, marginBottom: '8px' }}>
              Client Registered!
            </h3>
            <p className="text-muted" style={{ marginBottom: '32px' }}>
              {form.firstName} {form.lastName} has been added to the system.
            </p>
            <div className="flex gap-3" style={{ justifyContent: 'center' }}>
              <button className="btn btn-gold" onClick={() => onNavigate('customers')}>
                View All Clients
              </button>
              <button className="btn btn-ghost" onClick={reset}>
                Add Another Client
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <p>Clients</p>
        <h2>Add New Client</h2>
      </div>
      <div className="page-body">
        <form onSubmit={handleSubmit}>
          {/* Personal Info */}
          <div className="card mb-6">
            <h3 className="font-display" style={{ fontSize: '20px', fontWeight: 400, marginBottom: '24px', color: 'var(--gold)' }}>
              Personal Information
            </h3>
            <div className="form-grid">
              <div className="form-group">
                <label>First Name <span className="required">*</span></label>
                <input type="text" placeholder="e.g. Priya" value={form.firstName}
                  onChange={e => set('firstName', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Last Name <span className="required">*</span></label>
                <input type="text" placeholder="e.g. Sharma" value={form.lastName}
                  onChange={e => set('lastName', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Gender <span className="required">*</span></label>
                <select value={form.gender} onChange={e => set('gender', e.target.value)}>
                  <option value="">Select gender</option>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Non-binary</option>
                  <option>Prefer not to say</option>
                </select>
              </div>
              <div className="form-group">
                <label>Email Address</label>
                <input type="email" placeholder="e.g. priya@email.com" value={form.email}
                  onChange={e => set('email', e.target.value)} />
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="card mb-6">
            <h3 className="font-display" style={{ fontSize: '20px', fontWeight: 400, marginBottom: '24px', color: 'var(--gold)' }}>
              Contact Details
            </h3>
            <div className="form-grid">
              <div className="form-group">
                <label>Mobile Number <span className="required">*</span></label>
                <input type="tel" placeholder="10-digit mobile" value={form.mobile}
                  onChange={e => handleMobile(e.target.value)} maxLength={10} />
              </div>
              <div className="form-group">
                <label>WhatsApp Number <span className="required">*</span></label>
                <input type="tel" placeholder="WhatsApp number" value={form.whatsapp}
                  onChange={e => set('whatsapp', e.target.value)}
                  disabled={form.sameAsContact} maxLength={10} />
                <label className="checkbox-row">
                  <input type="checkbox" checked={form.sameAsContact} onChange={handleSameAs} />
                  <span>Same as mobile number</span>
                </label>
              </div>
            </div>
          </div>

          {/* Important Dates */}
          <div className="card mb-6">
            <h3 className="font-display" style={{ fontSize: '20px', fontWeight: 400, marginBottom: '24px', color: 'var(--gold)' }}>
              Important Dates
            </h3>
            <div className="form-grid">
              <div className="form-group">
                <label>Date of Birth — Month <span className="required">*</span></label>
                <select value={form.dobMonth} onChange={e => set('dobMonth', e.target.value)}>
                  <option value="">Select month</option>
                  {MONTHS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Date of Birth — Day <span className="required">*</span></label>
                <select value={form.dobDay} onChange={e => set('dobDay', e.target.value)}>
                  <option value="">Select day</option>
                  {DAYS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Anniversary — Month</label>
                <select value={form.anniversaryMonth} onChange={e => set('anniversaryMonth', e.target.value)}>
                  <option value="">Select month (optional)</option>
                  {ANN_MONTHS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Anniversary — Day</label>
                <select value={form.anniversaryDay} onChange={e => set('anniversaryDay', e.target.value)}>
                  <option value="">Select day (optional)</option>
                  {ANN_DAYS.map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Preferences & Notes */}
          <div className="card mb-6">
            <h3 className="font-display" style={{ fontSize: '20px', fontWeight: 400, marginBottom: '24px', color: 'var(--gold)' }}>
              Preferences & Notes
            </h3>
            <div className="form-grid three">
              <div className="form-group">
                <label>Hair Type</label>
                <select value={form.hairType} onChange={e => set('hairType', e.target.value)}>
                  <option value="">Select type</option>
                  <option>Straight</option>
                  <option>Wavy</option>
                  <option>Curly</option>
                  <option>Coily</option>
                  <option>Fine</option>
                  <option>Thick</option>
                  <option>Damaged / Treated</option>
                </select>
              </div>
              <div className="form-group">
                <label>Skin Type</label>
                <select value={form.skinType} onChange={e => set('skinType', e.target.value)}>
                  <option value="">Select type</option>
                  <option>Normal</option>
                  <option>Oily</option>
                  <option>Dry</option>
                  <option>Combination</option>
                  <option>Sensitive</option>
                </select>
              </div>
              <div className="form-group">
                <label>Referred By</label>
                <input type="text" placeholder="Friend name / social media" value={form.referredBy}
                  onChange={e => set('referredBy', e.target.value)} />
              </div>
              <div className="form-group form-full">
                <label>Internal Notes</label>
                <textarea placeholder="Allergies, preferences, special notes..." value={form.notes}
                  onChange={e => set('notes', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button type="submit" className="btn btn-gold" disabled={loading}>
              <UserPlus size={15} />
              {loading ? 'Saving...' : 'Register Client'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={reset}>Reset Form</button>
          </div>
        </form>
      </div>
    </div>
  );
}

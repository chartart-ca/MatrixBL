// src/pages/ChangePassword.js
import React, { useState } from 'react';
import { Lock, Eye, EyeOff, Check } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';

export default function ChangePassword() {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const toggleShow = (k) => setShow(p => ({ ...p, [k]: !p[k] }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.next.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    if (form.next !== form.confirm) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    const result = await changePassword(form.current, form.next);
    setLoading(false);
    if (result.success) { setDone(true); toast.success('Password updated!'); }
    else toast.error(result.error);
  };

  const PwInput = ({ field, placeholder }) => (
    <div style={{ position: 'relative' }}>
      <Lock size={14} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
      <input
        type={show[field] ? 'text' : 'password'}
        placeholder={placeholder}
        value={form[field]}
        onChange={e => set(field, e.target.value)}
        style={{ paddingLeft: 40, paddingRight: 40 }}
        required
      />
      <button type="button" onClick={() => toggleShow(field)} style={{
        position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
        background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
        display: 'flex', alignItems: 'center'
      }}>
        {show[field] ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
    </div>
  );

  return (
    <div className="fade-in">
      <div className="page-header">
        <p>Settings</p>
        <h2>Change Password</h2>
      </div>
      <div className="page-body">
        <div className="card" style={{ maxWidth: 480 }}>
          {done ? (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{
                width: 56, height: 56, borderRadius: '50%',
                background: 'rgba(39,160,106,0.15)',
                border: '1px solid rgba(39,160,106,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 20px', color: '#2ecc71'
              }}>
                <Check size={24} />
              </div>
              <h3 className="font-display" style={{ fontSize: '24px', fontWeight: 400, marginBottom: 8 }}>Password Updated</h3>
              <p className="text-muted text-sm">Your new password is now active.</p>
              <button className="btn btn-gold" style={{ marginTop: 24 }} onClick={() => { setForm({ current: '', next: '', confirm: '' }); setDone(false); }}>
                Change Again
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group mb-4">
                <label>Current Password</label>
                <PwInput field="current" placeholder="Enter current password" />
              </div>
              <div className="form-group mb-4">
                <label>New Password</label>
                <PwInput field="next" placeholder="Min. 6 characters" />
              </div>
              <div className="form-group mb-6">
                <label>Confirm New Password</label>
                <PwInput field="confirm" placeholder="Re-enter new password" />
              </div>
              <button type="submit" className="btn btn-gold" disabled={loading}>
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

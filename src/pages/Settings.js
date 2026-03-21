// src/pages/Settings.js
import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { getStaff, addStaff, deleteStaff, getServicePrices, saveServicePrice } from '../lib/db';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';

const STAFF_ROLES = [
  'Stylist', 'Senior Stylist', 'Colour Specialist', 'Therapist',
  'Nail Artist', 'Makeup Artist', 'Receptionist', 'Manager', 'Trainee',
];

export default function Settings() {
  const { changePassword } = useAuth();
  const [tab, setTab] = useState('staff');
  const [staff, setStaff] = useState([]);
  const [newStaff, setNewStaff] = useState({ name: '', role: '', mobile: '' });
  const [servicePrices, setServicePrices] = useState([]);
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pwDone, setPwDone] = useState(false);

  useEffect(() => {
    getStaff().then(setStaff);
    getServicePrices().then(setServicePrices);
  }, []);

  const handleAddStaff = async () => {
    if (!newStaff.name.trim()) { toast.error('Enter staff name'); return; }
    if (!newStaff.role) { toast.error('Select a role'); return; }
    await addStaff(newStaff);
    setStaff(await getStaff());
    setNewStaff({ name: '', role: '', mobile: '' });
    toast.success('Staff member added!');
  };

  const handleDeleteStaff = async (id, name) => {
    if (!window.confirm(`Remove ${name} from staff?`)) return;
    await deleteStaff(id);
    setStaff(prev => prev.filter(s => s.id !== id));
    toast.success('Staff member removed');
  };

  const handleSavePrice = async (name, price) => {
    await saveServicePrice(name, parseFloat(price) || 0);
    toast.success(`Price updated for ${name}`);
  };

  const handleChangePw = async e => {
    e.preventDefault();
    if (pwForm.next.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    if (pwForm.next !== pwForm.confirm) { toast.error('Passwords do not match'); return; }
    setLoading(true);
    const res = await changePassword(pwForm.current, pwForm.next);
    setLoading(false);
    if (res.success) { setPwDone(true); toast.success('Password updated!'); }
    else toast.error(res.error);
  };

  const TABS = [
    { id: 'staff', label: 'Staff Management' },
    { id: 'prices', label: 'Service Prices' },
    { id: 'password', label: 'Change Password' },
  ];

  return (
    <div className="fade-in">
      <div className="page-header"><p>Administration</p><h2>Settings</h2></div>
      <div className="page-body">
        <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', borderBottom: '1px solid rgba(201,168,76,0.12)' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: '10px 18px', background: 'none', border: 'none', cursor: 'pointer',
              fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 500,
              letterSpacing: '0.08em', textTransform: 'uppercase',
              color: tab === t.id ? 'var(--gold)' : 'var(--text-muted)',
              borderBottom: tab === t.id ? '2px solid var(--gold)' : '2px solid transparent',
              marginBottom: '-1px', transition: 'all 0.15s'
            }}>{t.label}</button>
          ))}
        </div>

        {/* ── STAFF ── */}
        {tab === 'staff' && (
          <div>
            <div className="card mb-4">
              <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, marginBottom: '16px', color: 'var(--gold)' }}>Add Staff Member</h3>
              <div className="form-grid three" style={{ marginBottom: '14px' }}>
                <div className="form-group">
                  <label>Full Name <span className="required">*</span></label>
                  <input placeholder="e.g. Kavya Sharma" value={newStaff.name}
                    onChange={e => setNewStaff(p => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Role <span className="required">*</span></label>
                  <select value={newStaff.role} onChange={e => setNewStaff(p => ({ ...p, role: e.target.value }))}>
                    <option value="">Select role</option>
                    {STAFF_ROLES.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Mobile</label>
                  <input placeholder="Mobile number" value={newStaff.mobile}
                    onChange={e => setNewStaff(p => ({ ...p, mobile: e.target.value }))} maxLength={10} />
                </div>
              </div>
              <button className="btn btn-gold btn-sm" onClick={handleAddStaff}><Plus size={13} /> Add Staff</button>
            </div>

            <div className="card">
              <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, marginBottom: '14px' }}>Current Staff ({staff.length})</h3>
              {staff.length === 0 ? (
                <p className="text-muted text-sm">No staff added yet. Add your first team member above.</p>
              ) : (
                <div className="table-wrap"><table>
                  <thead><tr><th>Name</th><th>Role</th><th>Mobile</th><th></th></tr></thead>
                  <tbody>{staff.map(s => (
                    <tr key={s.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold-dark),var(--gold))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: 'var(--obsidian)', fontWeight: 600 }}>
                            {s.name?.[0]}
                          </div>
                          <span style={{ color: 'var(--text-primary)' }}>{s.name}</span>
                        </div>
                      </td>
                      <td><span className="badge badge-gold">{s.role || '—'}</span></td>
                      <td>{s.mobile || '—'}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteStaff(s.id, s.name)}>
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}</tbody>
                </table></div>
              )}
            </div>
          </div>
        )}

        {/* ── SERVICE PRICES ── */}
        {tab === 'prices' && (
          <div className="card">
            <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, marginBottom: '6px', color: 'var(--gold)' }}>Service Price List</h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>Prices auto-save when you click away. These populate in the billing form.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
              {servicePrices.map(svc => (
                <div key={svc.name} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.12)', borderRadius: 'var(--radius)', padding: '8px 12px' }}>
                  <span style={{ flex: 1, fontSize: '12px', color: 'var(--text-secondary)' }}>{svc.name}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>₹</span>
                  <input type="number" defaultValue={svc.price} min="0"
                    onBlur={e => handleSavePrice(svc.name, e.target.value)}
                    style={{ width: '72px', padding: '4px 8px', background: 'var(--obsidian-4)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: '3px', color: 'var(--gold)', fontSize: '12px', textAlign: 'right', outline: 'none', fontFamily: 'var(--font-body)' }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── PASSWORD ── */}
        {tab === 'password' && (
          <div className="card" style={{ maxWidth: 440 }}>
            {pwDone ? (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(39,160,106,0.15)', border: '1px solid rgba(39,160,106,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: '#2ecc71' }}><Check size={22} /></div>
                <h3 className="font-display" style={{ fontSize: '22px', fontWeight: 400, marginBottom: '8px' }}>Password Updated</h3>
                <p className="text-muted text-sm">Your new password is active.</p>
                <button className="btn btn-gold" style={{ marginTop: '20px' }} onClick={() => { setPwDone(false); setPwForm({ current: '', next: '', confirm: '' }); }}>Change Again</button>
              </div>
            ) : (
              <form onSubmit={handleChangePw}>
                <h3 className="font-display" style={{ fontSize: '20px', fontWeight: 400, marginBottom: '20px', color: 'var(--gold)' }}>Change Password</h3>
                {[['current', 'Current Password', 'Current password'], ['next', 'New Password', 'Min. 6 characters'], ['confirm', 'Confirm New Password', 'Re-enter new password']].map(([f, lbl, ph]) => (
                  <div className="form-group" style={{ marginBottom: '14px' }} key={f}>
                    <label>{lbl}</label>
                    <input type={showPw ? 'text' : 'password'} placeholder={ph}
                      value={pwForm[f]} onChange={e => setPwForm(p => ({ ...p, [f]: e.target.value }))} required />
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                  <input type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)} style={{ accentColor: 'var(--gold)' }} />
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Show passwords</span>
                </div>
                <button type="submit" className="btn btn-gold" disabled={loading}>{loading ? 'Updating...' : 'Update Password'}</button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// src/components/AppointmentModal.js
import React, { useState, useEffect } from 'react';
import { X, Scissors } from 'lucide-react';
import { getAllCustomers, getServicePrices, getStaff, addAppointment, getAppointmentsByDate } from '../lib/db';
import { calcDuration, fmtDuration, getFreeBlocks, formatTime, SERVICE_DURATIONS, SALON_START, SALON_END, minsToTime, timeToMins } from '../lib/appointments';
import toast from 'react-hot-toast';

export default function AppointmentModal({ onClose, onSaved, defaultDate, defaultTime }) {
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [staff, setStaff] = useState([]);
  const [existingAppts, setExistingAppts] = useState([]);
  const [form, setForm] = useState({
    isWalkIn: false,
    customerId: '', customerName: '', customerMobile: '',
    staffId: '', staffName: '',
    date: defaultDate || new Date().toISOString().split('T')[0],
    startTime: defaultTime || '',
    selectedServices: [],
    notes: '',
  });
  const [customerSearch, setCustomerSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [saving, setSaving] = useState(false);

  const duration = calcDuration(form.selectedServices);
  // If no services selected yet, show 30-min slots as default
  const slotDuration = form.selectedServices.length > 0 ? duration : 30;

  const endMins = form.startTime
    ? timeToMins(form.startTime) + duration
    : 0;
  const endTime = endMins > 0 ? minsToTime(Math.min(endMins, SALON_END * 60)) : '';

  // Free slots — computed always, even before services selected
  const freeBlocks = getFreeBlocks(
    existingAppts.filter(a => a.status !== 'cancelled'),
    slotDuration
  );

  useEffect(() => {
    Promise.all([getAllCustomers(), getServicePrices(), getStaff()])
      .then(([c, s, st]) => { setCustomers(c); setServices(s); setStaff(st); });
  }, []);

  useEffect(() => {
    if (form.date) {
      getAppointmentsByDate(form.date).then(appts => {
        setExistingAppts(appts || []);
        // Auto-select first free slot if no time set
        if (!form.startTime) {
          const blocks = getFreeBlocks(appts.filter(a => a.status !== 'cancelled'), 30);
          if (blocks.length > 0) setForm(p => ({ ...p, startTime: blocks[0] }));
        }
      });
    }
  }, [form.date]); // eslint-disable-line

  const filteredCustomers = customerSearch.length > 1
    ? customers.filter(c =>
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(customerSearch.toLowerCase()) ||
        c.mobile?.includes(customerSearch)
      ).slice(0, 6)
    : [];

  const selectCustomer = (c) => {
    setForm(p => ({ ...p, customerId: c.id, customerName: `${c.firstName} ${c.lastName}`, customerMobile: c.mobile }));
    setCustomerSearch(`${c.firstName} ${c.lastName}`);
    setShowDropdown(false);
  };

  const toggleService = (name) => {
    setForm(p => ({
      ...p,
      selectedServices: p.selectedServices.includes(name)
        ? p.selectedServices.filter(s => s !== name)
        : [...p.selectedServices, name],
    }));
  };

  const handleSave = async () => {
    if (!form.isWalkIn && !form.customerId) { toast.error('Select a client or enable Walk-in'); return; }
    if (form.isWalkIn && !form.customerName.trim()) { toast.error('Enter client name'); return; }
    if (!form.selectedServices.length) { toast.error('Select at least one service'); return; }
    if (!form.startTime) { toast.error('Select a start time'); return; }
    setSaving(true);
    try {
      await addAppointment({
        customerId: form.customerId || null,
        customerName: form.isWalkIn ? form.customerName.trim() : form.customerName,
        customerMobile: form.customerMobile || '',
        staffId: form.staffId || null,
        staffName: form.staffName || '',
        date: form.date,
        startTime: form.startTime,
        endTime: endTime || minsToTime(timeToMins(form.startTime) + duration),
        durationMins: duration,
        services: form.selectedServices,
        notes: form.notes,
        isWalkIn: form.isWalkIn,
      });
      toast.success('Appointment booked!');
      onSaved();
    } catch (e) {
      toast.error('Failed to save. Please try again.');
    } finally { setSaving(false); }
  };

  const timeOptions = [];
  for (let h = SALON_START; h < SALON_END; h++) {
    timeOptions.push(`${String(h).padStart(2,'0')}:00`);
    timeOptions.push(`${String(h).padStart(2,'0')}:30`);
  }

  // Group services by category
  const hairSvcs  = services.filter(s => ['Haircut','Hair Color','Highlights','Balayage','Keratin Treatment','Hair Spa','Blow Dry','Hair Straightening','Hair Rebonding'].includes(s.name));
  const skinSvcs  = services.filter(s => ['Facial','Cleanup','De-tan','Skin Treatment','Threading','Waxing'].includes(s.name));
  const nailSvcs  = services.filter(s => ['Manicure','Pedicure','Nail Art','Nail Extensions'].includes(s.name));
  const otherSvcs = services.filter(s => ['Bridal Makeup','Party Makeup','Head Massage','Beard Trim','Beard Shaping','Shave'].includes(s.name));

  const SvcGroup = ({ title, items }) => items.length === 0 ? null : (
    <div style={{ marginBottom: '6px' }}>
      <div style={{ fontSize: '9px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--gold)', padding: '5px 12px 3px', background: 'rgba(201,168,76,0.04)' }}>{title}</div>
      {items.map(svc => {
        const sel = form.selectedServices.includes(svc.name);
        return (
          <div key={svc.name} className={`bill-service-row${sel ? ' selected' : ''}`} onClick={() => toggleService(svc.name)}>
            <input type="checkbox" checked={sel} onChange={() => toggleService(svc.name)} onClick={e => e.stopPropagation()} />
            <span className="bill-service-name" style={{ color: sel ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '13px' }}>{svc.name}</span>
            <span style={{ fontSize: '11px', color: sel ? 'var(--gold)' : 'var(--text-muted)', fontWeight: sel ? 500 : 300 }}>
              {SERVICE_DURATIONS[svc.name] ? `${SERVICE_DURATIONS[svc.name]}m` : ''}
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: '580px' }}>
        <div className="modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ fontStyle: 'normal' }}>New Appointment</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body" style={{ maxHeight: '78vh', overflowY: 'auto' }}>

          {/* ── Date + Free Slots ── shown immediately at top */}
          <div style={{ background: 'var(--obsidian-4)', border: '1px solid rgba(201,168,76,0.15)', borderRadius: 'var(--radius)', padding: '14px', marginBottom: '16px' }}>
            <div className="form-grid" style={{ marginBottom: freeBlocks.length > 0 ? '12px' : '0' }}>
              <div className="form-group">
                <label>Date</label>
                <input type="date" value={form.date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={e => setForm(p => ({ ...p, date: e.target.value, startTime: '' }))} />
              </div>
              <div className="form-group">
                <label>Start Time</label>
                <select value={form.startTime} onChange={e => setForm(p => ({ ...p, startTime: e.target.value }))}>
                  <option value="">Select time</option>
                  {timeOptions.map(t => (
                    <option key={t} value={t}
                      style={{ color: freeBlocks.includes(t) ? '#2ecc71' : 'inherit' }}>
                      {formatTime(t)}{freeBlocks.includes(t) ? ' ✓' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Free slots — always visible */}
            {freeBlocks.length > 0 && (
              <div>
                <p style={{ fontSize: '10px', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#2ecc71', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#2ecc71', display: 'inline-block', flexShrink: 0 }} />
                  {freeBlocks.length} free slot{freeBlocks.length !== 1 ? 's' : ''} available
                  {form.selectedServices.length > 0 && <span style={{ color: 'var(--text-muted)', fontWeight: 300 }}>· {fmtDuration(duration)} each</span>}
                </p>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {freeBlocks.slice(0, 10).map(t => (
                    <button key={t} onClick={() => setForm(p => ({ ...p, startTime: t }))}
                      style={{
                        padding: '5px 12px', borderRadius: '5px', fontSize: '12px', cursor: 'pointer',
                        fontFamily: 'var(--font-body)', fontWeight: 500, transition: 'all 0.15s',
                        background: form.startTime === t ? 'rgba(39,174,96,0.2)' : 'rgba(39,174,96,0.06)',
                        border: `1px solid ${form.startTime === t ? 'rgba(39,174,96,0.6)' : 'rgba(39,174,96,0.2)'}`,
                        color: form.startTime === t ? '#2ecc71' : '#6aaf7a',
                      }}>
                      {formatTime(t)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {freeBlocks.length === 0 && existingAppts.length > 0 && (
              <p style={{ fontSize: '11px', color: '#e74c3c', marginTop: '4px' }}>
                No standard free slots today — you can still pick a time manually above.
              </p>
            )}
          </div>

          {/* Duration preview */}
          {form.selectedServices.length > 0 && form.startTime && (
            <div style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.18)', borderRadius: 'var(--radius)', padding: '10px 14px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c9a84c" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                <strong style={{ color: 'var(--gold)' }}>{fmtDuration(duration)}</strong>
                &nbsp;·&nbsp; {formatTime(form.startTime)} → {formatTime(endTime)}
              </span>
            </div>
          )}

          {/* Client */}
          <div className="form-group" style={{ marginBottom: '12px', position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
              <label style={{ fontSize: '9px', letterSpacing: '0.22em', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 500 }}>
                {form.isWalkIn ? 'Client Name' : 'Search Client'} *
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.isWalkIn}
                  onChange={e => setForm(p => ({ ...p, isWalkIn: e.target.checked, customerId: '', customerName: '', customerMobile: '' }))}
                  style={{ accentColor: 'var(--gold)', width: 13, height: 13, cursor: 'pointer' }} />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>Walk-in</span>
              </label>
            </div>
            {form.isWalkIn ? (
              <input placeholder="Enter client name" value={form.customerName}
                onChange={e => setForm(p => ({ ...p, customerName: e.target.value }))} />
            ) : (
              <>
                <input placeholder="Type name or mobile..." value={customerSearch}
                  onChange={e => { setCustomerSearch(e.target.value); setShowDropdown(true); setForm(p => ({ ...p, customerId: '', customerName: '', customerMobile: '' })); }}
                  onFocus={() => setShowDropdown(true)} />
                {showDropdown && filteredCustomers.length > 0 && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--obsidian-4)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--radius)', zIndex: 100, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
                    {filteredCustomers.map(c => (
                      <div key={c.id} onClick={() => selectCustomer(c)}
                        style={{ padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between' }}
                        onMouseEnter={e => e.currentTarget.style.background='rgba(201,168,76,0.06)'}
                        onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                        <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{c.firstName} {c.lastName}</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{c.mobile}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Services */}
          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label>Services * <span style={{ color: 'var(--text-muted)', fontWeight: 300, textTransform: 'none', letterSpacing: 0, fontSize: '10px' }}>duration auto-calculates</span></label>
            <div className="bill-service-list" style={{ maxHeight: '200px' }}>
              <SvcGroup title="Hair" items={hairSvcs} />
              <SvcGroup title="Skin" items={skinSvcs} />
              <SvcGroup title="Nails" items={nailSvcs} />
              <SvcGroup title="Other" items={otherSvcs} />
            </div>
          </div>

          {/* Staff + Notes */}
          <div className="form-grid" style={{ marginBottom: '4px' }}>
            <div className="form-group">
              <label>Assign Staff</label>
              <select value={form.staffId} onChange={e => {
                const s = staff.find(s => s.id === e.target.value);
                setForm(p => ({ ...p, staffId: e.target.value, staffName: s ? `${s.name} — ${s.role}` : '' }));
              }}>
                <option value="">Any staff</option>
                {staff.map(s => <option key={s.id} value={s.id}>{s.name} — {s.role}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Notes</label>
              <input placeholder="Special requests..." value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
          </div>

        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-gold" onClick={handleSave} disabled={saving} style={{ gap: '7px' }}>
            <Scissors size={13} /> {saving ? 'Booking...' : 'Book Appointment'}
          </button>
        </div>
      </div>
    </div>
  );
}

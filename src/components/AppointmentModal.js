// src/components/AppointmentModal.js
import React, { useState, useEffect } from 'react';
import { X, Clock, User, Scissors, ChevronDown } from 'lucide-react';
import { getAllCustomers, getServicePrices, getStaff, addAppointment, getAppointmentsByDate } from '../lib/db';
import { calcDuration, fmtDuration, getFreeBlocks, formatTime, SALON_START, SALON_END, minsToTime, SERVICE_DURATIONS } from '../lib/appointments';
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
    startTime: defaultTime || '10:00',
    selectedServices: [],
    notes: '',
  });

  const [customerSearch, setCustomerSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [saving, setSaving] = useState(false);

  const duration = calcDuration(form.selectedServices);
  const endMins = form.startTime ? (parseInt(form.startTime.split(':')[0]) * 60 + parseInt(form.startTime.split(':')[1])) + duration : 0;
  const endTime = endMins > 0 ? minsToTime(Math.min(endMins, SALON_END * 60)) : '';
  const freeBlocks = getFreeBlocks(existingAppts.filter(a => a.status !== 'cancelled'), duration);

  useEffect(() => {
    Promise.all([getAllCustomers(), getServicePrices(), getStaff()]).then(([c, s, st]) => {
      setCustomers(c);
      setServices(s);
      setStaff(st);
    });
  }, []);

  useEffect(() => {
    if (form.date) {
      getAppointmentsByDate(form.date).then(setExistingAppts);
    }
  }, [form.date]);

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
    if (!endTime) { toast.error('Appointment extends past closing time'); return; }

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
        endTime,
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

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: '560px' }}>
        <div className="modal-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3>New Appointment</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>

          {/* Walk-in toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', padding: '10px 14px', background: 'var(--obsidian-4)', borderRadius: 'var(--radius)', border: '1px solid rgba(201,168,76,0.1)' }}>
            <label className="checkbox-row" style={{ margin: 0, flex: 1 }}>
              <input type="checkbox" checked={form.isWalkIn} onChange={e => setForm(p => ({ ...p, isWalkIn: e.target.checked, customerId: '', customerName: '', customerMobile: '' }))} />
              <span style={{ fontSize: '12px' }}>Walk-in / unregistered client</span>
            </label>
          </div>

          {/* Client selection */}
          <div className="form-group" style={{ marginBottom: '12px', position: 'relative' }}>
            <label>{form.isWalkIn ? 'Client Name *' : 'Search Client *'}</label>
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
                        style={{ padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(201,168,76,0.06)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{c.firstName} {c.lastName}</span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.mobile}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Date + Time row */}
          <div className="form-grid" style={{ marginBottom: '12px' }}>
            <div className="form-group">
              <label>Date *</label>
              <input type="date" value={form.date} min={new Date().toISOString().split('T')[0]}
                onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Start Time *</label>
              <select value={form.startTime} onChange={e => setForm(p => ({ ...p, startTime: e.target.value }))}>
                {timeOptions.map(t => <option key={t} value={t}>{formatTime(t)}</option>)}
              </select>
            </div>
          </div>

          {/* Free slot suggestions */}
          {freeBlocks.length > 0 && form.selectedServices.length > 0 && (
            <div style={{ marginBottom: '14px' }}>
              <p style={{ fontSize: '10px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '7px' }}>
                Suggested Free Slots ({fmtDuration(duration)})
              </p>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {freeBlocks.slice(0, 8).map(t => (
                  <button key={t} onClick={() => setForm(p => ({ ...p, startTime: t }))}
                    className="btn btn-sm"
                    style={{ padding: '4px 12px', fontSize: '11px', background: form.startTime === t ? 'rgba(39,174,96,0.15)' : 'var(--obsidian-4)', border: `1px solid ${form.startTime === t ? 'rgba(39,174,96,0.4)' : 'rgba(201,168,76,0.15)'}`, color: form.startTime === t ? '#2ecc71' : 'var(--text-muted)' }}>
                    {formatTime(t)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Duration preview */}
          {form.selectedServices.length > 0 && (
            <div style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.15)', borderRadius: 'var(--radius)', padding: '10px 14px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Clock size={14} style={{ color: 'var(--gold)', flexShrink: 0 }} />
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--gold)' }}>{fmtDuration(duration)}</strong>
                {form.startTime && endTime && <> &nbsp;·&nbsp; {formatTime(form.startTime)} → {formatTime(endTime)}</>}
              </span>
            </div>
          )}

          {/* Services */}
          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label>Services * <span style={{ color: 'var(--text-faint)', fontWeight: 300, textTransform: 'none', letterSpacing: 0 }}>— tap to select, duration auto-calculates</span></label>
            <div className="bill-service-list">
              {services.filter(s => s.gender !== 'male').slice(0, 15).concat(services.filter(s => s.gender === 'male')).map(svc => {
                const sel = form.selectedServices.includes(svc.name);
                return (
                  <div key={svc.name} className={`bill-service-row${sel ? ' selected' : ''}`} onClick={() => toggleService(svc.name)}>
                    <input type="checkbox" checked={sel} onChange={() => toggleService(svc.name)} onClick={e => e.stopPropagation()} />
                    <span className="bill-service-name" style={{ color: sel ? 'var(--text-primary)' : 'var(--text-muted)' }}>{svc.name}</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-faint)' }}>
                      {SERVICE_DURATIONS[svc.name] ? `${SERVICE_DURATIONS[svc.name]}m` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Staff */}
          <div className="form-grid" style={{ marginBottom: '12px' }}>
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
              <input placeholder="Any special requests..." value={form.notes}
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

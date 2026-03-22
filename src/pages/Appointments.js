// src/pages/Appointments.js
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, ChevronLeft, ChevronRight, Trash2, CalendarDays, X } from 'lucide-react';
import { getAppointmentsByDate, getAppointmentsByWeek, updateAppointmentStatus, deleteAppointment, clearPastAppointments } from '../lib/db';
import { generateSlots, formatTime, timeToMins, isoDate, isToday, getWeekDates, formatDateLabel, STATUS_CONFIG, fmtDuration, SALON_START, SALON_END } from '../lib/appointments';
import AppointmentModal from '../components/AppointmentModal';
import toast from 'react-hot-toast';


class AppointmentsErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '40px', textAlign: 'center', color: '#c9a84c' }}>
          <div style={{ fontSize: '24px', marginBottom: '12px' }}>♛</div>
          <p style={{ fontSize: '14px', marginBottom: '8px' }}>Appointments couldn't load.</p>
          <p style={{ fontSize: '12px', color: '#5a4e42', marginBottom: '20px' }}>{String(this.state.error)}</p>
          <button onClick={() => this.setState({ hasError: false, error: null })}
            style={{ background: 'rgba(201,168,76,0.15)', border: '1px solid rgba(201,168,76,0.3)', color: '#c9a84c', padding: '8px 20px', borderRadius: '6px', cursor: 'pointer', fontFamily: 'Montserrat,sans-serif', fontSize: '12px' }}>
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const HOUR_H = 60; // px per hour in timeline

// ── Overlap layout engine ─────────────────────────────────────────────────
function layoutColumns(appts) {
  const valid = appts.filter(a => a.startTime && a.endTime);
  const sorted = [...valid].sort((a, b) => timeToMins(a.startTime) - timeToMins(b.startTime));
  const cols = [];
  sorted.forEach(appt => {
    const s = timeToMins(appt.startTime);
    const e = timeToMins(appt.endTime || appt.startTime) + (appt.durationMins || 30);
    let placed = false;
    for (let ci = 0; ci < cols.length; ci++) {
      const last = cols[ci][cols[ci].length - 1];
      const lastEnd = timeToMins(last.endTime || last.startTime) + (last.durationMins || 30);
      if (s >= lastEnd) { cols[ci].push(appt); placed = true; break; }
    }
    if (!placed) cols.push([appt]);
  });
  const layout = {};
  cols.forEach((col, ci) => {
    col.forEach(appt => {
      const s = timeToMins(appt.startTime);
      const e = timeToMins(appt.endTime || appt.startTime) + (appt.durationMins || 30);
      let maxCols = 0;
      for (let ci2 = 0; ci2 < cols.length; ci2++) {
        const overlaps = cols[ci2].some(a => {
          const as = timeToMins(a.startTime);
          const ae = timeToMins(a.endTime || a.startTime) + (a.durationMins || 30);
          return as < e && ae > s;
        });
        if (overlaps) maxCols++;
      }
      layout[appt.id] = { col: ci, total: maxCols };
    });
  });
  return layout;
}



function AppointmentsInner() {
  const [view, setView] = useState('day'); // 'day' | 'week'
  const [selectedDate, setSelectedDate] = useState(isoDate(new Date()));
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalTime, setModalTime] = useState(null);
  const [weekDates, setWeekDates] = useState(getWeekDates());

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      if (view === 'day') {
        const appts = await getAppointmentsByDate(selectedDate);
        setAppointments(appts || []);
      } else {
        const appts = await getAppointmentsByWeek(weekDates.map(isoDate));
        setAppointments(appts || []);
      }
    } catch (e) {
      console.error('Failed to load appointments:', e);
      setAppointments([]);
      if (e?.message?.includes('index')) {
        toast.error('Setting up appointments... Please refresh in a moment.');
      }
    } finally { setLoading(false); }
  }, [view, selectedDate, weekDates]);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  // Auto-clear old done/cancelled on mount
  useEffect(() => {
    clearPastAppointments()
      .then(n => { if (n > 0) loadAppointments(); })
      .catch(e => console.error('Clear past appointments failed:', e));
  }, []); // eslint-disable-line

  const navigateDay = (dir) => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() + dir);
    setSelectedDate(isoDate(d));
  };

  const navigateWeek = (dir) => {
    const newDates = weekDates.map(d => { const nd = new Date(d); nd.setDate(nd.getDate() + dir * 7); return nd; });
    setWeekDates(newDates);
  };

  const handleStatus = async (appt, status) => {
    await updateAppointmentStatus(appt.id, status);
    toast.success(`Marked as ${STATUS_CONFIG[status].label}`);
    loadAppointments();
  };

  const handleDelete = async (appt) => {
    if (!window.confirm('Delete this appointment?')) return;
    await deleteAppointment(appt.id);
    toast.success('Appointment deleted');
    loadAppointments();
  };

  const dayAppts = view === 'day'
    ? appointments
    : appointments.filter(a => a.date === selectedDate);

  // Timeline for day view
  const slots = generateSlots();
  const totalMins = (SALON_END - SALON_START) * 60;
  const pxPerMin = HOUR_H / 60;

  const getApptStyle = (appt, layout) => {
    try {
      if (!appt || !appt.startTime || !appt.endTime) return { display: 'none' };
      const startM = timeToMins(appt.startTime) - SALON_START * 60;
      if (startM < 0) return { display: 'none' };
      const durM = appt.durationMins || 30;
      const cfg  = STATUS_CONFIG[appt.status] || STATUS_CONFIG.confirmed;
      const { col = 0, total = 1 } = (layout && layout[appt.id]) ? layout[appt.id] : { col: 0, total: 1 };
      const colW   = Math.floor(100 / total);
      const leftPct = col * colW;
      return {
        position: 'absolute',
        top: startM * pxPerMin,
        left: `calc(${leftPct}% + 8px)`,
        width: `calc(${colW}% - 12px)`,
        height: Math.max(durM * pxPerMin - 2, 28),
        background: cfg.bg,
        border: '1px solid ' + cfg.border,
        borderLeft: '3px solid ' + cfg.color,
        borderRadius: '4px',
        padding: '5px 8px',
        overflow: 'hidden',
        cursor: 'pointer',
        zIndex: 2,
      };
    } catch(e) {
      return { display: 'none' };
    }
  };

  const nowTop = (() => {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes() - SALON_START * 60;
    return mins > 0 && mins < totalMins ? mins * pxPerMin : null;
  })();

  const apptLayout = (() => {
    try { return layoutColumns(dayAppts.filter(a => a.status !== 'cancelled')); }
    catch(e) { return {}; }
  })();
  const todayApptCount = appointments.filter(a => a.status !== 'cancelled').length;
  const todayRevAppts  = appointments.filter(a => a.status === 'confirmed' || a.status === 'arrived');

  return (
    <div className="fade-in">
      <div className="page-header">
        <p>Management</p>
        <h2>Appointments</h2>
      </div>
      <div className="page-body">

        {/* ── Toolbar ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          {/* View toggle */}
          <div style={{ display: 'flex', background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.12)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            {['day','week'].map(v => (
              <button key={v} onClick={() => setView(v)}
                style={{ padding: '8px 20px', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', transition: 'all 0.15s',
                  background: view === v ? 'rgba(201,168,76,0.15)' : 'transparent',
                  color: view === v ? 'var(--gold)' : 'var(--text-muted)',
                  borderRight: v === 'day' ? '1px solid rgba(201,168,76,0.12)' : 'none' }}>
                {v === 'day' ? 'Today' : 'Week'}
              </button>
            ))}
          </div>

          {/* Date nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => view === 'day' ? navigateDay(-1) : navigateWeek(-1)}>
              <ChevronLeft size={14} />
            </button>
            <div style={{ textAlign: 'center', minWidth: '160px' }}>
              {view === 'day' ? (
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 500, color: isToday(selectedDate) ? 'var(--gold)' : 'var(--text-primary)' }}>
                    {isToday(selectedDate) ? 'Today' : formatDateLabel(selectedDate)}
                  </div>
                  {isToday(selectedDate) && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{formatDateLabel(selectedDate)}</div>}
                </div>
              ) : (
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {formatDateLabel(isoDate(weekDates[0]))} — {formatDateLabel(isoDate(weekDates[6]))}
                </div>
              )}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => view === 'day' ? navigateDay(1) : navigateWeek(1)}>
              <ChevronRight size={14} />
            </button>
            {!isToday(selectedDate) && (
              <button className="btn btn-ghost btn-sm" onClick={() => { setSelectedDate(isoDate(new Date())); setWeekDates(getWeekDates()); }}
                style={{ fontSize: '10px', letterSpacing: '0.08em' }}>
                Today
              </button>
            )}
          </div>

          <button className="btn btn-gold" onClick={() => { setModalTime(null); setShowModal(true); }} style={{ gap: '7px' }}>
            <Plus size={14} /> New Appointment
          </button>
        </div>

        {/* ── Summary chips ── */}
        {view === 'day' && !loading && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
            {[
              { label: `${todayApptCount} appointment${todayApptCount !== 1 ? 's' : ''}`, color: 'var(--gold)', bg: 'rgba(201,168,76,0.08)', border: 'rgba(201,168,76,0.2)' },
              { label: `${todayRevAppts.length} upcoming`, color: '#4fc3f7', bg: 'rgba(79,195,247,0.07)', border: 'rgba(79,195,247,0.2)' },
              { label: `${appointments.filter(a=>a.status==='done').length} done`, color: '#2ecc71', bg: 'rgba(39,174,96,0.07)', border: 'rgba(39,174,96,0.2)' },
            ].map(({ label, color, bg, border }) => (
              <div key={label} style={{ padding: '5px 14px', borderRadius: '20px', background: bg, border: `1px solid ${border}`, fontSize: '11px', fontWeight: 500, color }}>
                {label}
              </div>
            ))}
          </div>
        )}

        {/* ── DAY VIEW ── */}
        {view === 'day' && (
          <div style={{ display: 'grid', gridTemplateColumns: '48px 1fr', gap: 0, background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.1)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            {/* Time column */}
            <div style={{ borderRight: '1px solid rgba(201,168,76,0.08)' }}>
              <div style={{ height: 32 }} /> {/* header spacer */}
              {Array.from({ length: SALON_END - SALON_START + 1 }, (_, i) => {
                const h = SALON_START + i;
                return (
                  <div key={h} style={{ height: HOUR_H, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                    <span style={{ fontSize: '9px', color: 'var(--text-faint)', letterSpacing: '0.04em' }}>
                      {h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h-12}pm`}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Appointments column */}
            <div style={{ position: 'relative' }}>
              {/* Day header */}
              <div style={{ height: 32, display: 'flex', alignItems: 'center', padding: '0 12px', borderBottom: '1px solid rgba(201,168,76,0.08)', background: isToday(selectedDate) ? 'rgba(201,168,76,0.04)' : 'transparent' }}>
                <span style={{ fontSize: '11px', fontWeight: 500, color: isToday(selectedDate) ? 'var(--gold)' : 'var(--text-muted)', letterSpacing: '0.06em' }}>
                  {isToday(selectedDate) ? 'TODAY' : formatDateLabel(selectedDate).toUpperCase()}
                </span>
                {todayApptCount === 0 && <span style={{ marginLeft: '10px', fontSize: '10px', color: '#2ecc71' }}>All slots free</span>}
              </div>

              {/* Hour grid */}
              <div style={{ position: 'relative', height: (SALON_END - SALON_START) * HOUR_H }}>
                {Array.from({ length: SALON_END - SALON_START }, (_, i) => (
                  <div key={i} style={{ position: 'absolute', top: i * HOUR_H, left: 0, right: 0, height: HOUR_H, borderTop: '1px solid rgba(255,255,255,0.03)', cursor: 'pointer' }}
                    onClick={() => {
                      const h = SALON_START + i;
                      setModalTime(`${String(h).padStart(2,'0')}:00`);
                      setShowModal(true);
                    }}
                  />
                ))}
                {/* Half hour lines */}
                {Array.from({ length: SALON_END - SALON_START }, (_, i) => (
                  <div key={`h${i}`} style={{ position: 'absolute', top: i * HOUR_H + HOUR_H / 2, left: 0, right: 0, borderTop: '1px dashed rgba(255,255,255,0.015)', pointerEvents: 'none' }} />
                ))}

                {/* Now line */}
                {isToday(selectedDate) && nowTop !== null && (
                  <div style={{ position: 'absolute', top: nowTop, left: 0, right: 0, zIndex: 3, pointerEvents: 'none' }}>
                    <div style={{ height: 2, background: '#e74c3c', opacity: 0.7 }} />
                    <div style={{ position: 'absolute', left: 6, top: -5, width: 10, height: 10, borderRadius: '50%', background: '#e74c3c' }} />
                  </div>
                )}

                {/* Appointment cards */}
                {loading && (
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', color: 'var(--text-muted)', fontSize: '12px' }}>Loading...</div>
                )}
                {!loading && dayAppts.length === 0 && (
                  <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translateX(-50%)', textAlign: 'center' }}>
                    <CalendarDays size={28} style={{ color: 'var(--text-faint)', margin: '0 auto 10px', display: 'block' }} />
                    <p style={{ color: 'var(--text-faint)', fontSize: '12px' }}>No appointments — click any slot to book</p>
                  </div>
                )}
                {!loading && dayAppts.filter(a => a.startTime && a.endTime).map(appt => {
                    const cfg = STATUS_CONFIG[appt.status] || STATUS_CONFIG.confirmed;
                    return (
                      <div key={appt.id} style={getApptStyle(appt, apptLayout)}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '4px' }}>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: cfg.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {appt.customerName}
                            </div>
                            {appt.services?.length > 0 && (
                              <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {appt.services.join(', ')}
                              </div>
                            )}
                            <div style={{ fontSize: '10px', color: 'var(--text-faint)', marginTop: '1px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <span>{formatTime(appt.startTime)} – {formatTime(appt.endTime)}</span>
                              <span>·</span>
                              <span>{fmtDuration(appt.durationMins)}</span>
                              {appt.staffName && <><span>·</span><span>{appt.staffName.split('—')[0].trim()}</span></>}
                            </div>
                          </div>
                          {/* Status actions */}
                          <div style={{ display: 'flex', gap: '3px', flexShrink: 0 }}>
                            {appt.status === 'confirmed' && (
                              <button onClick={e => { e.stopPropagation(); handleStatus(appt, 'arrived'); }}
                                title="Mark Arrived"
                                style={{ background: 'rgba(243,156,18,0.15)', border: '1px solid rgba(243,156,18,0.3)', borderRadius: '3px', padding: '2px 5px', cursor: 'pointer', fontSize: '9px', color: '#f39c12', fontFamily: 'var(--font-body)', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>
                                In
                              </button>
                            )}
                            {(appt.status === 'confirmed' || appt.status === 'arrived') && (
                              <button onClick={e => { e.stopPropagation(); handleStatus(appt, 'done'); }}
                                title="Mark Done"
                                style={{ background: 'rgba(39,174,96,0.15)', border: '1px solid rgba(39,174,96,0.3)', borderRadius: '3px', padding: '2px 5px', cursor: 'pointer', fontSize: '9px', color: '#2ecc71', fontFamily: 'var(--font-body)', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>
                                Done
                              </button>
                            )}
                            {appt.status !== 'done' && appt.status !== 'cancelled' && (
                              <button onClick={e => { e.stopPropagation(); handleStatus(appt, 'cancelled'); }}
                                title="Cancel"
                                style={{ background: 'rgba(231,76,60,0.1)', border: '1px solid rgba(231,76,60,0.2)', borderRadius: '3px', padding: '2px 4px', cursor: 'pointer', color: '#e74c3c', display: 'flex', alignItems: 'center' }}>
                                <X size={9} />
                              </button>
                            )}
                            <button onClick={e => { e.stopPropagation(); handleDelete(appt); }}
                              title="Delete"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', display: 'flex', alignItems: 'center', padding: '2px' }}>
                              <Trash2 size={10} />
                            </button>
                          </div>
                        </div>
                        {appt.notes && <div style={{ fontSize: '9px', color: 'var(--text-faint)', marginTop: '3px', fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{appt.notes}</div>}
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* ── WEEK VIEW ── */}
        {view === 'week' && (
          <div style={{ background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.1)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            {/* Week header */}
            <div style={{ display: 'grid', gridTemplateColumns: '48px repeat(7, 1fr)', borderBottom: '1px solid rgba(201,168,76,0.1)' }}>
              <div />
              {weekDates.map(d => {
                const ds = isoDate(d);
                const today = isToday(ds);
                const count = appointments.filter(a => a.date === ds && a.status !== 'cancelled').length;
                return (
                  <div key={ds} onClick={() => { setSelectedDate(ds); setView('day'); }}
                    style={{ padding: '10px 4px', textAlign: 'center', cursor: 'pointer', background: today ? 'rgba(201,168,76,0.06)' : 'transparent', borderLeft: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(201,168,76,0.06)'}
                    onMouseLeave={e => e.currentTarget.style.background = today ? 'rgba(201,168,76,0.06)' : 'transparent'}>
                    <div style={{ fontSize: '9px', letterSpacing: '0.1em', textTransform: 'uppercase', color: today ? 'var(--gold)' : 'var(--text-faint)', marginBottom: '3px' }}>
                      {d.toLocaleDateString('en-IN', { weekday: 'short' })}
                    </div>
                    <div style={{ fontSize: '18px', fontFamily: 'var(--font-display)', color: today ? 'var(--gold)' : 'var(--text-secondary)', lineHeight: 1 }}>
                      {d.getDate()}
                    </div>
                    {count > 0 && <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--gold)', margin: '4px auto 0' }} />}
                  </div>
                );
              })}
            </div>

            {/* Week grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '48px repeat(7, 1fr)', position: 'relative' }}>
              {/* Time labels */}
              <div>
                {Array.from({ length: SALON_END - SALON_START + 1 }, (_, i) => {
                  const h = SALON_START + i;
                  return (
                    <div key={h} style={{ height: HOUR_H, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '4px', borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.03)' }}>
                      <span style={{ fontSize: '9px', color: 'var(--text-faint)' }}>
                        {h < 12 ? `${h}am` : h === 12 ? '12p' : `${h-12}p`}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Day columns */}
              {weekDates.map(d => {
                const ds = isoDate(d);
                const dayApptsList = appointments.filter(a => a.date === ds);
                return (
                  <div key={ds} style={{ borderLeft: '1px solid rgba(255,255,255,0.03)', position: 'relative', height: (SALON_END - SALON_START) * HOUR_H }}>
                    {Array.from({ length: SALON_END - SALON_START }, (_, i) => (
                      <div key={i} style={{ position: 'absolute', top: i * HOUR_H, left: 0, right: 0, height: HOUR_H, borderTop: '1px solid rgba(255,255,255,0.025)', cursor: 'pointer' }}
                        onClick={() => { setSelectedDate(ds); setModalTime(`${String(SALON_START + i).padStart(2,'0')}:00`); setShowModal(true); }} />
                    ))}
                    {/* Now line */}
                    {isToday(ds) && nowTop !== null && (
                      <div style={{ position: 'absolute', top: nowTop, left: 0, right: 0, height: 2, background: '#e74c3c', opacity: 0.6, zIndex: 3, pointerEvents: 'none' }} />
                    )}
                    {dayApptsList.map(appt => {
                      const cfg = STATUS_CONFIG[appt.status] || STATUS_CONFIG.confirmed;
                      const startM = timeToMins(appt.startTime) - SALON_START * 60;
                      const durM = appt.durationMins || 30;
                      return (
                        <div key={appt.id} onClick={() => { setSelectedDate(ds); setView('day'); }}
                          style={{ position: 'absolute', top: startM * (HOUR_H/60), left: 2, right: 2, height: Math.max(durM * (HOUR_H/60) - 2, 22), background: cfg.bg, border: `1px solid ${cfg.border}`, borderLeft: `3px solid ${cfg.color}`, borderRadius: '3px', padding: '3px 5px', overflow: 'hidden', cursor: 'pointer', zIndex: 2 }}>
                          <div style={{ fontSize: '10px', fontWeight: 600, color: cfg.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{appt.customerName}</div>
                          {durM >= 45 && <div style={{ fontSize: '9px', color: 'var(--text-faint)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{appt.services?.slice(0,2).join(', ')}</div>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* Modal */}
      {showModal && (
        <AppointmentModal
          defaultDate={selectedDate}
          defaultTime={modalTime}
          onClose={() => { setShowModal(false); setModalTime(null); }}
          onSaved={() => { setShowModal(false); setModalTime(null); loadAppointments(); }}
        />
      )}
    </div>
  );
}

export default function Appointments() {
  return (
    <AppointmentsErrorBoundary>
      <AppointmentsInner />
    </AppointmentsErrorBoundary>
  );
}

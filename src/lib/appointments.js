// src/lib/appointments.js
// Service durations (Indian salon standard, in minutes)
export const SERVICE_DURATIONS = {
  'Haircut': 30,
  'Hair Color': 90,
  'Highlights': 120,
  'Balayage': 150,
  'Keratin Treatment': 180,
  'Hair Spa': 60,
  'Blow Dry': 30,
  'Hair Straightening': 180,
  'Hair Rebonding': 240,
  'Facial': 60,
  'Cleanup': 30,
  'De-tan': 45,
  'Threading': 15,
  'Waxing': 45,
  'Manicure': 45,
  'Pedicure': 60,
  'Nail Art': 60,
  'Nail Extensions': 90,
  'Bridal Makeup': 120,
  'Party Makeup': 60,
  'Skin Treatment': 60,
  'Head Massage': 30,
  'Beard Trim': 15,
  'Beard Shaping': 20,
  'Shave': 20,
};

export const SALON_START = 8;   // 8 AM
export const SALON_END   = 23;  // 11 PM
export const SLOT_MINS   = 30;  // 30-min grid slots
export const BUFFER_MINS = 10;  // buffer between services

// Calculate total duration for a list of service names
export function calcDuration(services = []) {
  if (!services.length) return 30;
  const total = services.reduce((sum, s) => sum + (SERVICE_DURATIONS[s] || 30), 0);
  const buffers = (services.length - 1) * BUFFER_MINS;
  return total + buffers;
}

// Format duration nicely
export function fmtDuration(mins) {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// Generate time slots for the day
export function generateSlots() {
  const slots = [];
  for (let h = SALON_START; h < SALON_END; h++) {
    slots.push(`${String(h).padStart(2,'0')}:00`);
    slots.push(`${String(h).padStart(2,'0')}:30`);
  }
  slots.push(`${String(SALON_END).padStart(2,'0')}:00`);
  return slots;
}

// Parse "HH:MM" to minutes from midnight
export function timeToMins(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Minutes from midnight to "HH:MM"
export function minsToTime(m) {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${String(h).padStart(2,'0')}:${String(min).padStart(2,'0')}`;
}

// Format "HH:MM" to "10:30 AM"
export function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2,'0')} ${ampm}`;
}

// Get free 30-min blocks given existing appointments for a day
export function getFreeBlocks(appointments, durationMins) {
  const start = SALON_START * 60;
  const end   = SALON_END   * 60;
  const busy  = appointments.map(a => ({
    s: timeToMins(a.startTime),
    e: timeToMins(a.endTime),
  }));

  const free = [];
  let cursor = start;
  while (cursor + durationMins <= end) {
    const blockEnd = cursor + durationMins;
    const conflict = busy.some(b => cursor < b.e && blockEnd > b.s);
    if (!conflict) free.push(minsToTime(cursor));
    cursor += SLOT_MINS;
  }
  return free;
}

// Status config
export const STATUS_CONFIG = {
  confirmed: { label: 'Confirmed', color: '#4fc3f7', bg: 'rgba(79,195,247,0.1)', border: 'rgba(79,195,247,0.3)' },
  arrived:   { label: 'Arrived',   color: '#f39c12', bg: 'rgba(243,156,18,0.1)',  border: 'rgba(243,156,18,0.3)' },
  done:      { label: 'Done',      color: '#2ecc71', bg: 'rgba(39,174,96,0.1)',   border: 'rgba(39,174,96,0.3)'  },
  cancelled: { label: 'Cancelled', color: '#e74c3c', bg: 'rgba(231,76,60,0.07)',  border: 'rgba(231,76,60,0.2)'  },
};

// Get week dates starting from Monday of the current week
export function getWeekDates(fromDate = new Date()) {
  const day = fromDate.getDay(); // 0=Sun
  const mon = new Date(fromDate);
  mon.setDate(fromDate.getDate() - ((day + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d;
  });
}

export function isoDate(d) {
  return d.toISOString().split('T')[0];
}

export function formatDateLabel(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function isToday(dateStr) {
  return dateStr === isoDate(new Date());
}

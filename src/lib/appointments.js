// src/lib/appointments.js
// Service durations (Indian salon standard, in minutes)
export const SERVICE_DURATIONS = {
  'Beard': 15, 'Haircut': 30, 'Head Massage': 30,
  'Hair Spa (Loreal/Matrix)': 60, 'Hair Colour (Loreal/Matrix)': 60,
  'Hair Colour (Schwarzkopf)': 60, 'Dandruff Treatment': 60,
  'Hair Spa (Schwarzkopf)': 60, 'Hair Fall Treatment': 75,
  'Hair Spa + Dandruff Treatment': 90, 'Hair Spa + Hairfall Treatment': 90,
  'Beard Colour': 20, 'Bigen Beard Colour': 20,
  'Hairwash + Masq': 30, 'Hair Trimming': 20,
  'Baby Haircut (With Hairwash)': 30, 'Hairwash + Blow Dry': 45,
  'Haircut (With Hairwash)': 45, 'Deep Conditioning': 60,
  'Hair Spa (Wella)': 60, 'Hair Spa (Cadiveu)': 75,
  'Hair Spa (Sia Butter)': 90, 'Keratin Treatment': 180,
  'Botox Treatment': 120, 'Smoothing': 180, 'Straightening': 180,
  'Nanoplatia': 180, 'Protein Therapy': 120, 'Kerasmooth': 150, 'Rebonding': 240,
  'Funky Colour Highlights': 90, 'Highlights': 90,
  'Root Touchup (Matrix/Loreal)': 60, 'Root Touchup (Schwarzkopf)': 60,
  'Global Colour': 90, 'Global + Highlights': 120, 'Balayage': 150,
  'Wax Full Legs (White Choc)': 45, 'Wax Half Legs (White Choc)': 25,
  'Wax Full Hand (White Choc)': 25, 'Wax Front/Back (White Choc)': 30,
  'Wax Full Body (White Choc)': 90, 'Wax Full Legs (Rica)': 45,
  'Wax Half Legs (Rica)': 25, 'Wax Full Hand + Underarm (Rica)': 30,
  'Wax Front/Back (Rica)': 30, 'Wax Full Body (Rica)': 90,
  'Face Wax': 15, 'Bikini Wax': 30,
  'Full Body Bleach': 60, 'Full Body Wax (Raaga)': 75, 'Body Polishing': 90,
  'Hand Wax + Underarms (Honey)': 25, 'Hand Wax Oil (Raaga Green Apple)': 25,
  'Hand Wax Rica + Underarms': 30, 'Hand Wax D-Tan + Underarms': 30,
  'Heel Peel': 60, 'Hyfrequency Galvanic': 60,
  'Upper Lips (Threading)': 5, 'Forehead (Threading)': 5,
  'Upper Lips (Wax)': 10, 'Threading (Full)': 15,
  'Chin (Wax)': 10, 'Under Arms': 15,
  'Cheeks to Chin (Wax)': 20, 'D-Tan (Ozone)': 30, 'Full Face': 30,
  'Face Bleach': 20, 'D-Tan (Raaga)': 30, 'D-Tan (O3+)': 30,
  'Cleanup': 30, 'Facial Sara': 60, "Facial Nature's": 60,
  'Facial Lotus': 60, 'Facial VLCC': 60, 'Facial Casmara': 90,
  'Hydra Facial (Premium)': 90, 'Facial O3+': 60,
  'O3+ Radiance': 60, 'O3+ Diamond': 75,
  'Neck Polishing': 20, 'Mask (All Types)': 20,
  'Manicure (VLCC)': 45, 'Manicure (O3+)': 60,
  'Pedicure (VLCC)': 60, 'Pedicure (O3+)': 75,
  'Acrylic Nail Art': 60, 'Gel Nail Art': 75,
  'Party Makeup': 60, 'Engagement Makeup': 90, 'Sangeet Makeup': 90,
  'Mehendi Makeup': 75, 'Reception Makeup': 90,
  'Bridal Makeup (Kraylon)': 120, 'Bridal Makeup (HD)': 150,
  'Bridal Makeup (Exclusive)': 180, 'Air Brush Makeup': 180,
  'Eyes Makeup': 30, 'Draping': 15, 'Hair Style': 30,
  'Groom Makeup (Kyaolan)': 60, 'Groom Makeup (Feature Correction)': 75,
  'Groom Makeup (Mac)': 90, 'Groom Makeup (Mac Advanced)': 90,
  'Silver Package': 180, 'Gold Package': 210, 'Platinum Package': 270,
  'Groom Package': 120,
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

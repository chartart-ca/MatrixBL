// src/lib/db.js
import { db } from './firebase';
import {
  collection, addDoc, getDocs, getDoc, doc, deleteDoc,
  query, where, orderBy, updateDoc, serverTimestamp, limit
} from 'firebase/firestore';

// ─── CUSTOMERS ────────────────────────────────────────────────────────────────

export async function addCustomer(data) {
  const ref = await addDoc(collection(db, 'customers'), {
    ...data,
    loyaltyPoints: 0,
    totalSpent: 0,
    visitCount: 0,
    createdAt: serverTimestamp(),
    dobUpdatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getAllCustomers() {
  // No orderBy to avoid needing a composite index — sort client-side
  const snap = await getDocs(collection(db, 'customers'));
  const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  return docs.sort((a, b) => {
    const ta = a.createdAt?.toDate?.() || new Date(0);
    const tb = b.createdAt?.toDate?.() || new Date(0);
    return tb - ta;
  });
}

export async function getCustomer(id) {
  const snap = await getDoc(doc(db, 'customers', id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function updateCustomer(id, data) {
  await updateDoc(doc(db, 'customers', id), data);
}

// ─── TRANSACTIONS ─────────────────────────────────────────────────────────────

export async function addTransaction(customerId, txnData) {
  const points = Math.floor((txnData.amountAfterDiscount || 0) * 0.02);
  const txnRef = await addDoc(collection(db, 'transactions'), {
    customerId,
    ...txnData,
    pointsEarned: points,
    createdAt: serverTimestamp(),
  });
  const custRef = doc(db, 'customers', customerId);
  const custSnap = await getDoc(custRef);
  if (custSnap.exists()) {
    const prev = custSnap.data();
    await updateDoc(custRef, {
      loyaltyPoints: (prev.loyaltyPoints || 0) + points,
      totalSpent: (prev.totalSpent || 0) + (txnData.amountAfterDiscount || 0),
      visitCount: (prev.visitCount || 0) + 1,
      lastVisit: serverTimestamp(),
    });
  }
  return { id: txnRef.id, pointsEarned: points };
}

export async function getCustomerTransactions(customerId) {
  // Fetch without orderBy to avoid index issues, sort client-side
  const q = query(collection(db, 'transactions'), where('customerId', '==', customerId));
  const snap = await getDocs(q);
  const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  return docs.sort((a, b) => {
    const ta = a.createdAt?.toDate?.() || new Date(0);
    const tb = b.createdAt?.toDate?.() || new Date(0);
    return tb - ta;
  });
}

export async function getAllTransactions() {
  const snap = await getDocs(collection(db, 'transactions'));
  const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  return docs.sort((a, b) => {
    const ta = a.createdAt?.toDate?.() || new Date(0);
    const tb = b.createdAt?.toDate?.() || new Date(0);
    return tb - ta;
  });
}


// ─── DASHBOARD STATS ─────────────────────────────────────────────────────────

export async function getDashboardStats() {
  const [custSnap, txnSnap] = await Promise.all([
    getDocs(collection(db, 'customers')),
    getDocs(collection(db, 'transactions')),
  ]);

  const customers = custSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  const transactions = txnSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const thisMonthTxns = transactions.filter(t => {
    const d = t.createdAt?.toDate?.() || new Date(t.createdAt || 0);
    return d >= monthStart && d <= monthEnd;
  });

  const currentMonthRevenue = thisMonthTxns.reduce(
    (sum, t) => sum + (parseFloat(t.amountAfterDiscount) || parseFloat(t.totalAmount) || 0), 0
  );
  const currentMonthVisits = thisMonthTxns.length;

  const totalRevenue = transactions.reduce(
    (sum, t) => sum + (parseFloat(t.amountAfterDiscount) || parseFloat(t.totalAmount) || 0), 0
  );

  const visitedCustomers = customers.filter(c => (c.visitCount || 0) >= 1);
  const repeats    = visitedCustomers.filter(c => (c.visitCount || 0) >= 2);
  const oneTimers  = visitedCustomers.filter(c => (c.visitCount || 0) === 1);
  const totalVisited = visitedCustomers.length;

  const repeatPct   = totalVisited > 0 ? Math.round((repeats.length   / totalVisited) * 100) : 0;
  const oneTimerPct = totalVisited > 0 ? Math.round((oneTimers.length / totalVisited) * 100) : 0;

  const totalPoints = customers.reduce((sum, c) => sum + (c.loyaltyPoints || 0), 0);

  return {
    totalClients: customers.length,
    currentMonthRevenue,
    currentMonthVisits,
    totalRevenue,
    repeatCount: repeats.length,
    repeatPct,
    oneTimerCount: oneTimers.length,
    oneTimerPct,
    totalPoints,
    monthName: now.toLocaleString('en-IN', { month: 'long' }),
  };
}

// ─── STAFF ────────────────────────────────────────────────────────────────────

export async function getStaff() {
  const snap = await getDocs(collection(db, 'staff'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function addStaff(data) {
  return await addDoc(collection(db, 'staff'), { ...data, createdAt: serverTimestamp() });
}

export async function deleteStaff(id) {
  await deleteDoc(doc(db, 'staff', id));
}

// ─── SERVICE PRICE LIST ───────────────────────────────────────────────────────

export async function getServicePrices() {
  const snap = await getDocs(collection(db, 'servicePrices'));
  if (snap.empty) return DEFAULT_SERVICE_PRICES;

  const storedDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const storedMap = {};
  storedDocs.forEach(s => { storedMap[s.name] = s; });

  return DEFAULT_SERVICE_PRICES.map(def => {
    const s = storedMap[def.name];
    if (!s) return def; // not in Firestore yet — use default

    // Handle legacy single-price format (old 'price' field, no priceF/priceM)
    const isLegacy = s.priceF === undefined && s.priceM === undefined && s.price !== undefined;

    return {
      ...def,
      id: s.id,
      // If legacy format: use stored price for both genders
      // If new format: use stored priceF/priceM, fall back to default if missing
      priceF: isLegacy ? s.price : (s.priceF !== undefined ? s.priceF : def.priceF),
      priceM: isLegacy ? s.price : (s.priceM !== undefined ? s.priceM : def.priceM),
    };
  }).concat(
    storedDocs
      .filter(s => !DEFAULT_SERVICE_PRICES.find(d => d.name === s.name))
      .map(s => ({
        ...s,
        gender: s.gender || 'unisex',
        priceF: s.priceF !== undefined ? s.priceF : (s.price || 0),
        priceM: s.priceM !== undefined ? s.priceM : (s.price || 0),
      }))
  );
}

// Synchronous helper — returns the correct price for a service given customer gender
export function getServicePrice(svc, gender) {
  if (!svc) return 0;
  if (gender === 'male' || gender === 'Male') return svc.priceM ?? svc.price ?? 0;
  return svc.priceF ?? svc.price ?? 0;
}

// priceType: 'priceF' | 'priceM'
export async function saveServicePrice(name, priceValue, priceType = 'priceF') {
  const parsed = parseFloat(priceValue) || 0;
  const allSnap = await getDocs(collection(db, 'servicePrices'));
  if (allSnap.empty) {
    // First time — initialise all defaults to Firestore
    await Promise.all(DEFAULT_SERVICE_PRICES.map(svc =>
      addDoc(collection(db, 'servicePrices'), {
        name: svc.name,
        gender: svc.gender || 'unisex',
        priceF: svc.name === name && priceType === 'priceF' ? parsed : (svc.priceF || 0),
        priceM: svc.name === name && priceType === 'priceM' ? parsed : (svc.priceM || 0),
      })
    ));
    return;
  }
  const snap = await getDocs(query(collection(db, 'servicePrices'), where('name', '==', name)));
  if (!snap.empty) {
    await updateDoc(doc(db, 'servicePrices', snap.docs[0].id), { [priceType]: parsed });
  } else {
    const def = DEFAULT_SERVICE_PRICES.find(d => d.name === name) || {};
    await addDoc(collection(db, 'servicePrices'), {
      name, gender: def.gender || 'unisex',
      priceF: priceType === 'priceF' ? parsed : (def.priceF || 0),
      priceM: priceType === 'priceM' ? parsed : (def.priceM || 0),
    });
  }
}

export async function addNewService(name, priceF = 0, priceM = 0, gender = 'unisex') {
  const snap = await getDocs(query(collection(db, 'servicePrices'), where('name', '==', name)));
  if (!snap.empty) throw new Error('Service already exists');
  await addDoc(collection(db, 'servicePrices'), {
    name: name.trim(),
    gender,
    priceF: parseFloat(priceF) || 0,
    priceM: parseFloat(priceM) || 0,
  });
}

export async function deleteService(id) {
  await deleteDoc(doc(db, 'servicePrices', id));
}


// ─── APPOINTMENTS ────────────────────────────────────────────────────────────

export async function getAppointmentsByDate(dateStr) {
  // Fetch all and filter client-side to avoid needing a Firestore index
  const snap = await getDocs(collection(db, 'appointments'));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(a => a.date === dateStr)
    .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
}

export async function getAppointmentsByWeek(dates) {
  const dateSet = new Set(dates);
  const snap = await getDocs(collection(db, 'appointments'));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .filter(a => dateSet.has(a.date))
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.startTime || '').localeCompare(b.startTime || ''));
}

export async function addAppointment(data) {
  return addDoc(collection(db, 'appointments'), {
    ...data,
    status: 'confirmed',
    createdAt: serverTimestamp(),
  });
}

export async function updateAppointmentStatus(id, status) {
  await updateDoc(doc(db, 'appointments', id), { status });
}

export async function deleteAppointment(id) {
  await deleteDoc(doc(db, 'appointments', id));
}

export async function clearPastAppointments() {
  // Fetch all and filter client-side — no index needed
  const today = new Date().toISOString().split('T')[0];
  const snap = await getDocs(collection(db, 'appointments'));
  const old = snap.docs.filter(d => {
    const data = d.data();
    return data.date < today && ['done', 'cancelled'].includes(data.status);
  });
  await Promise.all(old.map(d => deleteDoc(doc(db, 'appointments', d.id))));
  return old.length;
}

// ─── SERVICE LIST & DEFAULT PRICES ───────────────────────────────────────────

// gender: 'unisex' | 'female' | 'male'
// Prices from Matrix Beauty Lounge official price menu (PDF)
export const DEFAULT_SERVICE_PRICES = [

  // ── MEN'S SERVICES ─────────────────────────────────────────────────────
  { name: 'Beard', priceF: null, priceM: 70, gender: 'male' },
  { name: 'Haircut', priceF: 400, priceM: 150, gender: 'unisex' },
  { name: 'Head Massage', priceF: 350, priceM: 250, gender: 'unisex' },
  { name: 'Hair Spa (Loreal/Matrix)', priceF: 800, priceM: 600, gender: 'unisex' },
  { name: 'Hair Colour (Loreal/Matrix)', priceF: 1000, priceM: 450, gender: 'unisex' },
  { name: 'Hair Colour (Schwarzkopf)', priceF: 1200, priceM: 700, gender: 'unisex' },
  { name: 'Dandruff Treatment', priceF: 1050, priceM: 800, gender: 'unisex' },
  { name: 'Hair Spa (Schwarzkopf)', priceF: 1200, priceM: 900, gender: 'unisex' },
  { name: 'Hair Fall Treatment', priceF: 1700, priceM: 1000, gender: 'unisex' },
  { name: 'Hair Spa + Dandruff Treatment', priceF: 1100, priceM: 1100, gender: 'unisex' },
  { name: 'Hair Spa + Hairfall Treatment', priceF: 1200, priceM: 1200, gender: 'unisex' },
  { name: 'Beard Colour', priceF: null, priceM: 200, gender: 'male' },
  { name: 'Bigen Beard Colour', priceF: null, priceM: 250, gender: 'male' },

  // ── WOMEN'S HAIR ───────────────────────────────────────────────────────
  { name: 'Hairwash + Masq', priceF: 250, priceM: null, gender: 'female' },
  { name: 'Hair Trimming', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Baby Haircut (With Hairwash)', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Hairwash + Blow Dry', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Haircut (With Hairwash)', priceF: 400, priceM: null, gender: 'female' },
  { name: 'Deep Conditioning', priceF: 1000, priceM: null, gender: 'female' },

  // ── HAIR TREATMENTS (Women) ────────────────────────────────────────────
  { name: 'Hair Spa (Wella)', priceF: 1200, priceM: null, gender: 'female' },
  { name: 'Hair Spa (Cadiveu)', priceF: 1800, priceM: null, gender: 'female' },
  { name: 'Hair Spa (Sia Butter)', priceF: 2500, priceM: null, gender: 'female' },
  { name: 'Keratin', priceF: 3000, priceM: null, gender: 'female' },
  { name: 'Botox', priceF: 4000, priceM: null, gender: 'female' },
  { name: 'Smoothing', priceF: 4000, priceM: null, gender: 'female' },
  { name: 'Straightening', priceF: 4500, priceM: null, gender: 'female' },
  { name: 'Nanoplatia', priceF: 4500, priceM: null, gender: 'female' },
  { name: 'Protein Therapy', priceF: 6000, priceM: null, gender: 'female' },
  { name: 'Kerasmooth', priceF: 7000, priceM: null, gender: 'female' },
  { name: 'Rebonding', priceF: 4500, priceM: null, gender: 'female' },

  // ── HAIR COLOUR ────────────────────────────────────────────────────────
  { name: 'Funky Colour Highlights', priceF: 500, priceM: null, gender: 'female' },
  { name: 'Highlights', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Root Touchup (Matrix/Loreal)', priceF: 1000, priceM: null, gender: 'female' },
  { name: 'Root Touchup (Schwarzkopf)', priceF: 1200, priceM: null, gender: 'female' },
  { name: 'Global Colour', priceF: 3000, priceM: null, gender: 'female' },
  { name: 'Global + Highlights', priceF: 5000, priceM: null, gender: 'female' },
  { name: 'Balayage', priceF: 5000, priceM: null, gender: 'female' },

  // ── WOMEN'S WAXING — White Chocolate ──────────────────────────────────
  { name: 'Full Legs (White Choc)', priceF: 600, priceM: null, gender: 'female' },
  { name: 'Half Legs (White Choc)', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Full Hand (White Choc)', priceF: 350, priceM: null, gender: 'female' },
  { name: 'Front/Back (White Choc)', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Full Body (White Choc)', priceF: 1250, priceM: null, gender: 'female' },
  // Reeca Wax
  { name: 'Full Legs (Reeca)', priceF: 1200, priceM: null, gender: 'female' },
  { name: 'Half Legs (Reeca)', priceF: 600, priceM: null, gender: 'female' },
  { name: 'Full Hand + Underarm (Reeca)', priceF: 550, priceM: null, gender: 'female' },
  { name: 'Front/Back (Reeca)', priceF: 400, priceM: null, gender: 'female' },
  { name: 'Full Body (Reeca)', priceF: 2150, priceM: null, gender: 'female' },
  // Other waxing
  { name: 'Face Wax', priceF: 250, priceM: null, gender: 'female' },
  { name: 'Bikini Wax', priceF: 1500, priceM: null, gender: 'female' },
  { name: 'Full Body Bleach', priceF: 2000, priceM: null, gender: 'female' },
  { name: 'Full Body Wax (Raaga)', priceF: 1750, priceM: null, gender: 'female' },
  { name: 'Body Polishing', priceF: 3000, priceM: null, gender: 'female' },

  // ── HAND WAX & NAILS ───────────────────────────────────────────────────
  { name: 'Hand Wax + Underarms (Honey)', priceF: 350, priceM: null, gender: 'female' },
  { name: 'Hand Wax Oil (Raaga Green Apple)', priceF: 450, priceM: null, gender: 'female' },
  { name: 'Hand Wax (Rica) + Underarms', priceF: 550, priceM: null, gender: 'female' },
  { name: 'Hand Wax D-Tan + Underarms', priceF: 600, priceM: null, gender: 'female' },
  { name: 'Mani/Pedi (VLCC)', priceF: 1000, priceM: null, gender: 'female' },
  { name: 'Mani/Pedi (O3+)', priceF: 1200, priceM: null, gender: 'female' },
  { name: 'Heel Peel', priceF: 2000, priceM: null, gender: 'female' },
  { name: 'Hyfrequency Galvanic', priceF: 3000, priceM: null, gender: 'female' },
  { name: 'Acrylic Nail Art', priceF: 1000, priceM: null, gender: 'female' },
  { name: 'Gel Nail Art', priceF: 1500, priceM: null, gender: 'female' },

  // ── SKIN TREATMENT / THREADING ─────────────────────────────────────────
  { name: 'Upper Lips (Threading)', priceF: 20, priceM: null, gender: 'female' },
  { name: 'Forehead (Threading)', priceF: 10, priceM: null, gender: 'female' },
  { name: 'Upper Lips (Wax)', priceF: 30, priceM: null, gender: 'female' },
  { name: 'Threading (Full Face)', priceF: 50, priceM: null, gender: 'female' },
  { name: 'Chin (Wax)', priceF: 50, priceM: null, gender: 'female' },
  { name: 'Under Arms', priceF: 150, priceM: null, gender: 'female' },
  { name: 'Cheeks to Chin (Wax)', priceF: 250, priceM: null, gender: 'female' },
  { name: 'D-Tan (Ozone)', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Full Face', priceF: 500, priceM: null, gender: 'female' },

  // ── FACIALS ────────────────────────────────────────────────────────────
  { name: 'Face Bleach', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Neck Polishing', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Mask (All Types)', priceF: 300, priceM: null, gender: 'female' },
  { name: 'D-Tan (Raaga)', priceF: 350, priceM: null, gender: 'female' },
  { name: 'D-Tan (O3+)', priceF: 500, priceM: null, gender: 'female' },
  { name: 'Cleanup', priceF: 500, priceM: null, gender: 'female' },
  { name: 'Facial (Sara)', priceF: 1450, priceM: null, gender: 'female' },
  { name: "Facial (Nature's)", priceF: 1200, priceM: null, gender: 'female' },
  { name: 'Facial (Lotus)', priceF: 1500, priceM: null, gender: 'female' },
  { name: 'Facial (VLCC)', priceF: 1200, priceM: null, gender: 'female' },
  { name: 'Facial (Casmara)', priceF: 5000, priceM: null, gender: 'female' },
  { name: 'Hydra Facial (Premium)', priceF: 4000, priceM: null, gender: 'female' },
  { name: 'Facial (O3+)', priceF: 1500, priceM: null, gender: 'female' },
  { name: 'O3+ Radiance', priceF: 2000, priceM: null, gender: 'female' },
  { name: 'O3+ Diamond', priceF: 2500, priceM: null, gender: 'female' },

  // ── MAKEUP ─────────────────────────────────────────────────────────────
  { name: 'Party Makeup', priceF: 1500, priceM: null, gender: 'female' },
  { name: 'Engagement Makeup', priceF: 4000, priceM: null, gender: 'female' },
  { name: 'Sangeet Makeup', priceF: 4000, priceM: null, gender: 'female' },
  { name: 'Mehendi Makeup', priceF: 4000, priceM: null, gender: 'female' },
  { name: 'Reception Makeup', priceF: 4000, priceM: null, gender: 'female' },
  { name: 'Bridal Makeup (Kraylon)', priceF: 6000, priceM: null, gender: 'female' },
  { name: 'Bridal Makeup (HD)', priceF: 9000, priceM: null, gender: 'female' },
  { name: 'Bridal Makeup (Exclusive)', priceF: 12000, priceM: null, gender: 'female' },
  { name: 'Air Brush Makeup', priceF: 20000, priceM: null, gender: 'female' },
  { name: 'Eyes Makeup', priceF: 500, priceM: null, gender: 'female' },
  { name: 'Draping', priceF: 300, priceM: null, gender: 'female' },
  { name: 'Hair Style', priceF: 500, priceM: null, gender: 'female' },
  { name: 'Groom Makeup (Kyaolan)', priceF: null, priceM: 1800, gender: 'male' },
  { name: 'Groom Makeup (Feature Correction)', priceF: null, priceM: 2600, gender: 'male' },
  { name: 'Groom Makeup (Mac)', priceF: null, priceM: 3600, gender: 'male' },
  { name: 'Groom Makeup (Mac Advanced)', priceF: null, priceM: 4500, gender: 'male' },

  // ── PACKAGES ───────────────────────────────────────────────────────────
  { name: 'Silver Package', priceF: 6500, priceM: null, gender: 'female' },
  { name: 'Gold Package', priceF: 8000, priceM: null, gender: 'female' },
  { name: 'Platinum Package', priceF: 12000, priceM: null, gender: 'female' },
  { name: 'Groom Package', priceF: null, priceM: 7000, gender: 'male' },
];

export const SERVICE_LIST = DEFAULT_SERVICE_PRICES.map(s => s.name);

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
export const DEFAULT_SERVICE_PRICES = [
  // ── Hair Services ──────────────────────────────────────────────────────
  { name: 'Haircut', priceF: 400, priceM: 200, gender: 'unisex' },
  { name: 'Hair Color', priceF: 1200, priceM: 800, gender: 'unisex' },
  { name: 'Highlights', priceF: 2500, priceM: null, gender: 'female' },
  { name: 'Balayage', priceF: 4000, priceM: null, gender: 'female' },
  { name: 'Keratin Treatment', priceF: 3500, priceM: 2500, gender: 'unisex' },
  { name: 'Hair Spa', priceF: 800, priceM: 600, gender: 'unisex' },
  { name: 'Blow Dry', priceF: 400, priceM: null, gender: 'female' },
  { name: 'Hair Straightening', priceF: 3000, priceM: null, gender: 'female' },
  { name: 'Hair Rebonding', priceF: 4500, priceM: null, gender: 'female' },
  // ── Skin Services ──────────────────────────────────────────────────────
  { name: 'Facial', priceF: 900, priceM: 700, gender: 'unisex' },
  { name: 'Cleanup', priceF: 500, priceM: 400, gender: 'unisex' },
  { name: 'De-tan', priceF: 600, priceM: 500, gender: 'unisex' },
  { name: 'Skin Treatment', priceF: 1200, priceM: 1000, gender: 'unisex' },
  // ── Threading & Waxing ─────────────────────────────────────────────────
  { name: 'Threading', priceF: 100, priceM: null, gender: 'female' },
  { name: 'Waxing', priceF: 700, priceM: null, gender: 'female' },
  // ── Nails ──────────────────────────────────────────────────────────────
  { name: 'Manicure', priceF: 500, priceM: 400, gender: 'unisex' },
  { name: 'Pedicure', priceF: 600, priceM: 500, gender: 'unisex' },
  { name: 'Nail Art', priceF: 800, priceM: null, gender: 'female' },
  { name: 'Nail Extensions', priceF: 1500, priceM: null, gender: 'female' },
  // ── Makeup ─────────────────────────────────────────────────────────────
  { name: 'Bridal Makeup', priceF: 8000, priceM: null, gender: 'female' },
  { name: 'Party Makeup', priceF: 3000, priceM: null, gender: 'female' },
  // ── General ────────────────────────────────────────────────────────────
  { name: 'Head Massage', priceF: 400, priceM: 350, gender: 'unisex' },
  { name: 'Beard Trim', priceF: null, priceM: 150, gender: 'male' },
  { name: 'Beard Shaping', priceF: null, priceM: 250, gender: 'male' },
  { name: 'Shave', priceF: null, priceM: 200, gender: 'male' },
];

// Helper: get price for a service based on customer gender
// Falls back to female price if gender unknown
export function getServicePrice(svc, customerGender) {
  const g = (customerGender || '').toLowerCase();
  // Legacy single price support
  if (svc.priceF === undefined && svc.priceM === undefined) {
    return svc.price || 0;
  }
  if (g === 'male') {
    // Male customer — use male price if set, else fall back to female
    if (svc.priceM !== null && svc.priceM !== undefined && svc.priceM > 0) return svc.priceM;
    return svc.priceF || 0;
  }
  // Female / non-binary / unknown — use female price
  return svc.priceF !== null && svc.priceF !== undefined ? svc.priceF : (svc.priceM || 0);
}

export const SERVICE_LIST = DEFAULT_SERVICE_PRICES.map(s => s.name);

// src/lib/db.js
import { db } from './firebase';
import {
  collection, addDoc, getDocs, getDoc, doc,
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

// ─── STAFF ────────────────────────────────────────────────────────────────────

export async function getStaff() {
  const snap = await getDocs(collection(db, 'staff'));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function addStaff(data) {
  return await addDoc(collection(db, 'staff'), { ...data, createdAt: serverTimestamp() });
}

export async function deleteStaff(id) {
  const { deleteDoc } = await import('firebase/firestore');
  await deleteDoc(doc(db, 'staff', id));
}

// ─── SERVICE PRICE LIST ───────────────────────────────────────────────────────

export async function getServicePrices() {
  const snap = await getDocs(collection(db, 'servicePrices'));
  if (snap.empty) return DEFAULT_SERVICE_PRICES;
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function saveServicePrice(name, price) {
  const snap = await getDocs(query(collection(db, 'servicePrices'), where('name', '==', name)));
  if (!snap.empty) {
    await updateDoc(doc(db, 'servicePrices', snap.docs[0].id), { price });
  } else {
    await addDoc(collection(db, 'servicePrices'), { name, price });
  }
}

// ─── SERVICE LIST & DEFAULT PRICES ───────────────────────────────────────────

export const DEFAULT_SERVICE_PRICES = [
  { name: 'Haircut', price: 300 },
  { name: 'Hair Color', price: 1200 },
  { name: 'Highlights', price: 2500 },
  { name: 'Balayage', price: 4000 },
  { name: 'Keratin Treatment', price: 3500 },
  { name: 'Hair Spa', price: 800 },
  { name: 'Blow Dry', price: 400 },
  { name: 'Hair Straightening', price: 3000 },
  { name: 'Hair Rebonding', price: 4500 },
  { name: 'Facial', price: 900 },
  { name: 'Cleanup', price: 500 },
  { name: 'De-tan', price: 600 },
  { name: 'Threading', price: 100 },
  { name: 'Waxing', price: 700 },
  { name: 'Manicure', price: 500 },
  { name: 'Pedicure', price: 600 },
  { name: 'Nail Art', price: 800 },
  { name: 'Nail Extensions', price: 1500 },
  { name: 'Bridal Makeup', price: 8000 },
  { name: 'Party Makeup', price: 3000 },
  { name: 'Skin Treatment', price: 1200 },
  { name: 'Head Massage', price: 400 },
];

export const SERVICE_LIST = DEFAULT_SERVICE_PRICES.map(s => s.name);

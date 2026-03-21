// src/lib/db.js
import { db } from './firebase';
import {
  collection, addDoc, getDocs, getDoc, doc,
  query, where, orderBy, updateDoc, serverTimestamp
} from 'firebase/firestore';

// ─── CUSTOMERS ───────────────────────────────────────────────────────────────

export async function addCustomer(data) {
  const ref = await addDoc(collection(db, 'customers'), {
    ...data,
    loyaltyPoints: 0,
    totalSpent: 0,
    visitCount: 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function searchCustomers(term) {
  // Search by mobile number or name
  const snap = await getDocs(collection(db, 'customers'));
  const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const t = term.toLowerCase().trim();
  return all.filter(c =>
    c.mobile?.includes(t) ||
    c.firstName?.toLowerCase().includes(t) ||
    c.lastName?.toLowerCase().includes(t) ||
    `${c.firstName} ${c.lastName}`.toLowerCase().includes(t)
  );
}

export async function getCustomer(id) {
  const snap = await getDoc(doc(db, 'customers', id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function getAllCustomers() {
  const snap = await getDocs(query(collection(db, 'customers'), orderBy('createdAt', 'desc')));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ─── TRANSACTIONS ─────────────────────────────────────────────────────────────

export async function addTransaction(customerId, txnData) {
  const points = Math.floor(txnData.amountAfterDiscount * 0.02);
  
  const txnRef = await addDoc(collection(db, 'transactions'), {
    customerId,
    ...txnData,
    pointsEarned: points,
    createdAt: serverTimestamp(),
  });

  // Update customer summary
  const custRef = doc(db, 'customers', customerId);
  const custSnap = await getDoc(custRef);
  if (custSnap.exists()) {
    const prev = custSnap.data();
    await updateDoc(custRef, {
      loyaltyPoints: (prev.loyaltyPoints || 0) + points,
      totalSpent: (prev.totalSpent || 0) + txnData.amountAfterDiscount,
      visitCount: (prev.visitCount || 0) + 1,
      lastVisit: serverTimestamp(),
    });
  }

  return { id: txnRef.id, pointsEarned: points };
}

export async function getCustomerTransactions(customerId) {
  const q = query(
    collection(db, 'transactions'),
    where('customerId', '==', customerId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function getAllTransactions() {
  const snap = await getDocs(query(collection(db, 'transactions'), orderBy('createdAt', 'desc')));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ─── SERVICES ────────────────────────────────────────────────────────────────

export const SERVICE_LIST = [
  'Haircut', 'Hair Color', 'Highlights', 'Balayage', 'Keratin Treatment',
  'Hair Spa', 'Blow Dry', 'Hair Straightening', 'Hair Rebonding',
  'Facial', 'Cleanup', 'De-tan', 'Threading', 'Waxing',
  'Manicure', 'Pedicure', 'Nail Art', 'Nail Extensions',
  'Bridal Makeup', 'Party Makeup', 'Skin Treatment', 'Head Massage',
];

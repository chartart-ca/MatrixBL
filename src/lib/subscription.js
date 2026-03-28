// src/lib/subscription.js
import { db } from './firebase';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

export const SUBSCRIPTION_CONFIG = {
  trialDays: 30,
  monthlyFee: 2499,
  upiId: 'digisolutions@upi',
  upiName: 'Digi Solutions',
  supportContact: '+91 98765 43210',
  supportWhatsApp: '919876543210',
  productName: 'Matrix Beauty Lounge',
};

export async function getSubscription() {
  const snap = await getDoc(doc(db, 'settings', 'subscription'));
  if (!snap.exists()) {
    const now = new Date();
    const trialEnd = new Date(now);
    trialEnd.setDate(trialEnd.getDate() + SUBSCRIPTION_CONFIG.trialDays);
    const sub = {
      status: 'trial',
      trialStartDate: now.toISOString(),
      trialEndDate: trialEnd.toISOString(),
      paidUntil: null,
      lastPaymentDate: null,
      lastPaymentAmount: null,
      pendingPaymentRequest: false,
      pendingUTR: null,
      pendingAmount: null,
      pendingNote: null,
      paymentHistory: [],
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'settings', 'subscription'), sub);
    return sub;
  }
  return { id: snap.id, ...snap.data() };
}

export function evaluateStatus(sub) {
  if (!sub) return { active: false, status: 'unknown', daysLeft: 0 };
  const now = new Date();

  if (sub.status === 'trial') {
    const trialEnd = new Date(sub.trialEndDate);
    const daysLeft = Math.ceil((trialEnd - now) / 86400000);
    if (now > trialEnd) return { active: false, status: 'trial_expired', daysLeft: 0, trialEnd };
    return { active: true, status: 'trial', daysLeft, trialEnd, warningMode: daysLeft <= 5 };
  }

  if (sub.status === 'active') {
    const paidUntil = new Date(sub.paidUntil);
    const daysLeft = Math.ceil((paidUntil - now) / 86400000);
    if (now > paidUntil) return { active: false, status: 'expired', daysLeft: 0, paidUntil };
    return { active: true, status: 'active', daysLeft, paidUntil, warningMode: daysLeft <= 5 };
  }

  if (sub.status === 'suspended') return { active: false, status: 'suspended', daysLeft: 0 };
  return { active: false, status: 'unknown', daysLeft: 0 };
}

export async function submitPaymentRequest(utrNumber, amount, note) {
  await updateDoc(doc(db, 'settings', 'subscription'), {
    pendingPaymentRequest: true,
    pendingUTR: utrNumber,
    pendingAmount: amount,
    pendingNote: note,
    pendingSubmittedAt: serverTimestamp(),
  });
}

export function getNextBillingDate() {
  const now = new Date();
  let d = new Date(now.getFullYear(), now.getMonth(), 10);
  if (now.getDate() >= 10) d = new Date(now.getFullYear(), now.getMonth() + 1, 10);
  return d;
}

export function formatDate(val) {
  if (!val) return '—';
  const d = val?.toDate ? val.toDate() : new Date(val);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

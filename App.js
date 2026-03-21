// src/lib/birthday.js
import { db } from './firebase';
import { doc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export function currentMonthName() { return MONTHS[new Date().getMonth()]; }
export function currentYear() { return new Date().getFullYear(); }

function daysSince(ts) {
  if (!ts) return 0;
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

// ─── MAIN ELIGIBILITY CHECK ──────────────────────────────────────────────────
// Returns eligibility object — NO coupon codes, just eligibility status
export function checkBirthdayEligibility(customer) {
  const thisMonth = currentMonthName();
  const thisYear = currentYear();

  if (!customer.dobMonth || customer.dobMonth !== thisMonth) {
    return { eligible: false, isBirthdayMonth: false };
  }

  // Must be registered 60+ days
  const regDays = daysSince(customer.createdAt);
  if (regDays < 60) {
    return {
      eligible: false, isBirthdayMonth: true,
      reason: `Account must be at least 60 days old (${60 - regDays} days remaining).`,
      daysRemaining: 60 - regDays,
    };
  }

  // DOB field must be 60+ days since last update
  const dobUpdateTs = customer.dobUpdatedAt || customer.createdAt;
  const dobDays = daysSince(dobUpdateTs);
  if (dobDays < 60) {
    return {
      eligible: false, isBirthdayMonth: true,
      reason: `Birthday was recently updated. Wait ${60 - dobDays} more days.`,
      daysRemaining: 60 - dobDays,
    };
  }

  // Already redeemed this year?
  if (customer.bdayDiscountRedeemedYear === thisYear) {
    return {
      eligible: false, isBirthdayMonth: true,
      alreadyRedeemed: true,
      reason: `Birthday discount already used in ${thisYear}. Available again next year.`,
    };
  }

  // DOB updated AFTER redemption this year? (fraud check)
  if (customer.bdayDiscountRedeemedYear) {
    const dobUpdateDate = dobUpdateTs.toDate ? dobUpdateTs.toDate() : new Date(dobUpdateTs);
    const redemptionDate = customer.bdayDiscountRedeemedAt?.toDate
      ? customer.bdayDiscountRedeemedAt.toDate()
      : customer.bdayDiscountRedeemedAt ? new Date(customer.bdayDiscountRedeemedAt) : null;
    if (redemptionDate && dobUpdateDate > redemptionDate) {
      return {
        eligible: false, isBirthdayMonth: true, fraudFlag: true,
        reason: `Birthday was updated after discount was already redeemed this year.`,
      };
    }
  }

  return {
    eligible: true,
    isBirthdayMonth: true,
    discountPercent: 20,
    reason: null,
  };
}

// ─── MARK REDEEMED ────────────────────────────────────────────────────────────
export async function markBirthdayDiscountRedeemed(customerId) {
  await updateDoc(doc(db, 'customers', customerId), {
    bdayDiscountRedeemedYear: currentYear(),
    bdayDiscountRedeemedAt: serverTimestamp(),
  });
}

// ─── UPDATE DOB (tracks update timestamp for fraud prevention) ────────────────
export async function updateCustomerDOB(customerId, dobMonth, dobDay) {
  await updateDoc(doc(db, 'customers', customerId), {
    dobMonth, dobDay,
    dobUpdatedAt: serverTimestamp(),
  });
}

// ─── GET BIRTHDAY CUSTOMERS FOR THIS MONTH ────────────────────────────────────
export function filterBirthdayCustomers(customers) {
  return customers.filter(c => c.dobMonth === currentMonthName());
}

// ─── BIRTHDAY WHATSAPP MESSAGE (no coupon) ───────────────────────────────────
export function generateBirthdayMessage(customer) {
  return `🎂 *Happy Birthday, ${customer.firstName}!* 🎉\n\nWishing you a fabulous birthday from all of us at *Matrix Beauty Lounge*! 💛✨\n\nAs our special gift to you, enjoy a *20% discount* on ALL services this month — just walk in and our staff will apply it for you automatically!\n\nNo code needed. We can't wait to pamper you! 💅🌸\n\n— Team Matrix Beauty Lounge`;
}

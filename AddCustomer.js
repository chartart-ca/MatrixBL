// src/lib/birthday.js
// ─── BIRTHDAY DISCOUNT SYSTEM ────────────────────────────────────────────────
// Rules:
// 1. Customer's birthday month must match current month
// 2. Customer must have been registered AND dobUpdatedAt must be 60+ days ago
// 3. Discount redeemable ONCE per calendar year
// 4. If discount already redeemed this year, DOB update cannot re-trigger it
// 5. Unique coupon code generated per customer per year

import { db } from './firebase';
import { doc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

// Generate a deterministic coupon code: MBL-{YEAR}-{LAST6OFID}
export function generateCouponCode(customerId, year) {
  const suffix = customerId.slice(-6).toUpperCase();
  return `MBL-${year}-${suffix}`;
}

// Returns current month name
export function currentMonthName() {
  return MONTHS[new Date().getMonth()];
}

export function currentYear() {
  return new Date().getFullYear();
}

// Days since a Firestore timestamp or ISO string
function daysSince(ts) {
  if (!ts) return 0;
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

// ─── MAIN ELIGIBILITY CHECK ──────────────────────────────────────────────────
// Returns an object describing the customer's birthday discount status
export function checkBirthdayEligibility(customer) {
  const now = new Date();
  const thisMonth = MONTHS[now.getMonth()];
  const thisYear = now.getFullYear();

  // 1. Does birthday month match current month?
  if (!customer.dobMonth || customer.dobMonth !== thisMonth) {
    return { eligible: false, reason: null, coupon: null };
  }

  // 2. Check registration age — must be 60+ days
  const regDays = daysSince(customer.createdAt);
  if (regDays < 60) {
    return {
      eligible: false,
      reason: `Account must be at least 60 days old to avail birthday discount (${60 - regDays} days remaining).`,
      coupon: null,
      isBirthdayMonth: true,
    };
  }

  // 3. Check DOB field update age — must be 60+ days since last update
  const dobUpdateTs = customer.dobUpdatedAt || customer.createdAt;
  const dobDays = daysSince(dobUpdateTs);
  if (dobDays < 60) {
    return {
      eligible: false,
      reason: `Birthday date was recently updated. Must wait 60 days from update to avail discount (${60 - dobDays} days remaining).`,
      coupon: null,
      isBirthdayMonth: true,
    };
  }

  // 4. Already redeemed this year?
  const redemptionYear = customer.bdayDiscountRedeemedYear;
  if (redemptionYear === thisYear) {
    return {
      eligible: false,
      reason: `Birthday discount already redeemed in ${thisYear}. Available again next year.`,
      coupon: generateCouponCode(customer.id, thisYear),
      isBirthdayMonth: true,
      alreadyRedeemed: true,
    };
  }

  // 5. Was DOB updated AFTER a redemption this year? (fraud check)
  if (customer.bdayDiscountRedeemedYear) {
    const dobUpdateDate = dobUpdateTs.toDate ? dobUpdateTs.toDate() : new Date(dobUpdateTs);
    const redemptionDate = customer.bdayDiscountRedeemedAt?.toDate
      ? customer.bdayDiscountRedeemedAt.toDate()
      : customer.bdayDiscountRedeemedAt
      ? new Date(customer.bdayDiscountRedeemedAt)
      : null;

    if (redemptionDate && dobUpdateDate > redemptionDate) {
      return {
        eligible: false,
        reason: `Birthday was updated after discount was redeemed. This discount cannot be applied again this year.`,
        coupon: null,
        isBirthdayMonth: true,
        fraudFlag: true,
      };
    }
  }

  // ✅ All checks passed — eligible!
  return {
    eligible: true,
    reason: null,
    coupon: generateCouponCode(customer.id, thisYear),
    isBirthdayMonth: true,
    discountPercent: 20,
  };
}

// ─── MARK AS REDEEMED ────────────────────────────────────────────────────────
export async function markBirthdayDiscountRedeemed(customerId) {
  const ref = doc(db, 'customers', customerId);
  await updateDoc(ref, {
    bdayDiscountRedeemedYear: currentYear(),
    bdayDiscountRedeemedAt: serverTimestamp(),
  });
}

// ─── UPDATE DOB (tracks timestamp for fraud prevention) ──────────────────────
export async function updateCustomerDOB(customerId, dobMonth, dobDay) {
  const ref = doc(db, 'customers', customerId);
  await updateDoc(ref, {
    dobMonth,
    dobDay,
    dobUpdatedAt: serverTimestamp(),
  });
}

// ─── GET BIRTHDAY CUSTOMERS FOR THIS MONTH ───────────────────────────────────
// Used in the Birthday Alerts dashboard
export function filterBirthdayCustomers(customers) {
  const thisMonth = currentMonthName();
  return customers.filter(c => c.dobMonth === thisMonth);
}

// ─── WHATSAPP MESSAGE TEMPLATE ───────────────────────────────────────────────
export function generateBirthdayMessage(customer, coupon) {
  const firstName = customer.firstName || 'Valued Client';
  return `🎂 *Happy Birthday, ${firstName}!* 🎉\n\nWishing you a wonderful birthday from all of us at *Matrix Beauty Lounge*! 💛\n\nAs our gift to you, enjoy a *20% discount* on all services this month!\n\n🎟️ Your exclusive coupon code:\n*${coupon}*\n\nSimply show this message at the salon to redeem.\n_Valid for the month of ${currentMonthName()} only. One-time use._\n\n✨ We can't wait to pamper you! Book your appointment today.\n\n— Team Matrix Beauty Lounge`;
}

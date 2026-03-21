// src/lib/whatsapp.js
// WhatsApp messaging utilities

export function waLink(mobile, message) {
  const cleaned = String(mobile).replace(/\D/g, '');
  const num = cleaned.startsWith('91') ? cleaned : `91${cleaned}`;
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(mobile, message) {
  window.open(waLink(mobile, message), '_blank');
}

// ─── RECEIPT MESSAGE ─────────────────────────────────────────────────────────
export function generateReceipt(customer, txn) {
  const date = txn.createdAt?.toDate
    ? txn.createdAt.toDate().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const serviceLines = (txn.serviceItems || [])
    .map(s => `  • ${s.name}${s.qty > 1 ? ` x${s.qty}` : ''} — ₹${(s.price * (s.qty||1)).toLocaleString('en-IN')}`)
    .join('\n');

  const discountLine = txn.totalDiscount > 0
    ? `\n🎟️ Discount: -₹${txn.totalDiscount.toLocaleString('en-IN')}${txn.birthdayCouponApplied ? ' (Birthday 20%)' : ''}`
    : '';

  return `✨ *Matrix Beauty Lounge*
📍 Your Salon of Trust

Dear *${customer.firstName}*, thank you for visiting us! 💛

📋 *Bill Receipt — ${date}*
━━━━━━━━━━━━━━━━━━━
${serviceLines}
━━━━━━━━━━━━━━━━━━━
💰 Subtotal: ₹${(txn.grossAmount||0).toLocaleString('en-IN')}${discountLine}
✅ *Total Paid: ₹${(txn.amountAfterDiscount||0).toLocaleString('en-IN')}*
💳 Payment: ${txn.paymentMethod}
⭐ Loyalty Points Earned: +${txn.pointsEarned || 0} pts
🏆 Total Points Balance: ${customer.loyaltyPoints || 0} pts
━━━━━━━━━━━━━━━━━━━
Stylist: ${txn.stylist || '—'}
${txn.notes ? `Note: ${txn.notes}` : ''}

We'd love to see you again! 🌸
Book your next appointment: Reply to this message
_Matrix Beauty Lounge_`;
}

// ─── BIRTHDAY MESSAGE ────────────────────────────────────────────────────────
export function generateBirthdayMessage(customer, coupon) {
  return `🎂 *Happy Birthday, ${customer.firstName}!* 🎉

Wishing you a fabulous birthday from all of us at *Matrix Beauty Lounge*! 💛✨

As our special gift to you, enjoy a *20% discount* on ALL services this month!

🎟️ Your exclusive coupon:
*${coupon}*

Just show this message when you visit. Valid for ${customer.dobMonth} only — one-time use.

Book now or walk in, we can't wait to pamper you! 💅🌸

— Team Matrix Beauty Lounge`;
}

// ─── CAMPAIGN MESSAGE ────────────────────────────────────────────────────────
export function generateCampaignMessage(template, customer) {
  return template
    .replace(/\{name\}/gi, customer.firstName || 'Valued Client')
    .replace(/\{fullname\}/gi, `${customer.firstName} ${customer.lastName}`)
    .replace(/\{points\}/gi, customer.loyaltyPoints || 0)
    .replace(/\{mobile\}/gi, customer.mobile || '')
    .replace(/\{month\}/gi, customer.dobMonth || '');
}

export const CAMPAIGN_TEMPLATES = [
  {
    id: 'bday',
    label: 'Birthday Offer',
    icon: '🎂',
    text: `🎂 Happy Birthday, {name}! 🎉\n\nCelebrate your special day at *Matrix Beauty Lounge* with an exclusive *20% off* on all services this month!\n\nBook now — reply to this message or walk in. We can't wait to see you! 💛\n\n— Team Matrix Beauty Lounge`,
  },
  {
    id: 'reactivation',
    label: 'We Miss You',
    icon: '💌',
    text: `Hi {name}! 💌\n\nWe've been missing you at *Matrix Beauty Lounge*! It's been a while since your last visit.\n\nCome back this week and enjoy *10% off* on any service — just for you! ✨\n\nBook your appointment today. See you soon! 🌸\n\n— Team Matrix Beauty Lounge`,
  },
  {
    id: 'festival',
    label: 'Festival Offer',
    icon: '🪔',
    text: `Hi {name}! 🪔✨\n\nFestive season is here and so are our special offers at *Matrix Beauty Lounge*!\n\nGet *15% off* on all beauty services this week. Look your best for the celebrations! 💅\n\nLimited slots — book now!\n\n— Team Matrix Beauty Lounge`,
  },
  {
    id: 'loyalty',
    label: 'Loyalty Reward',
    icon: '⭐',
    text: `Hi {name}! ⭐\n\nThank you for being a loyal client of *Matrix Beauty Lounge*!\n\nYou currently have *{points} loyalty points*. Did you know you can redeem these on your next visit?\n\nBook an appointment and let us pamper you! 💛\n\n— Team Matrix Beauty Lounge`,
  },
  {
    id: 'custom',
    label: 'Custom Message',
    icon: '✏️',
    text: `Hi {name}! 💛\n\n`,
  },
];

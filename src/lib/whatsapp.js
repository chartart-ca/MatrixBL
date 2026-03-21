// src/lib/whatsapp.js
export function waLink(mobile, message) {
  const cleaned = String(mobile).replace(/\D/g, '');
  const num = cleaned.startsWith('91') ? cleaned : `91${cleaned}`;
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(mobile, message) {
  window.open(waLink(mobile, message), '_blank');
}

// ─── RECEIPT ─────────────────────────────────────────────────────────────────
export function generateReceipt(customer, txn) {
  const date = txn.createdAt?.toDate
    ? txn.createdAt.toDate().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const serviceLines = (txn.serviceItems || [])
    .map(s => `  • ${s.name}${s.qty > 1 ? ` x${s.qty}` : ''} — ₹${(s.price * (s.qty || 1)).toLocaleString('en-IN')}`)
    .join('\n');

  const discountLines = [];
  if (txn.birthdayDiscount > 0) discountLines.push(`🎂 Birthday Discount (20%): -₹${txn.birthdayDiscount.toLocaleString('en-IN')}`);
  if (txn.discount > 0) discountLines.push(`🎟️ Discount: -₹${txn.discount.toLocaleString('en-IN')}`);

  return `✨ *Matrix Beauty Lounge*
━━━━━━━━━━━━━━━━━━━
Dear *${customer.firstName}*, thank you for visiting! 💛

📋 *Receipt — ${date}*
━━━━━━━━━━━━━━━━━━━
${serviceLines}
━━━━━━━━━━━━━━━━━━━
💰 Subtotal: ₹${(txn.grossAmount || 0).toLocaleString('en-IN')}${discountLines.length ? '\n' + discountLines.join('\n') : ''}
✅ *Total Paid: ₹${(txn.amountAfterDiscount || 0).toLocaleString('en-IN')}*
💳 Payment: ${txn.paymentMethod}
⭐ Points Earned: +${txn.pointsEarned || 0} pts
🏆 Total Balance: ${customer.loyaltyPoints || 0} pts
━━━━━━━━━━━━━━━━━━━
Stylist: ${txn.stylist || '—'}${txn.notes ? `\nNote: ${txn.notes}` : ''}

We'd love to see you again soon! 🌸
— *Matrix Beauty Lounge*`;
}

// ─── BIRTHDAY MESSAGE (no coupon) ────────────────────────────────────────────
export function generateBirthdayMessage(customer) {
  return `🎂 *Happy Birthday, ${customer.firstName}!* 🎉\n\nWishing you a fabulous birthday from all of us at *Matrix Beauty Lounge*! 💛✨\n\nAs our special gift, enjoy *20% off ALL services* this month — just walk in and we'll apply it for you!\n\nNo code needed. See you soon! 💅\n\n— Team Matrix Beauty Lounge`;
}

// ─── CAMPAIGN TEMPLATES ───────────────────────────────────────────────────────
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
    id: 'bday', label: 'Birthday Offer', icon: '🎂',
    text: `🎂 Happy Birthday, {name}! 🎉\n\nCelebrate your special day at *Matrix Beauty Lounge* with *20% off* all services this month — automatically applied, no code needed!\n\nBook now or walk in. We can't wait to see you! 💛\n\n— Team Matrix Beauty Lounge`,
  },
  {
    id: 'reactivation', label: 'We Miss You', icon: '💌',
    text: `Hi {name}! 💌\n\nWe've been missing you at *Matrix Beauty Lounge*!\n\nCome back this week and enjoy *10% off* on any service. Just mention this message and we'll apply it at the counter. ✨\n\nSee you soon! 🌸\n\n— Team Matrix Beauty Lounge`,
  },
  {
    id: 'festival', label: 'Festival Offer', icon: '🪔',
    text: `Hi {name}! 🪔✨\n\nFestive season is here! Get *15% off* on all beauty services this week at *Matrix Beauty Lounge*.\n\nJust walk in — no code needed, we'll apply the discount for you! 💅\n\nLimited slots — book now!\n\n— Team Matrix Beauty Lounge`,
  },
  {
    id: 'loyalty', label: 'Loyalty Reward', icon: '⭐',
    text: `Hi {name}! ⭐\n\nThank you for being a valued client of *Matrix Beauty Lounge*!\n\nYou currently have *{points} loyalty points* — redeem them on your next visit for an instant discount!\n\nBook an appointment and let us pamper you! 💛\n\n— Team Matrix Beauty Lounge`,
  },
  {
    id: 'custom', label: 'Custom Message', icon: '✏️',
    text: `Hi {name}! 💛\n\n`,
  },
];

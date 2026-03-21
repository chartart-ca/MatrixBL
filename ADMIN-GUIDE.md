# Admin Guide — Subscription Management

## When a Customer Submits UTR

1. You get a WhatsApp message (or they submit via the portal)
2. Open your UPI app → check if payment arrived from their number
3. Verify amount = ₹2,199 and UTR matches what they submitted
4. If verified, go to Firebase Console and activate (see below)

---

## How to Activate a Customer's Subscription in Firebase (2 mins)

1. Go to **console.firebase.google.com**
2. Select your project → **Firestore Database**
3. Navigate to: **settings → subscription**
4. Click the **Edit (pencil)** icon on these fields:

| Field | Set to |
|---|---|
| `status` | `active` |
| `paidUntil` | `2026-04-22T00:00:00.000Z` (next month's date) |
| `pendingPaymentRequest` | `false` |
| `pendingUTR` | *(clear it)* |
| `lastPaymentDate` | today's date ISO string |
| `lastPaymentAmount` | `2199` |

5. Also add to `paymentHistory` array:
```json
{
  "date": "2026-03-22T10:00:00.000Z",
  "amount": 2199,
  "utr": "407123456789",
  "via": "Google Pay",
  "confirmedAt": "2026-03-22T10:05:00.000Z"
}
```

6. Click **Save** — customer's access restores the next time they refresh ✅

---

## Setting Your UPI Details

Open `src/lib/subscription.js` and update:
```js
upiId: 'yourname@upi',           // Your actual UPI ID
upiName: 'Your Name',            // Name as shown in UPI
supportContact: '+91 XXXXXXXXXX', // Your phone
supportWhatsApp: '91XXXXXXXXXX',  // Country code + number (no + sign)
```
Then push to GitHub → Vercel redeploys automatically.

---

## Trial Period

- Every new installation gets **30 days free trial** automatically
- No action needed from you
- After 30 days, they see the subscription wall

---

## Due Date Reminder

Subscriptions are due by the **10th of each month**.
The portal shows a warning banner 5 days before expiry.

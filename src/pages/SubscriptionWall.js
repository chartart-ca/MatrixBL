// src/pages/SubscriptionWall.js
import React, { useState } from 'react';
import { AlertCircle, CheckCircle, Clock, Copy, MessageCircle, Send } from 'lucide-react';
import { SUBSCRIPTION_CONFIG, formatDate, submitPaymentRequest } from '../lib/subscription';
import { useSubscription } from '../lib/SubscriptionContext';
import { useAuth } from '../lib/AuthContext';
import toast from 'react-hot-toast';

export default function SubscriptionWall({ subStatus }) {
  const { logout } = useAuth();
  const { subscription, refresh } = useSubscription();
  const [step, setStep] = useState('info');
  const [utr, setUtr] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const cfg = SUBSCRIPTION_CONFIG;
  const isPending = subscription?.pendingPaymentRequest;
  const isExpiredTrial = subStatus?.status === 'trial_expired';

  const copyUPI = () => {
    navigator.clipboard.writeText(cfg.upiId);
    toast.success('UPI ID copied!');
  };

  const openWhatsApp = () => {
    const msg = `Hi, I have paid ₹${cfg.monthlyFee} for Matrix Beauty Lounge subscription.\nUTR: ${utr || '[enter UTR]'}\nPlease activate my account.`;
    window.open(`https://wa.me/${cfg.supportWhatsApp}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleSubmit = async () => {
    if (!utr.trim()) { toast.error('Please enter your UTR / Transaction ID'); return; }
    setSubmitting(true);
    try {
      await submitPaymentRequest(utr.trim(), cfg.monthlyFee, note.trim());
      await refresh();
      setStep('pending');
      toast.success('Payment details submitted!');
    } catch {
      toast.error('Failed to submit. Please try again.');
    } finally { setSubmitting(false); }
  };

  return (
    <div className="login-page">
      <div className="login-bg" />
      <div className="login-bg-lines" />
      <div style={{ position: 'relative', width: '100%', maxWidth: '480px', padding: '16px' }}>
        <div className="login-card" style={{ width: '100%', maxWidth: '480px', padding: '36px 32px' }}>

          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: '22px' }}>
            <span style={{ fontSize: '30px', display: 'block', marginBottom: '8px' }}>♛</span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: 'var(--gold)', lineHeight: 1.2 }}>Matrix Beauty Lounge</div>
            <div style={{ fontSize: '9px', letterSpacing: '0.25em', textTransform: 'uppercase', color: 'var(--text-muted)', marginTop: '4px' }}>Staff Management Portal</div>
          </div>

          {/* Status Alert */}
          <div style={{ background: 'rgba(231,76,60,0.08)', border: '1px solid rgba(231,76,60,0.25)', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: '20px', display: 'flex', gap: '10px' }}>
            <AlertCircle size={15} style={{ color: '#e74c3c', flexShrink: 0, marginTop: 1 }} />
            <div>
              <p style={{ color: '#e74c3c', fontSize: '12px', fontWeight: 500, marginBottom: '2px' }}>
                {isExpiredTrial ? 'Free Trial Ended' : 'Subscription Expired'}
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '11px', lineHeight: 1.6 }}>
                {isExpiredTrial
                  ? 'Your 30-day free trial has ended. Subscribe to continue.'
                  : `Subscription expired on ${formatDate(subscription?.paidUntil)}. Renew to restore access.`}
              </p>
            </div>
          </div>

          {/* Pending state */}
          {(isPending || step === 'pending') ? (
            <div style={{ background: 'rgba(243,156,18,0.07)', border: '1px solid rgba(243,156,18,0.25)', borderRadius: 'var(--radius)', padding: '16px', marginBottom: '16px', textAlign: 'center' }}>
              <Clock size={22} style={{ color: '#f39c12', margin: '0 auto 10px' }} />
              <p style={{ color: '#f39c12', fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>Payment Under Verification</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '11px', lineHeight: 1.7, marginBottom: '10px' }}>
                Your UTR <span style={{ fontFamily: 'monospace', color: 'var(--gold)' }}>{subscription?.pendingUTR}</span> has been submitted. We'll verify and activate your account within a few hours.
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Need faster activation? WhatsApp us:</p>
              <button className="btn btn-ghost btn-sm" style={{ margin: '8px auto 0', gap: '6px', display: 'flex' }} onClick={openWhatsApp}>
                <MessageCircle size={13} /> WhatsApp Support
              </button>
              <button className="btn btn-ghost btn-sm" style={{ marginTop: '8px', width: '100%' }} onClick={refresh}>
                Check Again
              </button>
            </div>
          ) : (
            <>
              {step === 'info' && (
                <>
                  {/* Pricing */}
                  <div style={{ background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--radius)', padding: '14px 16px', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>Monthly Plan</span>
                      <div>
                        <span style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: 'var(--gold)' }}>₹2,199</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>/month</span>
                      </div>
                    </div>
                    <div style={{ borderTop: '1px solid rgba(201,168,76,0.1)', paddingTop: '8px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                      {['Unlimited clients', 'Birthday automation', 'WhatsApp receipts', 'Staff insights', 'Campaign manager', 'Cloud data storage'].map(f => (
                        <div key={f} style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                          <CheckCircle size={10} style={{ color: '#2ecc71', flexShrink: 0 }} />
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* UPI Payment */}
                  <div style={{ background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--radius)', padding: '14px 16px', marginBottom: '14px' }}>
                    <p style={{ fontSize: '9px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '10px' }}>
                      Step 1 — Pay via UPI
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div>
                        <p style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--gold)' }}>{cfg.upiId}</p>
                        <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>Google Pay · PhonePe · Paytm · Any UPI</p>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                          Amount: <strong>₹{cfg.monthlyFee}</strong> · Pay to: <strong>{cfg.upiName}</strong>
                        </p>
                      </div>
                      <button onClick={copyUPI} className="btn btn-ghost btn-sm" style={{ gap: '5px', flexShrink: 0 }}>
                        <Copy size={12} /> Copy
                      </button>
                    </div>
                  </div>

                  <button className="btn btn-gold w-full" onClick={() => setStep('submit')} style={{ gap: '8px' }}>
                    <Send size={14} /> I've Paid — Submit UTR
                  </button>
                </>
              )}

              {step === 'submit' && (
                <>
                  <div style={{ background: 'rgba(201,168,76,0.05)', border: '1px solid rgba(201,168,76,0.15)', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: '14px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.7 }}>
                    <p style={{ fontSize: '9px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '6px' }}>Step 2 — Submit Transaction ID</p>
                    After paying, enter the <strong style={{ color: 'var(--text-secondary)' }}>UTR / Transaction ID</strong> from your UPI app's payment confirmation screen.
                  </div>

                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label>UTR / Transaction ID <span className="required">*</span></label>
                    <input type="text" placeholder="12-digit transaction ID" value={utr}
                      onChange={e => setUtr(e.target.value)}
                      style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }} />
                    <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '5px' }}>
                      Find this in: UPI App → Transaction History → Payment to {cfg.upiName}
                    </p>
                  </div>

                  <div className="form-group" style={{ marginBottom: '16px' }}>
                    <label>Paid via (optional)</label>
                    <select value={note} onChange={e => setNote(e.target.value)}
                      style={{ background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--radius)', color: 'var(--text-primary)', padding: '10px 14px', fontSize: '14px', width: '100%', outline: 'none' }}>
                      <option value="">Select app</option>
                      <option>Google Pay</option>
                      <option>PhonePe</option>
                      <option>Paytm</option>
                      <option>BHIM</option>
                      <option>Bank UPI</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <button className="btn btn-gold w-full" onClick={handleSubmit} disabled={submitting} style={{ marginBottom: '10px' }}>
                    {submitting ? 'Submitting...' : 'Submit for Verification'}
                  </button>
                  <button className="btn btn-ghost w-full btn-sm" onClick={() => setStep('info')}>← Back</button>
                </>
              )}
            </>
          )}

          {/* Footer */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginTop: '18px', paddingTop: '14px', borderTop: '1px solid rgba(201,168,76,0.08)' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Support: {cfg.supportContact}</span>
            <button onClick={logout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '11px', fontFamily: 'var(--font-body)' }}>Sign out</button>
          </div>
        </div>
      </div>
    </div>
  );
}

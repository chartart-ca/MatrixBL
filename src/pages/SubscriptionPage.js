// src/pages/SubscriptionPage.js
import React, { useState } from 'react';
import { CheckCircle, AlertTriangle, Clock, Shield, MessageCircle, ChevronDown, ChevronUp, RefreshCw, Send, Copy } from 'lucide-react';
import { useSubscription } from '../lib/SubscriptionContext';
import { SUBSCRIPTION_CONFIG, formatDate, getNextBillingDate, submitPaymentRequest } from '../lib/subscription';
import toast from 'react-hot-toast';

export default function SubscriptionPage() {
  const { subscription, subStatus, refresh, loading } = useSubscription();
  const [showHistory, setShowHistory] = useState(false);
  const [utr, setUtr] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('monthly');
  const cfg = SUBSCRIPTION_CONFIG;
  const nextBilling = getNextBillingDate();
  const isPending = subscription?.pendingPaymentRequest;

  const isTrial = subStatus?.status === 'trial';
  const isActive = subStatus?.status === 'active';
  const isWarning = subStatus?.warningMode;

  const statusColor = isTrial ? '#f39c12' : isWarning ? '#f39c12' : '#2ecc71';
  const statusBg = isTrial ? 'rgba(243,156,18,0.08)' : isWarning ? 'rgba(243,156,18,0.08)' : 'rgba(39,174,96,0.08)';
  const statusBorder = isTrial ? 'rgba(243,156,18,0.25)' : isWarning ? 'rgba(243,156,18,0.25)' : 'rgba(39,174,96,0.25)';

  const openWhatsApp = () => {
    const msg = `Hi, I have paid ₹${cfg.monthlyFee} for Matrix Beauty Lounge subscription.\nUTR: ${utr || subscription?.pendingUTR || '[UTR]'}\nPlease activate my account.`;
    window.open(`https://wa.me/${cfg.supportWhatsApp}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleSubmit = async () => {
    if (!utr.trim()) { toast.error('Enter your UTR / Transaction ID'); return; }
    setSubmitting(true);
    try {
      const amount = selectedPlan === 'annual' ? cfg.annualFee : cfg.monthlyFee;
      await submitPaymentRequest(utr.trim(), amount, note + (selectedPlan === 'annual' ? ' [ANNUAL PLAN]' : ' [MONTHLY PLAN]'));
      await refresh();
      setUtr(''); setNote('');
      toast.success('Payment submitted! We\'ll verify and activate within a few hours.');
    } catch { toast.error('Failed to submit. Please try again.'); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="fade-in">
      <div className="page-header"><p>Account</p><h2>Subscription</h2></div>
      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

          {/* ── Left: Status ── */}
          <div>
            <div className="card mb-4" style={{ borderColor: statusBorder, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: `linear-gradient(90deg,transparent,${statusColor},transparent)` }} />
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: statusBg, border: `1px solid ${statusBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {isActive && !isWarning ? <CheckCircle size={17} style={{ color: statusColor }} /> : <AlertTriangle size={17} style={{ color: statusColor }} />}
                  </div>
                  <div>
                    <p style={{ color: statusColor, fontSize: '13px', fontWeight: 500 }}>
                      {isTrial ? `Free Trial — ${subStatus?.daysLeft} days left`
                        : isWarning ? `Expiring Soon — ${subStatus?.daysLeft} days left`
                        : `Active — ${subStatus?.daysLeft} days remaining`}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '1px' }}>
                      {isTrial ? `Trial ends: ${formatDate(subscription?.trialEndDate)}`
                        : `Paid until: ${formatDate(subscription?.paidUntil)}`}
                    </p>
                  </div>
                </div>
                <button onClick={refresh} disabled={loading} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }} title="Refresh status">
                  <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                {[
                  { label: 'Plan', value: 'Monthly' },
                  { label: 'Amount', value: '₹2,499/mo' },
                  { label: 'Due Date', value: `10th every month` },
                  { label: 'Next Due', value: nextBilling.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) },
                ].map(({ label, value }) => (
                  <div key={label} style={{ background: 'var(--obsidian-3)', borderRadius: 'var(--radius)', padding: '10px 12px' }}>
                    <div style={{ fontSize: '9px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '3px' }}>{label}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{value}</div>
                  </div>
                ))}
              </div>

              {isTrial && (
                <div style={{ padding: '10px 12px', background: 'rgba(243,156,18,0.07)', border: '1px solid rgba(243,156,18,0.18)', borderRadius: 'var(--radius)', fontSize: '12px', color: '#f39c12', lineHeight: 1.6 }}>
                  Trial started {formatDate(subscription?.trialStartDate)}. Subscribe before it ends to keep your data and access.
                </div>
              )}

              {isPending && subscription?.pendingUTR && (
                <div style={{ marginTop: '12px', padding: '10px 12px', background: 'rgba(243,156,18,0.07)', border: '1px solid rgba(243,156,18,0.18)', borderRadius: 'var(--radius)', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                  <Clock size={13} style={{ color: '#f39c12', flexShrink: 0, marginTop: 1 }} />
                  <div style={{ fontSize: '11px', color: '#f39c12', lineHeight: 1.6 }}>
                    Payment under review — UTR: <span style={{ fontFamily: 'monospace' }}>{subscription?.pendingUTR}</span>. We'll activate your account within a few hours.
                  </div>
                </div>
              )}
            </div>

            {/* Features */}
            <div className="card">
              <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, marginBottom: '12px', color: 'var(--gold)' }}>What's Included</h3>
              {['Unlimited clients & transactions', 'Birthday discount automation', 'WhatsApp receipts & campaigns', 'Staff insights dashboard', 'Service price management', 'Campaign manager', 'Secure cloud data storage'].map(f => (
                <div key={f} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '7px' }}>
                  <CheckCircle size={12} style={{ color: '#2ecc71', flexShrink: 0 }} />
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Right: Pay ── */}
          <div>
            <div className="card mb-4">
              <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, marginBottom: '4px', color: 'var(--gold)' }}>
                {isActive && !isWarning ? 'Renew Early' : 'Pay Subscription'}
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px', lineHeight: 1.6 }}>
                Pay via UPI, then submit your transaction ID. We verify and activate within a few hours.
              </p>

              {/* Plan selector */}
              <p style={{ fontSize: '9px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '10px' }}>Step 1 — Choose Plan & Pay via UPI</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                {/* Monthly */}
                <div onClick={() => setSelectedPlan('monthly')}
                  style={{ background: selectedPlan === 'monthly' ? 'rgba(201,168,76,0.08)' : 'var(--obsidian-4)', border: `1px solid ${selectedPlan === 'monthly' ? 'rgba(201,168,76,0.5)' : 'rgba(201,168,76,0.12)'}`, borderRadius: 'var(--radius)', padding: '12px', cursor: 'pointer', transition: 'all 0.15s' }}>
                  <div style={{ fontSize: '9px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '5px' }}>Monthly</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', color: 'var(--gold)', lineHeight: 1 }}>₹2,499</div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px' }}>per month</div>
                  <div style={{ fontSize: '10px', color: 'var(--text-faint)', marginTop: '6px', lineHeight: 1.5 }}>Due by 10th monthly</div>
                </div>
                {/* Annual */}
                <div onClick={() => setSelectedPlan('annual')}
                  style={{ background: selectedPlan === 'annual' ? 'rgba(201,168,76,0.08)' : 'var(--obsidian-4)', border: `2px solid ${selectedPlan === 'annual' ? 'rgba(201,168,76,0.5)' : 'rgba(201,168,76,0.12)'}`, borderRadius: 'var(--radius)', padding: '12px', cursor: 'pointer', transition: 'all 0.15s', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', background: 'var(--gold)', color: 'var(--obsidian)', fontSize: '7px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '2px 8px', borderRadius: '0 0 5px 5px', whiteSpace: 'nowrap' }}>Best Value</div>
                  <div style={{ fontSize: '9px', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '5px', marginTop: '10px' }}>Annual</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', color: 'var(--gold)', lineHeight: 1 }}>₹21,499</div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px' }}>per year · ~₹1,792/mo</div>
                  <div style={{ fontSize: '10px', color: '#2ecc71', marginTop: '4px', fontWeight: 500 }}>Save ₹8,489</div>
                </div>
              </div>

              {/* UPI details */}
              <div style={{ background: 'var(--obsidian-4)', border: '1px solid rgba(201,168,76,0.15)', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '6px' }}>
                  <div>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '20px', color: 'var(--gold)' }}>{cfg.upiId}</p>
                    <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>GPay · PhonePe · Paytm · Any UPI</p>
                  </div>
                  <button onClick={() => { navigator.clipboard.writeText(cfg.upiId); }} className="btn btn-ghost btn-sm" style={{ gap: '5px', flexShrink: 0 }}>
                    <Copy size={12} /> Copy UPI
                  </button>
                </div>
                <div style={{ background: 'var(--obsidian-3)', borderRadius: 'var(--radius-sm)', padding: '7px 12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Pay <strong style={{ color: 'var(--gold)' }}>₹{selectedPlan === 'annual' ? '21,499' : '2,499'}</strong> to <strong>{cfg.upiName}</strong>
                </div>
              </div>

              {/* Step 2 — UTR */}
              <p style={{ fontSize: '9px', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '10px' }}>Step 2 — Submit Transaction ID</p>
              <div className="form-group" style={{ marginBottom: '10px' }}>
                <label>UTR / Transaction ID <span className="required">*</span></label>
                <input type="text" placeholder="12-digit UTR number" value={utr}
                  onChange={e => setUtr(e.target.value)}
                  style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }} />
                <p style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Find in your UPI app → Transactions → tap the payment
                </p>
              </div>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label>Paid via</label>
                <select value={note} onChange={e => setNote(e.target.value)}>
                  <option value="">Select app (optional)</option>
                  <option>Google Pay</option>
                  <option>PhonePe</option>
                  <option>Paytm</option>
                  <option>BHIM</option>
                  <option>Bank UPI</option>
                  <option>Other</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-gold" style={{ flex: 1, gap: '6px' }} onClick={handleSubmit} disabled={submitting}>
                  <Send size={14} />{submitting ? 'Submitting...' : `Submit ₹${selectedPlan === 'annual' ? '21,499' : '2,499'} for Verification`}
                </button>
                {utr && (
                  <button className="btn btn-ghost btn-sm" onClick={openWhatsApp} style={{ gap: '5px', flexShrink: 0 }} title="Also notify via WhatsApp">
                    <MessageCircle size={13} />
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '10px', justifyContent: 'center' }}>
                <Shield size={11} style={{ color: 'var(--text-muted)' }} />
                <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Activation within a few hours of verification</p>
              </div>
            </div>

            {/* Payment history */}
            {(subscription?.paymentHistory || []).length > 0 && (
              <div className="card">
                <button onClick={() => setShowHistory(!showHistory)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, color: 'var(--text-primary)' }}>
                    Payment History ({(subscription.paymentHistory || []).length})
                  </h3>
                  {showHistory ? <ChevronUp size={15} style={{ color: 'var(--text-muted)' }} /> : <ChevronDown size={15} style={{ color: 'var(--text-muted)' }} />}
                </button>
                {showHistory && (
                  <div style={{ marginTop: '14px' }}>
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Date</th><th>Amount</th><th>UTR</th><th>Via</th></tr></thead>
                        <tbody>
                          {[...(subscription.paymentHistory || [])].reverse().map((p, i) => (
                            <tr key={i}>
                              <td>{formatDate(p.date)}</td>
                              <td style={{ color: 'var(--gold)' }}>₹{p.amount}</td>
                              <td style={{ fontFamily: 'monospace', fontSize: '11px' }}>{p.utr || '—'}</td>
                              <td>{p.via || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

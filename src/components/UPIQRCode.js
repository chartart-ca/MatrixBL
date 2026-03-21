// src/components/UPIQRCode.js
// Generates a UPI QR code using the free QR code API
import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { SUBSCRIPTION_CONFIG } from '../lib/subscription';
import toast from 'react-hot-toast';

export default function UPIQRCode({ size = 180 }) {
  const cfg = SUBSCRIPTION_CONFIG;
  const [copied, setCopied] = useState(false);

  // Standard UPI deep link format — works with all UPI apps
  const upiString = `upi://pay?pa=${cfg.upiId}&pn=${encodeURIComponent(cfg.upiName)}&am=${cfg.monthlyFee}&cu=INR&tn=${encodeURIComponent('Matrix Beauty Lounge Monthly Subscription')}`;

  // Use Google Charts API (free, no key needed) to generate QR
  const qrUrl = `https://chart.googleapis.com/chart?cht=qr&chs=${size}x${size}&chl=${encodeURIComponent(upiString)}&choe=UTF-8&chld=M|2`;

  const copyUPI = () => {
    navigator.clipboard.writeText(cfg.upiId);
    setCopied(true);
    toast.success('UPI ID copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
      {/* QR Code */}
      <div style={{
        background: '#ffffff',
        borderRadius: '10px',
        padding: '12px',
        border: '2px solid rgba(201,168,76,0.3)',
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px',
        position: 'relative',
      }}>
        {/* Corner decorations */}
        {[
          { top: 0, left: 0, borderTop: '3px solid #c9a84c', borderLeft: '3px solid #c9a84c', borderRadius: '8px 0 0 0' },
          { top: 0, right: 0, borderTop: '3px solid #c9a84c', borderRight: '3px solid #c9a84c', borderRadius: '0 8px 0 0' },
          { bottom: 0, left: 0, borderBottom: '3px solid #c9a84c', borderLeft: '3px solid #c9a84c', borderRadius: '0 0 0 8px' },
          { bottom: 0, right: 0, borderBottom: '3px solid #c9a84c', borderRight: '3px solid #c9a84c', borderRadius: '0 0 8px 0' },
        ].map((s, i) => (
          <div key={i} style={{ position: 'absolute', width: 16, height: 16, ...s }} />
        ))}

        <img
          src={qrUrl}
          alt="UPI QR Code"
          width={size}
          height={size}
          style={{ display: 'block', borderRadius: '4px' }}
          onError={e => { e.target.style.display = 'none'; }}
        />

        {/* UPI logos row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {['GPay', 'PhonePe', 'Paytm', 'BHIM'].map(app => (
            <span key={app} style={{
              fontSize: '8px', fontWeight: 600, letterSpacing: '0.04em',
              color: '#555', background: '#f5f5f5', padding: '2px 5px',
              borderRadius: '3px', border: '0.5px solid #ddd'
            }}>{app}</span>
          ))}
        </div>
      </div>

      {/* Amount label */}
      <div style={{ textAlign: 'center' }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: '28px',
          color: 'var(--gold)',
          lineHeight: 1,
          marginBottom: '3px',
        }}>₹{cfg.monthlyFee.toLocaleString('en-IN')}</div>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Monthly Subscription
        </div>
      </div>

      {/* UPI ID with copy */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        background: 'var(--obsidian-3)',
        border: '1px solid rgba(201,168,76,0.2)',
        borderRadius: 'var(--radius)',
        padding: '8px 14px',
        width: '100%',
        justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ fontSize: '9px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '2px' }}>UPI ID</div>
          <div style={{ fontFamily: 'monospace', fontSize: '13px', color: 'var(--gold)' }}>{cfg.upiId}</div>
        </div>
        <button onClick={copyUPI} style={{
          background: copied ? 'rgba(39,174,96,0.15)' : 'rgba(201,168,76,0.1)',
          border: `1px solid ${copied ? 'rgba(39,174,96,0.3)' : 'rgba(201,168,76,0.25)'}`,
          borderRadius: 'var(--radius)',
          cursor: 'pointer',
          padding: '6px 10px',
          display: 'flex', alignItems: 'center', gap: '5px',
          color: copied ? '#2ecc71' : 'var(--gold)',
          fontSize: '11px', fontWeight: 500,
          fontFamily: 'var(--font-body)',
          transition: 'all 0.2s',
        }}>
          {copied ? <><Check size={12} /> Copied!</> : <><Copy size={12} /> Copy</>}
        </button>
      </div>

      <p style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.6 }}>
        Scan with any UPI app · Amount pre-filled automatically
      </p>
    </div>
  );
}

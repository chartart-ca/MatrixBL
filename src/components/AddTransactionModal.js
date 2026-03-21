// src/components/AddTransactionModal.js
import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { addTransaction, SERVICE_LIST } from '../lib/db';
import toast from 'react-hot-toast';

export default function AddTransactionModal({ customer, onClose, onSuccess }) {
  const [form, setForm] = useState({
    services: [],
    grossAmount: '',
    discount: '0',
    paymentMethod: '',
    stylist: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const toggleService = (svc) => {
    setForm(p => ({
      ...p,
      services: p.services.includes(svc)
        ? p.services.filter(s => s !== svc)
        : [...p.services, svc]
    }));
  };

  const gross = parseFloat(form.grossAmount) || 0;
  const discount = parseFloat(form.discount) || 0;
  const afterDiscount = Math.max(0, gross - discount);
  const pointsPreview = Math.floor(afterDiscount * 0.02);

  const handleSubmit = async () => {
    if (form.services.length === 0) { toast.error('Select at least one service'); return; }
    if (!form.grossAmount || gross <= 0) { toast.error('Enter a valid amount'); return; }
    if (!form.paymentMethod) { toast.error('Select payment method'); return; }
    if (!form.stylist.trim()) { toast.error('Enter stylist name'); return; }

    setLoading(true);
    try {
      const result = await addTransaction(customer.id, {
        services: form.services,
        grossAmount: gross,
        discount,
        amountAfterDiscount: afterDiscount,
        paymentMethod: form.paymentMethod,
        stylist: form.stylist.trim(),
        notes: form.notes.trim(),
        customerName: `${customer.firstName} ${customer.lastName}`,
        customerMobile: customer.mobile,
      });
      toast.success(`Transaction saved! +${result.pointsEarned} loyalty points earned`);
      onSuccess();
    } catch (e) {
      toast.error('Failed to save transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div className="flex items-center justify-between">
            <h3>Add Transaction — {customer.firstName} {customer.lastName}</h3>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {/* Services */}
          <div className="form-group mb-4">
            <label>Services Used <span className="required">*</span></label>
            <div className="services-grid" style={{ marginTop: '8px' }}>
              {SERVICE_LIST.map(s => (
                <button key={s} type="button"
                  className={`service-chip ${form.services.includes(s) ? 'selected' : ''}`}
                  onClick={() => toggleService(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Amounts */}
          <div className="form-grid mb-4">
            <div className="form-group">
              <label>Gross Amount (₹) <span className="required">*</span></label>
              <input type="number" placeholder="e.g. 1500" value={form.grossAmount}
                onChange={e => set('grossAmount', e.target.value)} min="0" />
            </div>
            <div className="form-group">
              <label>Discount (₹)</label>
              <input type="number" placeholder="0" value={form.discount}
                onChange={e => set('discount', e.target.value)} min="0" />
            </div>
          </div>

          {/* Calculated summary */}
          {gross > 0 && (
            <div style={{
              background: 'var(--obsidian-3)',
              border: '1px solid rgba(201,168,76,0.2)',
              borderRadius: 'var(--radius)',
              padding: '14px 16px',
              marginBottom: '16px',
              display: 'flex',
              gap: '24px',
              flexWrap: 'wrap'
            }}>
              <div>
                <div style={{ fontSize: '10px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Amount Payable</div>
                <div style={{ fontSize: '20px', fontFamily: 'var(--font-display)', color: 'var(--gold)' }}>₹{afterDiscount.toLocaleString('en-IN')}</div>
              </div>
              <div>
                <div style={{ fontSize: '10px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Loyalty Points</div>
                <div style={{ fontSize: '20px', fontFamily: 'var(--font-display)', color: '#2ecc71' }}>+{pointsPreview} pts</div>
              </div>
            </div>
          )}

          {/* Payment & Stylist */}
          <div className="form-grid">
            <div className="form-group">
              <label>Payment Method <span className="required">*</span></label>
              <select value={form.paymentMethod} onChange={e => set('paymentMethod', e.target.value)}>
                <option value="">Select method</option>
                <option>Cash</option>
                <option>Card</option>
                <option>UPI</option>
                <option>Wallet</option>
              </select>
            </div>
            <div className="form-group">
              <label>Stylist / Staff <span className="required">*</span></label>
              <input type="text" placeholder="Staff name" value={form.stylist}
                onChange={e => set('stylist', e.target.value)} />
            </div>
            <div className="form-group form-full">
              <label>Notes</label>
              <input type="text" placeholder="Any remarks..." value={form.notes}
                onChange={e => set('notes', e.target.value)} />
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-gold btn-sm" onClick={handleSubmit} disabled={loading}>
            <Plus size={14} />
            {loading ? 'Saving...' : 'Save Transaction'}
          </button>
        </div>
      </div>
    </div>
  );
}

// src/pages/Campaigns.js
import React, { useState, useEffect } from 'react';
import { MessageCircle, Send, Users, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { getAllCustomers } from '../lib/db';
import { CAMPAIGN_TEMPLATES, generateCampaignMessage, openWhatsApp } from '../lib/whatsapp';
import toast from 'react-hot-toast';

export default function Campaigns() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState(CAMPAIGN_TEMPLATES[0]);
  const [customText, setCustomText] = useState(CAMPAIGN_TEMPLATES[0].text);
  const [filter, setFilter] = useState('all');
  const [selectedCustomers, setSelectedCustomers] = useState(new Set());
  const [sentSet, setSentSet] = useState(new Set());
  const [previewCustomer, setPreviewCustomer] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => { getAllCustomers().then(c => { setCustomers(c); setLoading(false); }); }, []);

  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const thisMonth = MONTHS[new Date().getMonth()];
  const nextMonthIdx = (new Date().getMonth() + 1) % 12;
  const nextMonth = MONTHS[nextMonthIdx];

  const filteredCustomers = customers.filter(c => {
    if (filter === 'bday_this') return c.dobMonth === thisMonth;
    if (filter === 'bday_next') return c.dobMonth === nextMonth;
    if (filter === 'no_visit') {
      if (!c.lastVisit) return true;
      const d = c.lastVisit.toDate ? c.lastVisit.toDate() : new Date(c.lastVisit);
      return (Date.now() - d) > 60 * 24 * 60 * 60 * 1000;
    }
    if (filter === 'loyal') return (c.loyaltyPoints || 0) > 100;
    return true;
  });

  useEffect(() => {
    setSelectedCustomers(new Set(filteredCustomers.map(c => c.id)));
  }, [filter, customers]);

  const selectTemplate = (tpl) => {
    setSelectedTemplate(tpl);
    setCustomText(tpl.text);
  };

  const toggleCustomer = id => setSelectedCustomers(prev => {
    const n = new Set(prev);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  const toggleAll = () => {
    if (selectedCustomers.size === filteredCustomers.length) setSelectedCustomers(new Set());
    else setSelectedCustomers(new Set(filteredCustomers.map(c => c.id)));
  };

  const sendToCustomer = (customer) => {
    const msg = generateCampaignMessage(customText, customer);
    openWhatsApp(customer.whatsapp || customer.mobile, msg);
    setSentSet(prev => new Set([...prev, customer.id]));
    toast.success(`WhatsApp opened for ${customer.firstName}!`);
  };

  const previewMsg = previewCustomer
    ? generateCampaignMessage(customText, previewCustomer)
    : generateCampaignMessage(customText, { firstName: 'Priya', lastName: 'Sharma', loyaltyPoints: 120, dobMonth: thisMonth });

  const fmt = n => new Intl.NumberFormat('en-IN').format(Math.round(n || 0));

  return (
    <div className="fade-in">
      <div className="page-header">
        <p>Marketing</p>
        <h2>Campaign Manager</h2>
      </div>
      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>

          {/* ── Left: Template + Message Designer ── */}
          <div>
            <div className="card mb-4">
              <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, marginBottom: '14px', color: 'var(--gold)' }}>Choose Template</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                {CAMPAIGN_TEMPLATES.map(tpl => (
                  <button key={tpl.id} onClick={() => selectTemplate(tpl)} style={{
                    background: selectedTemplate.id === tpl.id ? 'rgba(201,168,76,0.12)' : 'var(--obsidian-3)',
                    border: `1px solid ${selectedTemplate.id === tpl.id ? 'var(--gold)' : 'rgba(201,168,76,0.15)'}`,
                    borderRadius: 'var(--radius)', padding: '10px', cursor: 'pointer',
                    color: selectedTemplate.id === tpl.id ? 'var(--gold)' : 'var(--text-muted)',
                    fontSize: '12px', fontFamily: 'var(--font-body)', textAlign: 'left',
                    transition: 'all 0.15s'
                  }}>
                    <div style={{ fontSize: '18px', marginBottom: '4px' }}>{tpl.icon}</div>
                    <div style={{ fontWeight: 500 }}>{tpl.label}</div>
                  </button>
                ))}
              </div>

              <div className="form-group">
                <label>Message <span style={{ color: 'var(--text-muted)', fontWeight: 300, textTransform: 'none', letterSpacing: 0 }}>— use {'{name}'}, {'{points}'}, {'{month}'}</span></label>
                <textarea value={customText} onChange={e => setCustomText(e.target.value)}
                  style={{ minHeight: '160px', fontSize: '12px', lineHeight: '1.6', background: 'var(--obsidian-3)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--radius)', color: 'var(--text-primary)', padding: '10px 12px', fontFamily: 'var(--font-body)', width: '100%', resize: 'vertical', outline: 'none' }} />
              </div>
            </div>

            {/* Preview */}
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, color: 'var(--gold)' }}>Message Preview</h3>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowPreview(!showPreview)}>
                  {showPreview ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
              </div>
              {/* WhatsApp mock */}
              <div style={{ background: '#0d1117', borderRadius: 'var(--radius-lg)', padding: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ background: '#1a2733', borderRadius: '8px 8px 0 8px', padding: '10px 12px', maxWidth: '90%', marginLeft: 'auto', fontSize: '12px', lineHeight: '1.6', color: '#e8f5e8', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {previewMsg}
                </div>
                <div style={{ textAlign: 'right', fontSize: '10px', color: '#4a5568', marginTop: '4px' }}>
                  {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} ✓✓
                </div>
              </div>
            </div>
          </div>

          {/* ── Right: Customer Selector ── */}
          <div>
            <div className="card mb-4">
              <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, marginBottom: '14px', color: 'var(--gold)' }}>Target Audience</h3>
              <div className="form-group mb-4">
                <label>Filter Customers</label>
                <select value={filter} onChange={e => setFilter(e.target.value)}>
                  <option value="all">All Customers</option>
                  <option value="bday_this">Birthday This Month ({thisMonth})</option>
                  <option value="bday_next">Birthday Next Month ({nextMonth})</option>
                  <option value="no_visit">Inactive (60+ days)</option>
                  <option value="loyal">Loyalty Members (100+ pts)</option>
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {selectedCustomers.size} of {filteredCustomers.length} selected
                </span>
                <button className="btn btn-ghost btn-sm" onClick={toggleAll}>
                  {selectedCustomers.size === filteredCustomers.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid rgba(201,168,76,0.12)', borderRadius: 'var(--radius)' }}>
                {loading ? <p style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '12px' }}>Loading...</p>
                  : filteredCustomers.length === 0 ? <p style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '12px' }}>No customers in this filter.</p>
                  : filteredCustomers.map(c => (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 12px', borderBottom: '1px solid rgba(255,255,255,0.03)', background: selectedCustomers.has(c.id) ? 'rgba(201,168,76,0.04)' : 'transparent', cursor: 'pointer' }}
                      onClick={() => toggleCustomer(c.id)}>
                      <input type="checkbox" checked={selectedCustomers.has(c.id)} onChange={() => {}} style={{ accentColor: 'var(--gold)', width: 14, height: 14, cursor: 'pointer', flexShrink: 0 }} />
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold-dark),var(--gold))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: 'var(--obsidian)', fontWeight: 600, flexShrink: 0 }}>
                        {c.firstName?.[0]}{c.lastName?.[0]}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.firstName} {c.lastName}</div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{c.mobile}</div>
                      </div>
                      {sentSet.has(c.id) && <Check size={12} style={{ color: '#2ecc71', flexShrink: 0 }} />}
                      <button className="btn btn-ghost btn-sm" style={{ padding: '4px 8px', fontSize: '10px', flexShrink: 0 }}
                        onClick={e => { e.stopPropagation(); setPreviewCustomer(c); sendToCustomer(c); }}>
                        <MessageCircle size={11} /> Send
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            <div style={{ background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.2)', borderRadius: 'var(--radius-lg)', padding: '14px 16px' }}>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Click <strong style={{ color: 'var(--gold)' }}>Send</strong> next to each customer to open WhatsApp with their personalised message. WhatsApp Business is recommended for bulk messaging.
              </p>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {sentSet.size > 0 && `✓ ${sentSet.size} message${sentSet.size > 1 ? 's' : ''} sent this session`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

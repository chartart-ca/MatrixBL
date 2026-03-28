// src/pages/StaffInsights.js
import React, { useEffect, useState } from 'react';
import { TrendingUp, Award, Users, CreditCard, Calendar } from 'lucide-react';
import { getAllTransactions, getStaff } from '../lib/db';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function getMonthLabel(offset) {
  const d = new Date();
  d.setMonth(d.getMonth() - offset);
  return { label: MONTHS[d.getMonth()].slice(0,3) + ' ' + d.getFullYear(), month: d.getMonth(), year: d.getFullYear() };
}

function isInLast7Days(ts) {
  if (!ts) return false;
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return (Date.now() - d.getTime()) < 7 * 24 * 60 * 60 * 1000;
}

function isInMonth(ts, month, year) {
  if (!ts) return false;
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.getMonth() === month && d.getFullYear() === year;
}

export default function StaffInsights() {
  const [txns, setTxns] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAllTransactions(), getStaff()]).then(([t, s]) => {
      setTxns(t);
      setStaff(s);
      setLoading(false);
    });
  }, []);

  const months = [0, 1, 2, 3].map(getMonthLabel);
  const fmt = n => new Intl.NumberFormat('en-IN').format(Math.round(n || 0));

  // Collect all unique stylist names from transactions + staff list
  const allNames = Array.from(new Set([
    ...staff.map(s => s.name),
    ...txns.map(t => t.stylist).filter(Boolean),
  ]));

  // Revenue per stylist per month
  const monthlyData = months.map(m => {
    const monthTxns = txns.filter(t => isInMonth(t.createdAt, m.month, m.year));
    const byStaff = {};
    allNames.forEach(name => { byStaff[name] = { revenue: 0, visits: 0 }; });
    monthTxns.forEach(t => {
      if (t.stylist && byStaff[t.stylist]) {
        byStaff[t.stylist].revenue += t.amountAfterDiscount || 0;
        byStaff[t.stylist].visits += 1;
      } else if (t.stylist) {
        byStaff[t.stylist] = { revenue: t.amountAfterDiscount || 0, visits: 1 };
      }
    });
    const sorted = Object.entries(byStaff)
      .map(([name, data]) => ({ name, ...data }))
      .filter(s => s.revenue > 0 || s.visits > 0)
      .sort((a, b) => b.revenue - a.revenue);
    return { ...m, sorted, total: monthTxns.reduce((s, t) => s + (t.amountAfterDiscount || 0), 0) };
  });

  // Best performer last 7 days
  const last7Txns = txns.filter(t => isInLast7Days(t.createdAt));
  const last7ByStaff = {};
  last7Txns.forEach(t => {
    if (!t.stylist) return;
    if (!last7ByStaff[t.stylist]) last7ByStaff[t.stylist] = { revenue: 0, visits: 0 };
    last7ByStaff[t.stylist].revenue += t.amountAfterDiscount || 0;
    last7ByStaff[t.stylist].visits += 1;
  });
  const best7 = Object.entries(last7ByStaff)
    .map(([name, d]) => ({ name, ...d }))
    .sort((a, b) => b.revenue - a.revenue);
  const bestPerformer = best7[0] || null;

  // Current month top performer
  const currentMonthData = monthlyData[0]?.sorted || [];
  const currentMax = currentMonthData[0]?.revenue || 1;

  return (
    <div className="fade-in">
      <div className="page-header"><p>Analytics</p><h2>Staff Insights</h2></div>
      <div className="page-body">

        {loading ? <p className="text-muted text-sm">Loading insights...</p> : (
          <>
            {/* ── Best Performer Card ── */}
            {bestPerformer && (
              <div style={{ background: 'linear-gradient(135deg, rgba(201,168,76,0.12), rgba(201,168,76,0.06))', border: '1px solid rgba(201,168,76,0.3)', borderRadius: 'var(--radius-lg)', padding: '24px 28px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg,transparent,var(--gold),transparent)' }} />
                <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'linear-gradient(135deg,var(--gold-dark),var(--gold))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', color: 'var(--obsidian)', flexShrink: 0 }}>
                  {bestPerformer.name?.[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                    <Award size={16} style={{ color: 'var(--gold)' }} />
                    <span style={{ fontSize: '10px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--gold)' }}>Best Performer — Last 7 Days</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', color: 'var(--text-primary)', fontWeight: 400 }}>{bestPerformer.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{bestPerformer.visits} visits · ₹{fmt(bestPerformer.revenue)} revenue</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', color: 'var(--gold)' }}>₹{fmt(bestPerformer.revenue)}</div>
                  <div style={{ fontSize: '10px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Revenue Generated</div>
                </div>
              </div>
            )}

            {/* ── Last 7 Days Leaderboard ── */}
            {best7.length > 1 && (
              <div className="card mb-6">
                <h3 className="font-display" style={{ fontSize: '20px', fontWeight: 400, marginBottom: '16px' }}>
                  Last 7 Days Leaderboard
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {best7.map((s, i) => {
                    const maxRev = best7[0].revenue || 1;
                    const pct = Math.round((s.revenue / maxRev) * 100);
                    return (
                      <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: 24, height: 24, borderRadius: '50%', background: i === 0 ? 'linear-gradient(135deg,var(--gold-dark),var(--gold))' : 'var(--obsidian-4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: i === 0 ? 'var(--obsidian)' : 'var(--text-muted)', fontWeight: 600, flexShrink: 0 }}>
                          {i + 1}
                        </div>
                        <span style={{ width: '110px', fontSize: '13px', color: 'var(--text-primary)', flexShrink: 0 }}>{s.name}</span>
                        <div style={{ flex: 1, height: '8px', background: 'var(--obsidian-3)', borderRadius: '4px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: i === 0 ? 'linear-gradient(90deg,var(--gold-dark),var(--gold))' : 'rgba(201,168,76,0.3)', borderRadius: '4px', transition: 'width 0.5s ease' }} />
                        </div>
                        <span style={{ fontSize: '13px', color: 'var(--gold)', width: '80px', textAlign: 'right', flexShrink: 0 }}>₹{fmt(s.revenue)}</span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', width: '55px', textAlign: 'right', flexShrink: 0 }}>{s.visits} visits</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── Monthly Breakdown ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              {monthlyData.map((m, mi) => (
                <div key={m.label} className="card" style={{ borderColor: mi === 0 ? 'rgba(201,168,76,0.3)' : 'rgba(201,168,76,0.1)', position: 'relative', overflow: 'hidden' }}>
                  {mi === 0 && <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg,transparent,var(--gold),transparent)' }} />}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <div>
                      <h3 className="font-display" style={{ fontSize: '18px', fontWeight: 400, color: mi === 0 ? 'var(--gold)' : 'var(--text-primary)' }}>{m.label}</h3>
                      {mi === 0 && <span style={{ fontSize: '9px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--gold)' }}>Current Month</span>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--gold)' }}>₹{fmt(m.total)}</div>
                      <div style={{ fontSize: '9px', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Total</div>
                    </div>
                  </div>

                  {m.sorted.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center', padding: '16px 0' }}>No transactions this month</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {m.sorted.map((s, si) => {
                        const maxRev = m.sorted[0].revenue || 1;
                        const pct = Math.round((s.revenue / maxRev) * 100);
                        return (
                          <div key={s.name}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                              <span style={{ fontSize: '12px', color: si === 0 ? 'var(--text-primary)' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                {si === 0 && <Award size={11} style={{ color: 'var(--gold)' }} />}
                                {s.name}
                              </span>
                              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{s.visits}v</span>
                                <span style={{ fontSize: '12px', color: si === 0 ? 'var(--gold)' : 'var(--text-secondary)' }}>₹{fmt(s.revenue)}</span>
                              </div>
                            </div>
                            <div style={{ height: '5px', background: 'var(--obsidian-3)', borderRadius: '3px', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${pct}%`, background: si === 0 ? 'linear-gradient(90deg,var(--gold-dark),var(--gold))' : 'rgba(201,168,76,0.25)', borderRadius: '3px' }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* ── No staff message ── */}
            {allNames.length === 0 && (
              <div className="empty-state">
                <Users />
                <p>No staff data yet. Add transactions with stylist names to see insights.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

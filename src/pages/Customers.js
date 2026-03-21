// src/pages/Customers.js
import React, { useState, useEffect } from 'react';
import { Search, Users, ChevronRight, Phone } from 'lucide-react';
import { getAllCustomers } from '../lib/db';

export default function Customers({ onSelectCustomer }) {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllCustomers().then(data => {
      setCustomers(data);
      setLoading(false);
    });
  }, []);

  const filtered = customers.filter(c => {
    const t = search.toLowerCase();
    return !t ||
      c.firstName?.toLowerCase().includes(t) ||
      c.lastName?.toLowerCase().includes(t) ||
      c.mobile?.includes(t) ||
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(t);
  });

  const fmt = (n) => new Intl.NumberFormat('en-IN').format(Math.round(n || 0));

  return (
    <div className="fade-in">
      <div className="page-header">
        <p>Management</p>
        <h2>All Clients</h2>
      </div>
      <div className="page-body">
        <div className="search-bar">
          <Search />
          <input
            placeholder="Search by name or mobile number..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
          {search && (
            <span className="text-muted text-sm">{filtered.length} found</span>
          )}
        </div>

        {loading ? (
          <p className="text-muted text-sm">Loading clients...</p>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Users />
            <p>{search ? 'No clients match your search.' : 'No clients registered yet.'}</p>
          </div>
        ) : (
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Mobile</th>
                    <th>Gender</th>
                    <th>Birthday</th>
                    <th>Visits</th>
                    <th>Total Spent</th>
                    <th>Loyalty Pts</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => onSelectCustomer(c.id)}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div style={{
                            width: 32, height: 32, borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--gold-dark), var(--gold))',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '12px', fontWeight: 600, color: 'var(--obsidian)',
                            flexShrink: 0
                          }}>
                            {c.firstName?.[0]}{c.lastName?.[0]}
                          </div>
                          <span style={{ color: 'var(--text-primary)' }}>
                            {c.firstName} {c.lastName}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Phone size={12} />
                          {c.mobile}
                        </div>
                      </td>
                      <td>{c.gender || '—'}</td>
                      <td>{c.dobMonth && c.dobDay ? `${c.dobMonth} ${c.dobDay}` : '—'}</td>
                      <td style={{ color: 'var(--text-primary)' }}>{c.visitCount || 0}</td>
                      <td style={{ color: 'var(--gold)' }}>₹{fmt(c.totalSpent)}</td>
                      <td><span className="badge badge-gold">{fmt(c.loyaltyPoints)} pts</span></td>
                      <td><ChevronRight size={14} style={{ color: 'var(--text-muted)' }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { getAuditLog } from '../api/client';
import type { AuditEntry } from '../api/types';

const ACTION_COLORS: Record<string, string> = {
  USER_LOGIN: '#a9d8fb',
  USER_LOGOUT: 'rgba(255,255,255,0.35)',
  LOGIN_FAILED: '#ff7875',
  MFA_FAILED: '#ff7875',
  REPORT_CREATE: '#a9d8fb',
  REPORT_UPDATE: '#efb16a',
  REPORT_STATUS_CHANGE: '#d23c3a',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

export function AuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const limit = 50;

  const load = useCallback(() => {
    setLoading(true);
    getAuditLog({ page, limit, action: actionFilter || undefined })
      .then(r => { setEntries(r.entries); setTotal(r.total); })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [page, actionFilter]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / limit);

  const ACTIONS = [
    '', 'USER_LOGIN', 'USER_LOGOUT', 'LOGIN_FAILED', 'MFA_FAILED',
    'REPORT_CREATE', 'REPORT_UPDATE', 'REPORT_STATUS_CHANGE',
  ];

  return (
    <div className="app-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span style={{ color: 'var(--color-red-primary)' }}>Audit</span> Log
          </h1>
          <p className="page-subtitle">
            Append-only record of all system activity — {total} entries
          </p>
        </div>
      </div>

      <div style={{ marginBottom: '12px', background: 'rgba(210,60,58,0.08)', border: '1px solid rgba(210,60,58,0.15)', padding: '10px 16px', fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
        Administrator view only. Audit log is append-only; no entries may be modified or deleted.
        {/* Production: forward to SIEM; enforce immutability at storage layer. */}
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '12px', padding: '14px 20px', display: 'flex', gap: '12px', alignItems: 'center' }}>
        <label style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', flexShrink: 0 }}>
          Action
        </label>
        <select
          className="form-select"
          value={actionFilter}
          onChange={e => { setActionFilter(e.target.value); setPage(1); }}
          style={{ height: '34px', padding: '0 12px', fontSize: '13px', minWidth: '220px' }}
        >
          {ACTIONS.map(a => <option key={a} value={a}>{a || 'All Actions'}</option>)}
        </select>
        {actionFilter && (
          <button className="btn btn--ghost btn--sm" onClick={() => { setActionFilter(''); setPage(1); }}>
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card card--flush">
        {loading ? (
          <div style={{ padding: '64px', textAlign: 'center' }}><span className="spinner" /></div>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__title">No entries</div>
          </div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Resource</th>
                  <th>Details</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.id} style={{ cursor: 'default' }}>
                    <td style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap', fontFamily: 'monospace' }}>
                      {formatDate(e.created_at)}
                    </td>
                    <td style={{ fontSize: '13px', fontWeight: 500, color: 'rgba(255,255,255,0.75)' }}>
                      {e.username ?? <span style={{ color: 'rgba(255,255,255,0.25)' }}>—</span>}
                    </td>
                    <td>
                      <span style={{
                        fontSize: '11px', fontWeight: 700, letterSpacing: '0.04em',
                        color: ACTION_COLORS[e.action] ?? 'rgba(255,255,255,0.6)',
                        fontFamily: 'monospace',
                      }}>
                        {e.action}
                      </span>
                    </td>
                    <td style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
                      {e.resource_type}
                      {e.resource_id && (
                        <span style={{ marginLeft: '6px', color: '#a9d8fb', fontFamily: 'monospace' }}>
                          {e.resource_id}
                        </span>
                      )}
                    </td>
                    <td style={{ fontSize: '12px', color: 'rgba(255,255,255,0.45)', maxWidth: '260px' }}>
                      {e.details ?? '—'}
                    </td>
                    <td style={{ fontSize: '12px', fontFamily: 'monospace', color: 'rgba(255,255,255,0.3)' }}>
                      {e.ip_address ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderTop: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>
                  {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn--ghost btn--sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>Previous</button>
                  <button className="btn btn--ghost btn--sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { getAuditLog, exportAuditLogCsv } from '../api/client';
import type { AuditEntry } from '../api/types';

const ACTION_COLORS: Record<string, string> = {
  USER_LOGIN: '#a9d8fb',
  USER_LOGOUT: 'rgba(255,255,255,0.35)',
  LOGIN_FAILED: '#ff7875',
  MFA_FAILED: '#ff7875',
  REPORT_CREATE: '#a9d8fb',
  REPORT_UPDATE: '#efb16a',
  REPORT_STATUS_CHANGE: '#d23c3a',
  EXPORT: '#b9f2c0',
};

const ACTIONS = [
  '', 'USER_LOGIN', 'USER_LOGOUT', 'LOGIN_FAILED', 'MFA_FAILED',
  'REPORT_CREATE', 'REPORT_UPDATE', 'REPORT_STATUS_CHANGE', 'EXPORT',
];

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
  const pageSize = 50;

  const [actionFilter, setActionFilter] = useState('');
  const [resourceTypeFilter, setResourceTypeFilter] = useState('');
  const [userIdFilter, setUserIdFilter] = useState('');
  const [resourceIdFilter, setResourceIdFilter] = useState('');
  const [dateFromFilter, setDateFromFilter] = useState('');
  const [dateToFilter, setDateToFilter] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    getAuditLog({
      page,
      pageSize,
      action: actionFilter || undefined,
      resourceType: resourceTypeFilter || undefined,
      userId: userIdFilter ? parseInt(userIdFilter, 10) : undefined,
      resourceId: resourceIdFilter || undefined,
      dateFrom: dateFromFilter || undefined,
      dateTo: dateToFilter || undefined,
    })
      .then(r => { setEntries(r.data); setTotal(r.total); })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [page, pageSize, actionFilter, resourceTypeFilter, userIdFilter, resourceIdFilter, dateFromFilter, dateToFilter]);

  useEffect(() => { load(); }, [load]);

  const resetPage = () => setPage(1);

  const clearFilters = () => {
    setActionFilter('');
    setResourceTypeFilter('');
    setUserIdFilter('');
    setResourceIdFilter('');
    setDateFromFilter('');
    setDateToFilter('');
    setPage(1);
  };

  const hasFilters = actionFilter || resourceTypeFilter || userIdFilter || resourceIdFilter || dateFromFilter || dateToFilter;

  const handleExport = () => {
    exportAuditLogCsv({
      action: actionFilter || undefined,
      resourceType: resourceTypeFilter || undefined,
      userId: userIdFilter ? parseInt(userIdFilter, 10) : undefined,
      resourceId: resourceIdFilter || undefined,
      dateFrom: dateFromFilter || undefined,
      dateTo: dateToFilter || undefined,
    });
  };

  const totalPages = Math.ceil(total / pageSize);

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
        <button className="btn btn--primary" onClick={handleExport}>
          Export CSV
        </button>
      </div>

      <div style={{ marginBottom: '12px', background: 'rgba(210,60,58,0.08)', border: '1px solid rgba(210,60,58,0.15)', padding: '10px 16px', fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
        Administrator view only. Audit log is append-only; no entries may be modified or deleted.
        {/* Production: forward to SIEM; enforce immutability at storage layer. */}
      </div>

      {/* Filter bar */}
      <div className="card" style={{ marginBottom: '12px', padding: '14px 20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}>Action</label>
            <select
              className="form-select"
              value={actionFilter}
              onChange={e => { setActionFilter(e.target.value); resetPage(); }}
              style={{ height: '34px', padding: '0 12px', fontSize: '13px', minWidth: '200px' }}
            >
              {ACTIONS.map(a => <option key={a} value={a}>{a || 'All Actions'}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}>Resource Type</label>
            <input
              className="form-input"
              type="text"
              placeholder="e.g. report"
              value={resourceTypeFilter}
              onChange={e => { setResourceTypeFilter(e.target.value); resetPage(); }}
              style={{ height: '34px', padding: '0 10px', fontSize: '13px', width: '140px' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}>User ID</label>
            <input
              className="form-input"
              type="number"
              placeholder="User ID"
              value={userIdFilter}
              onChange={e => { setUserIdFilter(e.target.value); resetPage(); }}
              style={{ height: '34px', padding: '0 10px', fontSize: '13px', width: '100px' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}>Resource ID</label>
            <input
              className="form-input"
              type="text"
              placeholder="e.g. UAP-2025-001"
              value={resourceIdFilter}
              onChange={e => { setResourceIdFilter(e.target.value); resetPage(); }}
              style={{ height: '34px', padding: '0 10px', fontSize: '13px', width: '160px' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}>From</label>
            <input
              className="form-input"
              type="date"
              value={dateFromFilter}
              onChange={e => { setDateFromFilter(e.target.value); resetPage(); }}
              style={{ height: '34px', padding: '0 10px', fontSize: '13px', width: '150px' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}>To</label>
            <input
              className="form-input"
              type="date"
              value={dateToFilter}
              onChange={e => { setDateToFilter(e.target.value); resetPage(); }}
              style={{ height: '34px', padding: '0 10px', fontSize: '13px', width: '150px' }}
            />
          </div>

          {hasFilters && (
            <button className="btn btn--ghost btn--sm" onClick={clearFilters} style={{ height: '34px' }}>
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card card--flush">
        {loading ? (
          <div style={{ padding: '64px', textAlign: 'center' }}><span className="spinner" /></div>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__title">No entries match the current filters</div>
            <div className="empty-state__body">
              {hasFilters ? 'Adjust or clear the filters above to see results.' : 'No audit log entries have been recorded yet.'}
            </div>
          </div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User ID</th>
                  <th>Action</th>
                  <th>Resource Type</th>
                  <th>Resource ID</th>
                  <th>IP Address</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.id} style={{ cursor: 'default' }}>
                    <td style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', whiteSpace: 'nowrap', fontFamily: 'monospace' }}>
                      {formatDate(e.created_at)}
                    </td>
                    <td style={{ fontSize: '13px', fontWeight: 500, color: 'rgba(255,255,255,0.75)', fontFamily: 'monospace' }}>
                      {e.user_id != null ? (
                        <>
                          <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>{e.user_id}</span>
                          {e.username && <span style={{ marginLeft: '6px', color: 'rgba(255,255,255,0.6)', fontSize: '12px' }}>({e.username})</span>}
                        </>
                      ) : (
                        <span style={{ color: 'rgba(255,255,255,0.25)' }}>—</span>
                      )}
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
                    </td>
                    <td style={{ fontSize: '12px', color: '#a9d8fb', fontFamily: 'monospace' }}>
                      {e.resource_id ?? <span style={{ color: 'rgba(255,255,255,0.25)' }}>—</span>}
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
                  {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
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

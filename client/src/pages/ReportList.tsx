import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getReports, exportReports, IS_DEMO } from '../api/client';
import type { Report } from '../api/types';
import { StatusBadge, ClassBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['', 'Draft', 'Submitted', 'Under Review', 'Closed'];
const CLASSIFICATIONS = ['', 'Unclassified', 'CUI', 'Secret', 'Top Secret'];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function ReportListPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [classification, setClassification] = useState('');
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [exporting, setExporting] = useState<'pdf' | 'csv' | null>(null);
  const [exportError, setExportError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const limit = 25;

  async function handleExport(format: 'pdf' | 'csv') {
    setExporting(format);
    setExportError('');
    try {
      await exportReports({ status: status || undefined, classification: classification || undefined, q: q || undefined, format });
    } catch (e) {
      setExportError((e as Error).message);
    } finally {
      setExporting(null);
    }
  }

  const load = useCallback(() => {
    setLoading(true);
    getReports({ status: status || undefined, classification: classification || undefined, q: q || undefined, page, limit })
      .then(r => { setReports(r.reports); setTotal(r.total); })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [status, classification, q, page]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQ(searchInput);
    setPage(1);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="app-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span style={{ color: 'var(--color-red-primary)' }}>Incident</span> Reports
          </h1>
          <p className="page-subtitle">{total} report{total !== 1 ? 's' : ''} on record</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {exportError && (
            <span style={{ fontSize: '12px', color: '#ff7875' }}>{exportError}</span>
          )}
          {IS_DEMO ? (
            <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>
              Export requires live server
            </span>
          ) : (
            <>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => handleExport('pdf')}
                disabled={exporting !== null}
                title="Export current filter results as PDF"
              >
                {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
              </button>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => handleExport('csv')}
                disabled={exporting !== null}
                title="Export current filter results as CSV"
              >
                {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
              </button>
            </>
          )}
          {(user?.role === 'Submitter' || user?.role === 'Administrator') && (
            <Link to="/reports/new" className="btn btn--primary">
              + New Report
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '16px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', flex: '1', minWidth: '200px' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search reports..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              style={{ flex: 1, height: '36px', padding: '0 12px', fontSize: '13px' }}
            />
            <button type="submit" className="btn btn--secondary btn--sm">Search</button>
          </form>

          <select
            className="form-select"
            value={status}
            onChange={e => { setStatus(e.target.value); setPage(1); }}
            style={{ height: '36px', padding: '0 12px', fontSize: '13px', minWidth: '160px' }}
          >
            {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>

          <select
            className="form-select"
            value={classification}
            onChange={e => { setClassification(e.target.value); setPage(1); }}
            style={{ height: '36px', padding: '0 12px', fontSize: '13px', minWidth: '180px' }}
          >
            {CLASSIFICATIONS.map(c => <option key={c} value={c}>{c || 'All Classifications'}</option>)}
          </select>

          {(status || classification || q) && (
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => { setStatus(''); setClassification(''); setQ(''); setSearchInput(''); setPage(1); }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card card--flush">
        {loading ? (
          <div style={{ padding: '64px', textAlign: 'center' }}><span className="spinner" /></div>
        ) : reports.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__title">No reports found</div>
            <p>Try adjusting your filters.</p>
          </div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Report #</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Classification</th>
                  <th>Submitter</th>
                  <th>Assignee</th>
                  <th>Incident Date</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(r => (
                  <tr key={r.id} onClick={() => navigate(`/reports/${r.id}`)}>
                    <td>
                      <span className="text-mono" style={{ fontSize: '12px', color: '#a9d8fb' }}>
                        {r.report_number}
                      </span>
                    </td>
                    <td style={{ maxWidth: '320px' }}>
                      <div style={{ fontWeight: 500, lineHeight: 1.3 }}>{r.title}</div>
                      {r.location && (
                        <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginTop: '3px' }}>
                          {r.location}
                        </div>
                      )}
                    </td>
                    <td><StatusBadge status={r.status} /></td>
                    <td><ClassBadge classification={r.classification} /></td>
                    <td style={{ fontSize: '13px', color: 'rgba(255,255,255,0.55)' }}>
                      {r.submitter_username ?? '—'}
                    </td>
                    <td style={{ fontSize: '13px', color: 'rgba(255,255,255,0.55)' }}>
                      {r.assignee_username ?? '—'}
                    </td>
                    <td style={{ fontSize: '12px', color: 'rgba(255,255,255,0.45)', whiteSpace: 'nowrap' }}>
                      {r.incident_date ? formatDate(r.incident_date) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderTop: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>
                  Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn btn--ghost btn--sm"
                    onClick={() => setPage(p => p - 1)}
                    disabled={page === 1}
                  >
                    Previous
                  </button>
                  <button
                    className="btn btn--ghost btn--sm"
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= totalPages}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

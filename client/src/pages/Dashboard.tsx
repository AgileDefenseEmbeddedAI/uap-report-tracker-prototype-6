import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getReports } from '../api/client';
import type { Report } from '../api/types';
import { StatusBadge, ClassBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { IS_DEMO } from '../api/client';

interface Stats {
  total: number;
  draft: number;
  submitted: number;
  underReview: number;
  closed: number;
}

function computeStats(reports: Report[]): Stats {
  return {
    total: reports.length,
    draft: reports.filter(r => r.status === 'Draft').length,
    submitted: reports.filter(r => r.status === 'Submitted').length,
    underReview: reports.filter(r => r.status === 'Under Review').length,
    closed: reports.filter(r => r.status === 'Closed').length,
  };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function DashboardPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    getReports({ limit: 100 })
      .then(r => setReports(r.reports))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  const stats = computeStats(reports);
  const recent = reports.slice(0, 5);

  return (
    <div className="app-main">
      {IS_DEMO && (
        <div className="demo-banner" style={{ marginBottom: '24px', marginLeft: '-32px', marginRight: '-32px', marginTop: '-32px', padding: '8px 32px' }}>
          <strong>Demo Mode</strong> — Showing mock data. Deploy with a backend for live data.
        </div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span style={{ color: 'var(--color-red-primary)' }}>Mission</span> Overview
          </h1>
          <p className="page-subtitle">
            UAP Report Tracking — {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        {(user?.role === 'Submitter' || user?.role === 'Administrator') && (
          <Link to="/reports/new" className="btn btn--primary">
            + New Report
          </Link>
        )}
      </div>

      {/* Stat tiles */}
      <div className="stat-grid" style={{ marginBottom: '32px' }}>
        <div className="stat-tile">
          <div className="stat-tile__value" style={{ color: '#fff' }}>{loading ? '—' : stats.total}</div>
          <div className="stat-tile__bar" style={{ background: 'rgba(255,255,255,0.15)' }} />
          <div className="stat-tile__label">Total Reports</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value" style={{ color: 'rgba(255,255,255,0.45)' }}>{loading ? '—' : stats.draft}</div>
          <div className="stat-tile__bar" style={{ background: 'rgba(255,255,255,0.12)' }} />
          <div className="stat-tile__label">Draft</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value" style={{ color: '#a9d8fb' }}>{loading ? '—' : stats.submitted}</div>
          <div className="stat-tile__bar" style={{ background: '#4386c3' }} />
          <div className="stat-tile__label">Submitted</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value" style={{ color: '#efb16a' }}>{loading ? '—' : stats.underReview}</div>
          <div className="stat-tile__bar" style={{ background: '#efb16a' }} />
          <div className="stat-tile__label">Under Review</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile__value" style={{ color: 'rgba(255,255,255,0.35)' }}>{loading ? '—' : stats.closed}</div>
          <div className="stat-tile__bar" style={{ background: 'rgba(255,255,255,0.08)' }} />
          <div className="stat-tile__label">Closed</div>
        </div>
      </div>

      {/* Recent reports */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
        <div className="card card--flush">
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, letterSpacing: '0.02em' }}>Recent Reports</h2>
            <Link to="/reports" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'var(--color-red-primary)' }}>
              View All
            </Link>
          </div>

          {loading ? (
            <div style={{ padding: '48px', textAlign: 'center' }}><span className="spinner" /></div>
          ) : recent.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__title">No reports yet</div>
              <p>Submit the first incident report to get started.</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Report #</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Classification</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(r => (
                  <tr key={r.id} onClick={() => navigate(`/reports/${r.id}`)}>
                    <td className="text-mono" style={{ fontSize: '12px', color: 'rgba(255,255,255,0.65)' }}>
                      <Link to={`/reports/${r.id}`} style={{ color: 'var(--color-blue-light)' }} onClick={e => e.stopPropagation()}>
                        {r.report_number}
                      </Link>
                    </td>
                    <td style={{ maxWidth: '340px' }}>
                      <div style={{ fontWeight: 500 }}>{r.title}</div>
                      {r.location && <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginTop: '2px' }}>{r.location}</div>}
                    </td>
                    <td><StatusBadge status={r.status} /></td>
                    <td><ClassBadge classification={r.classification} /></td>
                    <td style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>
                      {formatDate(r.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

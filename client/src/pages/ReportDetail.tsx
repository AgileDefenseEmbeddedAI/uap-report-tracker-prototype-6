import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getReport, exportReport, IS_DEMO } from '../api/client';
import type { ReportDetailResponse } from '../api/types';
import { StatusBadge, ClassBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

function formatDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatDuration(seconds: number | null) {
  if (seconds === null) return '—';
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

export function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ReportDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState<'pdf' | 'csv' | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  async function handleExport(format: 'pdf' | 'csv') {
    if (!id) return;
    setExporting(format);
    setExportError('');
    try {
      await exportReport(id, format);
    } catch (e) {
      setExportError((e as Error).message);
    } finally {
      setExporting(null);
    }
  }

  useEffect(() => {
    if (!id) return;
    getReport(id)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="app-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '400px' }}>
      <span className="spinner" />
    </div>
  );

  if (error || !data) return (
    <div className="app-main">
      <div style={{ color: '#ff7875' }}>{error || 'Report not found'}</div>
    </div>
  );

  const { report, annotations, links, attachments } = data;

  return (
    <div className="app-main">
      {/* Breadcrumb */}
      <div style={{ marginBottom: '24px', fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>
        <Link to="/reports" style={{ color: 'rgba(255,255,255,0.4)' }}>Reports</Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <span style={{ color: 'rgba(255,255,255,0.7)' }}>{report.report_number}</span>
      </div>

      {/* Header */}
      <div className="page-header" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <span className="text-mono" style={{ fontSize: '13px', color: '#a9d8fb', fontWeight: 700 }}>
              {report.report_number}
            </span>
            <StatusBadge status={report.status} />
            <ClassBadge classification={report.classification} />
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 700, lineHeight: 1.2, marginBottom: '8px' }}>
            {report.title}
          </h1>
          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>
            Submitted by <strong style={{ color: 'rgba(255,255,255,0.65)' }}>{report.submitter_username ?? '—'}</strong>
            {' '} &mdash; {formatDate(report.created_at)}
            {report.assignee_username && (
              <> &mdash; Assigned to <strong style={{ color: 'rgba(255,255,255,0.65)' }}>{report.assignee_username}</strong></>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexShrink: 0, alignItems: 'center', flexWrap: 'wrap' }}>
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
              >
                {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
              </button>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => handleExport('csv')}
                disabled={exporting !== null}
              >
                {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
              </button>
            </>
          )}
          <button className="btn btn--ghost btn--sm" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px' }}>
        {/* Main column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Description */}
          <div className="card">
            <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>
              Incident Description
            </h2>
            <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'rgba(255,255,255,0.85)' }}>
              {report.description}
            </p>
          </div>

          {/* Observation details */}
          <div className="card">
            <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>
              Observation Details
            </h2>
            <div className="meta-grid" style={{ background: 'transparent', gap: '1px' }}>
              {[
                ['Shape', report.observed_shape],
                ['Color', report.observed_color],
                ['Altitude (ft)', report.altitude_ft !== null ? report.altitude_ft.toLocaleString() : null],
                ['Speed (kts)', report.speed_kts !== null ? report.speed_kts.toLocaleString() : null],
                ['Duration', formatDuration(report.duration_seconds)],
                ['Location', report.location],
                ['Incident Date', report.incident_date ? formatDate(report.incident_date) : null],
              ].map(([key, val]) => (
                <div className="meta-cell" key={String(key)} style={{ background: 'rgba(255,255,255,0.03)' }}>
                  <div className="meta-cell__key">{key}</div>
                  <div className="meta-cell__val">{val ?? <span style={{ color: 'rgba(255,255,255,0.25)' }}>—</span>}</div>
                </div>
              ))}
            </div>
          </div>

          {report.observed_behavior && (
            <div className="card">
              <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '12px' }}>
                Observed Behavior
              </h2>
              <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'rgba(255,255,255,0.85)' }}>
                {report.observed_behavior}
              </p>
            </div>
          )}

          {/* Annotation history */}
          {annotations.length > 0 && (
            <div className="card">
              <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>
                Review History
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                {annotations.map((a, i) => (
                  <div key={a.id} style={{
                    padding: '16px 0',
                    borderBottom: i < annotations.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '13px', color: 'rgba(255,255,255,0.75)' }}>{a.username}</strong>
                      {a.status_change_from && a.status_change_to && (
                        <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', color: 'rgba(255,255,255,0.55)' }}>
                          {a.status_change_from} &rarr; {a.status_change_to}
                        </span>
                      )}
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', marginLeft: 'auto' }}>
                        {formatDate(a.created_at)}
                      </span>
                    </div>
                    <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'rgba(255,255,255,0.7)', margin: 0 }}>
                      {a.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Report metadata */}
          <div className="card" style={{ padding: '20px' }}>
            <h2 style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>
              Report Info
            </h2>
            {[
              ['Status', <StatusBadge key="s" status={report.status} />],
              ['Classification', <ClassBadge key="c" classification={report.classification} />],
              ['Report Number', <span key="n" className="text-mono" style={{ fontSize: '12px' }}>{report.report_number}</span>],
              ['Submitted By', report.submitter_username ?? '—'],
              ['Assigned To', report.assignee_username ?? '—'],
              ['Created', formatDate(report.created_at)],
              ['Last Updated', formatDate(report.updated_at)],
            ].map(([label, val]) => (
              <div key={String(label)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', gap: '12px' }}>
                <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', flexShrink: 0 }}>{label}</span>
                <span style={{ fontSize: '13px', textAlign: 'right' }}>{val}</span>
              </div>
            ))}
          </div>

          {/* Linked reports */}
          {links.length > 0 && (
            <div className="card" style={{ padding: '20px' }}>
              <h2 style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '12px' }}>
                Related Reports
              </h2>
              {links.map(l => (
                <Link key={l.id} to={`/reports/${l.report_number}`} style={{ display: 'block', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ fontSize: '12px', color: '#a9d8fb' }} className="text-mono">{l.report_number}</div>
                  <div style={{ fontSize: '13px', marginTop: '2px', color: 'rgba(255,255,255,0.65)' }}>{l.title}</div>
                  <StatusBadge status={l.status} />
                </Link>
              ))}
            </div>
          )}

          {/* Attachments placeholder */}
          <div className="card" style={{ padding: '20px' }}>
            <h2 style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '12px' }}>
              Attachments
            </h2>
            {attachments.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.3)' }}>
                No attachments. Media upload available in follow-on build.
              </div>
            ) : (
              attachments.map(a => (
                <div key={a.id} style={{ fontSize: '13px', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.65)' }}>
                  {a.original_name}
                </div>
              ))
            )}
          </div>

          {/* Role-based actions placeholder */}
          {(user?.role === 'Reviewer' || user?.role === 'Administrator') && (
            <div className="card" style={{ padding: '20px', background: 'rgba(210,60,58,0.06)', border: '1px solid rgba(210,60,58,0.12)' }}>
              <h2 style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '12px' }}>
                Actions
              </h2>
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', lineHeight: 1.6 }}>
                Status transitions and annotation tools are implemented in follow-on issue #3.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

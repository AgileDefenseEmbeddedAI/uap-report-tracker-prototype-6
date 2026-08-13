import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getReport, addReportLink, removeReportLink } from '../api/client';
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
  const [refreshKey, setRefreshKey] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Add Link dialog state
  const [addLinkOpen, setAddLinkOpen] = useState(false);
  const [addLinkValue, setAddLinkValue] = useState('');
  const [addLinkNote, setAddLinkNote] = useState('');
  const [addLinkError, setAddLinkError] = useState('');
  const [addLinkSaving, setAddLinkSaving] = useState(false);

  // Remove link state
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getReport(id)
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, refreshKey]);

  function refresh() { setRefreshKey(k => k + 1); }

  async function handleAddLink(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !addLinkValue.trim()) return;
    setAddLinkSaving(true);
    setAddLinkError('');
    try {
      await addReportLink(id, addLinkValue.trim(), addLinkNote.trim() || undefined);
      setAddLinkOpen(false);
      setAddLinkValue('');
      setAddLinkNote('');
      refresh();
    } catch (err: unknown) {
      setAddLinkError((err as Error).message || 'Failed to add link');
    } finally {
      setAddLinkSaving(false);
    }
  }

  async function handleRemoveLink(linkedId: number) {
    if (!id) return;
    setRemovingId(linkedId);
    try {
      await removeReportLink(id, linkedId);
      refresh();
    } catch (err: unknown) {
      alert((err as Error).message || 'Failed to remove link');
    } finally {
      setRemovingId(null);
    }
  }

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

  const { report, annotations, linkedReports, attachments } = data;
  const canLink = user?.role === 'Reviewer' || user?.role === 'Administrator';
  const canRemoveLink = user?.role === 'Administrator';

  return (
    <div className="app-main">
      {/* Add Link Modal */}
      {addLinkOpen && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 200,
            background: 'rgba(0,0,0,0.72)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          onClick={e => { if (e.target === e.currentTarget) setAddLinkOpen(false); }}
        >
          <div style={{
            background: 'var(--color-navy-deep)',
            width: '100%', maxWidth: '480px',
            padding: '32px',
            border: '1px solid rgba(255,255,255,0.1)',
          }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '24px', letterSpacing: '0.04em' }}>
              Add Related Report
            </h2>
            <form onSubmit={handleAddLink}>
              <div className="form-group">
                <label className="form-label">Report Number or ID</label>
                <input
                  className="form-input"
                  placeholder="e.g. UAP-2025-002 or 2"
                  value={addLinkValue}
                  onChange={e => setAddLinkValue(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Note (optional)</label>
                <textarea
                  className="form-textarea"
                  placeholder="Why are these reports related?"
                  value={addLinkNote}
                  onChange={e => setAddLinkNote(e.target.value)}
                  style={{ minHeight: '80px' }}
                />
              </div>
              {addLinkError && (
                <div style={{ color: '#ff7875', fontSize: '13px', marginBottom: '16px' }}>
                  {addLinkError}
                </div>
              )}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => { setAddLinkOpen(false); setAddLinkError(''); }}
                  disabled={addLinkSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn--primary btn--sm"
                  disabled={addLinkSaving || !addLinkValue.trim()}
                >
                  {addLinkSaving ? 'Linking...' : 'Link Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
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

          {/* Related Reports */}
          <div className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', margin: 0 }}>
                Related Reports
                {linkedReports.length > 0 && (
                  <span style={{ marginLeft: '6px', color: 'rgba(255,255,255,0.25)' }}>
                    ({linkedReports.length})
                  </span>
                )}
              </h2>
              {canLink && (
                <button
                  className="btn btn--ghost btn--sm"
                  style={{ fontSize: '11px', height: '24px', padding: '0 10px' }}
                  onClick={() => { setAddLinkOpen(true); setAddLinkError(''); }}
                >
                  + Add Link
                </button>
              )}
            </div>
            {linkedReports.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.3)', paddingTop: '4px' }}>
                No related reports.
              </div>
            ) : (
              linkedReports.map(l => (
                <div key={l.id} style={{
                  padding: '10px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}>
                  <Link to={`/reports/${l.linked_id}`} style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '12px', color: '#a9d8fb' }} className="text-mono">{l.report_number}</div>
                    <div style={{ fontSize: '13px', marginTop: '2px', color: 'rgba(255,255,255,0.65)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {l.title}
                    </div>
                    <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <StatusBadge status={l.status} />
                      {l.note && (
                        <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', fontStyle: 'italic' }}>
                          {l.note}
                        </span>
                      )}
                    </div>
                  </Link>
                  {canRemoveLink && (
                    <button
                      className="btn btn--ghost btn--sm"
                      style={{ fontSize: '11px', height: '24px', padding: '0 8px', flexShrink: 0, color: 'rgba(210,60,58,0.8)', borderColor: 'rgba(210,60,58,0.25)' }}
                      disabled={removingId === l.linked_id}
                      onClick={() => handleRemoveLink(l.linked_id)}
                    >
                      {removingId === l.linked_id ? '...' : 'Remove'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Attachments */}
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

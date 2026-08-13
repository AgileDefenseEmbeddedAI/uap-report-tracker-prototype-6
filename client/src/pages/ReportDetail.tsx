import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getReport, updateReportStatus, addAnnotation } from '../api/client';
import type { ReportDetailResponse, Annotation } from '../api/types';
import { StatusBadge, ClassBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  Draft: ['Submitted'],
  Submitted: ['Under Review'],
  'Under Review': ['Escalated', 'Closed'],
  Escalated: ['Closed'],
  Closed: [],
};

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
  const { user } = useAuth();
  const navigate = useNavigate();

  // Status change state
  const [selectedStatus, setSelectedStatus] = useState('');
  const [statusAnnotation, setStatusAnnotation] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState('');

  // Add note state
  const [noteContent, setNoteContent] = useState('');
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteError, setNoteError] = useState('');

  useEffect(() => {
    if (!id) return;
    getReport(id)
      .then(d => { setData(d); setSelectedStatus(''); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  function handleStatusChange(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !selectedStatus || !data) return;
    setStatusLoading(true);
    setStatusError('');
    updateReportStatus(data.report.id, selectedStatus, statusAnnotation || undefined)
      .then(() => getReport(id))
      .then(d => { setData(d); setSelectedStatus(''); setStatusAnnotation(''); })
      .catch(e => setStatusError(e.message))
      .finally(() => setStatusLoading(false));
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !noteContent.trim() || !data) return;
    setNoteLoading(true);
    setNoteError('');
    addAnnotation(data.report.id, noteContent.trim())
      .then(newNote => {
        setData(prev => prev ? { ...prev, annotations: [...prev.annotations, newNote as Annotation] } : prev);
        setNoteContent('');
      })
      .catch(e => setNoteError(e.message))
      .finally(() => setNoteLoading(false));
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

          {/* Annotation history + add note */}
          <div className="card">
            <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>
              Review History
            </h2>
            {annotations.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.3)', marginBottom: '16px' }}>
                No notes yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0', marginBottom: '24px' }}>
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
            )}

            {/* Add note form (all authenticated users) */}
            <form onSubmit={handleAddNote}>
              <div style={{ borderTop: annotations.length > 0 ? '1px solid rgba(255,255,255,0.06)' : 'none', paddingTop: annotations.length > 0 ? '20px' : '0' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '8px' }}>
                  Add Note
                </label>
                <textarea
                  value={noteContent}
                  onChange={e => setNoteContent(e.target.value)}
                  placeholder="Add a note to this report..."
                  rows={3}
                  style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', padding: '10px 12px', fontSize: '14px', resize: 'vertical', fontFamily: 'inherit' }}
                />
                {noteError && <div style={{ color: '#ff7875', fontSize: '13px', marginTop: '6px' }}>{noteError}</div>}
                <div style={{ marginTop: '8px' }}>
                  <button
                    type="submit"
                    className="btn btn--primary btn--sm"
                    disabled={noteLoading || !noteContent.trim()}
                  >
                    {noteLoading ? 'Saving...' : 'Add Note'}
                  </button>
                </div>
              </div>
            </form>
          </div>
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

          {/* Status change — Reviewer / Administrator only */}
          {(user?.role === 'Reviewer' || user?.role === 'Administrator') && (() => {
            const nextStatuses = ALLOWED_TRANSITIONS[report.status] ?? [];
            return (
              <div className="card" style={{ padding: '20px' }}>
                <h2 style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '12px' }}>
                  Change Status
                </h2>
                {nextStatuses.length === 0 ? (
                  <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.3)' }}>
                    This report is in a terminal state and cannot be advanced further.
                  </div>
                ) : (
                  <form onSubmit={handleStatusChange}>
                    <select
                      value={selectedStatus}
                      onChange={e => setSelectedStatus(e.target.value)}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)', color: selectedStatus ? '#fff' : 'rgba(255,255,255,0.4)', padding: '8px 10px', fontSize: '13px', marginBottom: '10px', fontFamily: 'inherit' }}
                    >
                      <option value="" style={{ background: '#0b2451' }}>Select next status...</option>
                      {nextStatuses.map(s => (
                        <option key={s} value={s} style={{ background: '#0b2451' }}>{s}</option>
                      ))}
                    </select>
                    <textarea
                      value={statusAnnotation}
                      onChange={e => setStatusAnnotation(e.target.value)}
                      placeholder="Optional note (explains reason for transition)"
                      rows={2}
                      style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', padding: '8px 10px', fontSize: '13px', resize: 'vertical', fontFamily: 'inherit', marginBottom: '10px' }}
                    />
                    {statusError && (
                      <div style={{ color: '#ff7875', fontSize: '12px', marginBottom: '8px', lineHeight: 1.5 }}>
                        {statusError}
                      </div>
                    )}
                    <button
                      type="submit"
                      className="btn btn--primary btn--sm"
                      disabled={statusLoading || !selectedStatus}
                      style={{ width: '100%' }}
                    >
                      {statusLoading ? 'Updating...' : 'Confirm Status Change'}
                    </button>
                  </form>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

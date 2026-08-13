import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createReport, IS_DEMO } from '../api/client';

const CLASSIFICATIONS = ['Unclassified', 'CUI', 'Secret', 'Top Secret'] as const;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'video/mp4', 'application/pdf']);
const ALLOWED_LABEL = 'JPG, PNG, MP4, PDF';

type FieldErrors = Record<string, string>;

function fmt(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function NewReportPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState('');

  const [form, setForm] = useState({
    reporting_officer_id: '',
    reporting_agency: '',
    title: '',
    description: '',
    classification: 'Unclassified' as typeof CLASSIFICATIONS[number],
    incident_date: '',
    location: '',
    latitude: '',
    longitude: '',
    observed_shape: '',
    observed_color: '',
    observed_behavior: '',
    altitude_ft: '',
    speed_kts: '',
    duration_seconds: '',
  });

  const set = (k: keyof typeof form, v: string) => {
    setForm(f => ({ ...f, [k]: v }));
    setFieldErrors(e => { const n = { ...e }; delete n[k]; return n; });
  };

  function validate(): FieldErrors {
    const errs: FieldErrors = {};
    if (!form.reporting_officer_id.trim()) errs.reporting_officer_id = 'Reporting officer/agent ID is required';
    if (!form.reporting_agency.trim()) errs.reporting_agency = 'Reporting agency is required';
    if (!form.title.trim()) errs.title = 'Title is required';
    if (form.description.trim().length < 20) errs.description = 'Description must be at least 20 characters';
    if (form.latitude && (isNaN(Number(form.latitude)) || Number(form.latitude) < -90 || Number(form.latitude) > 90)) {
      errs.latitude = 'Latitude must be between -90 and 90';
    }
    if (form.longitude && (isNaN(Number(form.longitude)) || Number(form.longitude) < -180 || Number(form.longitude) > 180)) {
      errs.longitude = 'Longitude must be between -180 and 180';
    }
    return errs;
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError('');
    const selected = Array.from(e.target.files ?? []);
    for (const f of selected) {
      if (!ALLOWED_TYPES.has(f.type)) {
        setFileError(`"${f.name}" is not an allowed file type (${ALLOWED_LABEL} only)`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    }
    const combined = [...files, ...selected];
    const total = combined.reduce((s, f) => s + f.size, 0);
    if (total > MAX_TOTAL_BYTES) {
      setFileError(`Total attachment size exceeds 50 MB (${fmt(total)})`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setFiles(combined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function removeFile(idx: number) {
    setFiles(fs => fs.filter((_, i) => i !== idx));
    setFileError('');
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      if (IS_DEMO) {
        const { id } = await createReport(new FormData());
        navigate(`/reports/${id}`);
        return;
      }

      const fd = new FormData();
      fd.append('reporting_officer_id', form.reporting_officer_id.trim());
      fd.append('reporting_agency', form.reporting_agency.trim());
      fd.append('title', form.title.trim());
      fd.append('description', form.description.trim());
      fd.append('classification', form.classification);
      if (form.incident_date) fd.append('incident_date', form.incident_date);
      if (form.location) fd.append('location', form.location.trim());
      if (form.latitude) fd.append('latitude', form.latitude);
      if (form.longitude) fd.append('longitude', form.longitude);
      if (form.observed_shape) fd.append('observed_shape', form.observed_shape.trim());
      if (form.observed_color) fd.append('observed_color', form.observed_color.trim());
      if (form.altitude_ft) fd.append('altitude_ft', form.altitude_ft);
      if (form.speed_kts) fd.append('speed_kts', form.speed_kts);
      if (form.duration_seconds) fd.append('duration_seconds', form.duration_seconds);
      if (form.observed_behavior) fd.append('observed_behavior', form.observed_behavior.trim());
      for (const f of files) fd.append('attachments', f);

      const { id } = await createReport(fd);
      navigate(`/reports/${id}`);
    } catch (err) {
      if (err instanceof Error) {
        const withFields = err as Error & { fieldErrors?: { path?: string; msg: string }[] };
        if (withFields.fieldErrors?.length) {
          const fe: FieldErrors = {};
          for (const fe_item of withFields.fieldErrors) {
            if (fe_item.path) fe[fe_item.path] = fe_item.msg;
          }
          setFieldErrors(fe);
          setSubmitError('Please correct the errors below.');
        } else {
          setSubmitError(err.message);
        }
      } else {
        setSubmitError('Failed to create report');
      }
    } finally {
      setLoading(false);
    }
  };

  const totalSize = files.reduce((s, f) => s + f.size, 0);

  return (
    <div className="app-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span style={{ color: 'var(--color-red-primary)' }}>New</span> Report
          </h1>
          <p className="page-subtitle">Submit a new UAP incident report</p>
        </div>
        <button className="btn btn--ghost" onClick={() => navigate(-1)}>Cancel</button>
      </div>

      {IS_DEMO && (
        <div style={{ background: 'rgba(210,60,58,0.08)', border: '1px solid rgba(210,60,58,0.15)', padding: '10px 16px', fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginBottom: '24px' }}>
          Demo Mode — form submission simulated; no data is persisted.
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px' }}>
          {/* Main column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Reporting context */}
            <div className="card">
              <h2 style={sectionHeading}>Reporting Officer</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Officer / Agent ID *" error={fieldErrors.reporting_officer_id}>
                  <input
                    type="text"
                    className={`form-input${fieldErrors.reporting_officer_id ? ' input--error' : ''}`}
                    value={form.reporting_officer_id}
                    onChange={e => set('reporting_officer_id', e.target.value)}
                    placeholder="Badge or employee ID"
                    autoComplete="off"
                  />
                </Field>
                <Field label="Reporting Agency *" error={fieldErrors.reporting_agency}>
                  <input
                    type="text"
                    className={`form-input${fieldErrors.reporting_agency ? ' input--error' : ''}`}
                    value={form.reporting_agency}
                    onChange={e => set('reporting_agency', e.target.value)}
                    placeholder="e.g. USAF, FBI, DHS"
                    autoComplete="off"
                  />
                </Field>
              </div>
            </div>

            {/* Incident description */}
            <div className="card">
              <h2 style={sectionHeading}>Incident Description</h2>

              <Field label="Title *" error={fieldErrors.title}>
                <input
                  type="text"
                  className={`form-input${fieldErrors.title ? ' input--error' : ''}`}
                  value={form.title}
                  onChange={e => set('title', e.target.value)}
                  maxLength={500}
                  placeholder="Brief descriptive title"
                />
              </Field>

              <Field
                label={`Description * (min 20 chars — ${form.description.trim().length} entered)`}
                error={fieldErrors.description}
              >
                <textarea
                  className={`form-textarea${fieldErrors.description ? ' input--error' : ''}`}
                  value={form.description}
                  onChange={e => set('description', e.target.value)}
                  style={{ minHeight: '140px' }}
                  placeholder="Full narrative of the incident, including observer account, environmental conditions, and any corroborating sensor data."
                />
              </Field>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Date / Time of Sighting" error={fieldErrors.incident_date}>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={form.incident_date}
                    onChange={e => set('incident_date', e.target.value)}
                  />
                </Field>
                <div />
              </div>
            </div>

            {/* Location */}
            <div className="card">
              <h2 style={sectionHeading}>Location</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Latitude" error={fieldErrors.latitude}>
                  <input
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    className={`form-input${fieldErrors.latitude ? ' input--error' : ''}`}
                    value={form.latitude}
                    onChange={e => set('latitude', e.target.value)}
                    placeholder="-90 to 90"
                  />
                </Field>
                <Field label="Longitude" error={fieldErrors.longitude}>
                  <input
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    className={`form-input${fieldErrors.longitude ? ' input--error' : ''}`}
                    value={form.longitude}
                    onChange={e => set('longitude', e.target.value)}
                    placeholder="-180 to 180"
                  />
                </Field>
              </div>
              <Field label="Address / Location Description">
                <input
                  type="text"
                  className="form-input"
                  value={form.location}
                  onChange={e => set('location', e.target.value)}
                  placeholder="Installation, grid reference, or free-text description"
                />
              </Field>
            </div>

            {/* Object characteristics */}
            <div className="card">
              <h2 style={sectionHeading}>Object Characteristics</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Shape">
                  <input type="text" className="form-input" value={form.observed_shape} onChange={e => set('observed_shape', e.target.value)} placeholder="e.g. Sphere, Triangle" />
                </Field>
                <Field label="Color / Appearance">
                  <input type="text" className="form-input" value={form.observed_color} onChange={e => set('observed_color', e.target.value)} placeholder="e.g. Matte white, Metallic" />
                </Field>
                <Field label="Altitude (ft MSL)">
                  <input type="number" min="0" className="form-input" value={form.altitude_ft} onChange={e => set('altitude_ft', e.target.value)} placeholder="0" />
                </Field>
                <Field label="Speed (kts)">
                  <input type="number" min="0" className="form-input" value={form.speed_kts} onChange={e => set('speed_kts', e.target.value)} placeholder="0" />
                </Field>
                <Field label="Duration (seconds)">
                  <input type="number" min="0" className="form-input" value={form.duration_seconds} onChange={e => set('duration_seconds', e.target.value)} placeholder="0" />
                </Field>
              </div>
              <Field label="Observed Behavior">
                <textarea className="form-textarea" value={form.observed_behavior} onChange={e => set('observed_behavior', e.target.value)} style={{ minHeight: '80px' }} placeholder="Describe movement, maneuvers, effects on environment or sensors" />
              </Field>
            </div>
          </div>

          {/* Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Classification */}
            <div className="card" style={{ padding: '20px' }}>
              <h2 style={sectionHeading}>Classification</h2>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="classification">Handle-Via Marking *</label>
                <select id="classification" className="form-select" value={form.classification} onChange={e => set('classification', e.target.value as typeof CLASSIFICATIONS[number])} required>
                  {CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ marginTop: '12px', fontSize: '12px', color: 'rgba(255,255,255,0.3)', lineHeight: 1.5 }}>
                Reports start as Draft. A Reviewer must advance to Submitted before AARO processing.
              </div>
            </div>

            {/* Attachments */}
            <div className="card" style={{ padding: '20px' }}>
              <h2 style={sectionHeading}>Media Attachments</h2>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.35)', marginBottom: '12px' }}>
                {ALLOWED_LABEL} &mdash; 50 MB total max
              </div>

              {files.length > 0 && (
                <div style={{ marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {files.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.75)' }}>{f.name}</span>
                      <span style={{ flexShrink: 0, color: 'rgba(255,255,255,0.35)' }}>{fmt(f.size)}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        style={{ flexShrink: 0, background: 'none', border: 'none', color: 'rgba(210,60,58,0.8)', cursor: 'pointer', padding: '0 4px', fontSize: '14px' }}
                        aria-label={`Remove ${f.name}`}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                  <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', paddingTop: '4px' }}>
                    Total: {fmt(totalSize)} / 50 MB
                  </div>
                </div>
              )}

              <label
                style={{ display: 'block', border: '1px dashed rgba(255,255,255,0.15)', padding: '14px', textAlign: 'center', cursor: 'pointer', fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.mp4,.pdf"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                Add files
              </label>

              {fileError && (
                <div style={errorStyle}>{fileError}</div>
              )}
            </div>

            {submitError && (
              <div style={errorStyle}>{submitError}</div>
            )}

            <button
              type="submit"
              className="btn btn--primary"
              style={{ width: '100%', justifyContent: 'center', height: '44px' }}
              disabled={loading}
            >
              {loading ? <span className="spinner" /> : 'Create Draft Report'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

const sectionHeading: React.CSSProperties = {
  fontSize: '13px',
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: 'rgba(255,255,255,0.4)',
  marginBottom: '20px',
};

const errorStyle: React.CSSProperties = {
  background: 'rgba(210,60,58,0.12)',
  border: '1px solid rgba(210,60,58,0.3)',
  padding: '8px 12px',
  fontSize: '12px',
  color: '#ff7875',
  marginTop: '8px',
};

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="form-group" style={{ marginBottom: '16px' }}>
      <label className="form-label">{label}</label>
      {children}
      {error && <div style={{ ...errorStyle, marginTop: '4px' }}>{error}</div>}
    </div>
  );
}

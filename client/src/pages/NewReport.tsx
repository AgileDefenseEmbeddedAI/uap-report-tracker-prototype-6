import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createReport, IS_DEMO } from '../api/client';

const CLASSIFICATIONS = ['Unclassified', 'CUI', 'Secret', 'Top Secret'];

export function NewReportPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    classification: 'Unclassified',
    incident_date: '',
    location: '',
    observed_shape: '',
    observed_color: '',
    observed_behavior: '',
    altitude_ft: '',
    speed_kts: '',
    duration_seconds: '',
  });

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload: Parameters<typeof createReport>[0] = {
        title: form.title,
        description: form.description,
        classification: form.classification as 'Unclassified' | 'CUI' | 'Secret' | 'Top Secret',
        altitude_ft: form.altitude_ft ? parseInt(form.altitude_ft, 10) : null,
        speed_kts: form.speed_kts ? parseInt(form.speed_kts, 10) : null,
        duration_seconds: form.duration_seconds ? parseInt(form.duration_seconds, 10) : null,
        incident_date: form.incident_date || null,
        location: form.location || null,
        observed_shape: form.observed_shape || null,
        observed_color: form.observed_color || null,
        observed_behavior: form.observed_behavior || null,
      };
      const { report_number } = await createReport(payload);
      if (IS_DEMO) {
        alert(`Demo Mode: Report ${report_number} would be created. Redirecting to report list.`);
        navigate('/reports');
      } else {
        navigate('/reports');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create report');
    } finally {
      setLoading(false);
    }
  };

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

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px' }}>
          {/* Main fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
            <div className="card" style={{ marginBottom: '16px' }}>
              <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '20px' }}>
                Incident Description
              </h2>

              <div className="form-group">
                <label className="form-label" htmlFor="title">Title *</label>
                <input id="title" type="text" className="form-input" value={form.title} onChange={e => set('title', e.target.value)} required maxLength={500} placeholder="Brief descriptive title" />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="description">Description *</label>
                <textarea id="description" className="form-textarea" value={form.description} onChange={e => set('description', e.target.value)} required style={{ minHeight: '140px' }} placeholder="Full narrative of the incident, including observer account, environmental conditions, and any corroborating sensor data." />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="incident_date">Incident Date / Time</label>
                  <input id="incident_date" type="datetime-local" className="form-input" value={form.incident_date} onChange={e => set('incident_date', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="location">Location</label>
                  <input id="location" type="text" className="form-input" value={form.location} onChange={e => set('location', e.target.value)} placeholder="Installation, coordinates, or description" />
                </div>
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '20px' }}>
                Object Characteristics
              </h2>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="observed_shape">Shape</label>
                  <input id="observed_shape" type="text" className="form-input" value={form.observed_shape} onChange={e => set('observed_shape', e.target.value)} placeholder="e.g. Sphere, Triangle" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="observed_color">Color / Appearance</label>
                  <input id="observed_color" type="text" className="form-input" value={form.observed_color} onChange={e => set('observed_color', e.target.value)} placeholder="e.g. Matte white, Metallic" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="altitude_ft">Altitude (ft MSL)</label>
                  <input id="altitude_ft" type="number" min="0" className="form-input" value={form.altitude_ft} onChange={e => set('altitude_ft', e.target.value)} placeholder="0" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="speed_kts">Speed (kts)</label>
                  <input id="speed_kts" type="number" min="0" className="form-input" value={form.speed_kts} onChange={e => set('speed_kts', e.target.value)} placeholder="0" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="duration_seconds">Duration (seconds)</label>
                  <input id="duration_seconds" type="number" min="0" className="form-input" value={form.duration_seconds} onChange={e => set('duration_seconds', e.target.value)} placeholder="0" />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="observed_behavior">Observed Behavior</label>
                <textarea id="observed_behavior" className="form-textarea" value={form.observed_behavior} onChange={e => set('observed_behavior', e.target.value)} style={{ minHeight: '80px' }} placeholder="Describe movement, maneuvers, effects on environment or sensors" />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="card" style={{ padding: '20px' }}>
              <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '16px' }}>
                Classification
              </h2>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="classification">Handle-Via Marking *</label>
                <select id="classification" className="form-select" value={form.classification} onChange={e => set('classification', e.target.value)} required>
                  {CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ marginTop: '12px', fontSize: '12px', color: 'rgba(255,255,255,0.3)', lineHeight: 1.5 }}>
                Reports start as Draft. A Reviewer must advance to Submitted before AARO processing.
              </div>
            </div>

            <div className="card" style={{ padding: '20px' }}>
              <h2 style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '12px' }}>
                Attachments
              </h2>
              <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.3)', lineHeight: 1.5 }}>
                Media upload (ATFLIR footage, photographs, radar screenshots) is implemented in follow-on issue #2.
              </div>
            </div>

            {error && (
              <div style={{ background: 'rgba(210,60,58,0.15)', border: '1px solid rgba(210,60,58,0.3)', padding: '12px 16px', fontSize: '13px', color: '#ff7875' }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn btn--primary" style={{ width: '100%', justifyContent: 'center', height: '44px' }} disabled={loading}>
              {loading ? <span className="spinner" /> : 'Create Draft Report'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

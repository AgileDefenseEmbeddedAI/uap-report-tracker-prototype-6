import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getReports } from '../api/client';
import type { Report } from '../api/types';
import { StatusBadge, ClassBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['', 'Draft', 'Submitted', 'Under Review', 'Closed'];
const CLASSIFICATIONS = ['', 'Unclassified', 'CUI', 'Secret', 'Top Secret'];
const AGENCIES = ['', 'US Navy', 'US Army', 'US Air Force', 'US Coast Guard', 'US Space Force', 'FAA', 'NSA', 'Other'];
const PAGE_SIZE = 25;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function ReportListPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  // Filter state
  const [status, setStatus] = useState('');
  const [classification, setClassification] = useState('');
  const [agency, setAgency] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [radiusInput, setRadiusInput] = useState('');
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [geoError, setGeoError] = useState('');

  const { user } = useAuth();
  const navigate = useNavigate();

  const hasFilters = !!(status || classification || agency || dateFrom || dateTo || q || latInput || lngInput);

  const load = useCallback(() => {
    const latNum = latInput ? parseFloat(latInput) : undefined;
    const lngNum = lngInput ? parseFloat(lngInput) : undefined;
    const radiusNum = radiusInput ? parseFloat(radiusInput) : undefined;

    setLoading(true);
    getReports({
      status: status || undefined,
      classification: classification || undefined,
      agency: agency || undefined,
      q: q || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      lat: latNum,
      lng: lngNum,
      radiusKm: radiusNum,
      page,
      pageSize: PAGE_SIZE,
    })
      .then(r => { setReports(r.data); setTotal(r.total); })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [status, classification, agency, q, dateFrom, dateTo, latInput, lngInput, radiusInput, page]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQ(searchInput);
    setPage(1);
  };

  const handleGeoApply = (e: React.FormEvent) => {
    e.preventDefault();
    setGeoError('');
    if (latInput || lngInput || radiusInput) {
      const lat = parseFloat(latInput);
      const lng = parseFloat(lngInput);
      const radius = parseFloat(radiusInput);
      if (isNaN(lat) || lat < -90 || lat > 90) { setGeoError('Latitude must be between -90 and 90'); return; }
      if (isNaN(lng) || lng < -180 || lng > 180) { setGeoError('Longitude must be between -180 and 180'); return; }
      if (isNaN(radius) || radius <= 0) { setGeoError('Radius must be a positive number'); return; }
    }
    setPage(1);
  };

  const clearFilters = () => {
    setStatus('');
    setClassification('');
    setAgency('');
    setDateFrom('');
    setDateTo('');
    setLatInput('');
    setLngInput('');
    setRadiusInput('');
    setQ('');
    setSearchInput('');
    setGeoError('');
    setPage(1);
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="app-main">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <span style={{ color: 'var(--color-red-primary)' }}>Incident</span> Reports
          </h1>
          <p className="page-subtitle">{total} report{total !== 1 ? 's' : ''} on record</p>
        </div>
        {(user?.role === 'Submitter' || user?.role === 'Administrator') && (
          <Link to="/reports/new" className="btn btn--primary">
            + New Report
          </Link>
        )}
      </div>

      {/* Filter panel */}
      <div className="card" style={{ marginBottom: '16px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' }}>

          {/* Text search */}
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', flex: '1 1 220px' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search title or description..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              style={{ flex: 1, height: '36px', padding: '0 12px', fontSize: '13px' }}
            />
            <button type="submit" className="btn btn--secondary btn--sm">Search</button>
          </form>

          {/* Status */}
          <select
            className="form-select"
            value={status}
            onChange={e => { setStatus(e.target.value); setPage(1); }}
            style={{ height: '36px', padding: '0 12px', fontSize: '13px', flex: '0 0 160px' }}
          >
            {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>

          {/* Classification */}
          <select
            className="form-select"
            value={classification}
            onChange={e => { setClassification(e.target.value); setPage(1); }}
            style={{ height: '36px', padding: '0 12px', fontSize: '13px', flex: '0 0 180px' }}
          >
            {CLASSIFICATIONS.map(c => <option key={c} value={c}>{c || 'All Classifications'}</option>)}
          </select>

          {/* Agency */}
          <select
            className="form-select"
            value={agency}
            onChange={e => { setAgency(e.target.value); setPage(1); }}
            style={{ height: '36px', padding: '0 12px', fontSize: '13px', flex: '0 0 160px' }}
          >
            {AGENCIES.map(a => <option key={a} value={a}>{a || 'All Agencies'}</option>)}
          </select>
        </div>

        {/* Date range row */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'rgba(255,255,255,0.55)' }}>
            <span>From</span>
            <input
              type="date"
              className="form-input"
              value={dateFrom}
              onChange={e => { setDateFrom(e.target.value); setPage(1); }}
              style={{ height: '32px', padding: '0 8px', fontSize: '13px', width: '148px' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'rgba(255,255,255,0.55)' }}>
            <span>To</span>
            <input
              type="date"
              className="form-input"
              value={dateTo}
              onChange={e => { setDateTo(e.target.value); setPage(1); }}
              style={{ height: '32px', padding: '0 8px', fontSize: '13px', width: '148px' }}
            />
          </div>

          {/* Geographic proximity */}
          <form onSubmit={handleGeoApply} style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.55)' }}>Proximity</span>
            <input
              type="text"
              className="form-input"
              placeholder="Lat"
              value={latInput}
              onChange={e => setLatInput(e.target.value)}
              style={{ height: '32px', padding: '0 8px', fontSize: '13px', width: '72px' }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Lng"
              value={lngInput}
              onChange={e => setLngInput(e.target.value)}
              style={{ height: '32px', padding: '0 8px', fontSize: '13px', width: '80px' }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Radius km"
              value={radiusInput}
              onChange={e => setRadiusInput(e.target.value)}
              style={{ height: '32px', padding: '0 8px', fontSize: '13px', width: '88px' }}
            />
            <button type="submit" className="btn btn--secondary btn--sm">Apply</button>
          </form>

          {hasFilters && (
            <button className="btn btn--ghost btn--sm" onClick={clearFilters} style={{ marginLeft: 'auto' }}>
              Clear Filters
            </button>
          )}
        </div>
        {geoError && (
          <p style={{ color: 'var(--color-red-primary)', fontSize: '12px', marginTop: '6px' }}>{geoError}</p>
        )}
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
                  <th>Report ID</th>
                  <th>Title</th>
                  <th>Date / Time</th>
                  <th>Agency</th>
                  <th>Status</th>
                  <th>Reporting Officer</th>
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
                    <td style={{ maxWidth: '300px' }}>
                      <div style={{ fontWeight: 500, lineHeight: 1.3 }}>{r.title}</div>
                      {r.location && (
                        <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginTop: '3px' }}>
                          {r.location}
                        </div>
                      )}
                    </td>
                    <td style={{ fontSize: '12px', color: 'rgba(255,255,255,0.55)', whiteSpace: 'nowrap' }}>
                      {r.incident_date ? formatDateTime(r.incident_date) : '—'}
                    </td>
                    <td style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', whiteSpace: 'nowrap' }}>
                      {r.agency ?? '—'}
                    </td>
                    <td><StatusBadge status={r.status} /></td>
                    <td style={{ fontSize: '13px', color: 'rgba(255,255,255,0.55)' }}>
                      {r.submitter_username ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderTop: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)' }}>
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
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

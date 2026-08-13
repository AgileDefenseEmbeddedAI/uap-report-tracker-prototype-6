// API client with automatic fallback to mock data when the backend is unreachable.
// This allows the app to run as a full demo on GitHub Pages without a server.
import type {
  User, Report, ReportsResponse, ReportDetailResponse,
  AuditResponse, AuditEntry, Annotation, ReportLink, Attachment,
} from './types';
import {
  MOCK_USER, MOCK_REPORTS, MOCK_ANNOTATIONS, MOCK_LINKS, MOCK_AUDIT,
} from './mocks';

// Demo mode activates on GitHub Pages or when VITE_DEMO_MODE is set
const isDemo =
  typeof window !== 'undefined' &&
  (window.location.hostname.endsWith('.github.io') ||
    import.meta.env.VITE_DEMO_MODE === 'true');

// In-memory demo session state
let demoSession: { user: User; authenticated: boolean } | null = null;

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ---- Auth ----------------------------------------------------------------

export async function login(username: string, password: string): Promise<{ status: string }> {
  if (isDemo) {
    // Demo: accept seeded credentials
    const valid = (
      (username === 'admin' && password === 'Admin123!') ||
      (username === 'reviewer' && password === 'Review123!') ||
      (username === 'submitter' && password === 'Submit123!')
    );
    if (!valid) throw new Error('Invalid credentials');
    return { status: 'mfa_required' };
  }
  return apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
}

export async function verifyMfa(token: string): Promise<{ user: User }> {
  if (isDemo) {
    // Demo: accept any 6-digit token or the bypass "000000"
    if (!/^\d{6}$/.test(token)) throw new Error('Invalid MFA token');
    const role: User['role'] =
      (sessionStorage.getItem('demo_username') === 'admin') ? 'Administrator' :
      (sessionStorage.getItem('demo_username') === 'reviewer') ? 'Reviewer' : 'Submitter';
    const user: User = {
      ...MOCK_USER, role,
      username: sessionStorage.getItem('demo_username') ?? 'admin',
    };
    demoSession = { user, authenticated: true };
    return { user };
  }
  return apiFetch('/auth/verify-mfa', { method: 'POST', body: JSON.stringify({ token }) });
}

export async function getSession(): Promise<{ user: User }> {
  if (isDemo) {
    if (!demoSession?.authenticated) throw new Error('Not authenticated');
    return { user: demoSession.user };
  }
  return apiFetch('/auth/session');
}

export async function logout(): Promise<void> {
  if (isDemo) { demoSession = null; sessionStorage.removeItem('demo_username'); return; }
  await apiFetch('/auth/logout', { method: 'POST' });
}

export async function getTotpDemo(): Promise<{ token: string; remaining: number }> {
  if (isDemo) return { token: '123456', remaining: 30 };
  return apiFetch('/auth/totp-demo');
}

// Store pending username for demo MFA step
export function setDemoUsername(u: string): void {
  sessionStorage.setItem('demo_username', u);
}

export const IS_DEMO = isDemo;

// ---- Reports -------------------------------------------------------------

export async function getReports(params?: {
  status?: string;
  classification?: string;
  q?: string;
  agency?: string;
  dateFrom?: string;
  dateTo?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  page?: number;
  pageSize?: number;
}): Promise<ReportsResponse> {
  if (isDemo) {
    let filtered = [...MOCK_REPORTS];
    if (params?.status) filtered = filtered.filter(r => r.status === params.status);
    if (params?.classification) filtered = filtered.filter(r => r.classification === params.classification);
    if (params?.agency) {
      const ag = params.agency.toLowerCase();
      filtered = filtered.filter(r => r.agency?.toLowerCase().includes(ag) ?? false);
    }
    if (params?.dateFrom) {
      const from = new Date(params.dateFrom).getTime();
      filtered = filtered.filter(r => r.incident_date ? new Date(r.incident_date).getTime() >= from : false);
    }
    if (params?.dateTo) {
      const to = new Date(params.dateTo).getTime() + 86400000 - 1;
      filtered = filtered.filter(r => r.incident_date ? new Date(r.incident_date).getTime() <= to : false);
    }
    if (params?.q) {
      const q = params.q.toLowerCase();
      filtered = filtered.filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.report_number.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q),
      );
    }
    if (params?.lat != null && params?.lng != null && params?.radiusKm != null) {
      const radiusDeg = params.radiusKm / 111;
      const cosLat = Math.cos((params.lat * Math.PI) / 180) || 1;
      filtered = filtered.filter(r => {
        if (r.lat_dd == null || r.lng_dd == null) return false;
        return (
          r.lat_dd >= params.lat! - radiusDeg && r.lat_dd <= params.lat! + radiusDeg &&
          r.lng_dd >= params.lng! - radiusDeg / cosLat && r.lng_dd <= params.lng! + radiusDeg / cosLat
        );
      });
    }
    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 25;
    const total = filtered.length;
    const data = filtered.slice((page - 1) * pageSize, page * pageSize);
    return { data, total, page, pageSize };
  }
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.classification) qs.set('classification', params.classification);
  if (params?.agency) qs.set('agency', params.agency);
  if (params?.q) qs.set('q', params.q);
  if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params?.dateTo) qs.set('dateTo', params.dateTo);
  if (params?.lat != null) qs.set('lat', String(params.lat));
  if (params?.lng != null) qs.set('lng', String(params.lng));
  if (params?.radiusKm != null) qs.set('radiusKm', String(params.radiusKm));
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  return apiFetch(`/reports?${qs}`);
}

export async function getReport(id: number | string): Promise<ReportDetailResponse> {
  if (isDemo) {
    const report = MOCK_REPORTS.find(r => r.id === Number(id) || r.report_number === String(id));
    if (!report) throw new Error('Report not found');
    const annotations = MOCK_ANNOTATIONS.filter(a => a.report_id === report.id);
    const links = report.id === 1 ? MOCK_LINKS : [];
    const attachments: Attachment[] = [];
    return { report, annotations, links, attachments };
  }
  return apiFetch(`/reports/${id}`);
}

export async function createReport(data: Partial<Report>): Promise<{ id: number; report_number: string }> {
  if (isDemo) {
    return { id: 99, report_number: 'UAP-2026-001' };
  }
  return apiFetch('/reports', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateReport(
  id: number,
  data: { status?: string; annotation?: string; assigned_to?: number | null }
): Promise<void> {
  if (isDemo) return;
  await apiFetch(`/reports/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
}

// ---- Users ---------------------------------------------------------------

export async function getUsers(): Promise<{ users: User[] }> {
  if (isDemo) {
    return {
      users: [
        { id: 1, username: 'admin', email: 'admin@uap.gov', role: 'Administrator' },
        { id: 2, username: 'reviewer', email: 'reviewer@uap.gov', role: 'Reviewer' },
        { id: 3, username: 'submitter', email: 'submitter@uap.gov', role: 'Submitter' },
      ],
    };
  }
  return apiFetch('/users');
}

// ---- Audit log -----------------------------------------------------------

export async function getAuditLog(params?: {
  page?: number; limit?: number; action?: string; resource_type?: string;
}): Promise<AuditResponse> {
  if (isDemo) {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 50;
    let entries = [...MOCK_AUDIT];
    if (params?.action) entries = entries.filter(e => e.action === params.action);
    if (params?.resource_type) entries = entries.filter(e => e.resource_type === params.resource_type);
    const total = entries.length;
    return { entries: entries.slice((page - 1) * limit, page * limit), total, page, limit };
  }
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.action) qs.set('action', params.action);
  if (params?.resource_type) qs.set('resource_type', params.resource_type);
  return apiFetch(`/audit?${qs}`);
}

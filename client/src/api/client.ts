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
  status?: string; classification?: string; q?: string; page?: number; limit?: number;
}): Promise<ReportsResponse> {
  if (isDemo) {
    let filtered = [...MOCK_REPORTS];
    if (params?.status) filtered = filtered.filter(r => r.status === params.status);
    if (params?.classification) filtered = filtered.filter(r => r.classification === params.classification);
    if (params?.q) {
      const q = params.q.toLowerCase();
      filtered = filtered.filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.report_number.toLowerCase().includes(q) ||
        (r.location?.toLowerCase().includes(q) ?? false),
      );
    }
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 25;
    const total = filtered.length;
    const reports = filtered.slice((page - 1) * limit, page * limit);
    return { reports, total, page, limit };
  }
  const qs = new URLSearchParams();
  if (params?.status) qs.set('status', params.status);
  if (params?.classification) qs.set('classification', params.classification);
  if (params?.q) qs.set('q', params.q);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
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
  page?: number;
  pageSize?: number;
  action?: string;
  resourceType?: string;
  userId?: number;
  resourceId?: string;
  dateFrom?: string;
  dateTo?: string;
}): Promise<AuditResponse> {
  if (isDemo) {
    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 50;
    let entries = [...MOCK_AUDIT];
    if (params?.action) entries = entries.filter(e => e.action === params.action);
    if (params?.resourceType) entries = entries.filter(e => e.resource_type === params.resourceType);
    if (params?.userId) entries = entries.filter(e => e.user_id === params.userId);
    if (params?.resourceId) entries = entries.filter(e => e.resource_id === params.resourceId);
    if (params?.dateFrom) entries = entries.filter(e => e.created_at >= params.dateFrom!);
    if (params?.dateTo) entries = entries.filter(e => e.created_at <= params.dateTo!);
    const total = entries.length;
    return { data: entries.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize };
  }
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  if (params?.action) qs.set('action', params.action);
  if (params?.resourceType) qs.set('resourceType', params.resourceType);
  if (params?.userId) qs.set('userId', String(params.userId));
  if (params?.resourceId) qs.set('resourceId', params.resourceId);
  if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params?.dateTo) qs.set('dateTo', params.dateTo);
  return apiFetch(`/audit-log?${qs}`);
}

export function exportAuditLogCsv(params?: {
  action?: string;
  resourceType?: string;
  userId?: number;
  resourceId?: string;
  dateFrom?: string;
  dateTo?: string;
}): void {
  if (isDemo) {
    // Build CSV client-side from mock data
    let entries = [...MOCK_AUDIT];
    if (params?.action) entries = entries.filter(e => e.action === params.action);
    if (params?.resourceType) entries = entries.filter(e => e.resource_type === params.resourceType);
    if (params?.userId) entries = entries.filter(e => e.user_id === params.userId);
    if (params?.resourceId) entries = entries.filter(e => e.resource_id === params.resourceId);
    const header = ['id', 'user_id', 'username', 'action', 'resource_type', 'resource_id', 'details', 'ip_address', 'created_at'];
    const escape = (v: unknown) => {
      const s = String(v ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [header.join(','), ...entries.map(r => header.map(h => escape((r as unknown as Record<string, unknown>)[h])).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'audit-log.csv';
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  const qs = new URLSearchParams();
  if (params?.action) qs.set('action', params.action);
  if (params?.resourceType) qs.set('resourceType', params.resourceType);
  if (params?.userId) qs.set('userId', String(params.userId));
  if (params?.resourceId) qs.set('resourceId', params.resourceId);
  if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params?.dateTo) qs.set('dateTo', params.dateTo);
  window.location.href = `/api/v1/audit-log/export?${qs}`;
}

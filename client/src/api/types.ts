export interface User {
  id: number;
  username: string;
  email: string;
  role: 'Submitter' | 'Reviewer' | 'Administrator';
  created_at?: string;
}

export interface Report {
  id: number;
  report_number: string;
  title: string;
  description: string;
  incident_date: string | null;
  location: string | null;
  latitude?: number | null;
  longitude?: number | null;
  observed_shape: string | null;
  observed_color: string | null;
  observed_behavior: string | null;
  altitude_ft: number | null;
  speed_kts: number | null;
  duration_seconds: number | null;
  reporting_officer_id?: string | null;
  reporting_agency?: string | null;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Closed';
  classification: 'Unclassified' | 'CUI' | 'Secret' | 'Top Secret';
  submitted_by: number | null;
  submitter_username: string | null;
  assigned_to: number | null;
  assignee_username: string | null;
  created_at: string;
  updated_at: string;
}

export interface Annotation {
  id: number;
  report_id: number;
  user_id: number;
  username: string;
  content: string;
  status_change_from: string | null;
  status_change_to: string | null;
  created_at: string;
}

export interface ReportLink {
  id: number;
  report_number: string;
  title: string;
  status: string;
  link_type: string;
}

export interface Attachment {
  id: number;
  original_name: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_at: string;
}

export interface AuditEntry {
  id: number;
  user_id: number | null;
  username: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: string | null;
  ip_address: string | null;
  created_at: string;
}

export interface ReportsResponse {
  reports: Report[];
  total: number;
  page: number;
  limit: number;
}

export interface ReportDetailResponse {
  report: Report;
  annotations: Annotation[];
  links: ReportLink[];
  attachments: Attachment[];
}

export interface AuditResponse {
  entries: AuditEntry[];
  total: number;
  page: number;
  limit: number;
}

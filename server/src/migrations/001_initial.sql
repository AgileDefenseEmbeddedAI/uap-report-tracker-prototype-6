-- UAP Report Tracker — Initial Schema
-- Production: apply FedRAMP-compliant encryption at rest, row-level security,
-- and comprehensive audit controls beyond what is modeled here.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('Submitter', 'Reviewer', 'Administrator')),
  totp_secret TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  incident_date TEXT,
  location TEXT,
  observed_shape TEXT,
  observed_color TEXT,
  observed_behavior TEXT,
  altitude_ft INTEGER,
  speed_kts INTEGER,
  duration_seconds INTEGER,
  status TEXT NOT NULL DEFAULT 'Draft'
    CHECK(status IN ('Draft', 'Submitted', 'Under Review', 'Closed')),
  classification TEXT NOT NULL DEFAULT 'Unclassified'
    CHECK(classification IN ('Unclassified', 'CUI', 'Secret', 'Top Secret')),
  submitted_by INTEGER REFERENCES users(id),
  assigned_to INTEGER REFERENCES users(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS report_attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT,
  size_bytes INTEGER,
  uploaded_by INTEGER REFERENCES users(id),
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS report_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  linked_report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  link_type TEXT NOT NULL DEFAULT 'related',
  created_by INTEGER REFERENCES users(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  CHECK(report_id != linked_report_id),
  UNIQUE(report_id, linked_report_id)
);

CREATE TABLE IF NOT EXISTS report_annotations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  status_change_from TEXT,
  status_change_to TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Audit log is append-only: no UPDATE or DELETE routes are exposed.
-- Production: forward to a SIEM and enforce immutability at the storage layer.
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  username TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  details TEXT,
  ip_address TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Migration 002: add 'Escalated' to the reports status CHECK constraint.
-- SQLite does not support ALTER TABLE ... MODIFY COLUMN, so we recreate the table.

PRAGMA foreign_keys = OFF;

ALTER TABLE reports RENAME TO reports_v1;

CREATE TABLE reports (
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
    CHECK(status IN ('Draft', 'Submitted', 'Under Review', 'Escalated', 'Closed')),
  classification TEXT NOT NULL DEFAULT 'Unclassified'
    CHECK(classification IN ('Unclassified', 'CUI', 'Secret', 'Top Secret')),
  submitted_by INTEGER REFERENCES users(id),
  assigned_to INTEGER REFERENCES users(id),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO reports SELECT * FROM reports_v1;

DROP TABLE reports_v1;

PRAGMA foreign_keys = ON;

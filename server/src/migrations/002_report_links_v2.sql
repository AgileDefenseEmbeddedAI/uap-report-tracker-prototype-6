-- Migrate report_links to bidirectional canonical structure.
-- Always store report_id_a < report_id_b so a single UNIQUE constraint
-- prevents duplicate links in either direction.
-- Production: add row-level audit trigger on this table.
DROP TABLE IF EXISTS report_links;

CREATE TABLE report_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id_a INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  report_id_b INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  linked_by_user_id INTEGER REFERENCES users(id),
  note TEXT,
  linked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  CHECK(report_id_a < report_id_b),
  UNIQUE(report_id_a, report_id_b)
);

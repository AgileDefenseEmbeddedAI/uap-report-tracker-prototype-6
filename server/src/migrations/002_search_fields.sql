-- Add agency, geographic coordinates, and search indexes for report filtering
ALTER TABLE reports ADD COLUMN agency TEXT;
ALTER TABLE reports ADD COLUMN lat_dd REAL;
ALTER TABLE reports ADD COLUMN lng_dd REAL;

-- Indexes to support fast filtering on common query params
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_incident_date ON reports(incident_date);
CREATE INDEX IF NOT EXISTS idx_reports_agency ON reports(agency);

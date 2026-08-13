-- Add reporting context and precise geolocation fields
ALTER TABLE reports ADD COLUMN reporting_officer_id TEXT;
ALTER TABLE reports ADD COLUMN reporting_agency TEXT;
ALTER TABLE reports ADD COLUMN latitude REAL;
ALTER TABLE reports ADD COLUMN longitude REAL;

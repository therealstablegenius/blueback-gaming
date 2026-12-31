-- SQLite schema for public EMS facility context and aggregate accessibility.
-- H3 cells computed/validated at resolutions 9 and 8 respectively by the GIS ingestor.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS ems_facilities (
 facility_id TEXT PRIMARY KEY NOT NULL,
 agency TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('station','hospital','helipad')),
 lat REAL NOT NULL CHECK(lat BETWEEN -90 AND 90),
 lng REAL NOT NULL CHECK(lng BETWEEN -180 AND 180),
 h3_r9 TEXT NOT NULL CHECK(length(h3_r9)=15 AND h3_r9 NOT GLOB '*[^0-9a-f]*'),
 source_url TEXT NOT NULL CHECK(source_url LIKE 'https://%'),
 source_vintage TEXT NOT NULL CHECK(date(source_vintage) IS NOT NULL AND date(source_vintage)=source_vintage)
);
CREATE INDEX IF NOT EXISTS ems_facility_kind_h3 ON ems_facilities(kind,h3_r9);
-- Context, not a dispatch or predicted emergency-response time. Store no names or addresses.
-- A NULL call index means unavailable/suppressed, never zero.
CREATE TABLE IF NOT EXISTS parcel_ems_metrics (
 parcel_id TEXT PRIMARY KEY NOT NULL,
 nearest_station_id TEXT REFERENCES ems_facilities(facility_id) ON DELETE SET NULL,
 drive_sec_est INTEGER CHECK(drive_sec_est IS NULL OR drive_sec_est>=0),
 h3_r8 TEXT CHECK(h3_r8 IS NULL OR (length(h3_r8)=15 AND h3_r8 NOT GLOB '*[^0-9a-f]*')),
 h3_r8_call_index REAL CHECK(h3_r8_call_index IS NULL OR (h3_r8 IS NOT NULL AND h3_r8_call_index>=0)),
 source_vintage TEXT NOT NULL CHECK(date(source_vintage) IS NOT NULL AND date(source_vintage)=source_vintage),
 CHECK(nearest_station_id IS NOT NULL OR drive_sec_est IS NULL)
);
CREATE INDEX IF NOT EXISTS ems_parcel_cell ON parcel_ems_metrics(h3_r8);
-- Ensure a referenced "nearest station" is a station, never a hospital or helipad.
CREATE TRIGGER IF NOT EXISTS ems_station_insert BEFORE INSERT ON parcel_ems_metrics
WHEN NEW.nearest_station_id IS NOT NULL AND NOT EXISTS
 (SELECT 1 FROM ems_facilities WHERE facility_id=NEW.nearest_station_id AND kind='station')
BEGIN SELECT RAISE(ABORT,'nearest_station_id must identify a station'); END;
CREATE TRIGGER IF NOT EXISTS ems_station_update BEFORE UPDATE OF nearest_station_id ON parcel_ems_metrics
WHEN NEW.nearest_station_id IS NOT NULL AND NOT EXISTS
 (SELECT 1 FROM ems_facilities WHERE facility_id=NEW.nearest_station_id AND kind='station')
BEGIN SELECT RAISE(ABORT,'nearest_station_id must identify a station'); END;
CREATE TRIGGER IF NOT EXISTS ems_station_kind BEFORE UPDATE OF kind ON ems_facilities
WHEN NEW.kind<>'station' AND EXISTS
 (SELECT 1 FROM parcel_ems_metrics WHERE nearest_station_id=OLD.facility_id)
BEGIN SELECT RAISE(ABORT,'facility in use as station'); END;
-- Clear derived drive estimate if a station is removed.
CREATE TRIGGER IF NOT EXISTS ems_station_delete BEFORE DELETE ON ems_facilities
BEGIN UPDATE parcel_ems_metrics SET nearest_station_id=NULL,drive_sec_est=NULL WHERE nearest_station_id=OLD.facility_id; END;

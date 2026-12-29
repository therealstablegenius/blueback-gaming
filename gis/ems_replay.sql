-- Independent extension to gis/ems_context.sql. Run with foreign keys enabled.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS ems_datasets (
 dataset_id TEXT PRIMARY KEY,
 source_tag TEXT NOT NULL CHECK(source_tag IN ('SIM','HISTORICAL','AUTHORIZED_LIVE')),
 kind TEXT NOT NULL CHECK(kind IN ('FACILITIES','PARCEL_ROUTES','CELL_ROUTES','CALL_WAVES','CITY_AGGREGATE')),
 origin TEXT NOT NULL CHECK(origin IN ('SYNTHETIC','OFFICIAL_GIS','AGENCY_AGGREGATE','LICENSED_AGGREGATE','AUTHORIZED_TELEMETRY')),
 source_url TEXT, source_vintage TEXT NOT NULL, published_at_ms INTEGER NOT NULL CHECK(published_at_ms>=0),
 authorization_ref TEXT,
 UNIQUE(dataset_id,source_tag,kind),
 CHECK((source_tag='SIM' AND origin='SYNTHETIC' AND kind IN ('PARCEL_ROUTES','CELL_ROUTES','CALL_WAVES')) OR
       (source_tag='HISTORICAL' AND source_url LIKE 'https://%' AND
        ((kind IN ('FACILITIES','PARCEL_ROUTES','CELL_ROUTES') AND origin='OFFICIAL_GIS') OR
         (kind='CALL_WAVES' AND origin IN ('AGENCY_AGGREGATE','LICENSED_AGGREGATE')))) OR
       (source_tag='AUTHORIZED_LIVE' AND kind='CITY_AGGREGATE' AND origin='AUTHORIZED_TELEMETRY'
        AND source_url LIKE 'https://%' AND authorization_ref IS NOT NULL AND length(authorization_ref)>0))
);
CREATE TABLE IF NOT EXISTS ems_facility_provenance (
 facility_id TEXT PRIMARY KEY REFERENCES ems_facilities(facility_id) ON DELETE CASCADE,
 dataset_id TEXT NOT NULL,source_tag TEXT NOT NULL DEFAULT 'HISTORICAL' CHECK(source_tag='HISTORICAL'),
 kind TEXT NOT NULL DEFAULT 'FACILITIES' CHECK(kind='FACILITIES'),
 FOREIGN KEY(dataset_id,source_tag,kind) REFERENCES ems_datasets(dataset_id,source_tag,kind)
);
CREATE TABLE IF NOT EXISTS ems_parcel_routes (
 dataset_id TEXT NOT NULL,source_tag TEXT NOT NULL CHECK(source_tag IN ('SIM','HISTORICAL')),
 kind TEXT NOT NULL DEFAULT 'PARCEL_ROUTES' CHECK(kind='PARCEL_ROUTES'),
 parcel_id TEXT NOT NULL,station_id TEXT NOT NULL REFERENCES ems_facilities(facility_id),
 route_version TEXT NOT NULL,drive_sec INTEGER NOT NULL CHECK(drive_sec>=0),
 PRIMARY KEY(dataset_id,parcel_id,station_id),
 FOREIGN KEY(dataset_id,source_tag,kind) REFERENCES ems_datasets(dataset_id,source_tag,kind)
);
CREATE TABLE IF NOT EXISTS ems_cell_routes (
 dataset_id TEXT NOT NULL,source_tag TEXT NOT NULL CHECK(source_tag IN ('SIM','HISTORICAL')),
 kind TEXT NOT NULL DEFAULT 'CELL_ROUTES' CHECK(kind='CELL_ROUTES'),
 h3_r8 TEXT NOT NULL CHECK(length(h3_r8)=15 AND h3_r8 NOT GLOB '*[^a-f0-9]*'),
 facility_id TEXT NOT NULL REFERENCES ems_facilities(facility_id),
 direction TEXT NOT NULL CHECK(direction IN ('STATION_TO_CELL','CELL_TO_HOSPITAL')),
 drive_sec INTEGER NOT NULL CHECK(drive_sec>=0),route_version TEXT NOT NULL,
 PRIMARY KEY(dataset_id,h3_r8,facility_id,direction),
 FOREIGN KEY(dataset_id,source_tag,kind) REFERENCES ems_datasets(dataset_id,source_tag,kind)
);
CREATE TABLE IF NOT EXISTS ems_call_waves (
 dataset_id TEXT NOT NULL,source_tag TEXT NOT NULL CHECK(source_tag IN ('SIM','HISTORICAL')),
 kind TEXT NOT NULL DEFAULT 'CALL_WAVES' CHECK(kind='CALL_WAVES'),
 h3_r8 TEXT NOT NULL CHECK(length(h3_r8)=15 AND h3_r8 NOT GLOB '*[^a-f0-9]*'),
 bucket_ms INTEGER NOT NULL CHECK(bucket_ms>=0 AND bucket_ms%3600000=0),
 call_count INTEGER CHECK(call_count IS NULL OR (typeof(call_count)='integer' AND call_count>=0)),
 PRIMARY KEY(dataset_id,h3_r8,bucket_ms),
 FOREIGN KEY(dataset_id,source_tag,kind) REFERENCES ems_datasets(dataset_id,source_tag,kind),
 CHECK(source_tag='SIM' OR call_count IS NULL OR call_count>=10)
);
-- Historical public replay is delayed by at least seven days from the end of each hour;
-- no scan-derived observations, precise incident addresses or dispatch information.
CREATE TRIGGER IF NOT EXISTS ems_wave_delay_insert BEFORE INSERT ON ems_call_waves
WHEN NEW.source_tag='HISTORICAL' AND NOT EXISTS (SELECT 1 FROM ems_datasets d WHERE d.dataset_id=NEW.dataset_id AND d.published_at_ms>=NEW.bucket_ms+3600000+604800000)
BEGIN SELECT RAISE(ABORT,'historical window not mature'); END;
CREATE TRIGGER IF NOT EXISTS ems_wave_immutable BEFORE UPDATE ON ems_call_waves
BEGIN SELECT RAISE(ABORT,'call wave revisions require a new dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_dataset_immutable BEFORE UPDATE ON ems_datasets
BEGIN SELECT RAISE(ABORT,'source revisions require a new dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_parcel_route_station BEFORE INSERT ON ems_parcel_routes
WHEN NOT EXISTS(SELECT 1 FROM ems_facilities f WHERE f.facility_id=NEW.station_id AND f.kind='station')
BEGIN SELECT RAISE(ABORT,'station route must point to station'); END;
CREATE TRIGGER IF NOT EXISTS ems_cell_route_kind BEFORE INSERT ON ems_cell_routes
WHEN NOT EXISTS(SELECT 1 FROM ems_facilities f WHERE f.facility_id=NEW.facility_id AND
 ((NEW.direction='STATION_TO_CELL' AND f.kind='station') OR (NEW.direction='CELL_TO_HOSPITAL' AND f.kind='hospital')))
BEGIN SELECT RAISE(ABORT,'route facility kind mismatch'); END;
CREATE TRIGGER IF NOT EXISTS ems_parcel_route_immutable BEFORE UPDATE ON ems_parcel_routes
BEGIN SELECT RAISE(ABORT,'route revisions require a new dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_cell_route_immutable BEFORE UPDATE ON ems_cell_routes
BEGIN SELECT RAISE(ABORT,'route revisions require a new dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_route_facility_kind BEFORE UPDATE OF kind ON ems_facilities
WHEN NEW.kind<>OLD.kind AND (EXISTS(SELECT 1 FROM ems_parcel_routes WHERE station_id=OLD.facility_id) OR EXISTS(SELECT 1 FROM ems_cell_routes WHERE facility_id=OLD.facility_id))
BEGIN SELECT RAISE(ABORT,'facility used in immutable route dataset'); END;


-- Human-reviewed licensing/reuse and aggregate/privacy evidence for EMS-only
-- historical call waves; catalog presence alone is not permission to replay.
CREATE TABLE IF NOT EXISTS ems_wave_source_reviews (
 dataset_id TEXT PRIMARY KEY NOT NULL REFERENCES ems_datasets(dataset_id) ON DELETE CASCADE,
 service TEXT NOT NULL CHECK(service='EMS'),
 source_scope TEXT NOT NULL CHECK(source_scope='EMS_AGGREGATE'),
 reuse_review_ref TEXT NOT NULL CHECK(length(trim(reuse_review_ref, char(9)||char(10)||char(13)||' '))>0),
 aggregate_review_ref TEXT NOT NULL CHECK(length(trim(aggregate_review_ref, char(9)||char(10)||char(13)||' '))>0),
 reviewed_at TEXT NOT NULL CHECK(date(reviewed_at) IS NOT NULL AND date(reviewed_at)=reviewed_at)
);
-- Known police calls and fire facility dataset IDs are incompatible even if mislabeled.
-- This is defense in depth; a human must verify actual source meaning and review evidence.
CREATE VIEW IF NOT EXISTS ems_reviewable_wave_sources AS
 SELECT dataset_id FROM ems_datasets
 WHERE source_tag='HISTORICAL' AND kind='CALL_WAVES'
 AND origin IN ('AGENCY_AGGREGATE','LICENSED_AGGREGATE')
 AND source_url IS NOT NULL AND instr(lower(source_url),'4cef-rqti')=0
 AND instr(lower(source_url),'h3f8-cpr4')=0;
CREATE VIEW IF NOT EXISTS ems_reviewed_wave_sources AS
 SELECT r.dataset_id FROM ems_wave_source_reviews r JOIN ems_reviewable_wave_sources d USING(dataset_id)
 WHERE r.service='EMS' AND r.source_scope='EMS_AGGREGATE';
CREATE TRIGGER IF NOT EXISTS ems_wave_review_insert BEFORE INSERT ON ems_wave_source_reviews
WHEN NOT EXISTS (SELECT 1 FROM ems_reviewable_wave_sources d WHERE d.dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'review requires an EMS-only historical call-wave source'); END;
CREATE TRIGGER IF NOT EXISTS ems_wave_review_immutable BEFORE UPDATE ON ems_wave_source_reviews
BEGIN SELECT RAISE(ABORT,'review revisions require a new reviewed source record'); END;
CREATE TRIGGER IF NOT EXISTS ems_wave_requires_review BEFORE INSERT ON ems_call_waves
WHEN NEW.source_tag='HISTORICAL' AND NOT EXISTS (
 SELECT 1 FROM ems_reviewed_wave_sources r WHERE r.dataset_id=NEW.dataset_id
)
BEGIN SELECT RAISE(ABORT,'historical EMS source review required'); END;

-- Review dates must reflect an actual, already published dataset. Keep these
-- guards additive so a database initialized by an older draft does not retain
-- a stale view definition through CREATE VIEW IF NOT EXISTS.
CREATE VIEW IF NOT EXISTS ems_currently_reviewable_wave_sources AS
 SELECT d.dataset_id,d.published_at_ms FROM ems_datasets d
 JOIN ems_reviewable_wave_sources s USING(dataset_id)
 WHERE length(trim(d.source_vintage,char(9)||char(10)||char(13)||' '))>0
 AND d.published_at_ms<=CAST(strftime('%s','now') AS INTEGER)*1000
 AND date(d.published_at_ms/1000,'unixepoch') IS NOT NULL;
CREATE VIEW IF NOT EXISTS ems_current_wave_reviews AS
 SELECT r.dataset_id FROM ems_wave_source_reviews r
 JOIN ems_currently_reviewable_wave_sources d USING(dataset_id)
 WHERE r.service='EMS' AND r.source_scope='EMS_AGGREGATE'
 AND date(r.reviewed_at,'+0 days')=r.reviewed_at
 AND r.reviewed_at BETWEEN date(d.published_at_ms/1000,'unixepoch') AND date('now');
CREATE TRIGGER IF NOT EXISTS ems_wave_review_clock_insert BEFORE INSERT ON ems_wave_source_reviews
WHEN NOT EXISTS (
 SELECT 1 FROM ems_currently_reviewable_wave_sources d
 WHERE d.dataset_id=NEW.dataset_id
 AND date(NEW.reviewed_at,'+0 days')=NEW.reviewed_at
 AND NEW.reviewed_at BETWEEN date(d.published_at_ms/1000,'unixepoch') AND date('now')
)
BEGIN SELECT RAISE(ABORT,'EMS review requires a dated, already published source and a valid review date'); END;
CREATE TRIGGER IF NOT EXISTS ems_wave_requires_current_review BEFORE INSERT ON ems_call_waves
WHEN NEW.source_tag='HISTORICAL' AND NOT EXISTS (
 SELECT 1 FROM ems_current_wave_reviews r WHERE r.dataset_id=NEW.dataset_id
)
BEGIN SELECT RAISE(ABORT,'current historical EMS source review required'); END;

-- Foreign-key enforcement is connection-local in SQLite. Do not allow a
-- mislabeled wave to bypass the historical suppression/delay/review triggers
-- when a caller forgot to enable PRAGMA foreign_keys on a new connection.
CREATE TRIGGER IF NOT EXISTS ems_wave_matches_dataset BEFORE INSERT ON ems_call_waves
WHEN NOT EXISTS (
 SELECT 1 FROM ems_datasets d WHERE d.dataset_id=NEW.dataset_id
 AND d.source_tag=NEW.source_tag AND d.kind=NEW.kind AND d.kind='CALL_WAVES'
)
BEGIN SELECT RAISE(ABORT,'call wave provenance must match its dataset'); END;

-- Route provenance is connection-local in the same way as wave provenance.
-- Independent writers must match the registered dataset even with FKs off.
CREATE TRIGGER IF NOT EXISTS ems_parcel_route_matches_dataset BEFORE INSERT ON ems_parcel_routes
WHEN NOT EXISTS (
 SELECT 1 FROM ems_datasets d WHERE d.dataset_id=NEW.dataset_id
 AND d.source_tag=NEW.source_tag AND d.kind=NEW.kind AND d.kind='PARCEL_ROUTES'
)
BEGIN SELECT RAISE(ABORT,'parcel route provenance must match its dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_cell_route_matches_dataset BEFORE INSERT ON ems_cell_routes
WHEN NOT EXISTS (
 SELECT 1 FROM ems_datasets d WHERE d.dataset_id=NEW.dataset_id
 AND d.source_tag=NEW.source_tag AND d.kind=NEW.kind AND d.kind='CELL_ROUTES'
)
BEGIN SELECT RAISE(ABORT,'cell route provenance must match its dataset'); END;

-- Dataset identity must not be silently replaced. SQLite REPLACE is
-- delete+insert, and ordinary UPDATE/DELETE triggers alone cannot protect it
-- when recursive triggers or foreign keys are disabled on a writer.
CREATE TRIGGER IF NOT EXISTS ems_dataset_no_replacement BEFORE INSERT ON ems_datasets
WHEN NEW.dataset_id IS NULL OR length(trim(NEW.dataset_id,char(9)||char(10)||char(13)||' '))=0
 OR EXISTS (SELECT 1 FROM ems_datasets WHERE dataset_id=NEW.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_wave_source_reviews WHERE dataset_id=NEW.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_call_waves WHERE dataset_id=NEW.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_cell_routes WHERE dataset_id=NEW.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_parcel_routes WHERE dataset_id=NEW.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_facility_provenance WHERE dataset_id=NEW.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_wave_review_bindings WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'dataset identity already used or referenced; register a new version'); END;
CREATE TRIGGER IF NOT EXISTS ems_dataset_no_orphan_delete BEFORE DELETE ON ems_datasets
WHEN EXISTS (SELECT 1 FROM ems_wave_source_reviews WHERE dataset_id=OLD.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_call_waves WHERE dataset_id=OLD.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_cell_routes WHERE dataset_id=OLD.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_parcel_routes WHERE dataset_id=OLD.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_facility_provenance WHERE dataset_id=OLD.dataset_id)
 OR EXISTS (SELECT 1 FROM ems_wave_review_bindings WHERE dataset_id=OLD.dataset_id)
BEGIN SELECT RAISE(ABORT,'dataset still referenced; do not orphan records'); END;

-- A replacement cannot revise an immutable source review, bucket or route.
-- Explicit review deletion (revocation) remains possible.
CREATE TRIGGER IF NOT EXISTS ems_wave_review_no_replacement BEFORE INSERT ON ems_wave_source_reviews
WHEN EXISTS (SELECT 1 FROM ems_wave_source_reviews WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'existing EMS review must be revoked before a new review'); END;
CREATE TRIGGER IF NOT EXISTS ems_wave_no_replacement BEFORE INSERT ON ems_call_waves
WHEN EXISTS (SELECT 1 FROM ems_call_waves WHERE dataset_id=NEW.dataset_id
 AND h3_r8=NEW.h3_r8 AND bucket_ms=NEW.bucket_ms)
BEGIN SELECT RAISE(ABORT,'call wave revisions require a new dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_parcel_route_no_replacement BEFORE INSERT ON ems_parcel_routes
WHEN EXISTS (SELECT 1 FROM ems_parcel_routes WHERE dataset_id=NEW.dataset_id
 AND parcel_id=NEW.parcel_id AND station_id=NEW.station_id)
BEGIN SELECT RAISE(ABORT,'route revisions require a new dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_cell_route_no_replacement BEFORE INSERT ON ems_cell_routes
WHEN EXISTS (SELECT 1 FROM ems_cell_routes WHERE dataset_id=NEW.dataset_id
 AND h3_r8=NEW.h3_r8 AND facility_id=NEW.facility_id AND direction=NEW.direction)
BEGIN SELECT RAISE(ABORT,'route revisions require a new dataset'); END;

-- Bind a *new* human-reviewed decision to the actual registered source
-- version. Earlier review rows lack that evidence and must be reviewed again;
-- do not backfill a binding from possibly replaced legacy source metadata.
CREATE TABLE IF NOT EXISTS ems_wave_review_bindings (
 dataset_id TEXT PRIMARY KEY NOT NULL REFERENCES ems_wave_source_reviews(dataset_id) ON DELETE CASCADE,
 source_url TEXT NOT NULL,source_vintage TEXT NOT NULL,published_at_ms INTEGER NOT NULL,
 origin TEXT NOT NULL,authorization_ref TEXT,
 reuse_review_ref TEXT NOT NULL,aggregate_review_ref TEXT NOT NULL,reviewed_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS ems_wave_review_bind_source AFTER INSERT ON ems_wave_source_reviews
BEGIN
 INSERT INTO ems_wave_review_bindings
 SELECT d.dataset_id,d.source_url,d.source_vintage,d.published_at_ms,d.origin,d.authorization_ref,
 NEW.reuse_review_ref,NEW.aggregate_review_ref,NEW.reviewed_at
 FROM ems_datasets d WHERE d.dataset_id=NEW.dataset_id;
END;
CREATE TRIGGER IF NOT EXISTS ems_wave_review_unbind_source AFTER DELETE ON ems_wave_source_reviews
BEGIN DELETE FROM ems_wave_review_bindings WHERE dataset_id=OLD.dataset_id; END;
CREATE TRIGGER IF NOT EXISTS ems_wave_binding_no_replacement BEFORE INSERT ON ems_wave_review_bindings
WHEN EXISTS (SELECT 1 FROM ems_wave_review_bindings WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'existing review binding cannot be replaced'); END;
CREATE TRIGGER IF NOT EXISTS ems_wave_binding_immutable BEFORE UPDATE ON ems_wave_review_bindings
BEGIN SELECT RAISE(ABORT,'review binding cannot be modified'); END;
CREATE VIEW IF NOT EXISTS ems_bound_wave_reviews AS
 SELECT r.dataset_id FROM ems_current_wave_reviews c
 JOIN ems_wave_source_reviews r USING(dataset_id)
 JOIN ems_datasets d USING(dataset_id)
 JOIN ems_wave_review_bindings b USING(dataset_id)
 WHERE b.source_url IS d.source_url AND b.source_vintage IS d.source_vintage
 AND b.published_at_ms IS d.published_at_ms AND b.origin IS d.origin
 AND b.authorization_ref IS d.authorization_ref
 AND b.reuse_review_ref IS r.reuse_review_ref AND b.aggregate_review_ref IS r.aggregate_review_ref
 AND b.reviewed_at IS r.reviewed_at;
CREATE TRIGGER IF NOT EXISTS ems_wave_requires_bound_review BEFORE INSERT ON ems_call_waves
WHEN NEW.source_tag='HISTORICAL' AND NOT EXISTS (
 SELECT 1 FROM ems_bound_wave_reviews r WHERE r.dataset_id=NEW.dataset_id
)
BEGIN SELECT RAISE(ABORT,'source-bound historical EMS review required'); END;

-- Route duration and model integrity. SQLite affinity alone can admit
-- fractional, infinite and text durations. Use new additive triggers for
-- independent writers; Python also validates legacy rows before any result.
CREATE TRIGGER IF NOT EXISTS ems_parcel_route_model_insert BEFORE INSERT ON ems_parcel_routes
WHEN typeof(NEW.drive_sec)<>'integer' OR NEW.drive_sec<0
 OR typeof(NEW.route_version)<>'text'
 OR length(trim(NEW.route_version,char(9)||char(10)||char(13)||' '))=0
 OR EXISTS (SELECT 1 FROM ems_parcel_routes r WHERE r.dataset_id=NEW.dataset_id
 AND r.route_version IS NOT NEW.route_version)
BEGIN SELECT RAISE(ABORT,'invalid duration or mixed parcel route model'); END;
CREATE TRIGGER IF NOT EXISTS ems_cell_route_model_insert BEFORE INSERT ON ems_cell_routes
WHEN typeof(NEW.drive_sec)<>'integer' OR NEW.drive_sec<0
 OR typeof(NEW.route_version)<>'text'
 OR length(trim(NEW.route_version,char(9)||char(10)||char(13)||' '))=0
 OR EXISTS (SELECT 1 FROM ems_cell_routes r WHERE r.dataset_id=NEW.dataset_id
 AND r.route_version IS NOT NEW.route_version)
BEGIN SELECT RAISE(ABORT,'invalid duration or mixed cell route model'); END;

-- Wave/cell resolution and time integrity. H3 cell mode 1 at resolution 8
-- has canonical prefix 88 and 21 low-order padding bits set. This checks
-- encoding/resolution, not whether a cell is geographically/topologically valid.
-- https://h3geo.org/docs/library/index/cell/
-- Additive triggers protect independent writers; legacy rows are checked at replay.
CREATE TRIGGER IF NOT EXISTS ems_wave_grid_time_insert BEFORE INSERT ON ems_call_waves
WHEN typeof(NEW.h3_r8)<>'text'
 OR length(CAST(NEW.h3_r8 AS BLOB))<>15 OR length(NEW.h3_r8)<>15
 OR NEW.h3_r8 GLOB '*[^a-f0-9]*' OR substr(NEW.h3_r8,1,2)<>'88'
 OR substr(NEW.h3_r8,10,1) NOT IN ('1','3','5','7','9','b','d','f')
 OR substr(NEW.h3_r8,11)<>'fffff'
 OR typeof(NEW.bucket_ms)<>'integer' OR NEW.bucket_ms<0 OR NEW.bucket_ms%3600000<>0
BEGIN SELECT RAISE(ABORT,'resolution-8 cell encoding and nonnegative whole-hour bucket required'); END;
CREATE TRIGGER IF NOT EXISTS ems_cell_route_grid_insert BEFORE INSERT ON ems_cell_routes
WHEN typeof(NEW.h3_r8)<>'text'
 OR length(CAST(NEW.h3_r8 AS BLOB))<>15 OR length(NEW.h3_r8)<>15
 OR NEW.h3_r8 GLOB '*[^a-f0-9]*' OR substr(NEW.h3_r8,1,2)<>'88'
 OR substr(NEW.h3_r8,10,1) NOT IN ('1','3','5','7','9','b','d','f')
 OR substr(NEW.h3_r8,11)<>'fffff'
BEGIN SELECT RAISE(ABORT,'resolution-8 cell encoding required'); END;

-- Historical route networks need their own documented reuse and model review.
-- A public GIS catalog link (including a facility list) is not a route license
-- or evidence that travel estimates are fit for this planning exercise.
-- Existing rows are retained when unreviewed or revoked; no evidence is seeded.
CREATE TABLE IF NOT EXISTS ems_route_source_reviews (
 dataset_id TEXT PRIMARY KEY NOT NULL REFERENCES ems_datasets(dataset_id) ON DELETE CASCADE,
 reuse_review_ref TEXT NOT NULL CHECK(length(trim(reuse_review_ref,char(9)||char(10)||char(13)||' '))>0),
 route_model_review_ref TEXT NOT NULL CHECK(length(trim(route_model_review_ref,char(9)||char(10)||char(13)||' '))>0),
 reviewed_at TEXT NOT NULL CHECK(date(reviewed_at,'+0 days') IS NOT NULL AND date(reviewed_at,'+0 days')=reviewed_at)
);
CREATE VIEW IF NOT EXISTS ems_reviewable_route_sources AS
 SELECT dataset_id,published_at_ms FROM ems_datasets
 WHERE source_tag='HISTORICAL' AND kind IN ('PARCEL_ROUTES','CELL_ROUTES')
 AND origin='OFFICIAL_GIS' AND source_url IS NOT NULL
 AND source_url GLOB 'https://[a-zA-Z0-9]*'
 AND instr(source_url,' ')=0 AND instr(source_url,char(9))=0
 AND instr(source_url,char(10))=0 AND instr(source_url,char(13))=0
 AND instr(lower(source_url),'4cef-rqti')=0 AND instr(lower(source_url),'h3f8-cpr4')=0
 AND length(trim(source_vintage,char(9)||char(10)||char(13)||' '))>0
 AND typeof(published_at_ms)='integer' AND published_at_ms>=0
 AND published_at_ms<=CAST(strftime('%s','now') AS INTEGER)*1000
 AND date(published_at_ms/1000,'unixepoch') IS NOT NULL;
CREATE VIEW IF NOT EXISTS ems_current_route_reviews AS
 SELECT r.dataset_id FROM ems_route_source_reviews r
 JOIN ems_reviewable_route_sources d USING(dataset_id)
 WHERE length(trim(r.reuse_review_ref,char(9)||char(10)||char(13)||' '))>0
 AND length(trim(r.route_model_review_ref,char(9)||char(10)||char(13)||' '))>0
 AND date(r.reviewed_at,'+0 days')=r.reviewed_at
 AND r.reviewed_at BETWEEN date(d.published_at_ms/1000,'unixepoch') AND date('now');
CREATE TRIGGER IF NOT EXISTS ems_route_review_insert BEFORE INSERT ON ems_route_source_reviews
WHEN NOT EXISTS (
 SELECT 1 FROM ems_reviewable_route_sources d WHERE d.dataset_id=NEW.dataset_id
 AND date(NEW.reviewed_at,'+0 days')=NEW.reviewed_at
 AND NEW.reviewed_at BETWEEN date(d.published_at_ms/1000,'unixepoch') AND date('now')
)
BEGIN SELECT RAISE(ABORT,'historical route review requires a dated eligible route source'); END;
CREATE TRIGGER IF NOT EXISTS ems_route_review_no_replacement BEFORE INSERT ON ems_route_source_reviews
WHEN EXISTS(SELECT 1 FROM ems_route_source_reviews WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'revoke historical route review before recording a new decision'); END;
CREATE TRIGGER IF NOT EXISTS ems_route_review_immutable BEFORE UPDATE ON ems_route_source_reviews
BEGIN SELECT RAISE(ABORT,'route review revisions require a new review decision'); END;
-- Dataset identity is already immutable; these guards extend its existing
-- no-replacement/no-orphan-delete contract to the new evidence table, even
-- when independent writers disable foreign keys or recursive triggers.
CREATE TRIGGER IF NOT EXISTS ems_route_review_no_orphan_delete BEFORE DELETE ON ems_datasets
WHEN EXISTS(SELECT 1 FROM ems_route_source_reviews WHERE dataset_id=OLD.dataset_id)
BEGIN SELECT RAISE(ABORT,'revoke route review before deleting source dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_route_review_no_orphan_rebind BEFORE INSERT ON ems_datasets
WHEN EXISTS(SELECT 1 FROM ems_route_source_reviews WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'orphan route review cannot bind to a new source dataset'); END;
CREATE TRIGGER IF NOT EXISTS ems_parcel_route_requires_review BEFORE INSERT ON ems_parcel_routes
WHEN NEW.source_tag='HISTORICAL' AND NOT EXISTS (
 SELECT 1 FROM ems_current_route_reviews WHERE dataset_id=NEW.dataset_id
)
BEGIN SELECT RAISE(ABORT,'current historical route review required'); END;
CREATE TRIGGER IF NOT EXISTS ems_cell_route_requires_review BEFORE INSERT ON ems_cell_routes
WHEN NEW.source_tag='HISTORICAL' AND NOT EXISTS (
 SELECT 1 FROM ems_current_route_reviews WHERE dataset_id=NEW.dataset_id
)
BEGIN SELECT RAISE(ABORT,'current historical route review required'); END;

-- Legacy KCPD 2023 catalog exclusion
-- Keep the original views untouched for databases initialized by earlier
-- drafts. The known police catalog is not EMS demand or a route model.
-- Retain metadata, reviews and rows for audit; refuse new model use.
CREATE VIEW IF NOT EXISTS ems_legacy_police_catalog_sources AS
 SELECT dataset_id FROM ems_datasets
 WHERE instr(lower(source_url),'icgu-nqmt')>0;
CREATE TRIGGER IF NOT EXISTS ems_legacy_police_wave_review BEFORE INSERT ON ems_wave_source_reviews
WHEN EXISTS (SELECT 1 FROM ems_legacy_police_catalog_sources WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'KCPD 2023 police catalog is not an EMS wave source'); END;
CREATE TRIGGER IF NOT EXISTS ems_legacy_police_route_review BEFORE INSERT ON ems_route_source_reviews
WHEN EXISTS (SELECT 1 FROM ems_legacy_police_catalog_sources WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'KCPD 2023 police catalog is not a route source'); END;
CREATE TRIGGER IF NOT EXISTS ems_legacy_police_wave_row BEFORE INSERT ON ems_call_waves
WHEN EXISTS (SELECT 1 FROM ems_legacy_police_catalog_sources WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'KCPD 2023 police catalog is not an EMS wave source'); END;
CREATE TRIGGER IF NOT EXISTS ems_legacy_police_cell_row BEFORE INSERT ON ems_cell_routes
WHEN EXISTS (SELECT 1 FROM ems_legacy_police_catalog_sources WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'KCPD 2023 police catalog is not a route source'); END;
CREATE TRIGGER IF NOT EXISTS ems_legacy_police_parcel_row BEFORE INSERT ON ems_parcel_routes
WHEN EXISTS (SELECT 1 FROM ems_legacy_police_catalog_sources WHERE dataset_id=NEW.dataset_id)
BEGIN SELECT RAISE(ABORT,'KCPD 2023 police catalog is not a route source'); END;

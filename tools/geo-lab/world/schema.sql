BEGIN;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE live_entities (
 id text PRIMARY KEY CHECK(length(id) BETWEEN 1 AND 128),
 layer text NOT NULL CHECK(layer IN ('airspace_status','incidents','telemetry')),
 h3_cell text NOT NULL CHECK(h3_cell ~ '^8[67][0-9a-f]{13}$'),
 geom geometry(PointZ,4979) NOT NULL CHECK(NOT ST_IsEmpty(geom) AND ST_X(geom) BETWEEN -180 AND 180 AND ST_Y(geom) BETWEEN -90 AND 90 AND ST_Z(geom) BETWEEN -12000 AND 100000),
 alt_datum text NOT NULL CHECK(alt_datum='ellipsoid'),
 heading_deg real NOT NULL DEFAULT 0 CHECK(heading_deg>=0 AND heading_deg<360),
 speed_mps real NOT NULL DEFAULT 0 CHECK(speed_mps BETWEEN 0 AND 2000),
 status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','stale','expired')),
 payload jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(payload)='object' AND octet_length(payload::text)<=1024),
 updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX live_geom ON live_entities USING gist(geom);
CREATE INDEX live_cells ON live_entities(h3_cell,layer);
-- Row lock serializes sequence assignment through commit, including rollbacks.
CREATE TABLE world_clock(singleton boolean PRIMARY KEY CHECK(singleton), seq bigint NOT NULL, at_time timestamptz NOT NULL);
INSERT INTO world_clock VALUES(true,0,'epoch');
CREATE TABLE world_events(seq bigint PRIMARY KEY, at_time timestamptz NOT NULL, prior jsonb, current_row jsonb);
CREATE INDEX world_event_time ON world_events(at_time);
CREATE FUNCTION world_json(e live_entities) RETURNS jsonb LANGUAGE sql STABLE STRICT AS $$
 SELECT jsonb_build_object('id',e.id,'layer',e.layer,'h3',e.h3_cell,'lon',ST_X(e.geom),'lat',ST_Y(e.geom),
  'alt_m',ST_Z(e.geom),'alt_datum',e.alt_datum,'hdg_deg',e.heading_deg,'spd_mps',e.speed_mps,
  'state',e.status,'ts_ms',floor(extract(epoch from e.updated_at)*1000)::bigint,'meta',e.payload)
$$;
CREATE FUNCTION stamp_entity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='UPDATE' THEN NEW.updated_at=greatest(clock_timestamp(),OLD.updated_at);
 ELSE NEW.updated_at=clock_timestamp(); END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER stamp_entity BEFORE INSERT OR UPDATE ON live_entities FOR EACH ROW EXECUTE FUNCTION stamp_entity();
CREATE FUNCTION world_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE n bigint; t timestamptz;
BEGIN
 UPDATE world_clock SET seq=seq+1,at_time=greatest(clock_timestamp(),at_time)
 RETURNING seq,at_time INTO n,t;

 INSERT INTO world_events VALUES(n,t,CASE WHEN TG_OP<>'INSERT' THEN world_json(OLD) END,
 CASE WHEN TG_OP<>'DELETE' THEN world_json(NEW) END);
 PERFORM pg_notify('world_deltas',n::text);
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER world_change AFTER INSERT OR UPDATE OR DELETE ON live_entities FOR EACH ROW EXECUTE FUNCTION world_change();
COMMIT;

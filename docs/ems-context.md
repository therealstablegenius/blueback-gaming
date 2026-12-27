# Public EMS context for KC Living Map
This optional SQLite enrichment migration is independent of the gaming database. Run only against the GIS enrichment ledger. It adds public facility references and parcel accessibility estimates using H3 resolution 9 for facilities and resolution 8 for aggregated historical call density. Never store patient identity, home address, incident-level destinations, real-time ambulance positions or dispatch details. Only public facility coordinates from authoritative agency sources. Do not use it to route emergency response or estimate an actual response time.
For PostGIS, preserve the same primary and foreign keys and provenance fields; add geography(Point,4326) to facilities, create a GiST index and use ST_DWithin for candidate stations. Compute road travel estimates with your routable street network; nearest by travel time is not necessarily closest geometrically. Store source vintage and route-model version; use NULL when the road model or coverage is unavailable. Validate H3 indexes and resolution with the H3 library at ingestion, not just by SQL pattern. Suppress low-count cells, use delayed historical aggregates and no event-level identifiers; choose a documented minimum count and lookback period with the agency before publishing the index. Do not infer incident occurrence from a suppressed cell. No data has been ingested or verified; no live facility panel or ambulance tracker is included.

## Replay and network coverage
Apply gis/ems_replay.sql after ems_context.sql. Dataset provenance is immutable; the SIM, HISTORICAL, AUTHORIZED_LIVE labels constrain source origin and purpose. Official facilities are historical GIS snapshots; scanner guesses are inadmissible. AUTHORIZED_LIVE is reserved for explicitly approved city-level aggregate telemetry metadata and is not accepted by the scenario replay. No real-time incident locations are stored. Hourly H3 r8 historical call buckets are delayed at least seven days from bucket end, with per-cell counts below 10 suppressed (NULL, not zero); review thresholds, overlap and publication risk with the agency before release. H3 strings are checked superficially by SQL; authoritative H3 resolution and validity checking is still required at ingestion.

The Python gis/ems_replay.py module returns station-to-parcel network-time bands from precomputed routes, and deterministic per-hour aggregate scenario results. Set hypothetical station and hospital throughput, traffic multiplier, and diverted hospitals; compare modeled served/unserved and mean travel time. This simplified batch model assumes every modeled call needs a hospital trip and resets hypothetical throughput each hour; it does not simulate units or clinical triage, estimate real response time, or dispatch. Do not conflate model output (always SIM) with historical demand. Isochrone polygons and 3D H3 overlays require licensed route graph/validated H3 geometry and subsequent renderer integration; no data is ingested here. Example command: python gis/test_ems_replay.py.


## Historical EMS source review (fail closed)
This additive migration also creates `ems_wave_source_reviews`. Before a historical EMS call-wave dataset can accept rows or enter replay, a human reviewer must verify the actual source measures EMS demand (not police-dispatched requests, fire-facility GIS, or mixed calls without agency-confirmed EMS-only aggregation), the reuse/license basis, the delayed/aggregate privacy review and the review date. Record nonempty references to both reviews with `service=EMS` and `source_scope=EMS_AGGREGATE`. The two known incompatible KCMO dataset identifiers (KCPD 4cef-rqti and Fire Stations h3f8-cpr4) are rejected even if mislabeled. Identifier checks are defense in depth, not proof of source meaning: the operator must verify the canonical source and terms outside the database. No real-source review has been supplied or seeded and no historical records are imported by this change.

Reapplying the migration is additive; existing historical data without a valid review is retained but cannot be replayed or extended. To revoke a review, delete its review row (aggregate records remain); replay then fails closed. A new review requires a fresh verified decision. SIM fixtures still work, AUTHORIZED_LIVE remains excluded, and outputs remain SIM. Existing seven-day delay and low-count suppression checks remain in effect. No changes to game rendering, publishing, dispatch or radio integrations.

### Review clock validity
An approved historical source must have a nonblank source vintage, an actual
publication timestamp no later than the SQLite UTC clock, and a valid calendar
review date from the publication date through the current UTC date. The
historical replay and additional inserts fail closed for older draft records
with invalid review clocks; existing records are preserved, not relabeled or
deleted. A timestamp check cannot prove publication or reuse rights; a human
must still verify the source and document the permission/privacy evidence.
Only fictional fixtures are used by the tests.

Agency reference (checked December 26, 2026):
[KCMO EMS Medical Director](https://www.kcmo.gov/city-hall/departments/city-manager-s-office/emergency-medical-services-ems)
lists EMS protocols updated September 1, 2026 and explains clinical oversight.
This is link-only governance context, not an EMS demand data feed, not a
license to ingest CAD, and not permission for in-game radio playback. No
patient-level or live records are requested. The missing input remains
agency-reviewed EMS-only delayed aggregates with verified reuse permission.

### Connection-local SQLite provenance enforcement
New inserts must match the registered call-wave dataset tag and kind even
when a writer has not enabled SQLite foreign keys on its connection. Replay
also revalidates the stored wave tags, hourly bucket, suppression threshold
and seven-day publication delay before returning historical demand. Legacy
datasets with inconsistent rows fail closed without deleting or relabeling
them. The test uses invented records only; this is not real data ingestion.

### Route provenance and coverage integrity

Parcel coverage and cell-wave replay now validate every route's registered
dataset tag/kind and facility kind before returning estimates. The additive
route insert triggers enforce the same source-tag/kind matching even when
SQLite foreign keys are disabled on an independent writer. Earlier mismatched
or orphaned route rows are retained for review, but the affected dataset fails
closed rather than being relabeled, silently skipped, or producing partial
coverage. Other valid datasets remain usable, including a SIM wave using
historical route estimates (outputs still SIM, with the distinct route source).
Tests exercise only fictional facilities and routes. No actual road-network
coverage, historical EMS demand, licensing or live feed is asserted.

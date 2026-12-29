# Public EMS context for KC Living Map
This optional SQLite enrichment migration is independent of the gaming database. Run only against the GIS enrichment ledger. It adds public facility references and parcel accessibility estimates using H3 resolution 9 for facilities and resolution 8 for aggregated historical call density. Never store patient identity, home address, incident-level destinations, real-time ambulance positions or dispatch details. Only public facility coordinates from authoritative agency sources. Do not use it to route emergency response or estimate an actual response time.
For PostGIS, preserve the same primary and foreign keys and provenance fields; add geography(Point,4326) to facilities, create a GiST index and use ST_DWithin for candidate stations. Compute road travel estimates with your routable street network; nearest by travel time is not necessarily closest geometrically. Store source vintage and route-model version; use NULL when the road model or coverage is unavailable. Validate H3 indexes and resolution with the H3 library at ingestion, not just by SQL pattern. Suppress low-count cells, use delayed historical aggregates and no event-level identifiers; choose a documented minimum count and lookback period with the agency before publishing the index. Do not infer incident occurrence from a suppressed cell. No data has been ingested or verified; no live facility panel or ambulance tracker is included.

## Replay and network coverage
Apply gis/ems_replay.sql after ems_context.sql. Dataset provenance is immutable; the SIM, HISTORICAL, AUTHORIZED_LIVE labels constrain source origin and purpose. Official facilities are historical GIS snapshots; scanner guesses are inadmissible. AUTHORIZED_LIVE is reserved for explicitly approved city-level aggregate telemetry metadata and is not accepted by the scenario replay. No real-time incident locations are stored. Hourly H3 r8 historical call buckets are delayed at least seven days from bucket end, with per-cell counts below 10 suppressed (NULL, not zero); review thresholds, overlap and publication risk with the agency before release. H3 strings are checked superficially by SQL; authoritative H3 resolution and validity checking is still required at ingestion.

The Python gis/ems_replay.py module returns station-to-parcel network-time bands from precomputed routes, and deterministic per-hour aggregate scenario results. Set hypothetical station and hospital throughput, traffic multiplier, and diverted hospitals; compare modeled served/unserved and mean travel time. This simplified batch model assumes every modeled call needs a hospital trip and resets hypothetical throughput each hour; it does not simulate units or clinical triage, estimate real response time, or dispatch. Do not conflate model output (always SIM) with historical demand. Isochrone polygons and 3D H3 overlays require licensed route graph/validated H3 geometry and subsequent renderer integration; no data is ingested here. Example command: python gis/test_ems_replay.py.


## Historical EMS source review (fail closed)
This additive migration also creates `ems_wave_source_reviews`. Before a historical EMS call-wave dataset can accept rows or enter replay, a human reviewer must verify the actual source measures EMS demand (not police-dispatched requests, fire-facility GIS, or mixed calls without agency-confirmed EMS-only aggregation), the reuse/license basis, the delayed/aggregate privacy review and the review date. Record nonempty references to both reviews with `service=EMS` and `source_scope=EMS_AGGREGATE`. Known incompatible KCMO dataset identifiers (KCPD monthly 4cef-rqti, KCPD 2023 catalog icgu-nqmt, and Fire Stations h3f8-cpr4) are rejected even if mislabeled. The KCPD 2023 catalog is classified from its indexed title; detailed metadata was not verified. Its identifier exclusion is additive: earlier reviews and rows are retained but cannot be extended, replayed, or used for coverage estimates. Identifier checks are defense in depth, not proof of source meaning: the operator must verify the canonical source and terms outside the database. No real-source review has been supplied or seeded and no historical records are imported by this change.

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

### Dataset version identity and review binding

A SQLite writer can use `INSERT OR REPLACE` instead of `UPDATE`. With foreign
keys and recursive triggers disabled, the older draft could replace a dataset's
source URL/vintage while leaving the old EMS aggregate review and rows attached.
The synthetic regression reproduces that case. The new additive schema rejects
replacement of existing dataset IDs, reviews, call buckets and route keys even
on such connections. It also rejects deletion of a dataset while referenced,
and re-registration of an ID that has legacy orphan records. Register a new
version for source changes; do not use upsert/replace to revise a source. If an
entire unused dataset must be removed, its references must first be resolved
explicitly. Existing migrations remain idempotent.

A new review captures the registered source URL, vintage, publication time,
origin, authorization reference and the actual review evidence in
`ems_wave_review_bindings`; historical inserts and replay require a matching
current review and binding. Revoking a review removes the binding without
deleting the historical aggregate records, including when the writer has
foreign keys disabled. Reviews from older migrations are intentionally not
auto-bound: the operator must verify the source version and actual permissions,
revoke the stale review and record a new decision. Legacy data remains present
for audit but is not implicitly authorized. A distinct source version starts
with no review. This is database consistency protection, not a replacement for
trusted ingestion, operator access controls, verifying licenses and proper
aggregate privacy review; it does not authenticate the contents of imported
data or protect the database from arbitrary privileged SQL/schema edits.
No real data was requested, imported, reviewed or activated.

### Coverage estimate model provenance

A route dataset is one version of a travel model. Route durations must be
nonnegative integer seconds and all rows in a dataset must name the same
nonblank route-model version. New insert guards work even on SQLite writers
with foreign keys disabled. Replay and parcel coverage also revalidate legacy
routes before returning any result; incompatible rows remain for audit.
Register a distinct dataset for a new model. Both replay inputs require a
documented nonblank source vintage. Coverage rows include source vintage and
model version; aggregate replay preserves distinct wave and route vintages
and the model version (NULL if the route dataset is empty), including on
suppressed demand rows. Outputs remain SIM; a model name or date is not
evidence of route accuracy, licensing or clinical response time. No real
records are ingested and no source license references are exposed in results.

### Independent historical route-source review

Historical parcel and cell routes now require a distinct, current review
record in `ems_route_source_reviews`: documented reuse permission,
route-model suitability evidence, and the date of review. The source must
be a versioned, dated official GIS route dataset, not the KCPD monthly
calls-for-service, KCPD 2023 police catalog, or KCMO Fire Stations catalog. An official catalog URL
alone is insufficient. The record applies only to its immutable dataset ID;
revoking it blocks new historical-route inserts and replay/coverage without
deleting existing rows. Earlier unreviewed routes are retained but cannot
be used until reviewed. A different source version or model needs a new
dataset and review. SIM routes remain available without such a review.
EMS historical wave reviews are separate and still required for those
inputs. Tests use invented evidence references, not actual license grants.
These checks enforce evidence presence, not the truth of a license or
route-model validation. Outputs remain SIM estimates, not measured
coverage, clinical response times or live incidents. No live source is
enabled.

### Hourly aggregate presentation and unknown demand

`replay_hourly_summary()` is a read-only, SIM-only summary of the existing
reviewed replay. It reports one row per supplied hour, with dataset IDs,
source tags/vintages and route model version, but no H3 cells, parcels,
facilities or other location identifiers. It does not interpolate missing
hours, infer withheld counts or calculate geographic service coverage.

If any provided cell is suppressed or unknown, the hour is explicitly
marked incomplete and the modeled-capacity percentage is NULL. Counts
for known cells are conditional hypothetical allocations only: ignoring
unknown competition can make service estimates optimistic. When all
provided cells are unknown, even the known-demand and modeled totals are
NULL rather than zero. A known zero is distinct from no data. A percentage
for fully known supplied rows describes only the modeled fraction of
those rows, not all EMS demand, response performance or coverage. The
independent hourly reset and fixed cell ordering are exposed as model
assumptions. No new endpoint, live feed, dataset or real source permission
is introduced; all existing review and privacy gates apply before summary.

### Distinguish missing route inputs from hypothetical capacity limits

The hourly summary also reports known demand with and without a complete
station-to-cell and cell-to-hospital route pair, and modeled unserved demand
on rows with a pair. A missing pair is an input coverage gap, not evidence
that actual EMS could not respond. The route-pair demand share is a count-
weighted completeness estimate for the supplied rows only, independent of
hypothetical capacity or diversion. It is NULL for partially withheld,
entirely unknown, or zero-demand hours. It is never geographic coverage,
measured response performance, or proof that a route is suitable or licensed.
The original modeled unserved total still includes rows missing route pairs;
the new fields distinguish these components without changing prior outputs
or exposing geography. All results remain SIM, with source reviews unchanged.

### December 28 current-main reconciliation (reserve)

Revalidated the five-file EMS-only proposal from draft #240 (head
`effbf76d8e395b1ad3e7e674aed12cdcc816a870`) on main `f85922c5a0c1d6efc2952a78633ff5979992b2e5`.
Existing source/GIS files were blob-identical to the original merge base;
no unrelated game or map files are included. Current-main baseline and
candidate: both GIS fixture scripts and all 12 public-safety/municipal tests
passed locally; Python compilation and whitespace checks passed. These are
synthetic fixtures, not verified real demand or route coverage. The full
release and graphics suites are CI gates, not local claims. Existing main
Azure regression run 52309505758 failed five unrelated tests; the
production Worker run 52309505805 succeeded independently. No live feed,
production deployment, merge, or real source permission is introduced.
Keep this draft in reserve; do not merge both #240 and its successor.

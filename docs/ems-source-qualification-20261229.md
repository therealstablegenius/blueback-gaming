# KC EMS historical aggregate source qualification — 2026-12-29

**Offline reserve only.** This is a research/decision register, not a feed, an
import, a licensed integration, or a renderer change. No source requests were
submitted, no individual records, audio, archives or actual telemetry were
retrieved. Record labels and source access decisions are in
`ems-source-qualification-20261229.json`. The existing runtime catalog #409 and
offline GIS review #388 remain independent; nothing in this note changes either.

## New decision: national EMS information is not local demand

The [NEMSIS 2025 research dataset overview](https://nemsis.org/using-ems-data/request-research-data/)
and [May 6, 2026 release announcement](https://nemsis.org/2025-nemsis-public-release-research-dataset-now-available/)
describe a national annual collection of EMS activations; the source does not
identify contributing agencies, hospitals or states. The publisher says
reporting may be incomplete and criteria may differ between states. It does
not establish Kansas City call demand, unique patients/calls, an hourly
local observation window, or local coverage. Its research data are described
as request-based. Public accessibility is not a permission determination for
commercial game use. Do not request, download, infer masked geography, merge
records, estimate city demand from national totals or treat it as replay.

The [NEMSIS research FAQ](https://nemsis.org/wp-content/uploads/2026/05/NEMSIS_FAQ_RESEARCH.pdf)
distinguishes the static annual research snapshot from refreshed reports; its
geography discussion describes masked fields. This is methodology reading only.
No dashboard or data cube query or export was performed.

The [Missouri NEMSIS state data manager page](https://nemsis.org/state-data-managers/state-map-v3/missouri/)
identifies the state data-management route and dates its implementation and
submission information July 28, 2026. This is documentation vintage, not
latest EMS record date. The [Missouri DHSS surveillance data release guidance](https://health.mo.gov/guidelines-requests/data-release-policies-procedures-guidelines/surveillance-data-release-policies-procedures-guidelines)
provides general request guidance; applicability to the proposed commercial
use and a local EMS aggregate is not established. The
[NASEMSO guidance](https://nemsis.org/wp-content/uploads/2026/02/Requesting_EMS_Data_Across_States_Key_Considerations_and_Guidance.pdf)
approved December 4, 2025 distinguishes summary data from individual data
and explains why purpose, minimal scope, state approval and commercial use
matter. It is not a license or a local source.

## Keep police and fire context separate

- KCPD monthly calls-for-service `4cef-rqti`: indexed publisher update Dec 7,
  2026; KCPD officer dispatch records, not EMS calls.
- KCPD legacy 2023 catalog `icgu-nqmt`: indexed title only; direct detailed
  metadata was unavailable. Do not infer an observation window or stitch
  annual/monthly data. It must not qualify as an EMS source, even if a
  future import is mislabeled; practical exclusion-list follow-up for #388.
- KCFD Fire Stations `h3f8-cpr4`: indexed publisher update Nov 2, 2026;
  static GIS only. No call-demand or route-network coverage derived from it.
- External radio: not accessed, checked or embedded. No commercial
  programming rights for Broadcastify supplied. Links remain separate,
  availability and authorization unverified.

## Proposed *review-only* local aggregate specification

The actual source gap is an agency-approved, versioned EMS-only aggregate
for KCMO. A human reviewer could discuss the following minimum scope with
the official data owner; this is not a request submission or commitment:

1. Start with **citywide** historical counts of agency-defined EMS calls for
   service, one aggregate per complete UTC hour, for an agreed historical
   window. Distinguish dispatch demand, multiple unit activations, transports,
   transfers, canceled requests and duplicate records. Owner must document
   exactly which metric is included, handling of overlapping agency/service
   boundaries, missing periods and corrections. No patient, unit, call ID,
   address, exact incident timestamp, coordinates, audio, condition or
   clinical details.
2. Dataset version, source owner, publication timestamp, coverage period,
   aggregation definition, reporting completeness and revision policy must
   be explicit. A catalog update/press release is not the latest record
   date. Document hours with no data separately from known zero or withheld.
3. Require at least the existing project minimum of seven days after the
   end of each historical bucket and suppression of small counts below ten,
   subject to a stricter agency-approved privacy review, including
   complement/differencing risks. Suppressed is null, never zero; never
   reconstruct it. No location-based output by default; use only the
   agency-authorized precision if any future privacy review justifies it.
4. Independently obtain a documented data reuse basis covering the stated
   game/simulation, commercial/public display, retention, modification,
   attribution and any restrictions. Record owner, reviewer, date,
   dataset-specific authorization and aggregate-privacy review version
   before ingestion. No purchase, login, agreement or outreach was made.
5. A citywide series cannot enter the existing cell-route model as invented
   H3 cells. Until an approved geography-specific aggregate and independently
   approved route model exist, leave spatial coverage unknown. A future
   citywide historical chart, if authorized, requires its own offline
   acceptance tests and separately labeled hypothetical SIM playback. No
   local-series data, route or citywide chart is implemented here.

## Release state and reproducible metadata checks

Reviewed against main `a17914d6b1c4fc7dc78e980da99390e6ba3d6b2b`:
the only change since `ae35d3e95b35d56969e3403bc2101511ec133dbc` was
`docs/aerospace-plan.md`. All records are documentation-only, link-only,
replay-ineligible and live-disabled. No credentials, patient records,
new map data, production workflows or runtime files are included. Do not
merge/deploy this draft under the current release freeze.

Local, network-free check from repository root:

```sh
python - <<'PY'
import json
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
p = json.loads(Path("docs/ems-source-qualification-20261229.json").read_text())
r = p["records"]
assert p["status"] == "OFFLINE_RESERVE_NOT_RUNTIME"
assert len(r) == len({x["id"] for x in r}) == 7
for x in r:
    assert urlsplit(x["url"]).scheme == "https"
    assert x["access"] == "LINK_ONLY"
    assert x["sourceTag"] in (None, "HISTORICAL")
    assert x["replayEligible"] is False and x["liveFeedAuthorized"] is False
    assert x["coverageEstimate"] is None and x["latestRecordDate"] is None
    assert x["reusePermission"] == "NOT_VERIFIED" and x["recordsImported"] is False
    assert date.fromisoformat(x["reviewedAt"]) == date(2026,12,29)
    assert x["service"] in ("EMS","FIRE","POLICE")
by_id = {x["id"]:x for x in r}
assert by_id["kcpd-monthly-4cef-rqti"]["service"] == "POLICE"
assert by_id["kcpd-2023-icgu-nqmt"]["service"] == "POLICE"
assert by_id["kcfd-station-h3f8-cpr4"]["kind"] == "STATIC_GIS"
assert by_id["nemsis-national-rds-2025"]["qualificationStatus"] == "NOT_QUALIFIED_FOR_KC_REPLAY"
assert p["sharedPolicy"]["historicalEmsReplay"] == "NO_APPROVED_SOURCE"
assert p["sharedPolicy"]["requestsSubmitted"] is False
print("7/7 offline source decisions pass; no imports or authorizations")
PY
```

This tests metadata policy assertions only, not network availability, source
license truth or production release gates. 

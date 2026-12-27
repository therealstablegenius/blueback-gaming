# Galveston fixed-station current observation qualification — 2026-12-27 CST

**Reserve only.** Issue #238 source discovery / #233 mobility realism. No deployment, provider activation, credential changes, new cost, game physics, or production configuration changes. This is an offline testable source-qualification component, not a live integration. Independent from #271 aviation activation and the existing air/rail adapter owners.

## Source register addition

| Field | Evidence and limitation |
|---|---|
| Provider | NOAA CO-OPS PORTS; fixed public environmental station, not ship telemetry, navigation, or player location. |
| Documentation | [CO-OPS API](https://api.tidesandcurrents.noaa.gov/api/prod/); [web services](https://tidesandcurrents.noaa.gov/web_services_info.html); [metadata](https://api.tidesandcurrents.noaa.gov/mdapi/prod/); [disclaimer](https://tidesandcurrents.noaa.gov/disclaimer.html); [Galveston PORTS](https://tidesandcurrents.noaa.gov/ports/index.html?port=gb). |
| Coverage | Galveston Channel west end g09010; separate entrance station g06010 sampled but not supported by this module. Does not imply coverage of the whole bay, world, or a specific vessel. |
| Data class | Preliminary observed water-current speed magnitude at a measurement bin. Product `currents` (not `currents_predictions`); six-minute samples. No forecast, scheduled or simulated track. |
| Rights | NOAA public-domain material generally reusable except noted exceptions; preliminary raw data caveats apply. Attribute NOAA/CO-OPS; distinguish derived products and don't imply official status. Product-specific display acceptance, QC interpretation and world mapping remain unverified; public display is explicitly false. |
| Cost/key | Public keyless endpoint; no paid service, no credentials, no new cost. |
| Requests | API documents throttling; numeric allowance not verified. Proposed only: shared server cache no faster than one request per fixed station per 15 min, obey backoff. No configured refresh, retries, poller, or browser fetch. |
| Time | Requests use GMT, metric units, fixed one-hour range; original observation timestamp retained separately from receipt time. Proposed review labels fresh under 20 min, delayed from 20 min, unavailable at 60 min. Age alone does not establish QC or display rights. |
| CORS/availability | Both sampled observation requests HTTP 200, g09010 data present, g06010 JSON error/no data (HTTP success alone insufficient). Sampled responses allow wildcard origin; no reliance on browser CORS. Metadata HTTP 200. |
| Status | Discovered, bounded sampled, offline qualification implemented and tested; NOT display-approved, integrated or live. |

## Actual evidence, 2026-12-27

Two one-hour fixed-station observations (05:03–06:03 UTC) queried once each, no retry:

* g06010, 06:03:59 UTC: HTTP 200, JSON no-data error; rejection expected.
* g09010, 06:04:28 UTC: HTTP 200, nine 6-minute measurements; latest 05:51 UTC (age 13m28s), speed 14.0 cm/s = 0.14 m/s. Not current at the time of future reads. [Reproducible historical observation request](https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=20261227%2005%3A03&end_date=20261227%2006%3A03&station=g09010&product=currents&time_zone=gmt&units=metric&application=BluebackGaming&format=json).
* [Bin metadata](https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations/g09010/bins.json?units=metric) at 06:04:59 UTC: real-time bin 30, depth null, side-looking distance 121.01 m (NOT water depth), qc_flag 1, interpretation unverified. Metadata timestamp is not an observation timestamp.
* Offline diagnostic accepted only the observed magnitude as FRESH_REVIEW, never public-display eligible. It intentionally discards direction and has no simulation force, routing, chart, or navigation use.

## Reproducible test evidence

Node v24.24.0, local offline execution:
```sh
node --test experiments/mobility/test-galveston-current-qualification.mjs
TZ=Pacific/Honolulu node --test experiments/mobility/test-galveston-current-qualification.mjs
```
Both: 8/8 same tests, source/units/bin/time and fail-closed regressions. The complete observed sample was also parsed locally in memory (nine rows); the tests retain minimal public environmental fixture fields and synthetic mutations. No player or vessel data is collected. No production import or build wiring. This is source qualification, not validated hydrodynamic modeling.

Existing transport recheck: earlier pinned reserve fixtures 40/40; exact-main air+rail unit/static tests 11/11. Separate synthetic transport cache acceptance gate intentionally fails current main: air serves 49-second observation beyond 45-second limit; rail 34 seconds beyond 30-second limit, despite one upstream mock fetch each. Independent draft air source revisions #286 (blob 86cebf22c3cbfb1fa7f4a3e47202d3994b43f18a) and #218 (blob 68301acdbc80c753d619f699502570e1820ef1a1) each return zero tracks and STALE on that same boundary test. Rail current-main control remains failed. No provider activation or overall gate pass. Do not duplicate their changes.

## Production read-only and coordination

Audit main 014ac5b66ed5ba291081a95f92c9276ce68b8d36; reserve base e298775d22bcd979e9aeb6fc038fa83d0f1b51a3 (one monitor-report-only commit subsequently). Current aerospace-core.js parses in Node; no full build claim. Normal deployment workflow 52065585661 failed, Azure 52065585642 failed, Court gate 52065585648 passed. Public build marker still 2b697dfa8c852c0348f28db04cdda2b4470ab0fb. HTTP 200 shells: home, KC 3D, Truth Ave, I-70, train, London, River Run, Gulf Fleet, Sky Run, Estates, Anchorage; health DEMO_ONLY. These are HTTP checks, not WebGL or user interaction evidence. Public KMKC and KC rail endpoints NOT_CONFIGURED, zero tracks; separate KMCI endpoint 404.

#271 qualification: recovered previous aggregate attempt ledger, reviewed unchanged adsb.lol documentation/rate rule, one due public commercial service qualified for an exact callsign request at 06:03:23 UTC; HTTP 200 empty, zero eligible or in-scope observations, no CORS header, no rate limit response. Second candidate had conflicting public scheduling estimates and was not queried. One call this hour, eight rolling 24h and three UTC-day attempts; no raw ID, registration, coordinates, trajectory, or payload retained. No real tracks or feed activation. FlightAware not cleared; rail access not approved. No duplication of provider poller.

Remaining gates: source rights/QC review, chart-independent world mapping, server-side shared cache and source tagging, offline UI, independent full build, desktop/mobile/reduced motion, WebGL interaction/regression, and explicit Howard authorization under release freeze. No measured game engagement, simulation session count, leads, revenue or actual user-device performance; $1M/month remains aspirational. Keep all new work isolated and do not merge or deploy.

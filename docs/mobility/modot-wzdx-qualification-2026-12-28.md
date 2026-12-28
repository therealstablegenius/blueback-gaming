# Missouri work-zone catalog qualification — December 28, 2026
**Reserve only; do not merge/deploy.** 06:03–06:08 CST (12:03–12:08 UTC). Parent main 992dfea289b87ef71f1d5c8d1f72a3321579e101. Mobility roadmap #233 / #228; separate from existing KDOT Kansas WZDx #226, road-weather #238 and map work. Exact main source searches for the Missouri endpoint and MoDOT WZDx found no matching excerpts; not proof no other worker has pending work.

## Source register
| Field | Evidence / limits |
|---|---|
| Publisher / documentation | Missouri Department of Transportation; [USDOT registry](https://data.transportation.gov/Roadways-and-Bridges/Work-Zone-Data-Feed-Registry/69qe-yiui), [USDOT WZDx](https://www.transportation.gov/av/data/wzdx), [released specification](https://github.com/usdot-jpo-ode/wzdx). Registry identifies Missouri as active JSON v4.1, 3m update and no API key. v4.2 is a separate published specification; this diagnostic only supports the observed 4.1 profile, not claimed schema conformance. |
| Endpoint, cost, rights | [MoDOT WZDx](https://traveler.modot.org/timconfig/feed/desktop/mo_wzdx.json), one anonymous HTTPS GET, no key/account/paid dependency. Registry data itself is US government public-domain; independently the feed itself declares [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). This permits copyright reuse within the instrument's scope but provides no warranty or third-party privacy/trademark rights; not production authorization. Attribution retained as source pedigree. No binding terms accepted. |
| Geography / classification | Statewide Missouri road-event work-zone catalog. I-70 subset by exact publisher road_names member IS 70; no geometry or route alignment verified, no traffic speed/vehicles or player locations. Work-zone date windows and impact tags are metadata, not independently observed current closures. |
| Availability, original timestamps | One request UTC 12:04:29–32, HTTP 200 JSON 648,572 bytes. Original feed generated UTC 12:04:28.2105604 and source updated 12:04:28.2105597, approximately 3.8s age at receipt (host clock uncertainty approximately 1s). HTTP Last-Modified 12:04:28 GMT and Date 12:04:31 GMT are corroborating transport headers, not replacement observation timestamps. |
| Polling / limits | Publisher registry's 180s is source update cadence, not published client polling limit or service SLA. No quota, Cache-Control or CORS/ACAO header observed. Proposed maximum ONE shared server refresh per 15 minutes only after cache/rights/limits review, no anonymous client polling, no recurring call implemented. Fail closed if source profile/rights change or original header age reaches 600s (diagnostic budget, not SLA). Event-specific unknown values remain unknown. |

## Actual bounded result
| Metric | Statewide | I-70 exact tag |
|---|---:|---:|
| Road-event records | 357 | 22 |
| Date window includes receipt | 349 | 22 |
| Ended windows | 5 | 0 |
| Equal/nonpositive date windows quarantined | 3 | 0 |
| Missing event-specific update timestamp | 357 | 22 |
| Start/end date or position not verified | 357 | 22 |
| Some-lanes-closed source tag | 184 | 18 |
| Unknown source impact | 102 | 4 |
| Verified active field conditions | 0 | 0 |

All start/end date and position flags false; no event-specific core_details.update_date present. An initial stricter gate rejected the whole catalog over three zero-duration windows; final diagnostic quarantines nonpositive windows and never counts them active. Malformed date values still reject the whole sample. A fresh whole-feed timestamp does **not** establish fresh field conditions. No verified field observations, route geometry, shared cache, or production admitted. No raw feature IDs, descriptions, coordinates or payload retained; aggregate evidence only. No claim that Missouri has zero active work zones.

## Engineering and validation
Standalone, network-free Node module validates exact active registry and source profile, publisher/version/CC0, bounded transport metadata and canonical UTC timestamps (up to nanosecond precision), source freshness ordering, unique event records, coordinate shape/bounds, booleans, recognized impact categories and exact route tags. Limits 5 MiB reported transport size, 5,000 features and 200,000 coordinates. Caller is responsible for actual bounded HTTPS retrieval, authentication of transport metadata, parsing/byte limits before this diagnostic; it is not an HTTP client/full schema validator. Raw identifiers used only transiently for duplicate checks, never emitted. All outcomes force production/cache/geometry admission false and observed positions and verified active counts zero. Per-event gates classify missing/stale/future/invalid timestamps separately; never restamp with receipt, HTTP or header. No game/worker/runtime imports or deployment configuration touched.

Tests: 37/37 synthetic unit cases twice (default and Pacific/Honolulu), 5/5 deliberately weakened negative controls rejected. Node syntax checked. See dated evidence JSON and text in evidence/. Actual sample aggregate qualification only; actual physical field validation, coordinate/road topology, device/graphics/accessibility/gameplay, full build, network load and shared cache remain unverified. Reproduce synthetic cases from root:

    node --test deploy/test-modot-wzdx-qualification.mjs
    TZ=Pacific/Honolulu node --test deploy/test-modot-wzdx-qualification.mjs

Next: coordinate Missouri road/traffic and civic/atlas owners; verify event-specific timestamps/flags with provider documentation and lawful field evidence, map matching to existing I-70 road IDs separately, production cache and stale/unknown UI fallback; never inject assumed closures, positions or driving constraints. No road source is part of Howard's December 27 aircraft/rail exception.

## Read-only platform and activation readiness
At 06:03 CST HTTP 200 on home, KC 3D, Truth Ave, I-70, Train, London, Diesel, Sky Run, River Run, health and build (shell/JSON only, not gameplay). Live build 1b2405d45bf5c1654bd03051095586ec12e5153e, built 08:22:15 UTC, differs from main. Main [Cloudflare 52256796418](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52256796418) and [Azure 52256796235](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52256796235) both completed failure. Public /api/kmkc-air and /api/kc-rail HTTP 200 NOT_CONFIGURED, zero tracks; separate /api/kmci-air HTTP 404. FlightAware integration stays off.

Two currently due MCI scheduled commercial passenger services corroborated on independent dated public timetables (06:00 CST). Public airport schedule listings: https://www.flightera.net/en/airport/Kansas%20City/KMCI/departure and https://map.flights/airport/KMCI/departures (some cached older rows; only independently dated service timetables counted). Exact commercial operator callsigns verified, not retained; scheduled times are not positions. No private/GA lookup, identifiers, positions, raw tracks or actual observation retained. Zero direct ADS-B or rail provider requests, zero independently eligible observed positions; sole-poller hold #271 stays. [adsb.lol API docs](https://www.adsb.lol/docs/open-data/api) keyless 500/IP/day, ODbL 1.0 and 429 Retry-After; 2/hour/48/day cap unchanged. Wheeler 15 km distinct from MCI; privacy, altitude/lineage, provider rights, cache and release gates still outstanding. Separate corrections #286/#290, #291, #357, #360, #365. Both provider inquiry drafts still marked DRAFT; no matching sent or provider reply in targeted mailbox checks, no credentials verified, no duplicate/send, no new secrets. Await explicit approval to send existing drafts as instructed. No charges.

Workflow audit against previously reviewed baseline 212e496872b822cc247ef0f06e7030217cdaad50: 50 commits, 105 files, zero workflow changes. Previously reviewed production triggers limited to main, Azure/release and specifically named school refs. Recheck exact main and candidate before creating nondeploying reserve branch. No main push, merge, live publish or production deployment. Revenue/engagement impact unmeasured.

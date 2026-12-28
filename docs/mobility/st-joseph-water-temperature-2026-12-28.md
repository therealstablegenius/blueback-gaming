# St. Joseph Missouri River water temperature — reserve candidate
2026-12-28 (America/Chicago). Owner: Blueback Live World Feeds. Source register extension; coordinate with #238. Not a new live integration.

## Evidence and source register

| Field | Finding |
|---|---|
| Scope | Missouri River at St. Joseph, MO, fixed USGS station 06818000; only water temperature parameter 00010, instantaneous statistic 00011. Not a city-wide or river-length estimate. |
| Data class | Provisional in-situ instantaneous observation; not forecast, schedule, modeled water conditions, or an ice/hazard determination. |
| Source/cadence | [USGS station catalog](https://waterdata.usgs.gov/nwis/uv/?site_no=06818000), water-quality parameters collected seasonally, USACE Kansas City District cooperation. Actual publishing cadence not verified. Indexed station result showed 0.8 °C at 01:00 CST Dec 28 (07:00Z); at 13:05 CST that indexed timestamp was 12 h 5 min old. Not an eligible current API observation. |
| API docs | [Latest continuous queryables v1](https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/queryables?f=html); [time series metadata v1](https://api.waterdata.usgs.gov/ogcapi/v1/collections/time-series-metadata/queryables?f=html); [migration](https://api.waterdata.usgs.gov/docs/ogcapi/migration/). |
| Rights | [USGS public-domain policy](https://www.usgs.gov/faqs/are-usgs-reportspublications-copyrighted): USGS-produced data generally public domain with USGS credit; third-party material excluded. Verify site-specific rights and cooperation provenance before redistributing. Do not use images or logos. |
| Cost / key | Anonymous API documented with lower allowance; [USGS API key and limits](https://api.waterdata.usgs.gov/docs/ogcapi/keys/). No key requested, no charges incurred. Specific remaining quota, Retry-After, numeric allowance, CORS, HTTP status, response Cache-Control, transport freshness and site JSON shape unverified. |
| Availability | One bounded attempt each for the exact metadata and latest-continuous endpoints on this pass was inaccessible through web retrieval. No retries or bypass; no machine payload received. Station HTML direct retrieval also inaccessible; indexed snippet is archival evidence only. Zero qualified API observations. |
| Current status | Discovered; offline schema candidate implemented and fixture-tested; provider contract, release and real data verification blocked. No production change or live claim. |
| Proposed polling | No polling implementation. Future shared server-side refresh at most once per hour only after confirming rights, response headers, quota and allowable caching; no per-client refresh. On 429 stop and honor provider guidance, no retry or evasion. Do not persist no-store payload; if current data cannot be served without conflicting with source policy, show unavailable. No user locations. |

The station and value are separate from existing Kansas City stage/discharge and St Louis stage work. Main code search for 06818000 and PR search for St Joseph water temperature found no overlap. This adds an independent registration note and experiment, not a second running feed.

## Contract and rationale
- Exact immutable endpoint URL, HTTP 200, no redirect, JSON media type, explicit no-store header, trustworthy UTC receipt timestamps within ten minutes. These are conservative preliminary gates, not a claim about actual provider headers.
- Require a single metadata result and single observation (no next link or ambiguity), exact site/parameter/statistic, same documented metadata ID vs observation time_series_id, instantaneous computation. The proposed degC token must be confirmed with actual station series metadata; test ID is synthetic, never an actual source ID. Confirm the unique series against the site's documented metadata before enabling any adapter.
- Original UTC measurement time, then modification time, then receipt time; reject invalid calendar dates, future or inconsistent timestamps, and original age over 60 minutes (Blueback screening threshold, not provider guarantee). Missing/qualified values rejected; approved or provisional only; numeric string and engineering screening bounds -2 to 50 °C (not a calibrated sensor range or safety threshold).
- Return candidate-only even on valid fixtures. Reject stale/unavailable without exposing a value. No client HUD, geolocation, vessel motion, ice classification, navigational/operational advice, map edits, fetch, cache persistence, timers, or external dependency. Existing gameplay unchanged.

## Verification
Tests are in `deploy/experiments/st-joseph-water-temperature.test.mjs`. Reproduce locally when available:
```sh
node --test deploy/experiments/st-joseph-water-temperature.test.mjs
```
This run: 37/37 assertions-as-test-cases passed via V8 evaluated source/test bodies with module import/export lines removed, synchronous node:test and strict assert shims (equal/deepEqual JSON for fixtures). Six intentional one-line gate-bypass mutants all broke tests. See results JSON for exact cases; no native Node execution, browser, full build, actual provider HTTP response, screenshots, mobile, graphics, or interaction testing available due failed workspace connection. No actual measured live data or frame rates. Source integration not eligible for release.

## Release control
Based on main 82307adf872989c342938d6fa230098bf344b812. Compared against previously reviewed workflow baseline 212e496872b822cc247ef0f06e7030217cdaad50; 173 changed paths and no .github/ changes. Reserve experiment only, no existing runtime changes; no main merge or deployment. No connection to the separate aircraft/rail exception. Before any future activation: independently validate contract, source rights, no-store/cache architecture, stale labels and fallback from actual responses, full build, desktop/mobile/reduced-motion graphics/interaction and Howard's applicable release authorization.

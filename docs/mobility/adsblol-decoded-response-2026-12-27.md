# Aircraft source-only response qualification — Dec 27, 2026, 11:03 CST
**Reserve only; #271, #233, #238.** No game feed, provider config, credential, public track, or deployment. FlightAware remains off and rail unchanged. Preserve the December 26 freeze.

## Single-poller actual check (counts only)
Two independent public dated passenger schedules corroborated one currently due commercial passenger service, with exact mainline operating callsign corroborated separately. [Public airport arrival board](https://gatearrivals.com/mci/) and public dated airline schedule listings; schedules are not measured positions. No private/general aviation service, region-wide query, raw identifier, position or trajectory retained. [adsb.lol documented API](https://www.adsb.lol/docs/open-data/api) still lists ODbL 1.0, anonymous 500 requests/IP/epoch day, 429 Retry-After. Local cap 2 rolling-hour and 48 UTC-day/rolling-day; sole-poller private timestamp-only ledger retained.

One exact callsign request reserved at 17:03:08 UTC, 200, decoded JSON this time, zero retries, no 429, no CORS header. The previous pass had an HTTP 200 response that could not be parsed; this pass obtained correctly decoded JSON using compressed transfer support and separately appended metadata rather than splitting header blocks. This is not proof of the cause of the previous failure. The new offline helper was developed **after** this single sample and was not exercised on its raw content; no second request to test it.

| Review-only metric | Count/value |
|---|---:|
| Exact service records | 1 |
| Fresh direct original position observations | 1 |
| Original source position age at review | 0.3 s |
| Within fixed KMKC 15 km scope | 0 |
| Within separate KMCI 15 km scope | 0 |
| Explicit clear privacy flags | 0 |
| Eligible / published | 0 / 0 |
| Attempts, rolling hour at reservation | 1 |
| Attempts, current UTC day at reservation | 17 |
| Ledger completion | closed |

Rejected: outside both scopes, missing/nonclear privacy flags, unresolved affirmative redistribution eligibility and altitude datum. This is **not a Blueback track**; no claim of airport traffic volume, live feed availability, or absence of aircraft. Source rights/privacy/altitude/shared cache gates remain unapproved. No raw service ID, coordinates, registrations, trajectories, records, HTTP payload or personal data persisted or published. No additional ADS-B calls this pass.

## New bounded decoded-response review guard
The no-network module hands a bounded decoded byte array to the unchanged original eligibility function. The caller must attest no redirect, provide status 200 and an unambiguous JSON media type (optional UTF-8 charset); 429 produces only a fixed rejection reason, with Retry-After recorded separately in the existing private ledger. 256 KiB decoded limit, strict UTF-8, object envelope, bounded 32-level structural walk, reject duplicate object keys (including escape-equivalent aliases) instead of accepting last-wins contradictory privacy/source/position fields. JSON parsing exceptions, response body, identifiers and coordinates are never returned. Original scope, source, flags and age requirements remain intact; publication remains zero.

The function has no fetch, decompression, file persistence, timer, cache, provider adapter or production imports. Caller must independently enforce the wire/decompressed transfer bounds, time limit, exact endpoint/no redirects, single-poller ledger and no retry. The synthetic gzip example separately uses Node gunzipSync with maxOutputLength; this is not a claim of bounded live transport across all environments. The observed source request used curl compressed transfer and a bounded subprocess output but the new helper has not yet been used for an actual source response.

## Validation
Node v24.24.0; staged exact #271 head 0d9efbe10c5e6e7a29497256dd6cae951aec9fea and exact main e521f503136b91015325190365127b22e1858901 source/test blobs, checked hashes. 44/44 both local/default and TZ=Pacific/Honolulu (9 new response tests, 35 inherited qualification/ledger/preflight/air/rail tests). Syntax check passed. Temporary mutant removing duplicate/depth guard failed 2 tests. No real source payload used in fixtures. Reproduction:
```sh
node --check deploy/adsblol-decoded-response.mjs
node --test deploy/test-adsblol-decoded-response.mjs deploy/test-adsblol-observation-qualification.mjs deploy/test-observation-attempt-ledger.mjs deploy/test-transport-feed-preflight.mjs test-kmkc-air.mjs test-kc-rail.mjs
TZ=Pacific/Honolulu node --test deploy/test-adsblol-decoded-response.mjs deploy/test-adsblol-observation-qualification.mjs deploy/test-observation-attempt-ledger.mjs deploy/test-transport-feed-preflight.mjs test-kmkc-air.mjs test-kc-rail.mjs
```
The original main cache boundary still intentionally fails: air age 49 s vs 45 s limit, rail age 34 s vs 30 s limit; one mocked upstream call each. #286 and #291 are separate existing reserve fixes; prior joint synthetic pass does not authorize merge, config, live sources or release. No runtime files edited. No complete repository build, graphics, desktop/mobile, physical hardware, user audio or real provider activation verified.

## Additional source discovery
[USGS Missouri River at Kansas City 06893000](https://waterdata.usgs.gov/monitoring-location/USGS-06893000/) documents only continuous gauge height and discharge; no continuous water-temperature series listed. Both existing stage/discharge capabilities are already tracked in the register. New temperature context at this fixed station is **not available on the documented inventory**, not a new data source. [USGS Water Data API](https://api.waterdata.usgs.gov/) and [public-domain terms](https://api.waterdata.usgs.gov/ogcapi/v0/?f=html) / [rate-limit docs](https://api.waterdata.usgs.gov/docs/ogcapi/keys/); API keys can increase quotas, no new key, request, fee, CORS/freshness sample or polling configured for temperature. Do not substitute air temperature or another station. No duplicate river adapter.

## Main and live read-only evidence
Home, KC 3D, Truth Ave, I-70, train, London, River Run, St. Louis, Anchorage and Sky Run responded HTTP 200 after following public navigation redirects. Health HTTP 200 DEMO_ONLY. KMKC and KC rail returned 200 NOT_CONFIGURED/0; KMCI 404. HTTP shells are not a rendering or movement test. Main push workflows 52140883090 (Cloudflare) and 52140883064 (Azure) failed. Checked all 23 current exact-main workflow triggers/hashes: production push workflows are main/azure-**; other named branches and manual/scheduled jobs do not match reserve/transport-feed-activation-20261226. PR paths do not match these docs/tools. No workflow edits or invocation. Current-main tree plus original #271 additions and this isolated helper/testing/documentation only; no unrelated reserved work. No production config, secrets, spending, gameplay, casino, maps, audio or multiplayer changes. Engagement, lead and revenue metrics not measured.

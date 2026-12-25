# Public simulation sources • 25 December 2026

Baseline c8ae2be800f26ba76307af55a7008e259a03f568. Check the real endpoints before changing integrations. A successful HTTP response alone says nothing about the age of an observation.

## Missouri River at Kansas City • implemented in this branch

[NOAA National Water Prediction Service documentation](https://water.noaa.gov/about/api) · [API reference](https://api.water.noaa.gov/nwps/v1/docs/) · [station](https://water.noaa.gov/gauges/KCDM7) · [USGS cross-check](https://waterdata.usgs.gov/monitoring-location/USGS-06893000/) · [NWS terms](https://www.weather.gov/disclaimer).

- Fixed public gauge only. No geolocation, user identifiers, analytics, credentials, private tracking or changes to gameplay. The user's browser makes a direct request to NOAA only on opening the disclosure. NOAA receives ordinary connection metadata, including the network address. Referrer and credentials are omitted.
- GET https://api.water.noaa.gov/nwps/v1/gauges/06893000 returned 200 JSON, 30,634 bytes, access-control-allow-origin wildcard at 17:03:19 UTC. No key or charge. The NWS publishes information for lawful free reuse unless otherwise marked. Keep NOAA/NWS attribution, avoid claims of affiliation or ownership and never present a modified product as an official bulletin. No numeric quota confirmed for this endpoint.
- Observed river stage 10.07 ft at 14:30 UTC (08:30 CST), already 153 minutes old. Forecast 9.90 ft for 18:00 UTC is excluded. Only accept the expected station identifiers, feet, valid UTC observation time and finite plausible reading. Stage is relative to a gauge datum and cannot tell a player channel depth.
- Design limits, not provider guarantees. One request on opening, minimum 15 minutes between attempts per session tab including failures when storage works, in-memory fallback otherwise. No background polling. Eight-second timeout. Mark delayed from 60 minutes and expire after six hours. Show the saved observation as cached when refresh fails. No reading on invalid or expired data without a valid cached sample. The simulation remains playable offline after assets load.
- Validation from repository root: node --test deploy/test-river-stage.mjs. Build with npm run build:casino. Inspect the River Run launch disclosure with Enter and touch, open twice and confirm one request, confirm no initial request, and cast off with both an offline response and a delayed sample. Verify no change to simulated depth, helm, camera, HUD, or recorded game results. No release until the required gates pass.

## Additional sources checked, no new integration

| Source and coverage | Method, freshness and availability | Rights, key, cost, limits, CORS and disposition |
|---|---|---|
| [KC International aviation weather](https://aviationweather.gov/data/api/) | [KMCI METAR](https://aviationweather.gov/api/data/metar?ids=KMCI&format=json) returned HTTP 200 at 17:07:05 UTC. Observed at 16:53 UTC, about 14 minutes old. METAR is observed weather, TAF a forecast. | Public NWS terms above, no key or payment for sample. Provider maximum 100 requests/minute, most METARs update hourly. CORS explicitly disallowed, no direct browser integration. Review shared cache and permissions before a future integration. |
| [RideKC](https://ridekc.org/open-data/) | Public static GTFS routes, stops and schedules. No GTFS Realtime feed established from that page. Already linked by KC civic directory. | Agency offers open access and use. Confirm redistribution details before bundling, no fee/key indicated on listing. Archive timestamp, CORS, limits unverified. No polling or vehicle tracking. |
| [Blueback KC weather](https://bluebackgaming.com/api/kc-today) | Existing mixed weather sources and estimated ground conditions. API timestamp 17:02:35 UTC, downtown airport observation 16:40 UTC. Separate from KMCI. | Existing same-origin cache, five-minute provider slots and two-minute client cache. No new use or license decision. Verify field-specific provenance before reusing. |
| [MoDOT traveler map](https://traveler.modot.org/map/) and [KC Scout](https://www.kcscout.net/) | Existing external links in live-feeds.js. No feed sample, freshness, or road speed claim. | API rights, pricing, authentication, quota and CORS still unverified. Leave as links. |

## Coordination

The live lobby, KC 3D, Truth Ave entry, I-70, train, London, Sky Run, River Run and jet ATC/avionics scripts returned HTTP 200 in this check. River Run resolves to casino-floor/riverboat.html. Its live riverboat.js SHA-256 c53012d9c2e3bed1eb0a4cc72e30105e2f257c88c9c7b1ee4bcb88107a41d2df matches the source baseline. HTTP checks do not certify scene readiness. Keep the street, route, civic directory, simulated traffic, game controls and stability work independent. For future regions verify station identities individually. Do not propagate this gauge to other river towns.

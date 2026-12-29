# TfL station lift disruption review — reserve, 2026-12-29 (Central)

## Scope and source register

This is an isolated **synthetic review boundary**, not an activated data feed or a TfL wire-format parser. London is the intended world; the only accepted identifiers are fictional Waterloo and London Bridge stand-ins. No claim is made about actual station equipment, route accessibility or current disruption. Keep gameplay and accessibility controls independent. No player location, private tracking, or raw equipment records are retained or exposed.

| Item | Evidence / status |
| --- | --- |
| Provider and coverage | Transport for London; station lift disruptions, London network and related modes; exact live service coverage remains unverified. |
| Official disruption documentation | [TfL step-free specification](https://content.tfl.gov.uk/step-free-data-specification-for-lrad-v2.pdf) names the [Disruptions/Lifts endpoint](https://api.tfl.gov.uk/Disruptions/Lifts/). This is historical documentation, not proof of endpoint revision or availability today. |
| Topology | [TfL topology guide](https://content.tfl.gov.uk/step-free-access-and-toilet-data-guide.pdf) describes a separate dataset used with disruption data, including partial coverage/boarding limitations. Actual station ID mapping, topology and current endpoint/schema revision are unverified. |
| Rights and cost | [TfL transport data terms](https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service); [Open Data](https://tfl.gov.uk/info-for/open-data-users/); [API product portal](https://api-portal.tfl.gov.uk/products). Open-data developer access is advertised subject to terms; current endpoint-specific commercial game display, cache and redistribution terms not fully verified. No paid services, new credentials, or terms acceptance. |
| Polling and keys | General API portal advertises anonymous access up to 50 requests/min; this is **not** a verified endpoint-specific entitlement. Exact current key, quota and Retry-After behavior are unknown. Proposed maximum one shared refresh/minute if later permitted (no actual polling in this implementation). |
| Timestamps / source class | Provider reports of disruptions are not vehicle positions or observed equipment operation. Planned and ended windows are separate. Original provider publication/observation timestamp and source freshness unknown. Receipt time alone cannot prove freshness. |
| Availability / CORS | Live endpoint access/schema, HTTP/cache headers and CORS unverified in this environment; no valid live sample captured. |
| Status | Discovered; synthetic experiment implemented and V8 callback tests executed; source approval, integration, device validation and deployment blocked. |

## Review semantics

The original source timestamp is required **and** evidence must be explicit in the normalized fictional fixture; timestamps may never be synthesized from cache receipt. The source age budget is a proposed five minutes, inclusive, not a provider guarantee. Fetch errors, malformed rows, unknown scope, future times and over 256 rows fail closed. A unique fictional lift is counted once even when repeated disruption windows overlap. An active window takes precedence over a planned or ended window; expiry or absence of reports is not evidence of repair. Output is aggregate only, with `liveEligible: false`, and both route accessibility and operability unverified for every outcome. Extra raw fields are not returned.

## Evidence and boundaries

- Base: `2aa1d743569ecb0082b68a746a154d8cfb7dbff6`. Checked existing feed register and open PR titles before selecting this nonoverlapping experiment.
- Existing London line, bike, water and weather proposals are unchanged. No build, asset, runtime, game, Worker, secret or school file is changed.
- Tests: `node --test deploy/experiments/tfl-lift-disruption-review.test.mjs` (reproduction command, not executed here). Native executor unavailable; exact pure JavaScript functions and test callbacks were evaluated in a V8 isolate with imports/exports adapted and minimal strict equality/deep JSON equality assertions. 16/16 passed. This is not a Node module-loading or browser test.
- Release gates still outstanding: rights and terms consent, actual payload/schema and timestamps, shared cache and rate limits, explicit source/coverage labels, stale/offline fallback and client integration, full build, visual and interaction checks, desktop/mobile/reduced motion. Do not use as travel advice or claim accessible routes. No deployment authorization for this London change.
- Related transportation activation: #271 aircraft and rail, with separate #286 / #291. No raw data queries, no eligible observations verified, provider drafts exist but no sent/replies or authorized credentials verified. No new activation. Current production build/browser gates not established.

## Next action

Confirm provider's current endpoint/schema and terms without signing up, document actual fresh timestamp and response scope, test permitted shared caching and offline behavior, then design a separately approved optional information-only panel. Preserve all existing maps, controls and simulation.

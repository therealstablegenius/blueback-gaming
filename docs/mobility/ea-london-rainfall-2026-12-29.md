# London rainfall aggregate qualification — 2026-12-29 12:04 CST
**RESERVE / NONDEPLOYING — no production activation.** Map stability stop (#347) takes precedence over all previous release approvals. Separate from London EA flood-list #437, Richmond tide #371, existing Kingston level #183, TfL #450, aircraft/rail #271/#286/#291. No shared runtime, map assets, boundary, weather, save, gameplay, UI or provider configuration changes.

## Source register
| Field | Evidence / status |
|---|---|
| Provider / coverage | UK Environment Agency, England gauges; fixed public Holland Park gauge summary within London. Do not infer city-wide or route-local conditions. |
| Docs | https://environment.data.gov.uk/flood-monitoring/doc/rainfall — raw 15-minute accumulated mm, JSON GET, dateTime/measure/value; data updates vary, often uploaded once or twice per day. |
| Data catalog | https://environment.data.gov.uk/dataset/d0ab9696-3447-41c0-863e-9818136dbb85 — raw readings subject to revision; GMT observations. |
| License and attribution | Open Government Licence, https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/ . Provider attribution: “this uses Environment Agency rainfall data from the real-time data API (Beta)”. Open reuse is documented; no provider registration/acceptance or costs undertaken, confirm dataset-specific rights and attribution at activation. |
| Access | Public no registration per docs; direct API, CORS, rate headers, continuity, specific raw measure association and complete interval coverage unverified. Docs report request record cap; not an hourly quota. No API requests or new secrets made. |
| Observed evidence | https://check-for-flooding.service.gov.uk/river-and-sea-levels/london — search-mediated public listing read at 18:04 UTC: Holland Park totals ending 17:45 UTC 29 Dec 2026: 0.00 / 0.00 / 0.00 mm for 1h / 6h / 24h. 19 min observation age at 18:04 UTC, not proven origin response/current transport availability or complete raw windows. Same public page returned older excerpts earlier; do not treat crawl time as observation. |
| Data class | Public reported aggregate / uncertain underlying coverage. Synthetic test intervals are separate; neither accepted for display or gameplay. |
| Refresh | 0 scheduled polls, no runtime integration. Proposal only: at most once per 30 min via shared cache if quota and rights confirmed; original observation age 0–60 min recent, >60–180 delayed, >180 stale; local conservative review policy, not provider SLA. No retries or per-client polling. |
| Privacy / map safety | Provider obscures gauge locations. No coordinates acquired or stored, no attempt to recover precise sites, no player data. Context only; no rain-to-friction, road closure, water-depth, flood, visibility or safety inference. |

## Offline action
Normalized **synthetic-only** 15-min interval checker: one fixed scope, explicit source class, period/units, strict UTC and quarter-hour boundaries, 96 bounded inputs, unique times, no stale fallback; one/6/24-hour totals require all 4/24/96 distinct consecutive samples at actual latest period end. Gaps never zero-fill. Public aggregates are retained solely as reported values and always marked coverage-unverified, even if zero/recent. Conservative 0–1000 mm validation bound is an engineering input guard, not atmospheric calibration. Neither output is display eligible. No raw feed shape, gauge-to-measure mapping, signed data or transport verified. Normalized synthetic fixture does not establish live API conformance.

## Reproduce
Node 24.24.0, local Linux x86_64, default timezone and America/Chicago:
```sh
node --check experiments/mobility/ea-london-rainfall-qualification.mjs
node --test experiments/mobility/ea-london-rainfall-qualification.test.mjs
TZ=America/Chicago node --test experiments/mobility/ea-london-rainfall-qualification.test.mjs
```
16/16 in each timezone. Exact synthetic 0.25 mm x 4/24/96 = 1/6/24 mm; missing intervals preserve only independently complete windows. Public 0/0/0 example reports 19 min age and no verified total. No full build or actual browser, WebGL, mobile, memory, save or audio checks; no release gate credit. Verify full candidate and separately authorized map release, provider availability/coverage/rights, exact measure/units, shared caching/fallback and complete desktop/mobile-emulated map boot/controls/assets/navigation/WebGL recovery before considering any activation.

## Incident coordination
Read main 6e25daa0a3c5783b670fb4c859d1d3e78f225d8e and #347 before change. 11:27 CST monitor on a8ae236: 22/36 checks and 0/5 browser, 90s 3D world timeout. 11:43 manifest on newer 6e25daa0, anonymous /health 200 on one path; build provenance and actual desktop/mobile recovery unverified. Source: https://github.com/therealstablegenius/blueback-gaming/issues/347#issuecomment-8194443658 . Direct public site open via research tool inaccessible, not additional proof of downtime. No speculative fix, rollback or production write. Prior 25 workflow audit at a17914d6 confirmed no matching reserve pushes; compare to 6e25daa0 no workflow changes. Candidate PR workflow only, no push/deployment jobs.

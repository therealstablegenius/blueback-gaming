# v101 reserve: retain positive short local source edges — 2026-12-28 CST

Base reserve `89c793ebf02637f607d78613cec9e2b44f204d73` (v100), checked main `8d458c7e3d1f57eb7161152016daa184ecbc1c3d`. This change only broadens the existing v100 local-source short-edge option outside London. It does not change the ordinary arterial/fictional road threshold, play bounds, source datasets, road names, privacy or the canonical identified ledger.

## Confirmed omissions and source evidence

Four existing source-backed centerline legs were omitted because the existing local geometry builder retained sub-meter legs only in London. All other source vertices remain unchanged. Distances below are game local metric lengths, not survey measurements. The source IDs, dates and URLs below are carried from the current main city ledger and v9-source-ways.csv.

| Space / identity | Source ID and date | WGS84 endpoints (lon,lat) | game metres |
|---|---|---|---:|
| River Ledger / Jonas Hubbard Street | [OSM 842446825](https://www.openstreetmap.org/way/842446825), 2026-12-21 | (-90.200701,38.637951) to (-90.2006945,38.6379486) | 0.625554 |
| Ash Ledger / Liberty St | [TIGER 110687387700](https://www2.census.gov/geo/tiger/TIGER2025/ROADS/tl_2025_29019_roads.zip), 2025 | (-92.317003,38.954452) to (-92.317,38.9544521) | 0.260293 |
| Walls Ledger / Dawson Dr | [TIGER 1103730714561](https://www2.census.gov/geo/tiger/TIGER2025/ROADS/tl_2025_29051_roads.zip), 2025 | (-92.1695269,38.565) to (-92.169521,38.565005) | 0.756564 |
| Walls Ledger / W Capitol Ave | [OSM 525486850](https://www.openstreetmap.org/way/525486850), 2026-12-21 | (-92.1723938,38.5785489) to (-92.1723867,38.5785509) | 0.657320 |

OSM ODbL 1.0 / OpenStreetMap contributors; TIGER/Line public domain. All four are existing identities, not new streets. At baseline the adjoining same-name segments already gave the expected HUD names at these midpoints; the observed defect is exact centerline omission, not wrongly reported names. No claims of road mesh/collision/drive clearance.

## Executed independent evidence

- Actual atlas source build and HUD methods in isolated V8; the regression test body invokes the actual addStreetSegment acceptance/segment bookkeeping using a finite primitive geometry sink and minimal transform stubs. No DOM, Three.js rendering, browser or physical device.
- The test body failed before change on missing exact source edge osm:842446825 index 12, then passed candidate all four unique exact source edge checks and 12,732/12,732 HUD quarter/mid/three-quarter checkpoints (St Louis 4,485, Columbia 4,440, Jefferson City 2,676, Cape Town 927, Anchorage 204).
- Separate before/after source replay: 12,720 existing local edge checkpoint labels unchanged, no removed source edges. London ordered 7,315 road records unchanged; Cape Town 313, Anchorage 72, Dubai and Tokyo 4 fallback road records each unchanged (latter have no bundled local surface ways in this module). St Louis 1,500->1,501, Columbia 1,483->1,484, Jefferson City 895->897 total road records.
- London cached TfL comparison checkpoint batch: 444/444 HUD labels consistent on main and v100, 53 source ways, 48 names. 36 corroborated within 12 m by archived TfL source; 63 present same-name comparisons outside 12 m, 345 no same-name TLRN reference. The 444 source-centerline geometry distances in the game proxy were numerical zero; that is not accuracy relative to the independent TfL source. No raw source downloads this pass.
- I-70 cross-check: v75 direction references joined v93 route coordinates at 505/505 exact mile/lon/lat values; 505/505 nearest TIGER IDs match one of the two directional IDs; 0 violations of the triangle upper bound (0.05 m tolerance). All 25 v1 start-reference candidates match v93 coordinates and nearest source ID, max reported offset difference 0.0077 m; 21/25 also have v75 coincident-direction rows. 4 absent rows retained as unqualified (miles 8.75, 15.75, 205, 245). No safe spawn or traversability certification.
- Main ledger top level all 114 entries same SHAs as aa9c7e71 prior pass. 9,581 canonical identities, 419 to 10,000, 10,419 to 20,000. No new playable or geometry-ready national acquisition. v100 reference candidates remain separate. 

Reproduce source-coordinate/HUD regression from repo root: `node deploy/test-street-local-short-edges-v101.mjs`. The identical test body was executed in V8 here; standalone Node invocation, full npm gates, actual desktop/mobile WebGL and offline walking/driving remain unexecuted due executor connection failure. Current production Cloudflare and Azure workflows failed (Cloudflare 52414548717, Azure 52414548690); the Cloudflare gate includes pre-existing c.step failures. Direct read-only public endpoint retrieval unavailable. No merge/deploy. All local geometry work reserve-only until release gates and explicit authorization.

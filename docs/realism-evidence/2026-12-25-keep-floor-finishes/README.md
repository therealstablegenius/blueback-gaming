# The Things We Keep — room-specific floor material / scale candidate (2026-12-25 CST)

**HOLD for full release.** Isolated branch `realism/keep-floor-finishes-20261225-1347`; tested parent `dff4d6562b7b6c2a6f37865fab2fbc49c5a4f7a8`. Main independently advanced to `199865331888adcf02165445c4141b9f203d32b2` (voice assets / catalog only); no conflict with the floor source. The source of truth is the new `keep-game.js` page and `keep-view.js` scene, not the legacy anthology engine. The game is original fictional horror; no factual building footprint, real address interior, or photorealism claim.

## Reproduced defect and physical treatment

The existing renderer creates one box per collision span and chooses the floor material from the room at that span's start. Most houses have a single span, so later room floors inherit the first room finish. For example, in Tale 3 the bathroom begins at x=1880 px (47 m in the authored world, PX=40); the floor renders as rotten boards instead of the specified ceramic tile. Tale 1's linoleum, several carpet rooms, wet planks and concrete are similarly lost. The simulation's solid spans and gaps are already correct.

The candidate intersects the existing solid spans with the authored room boundaries, coalescing contiguous equal finishes, preserving all collision extents and the y=0 top. Only `keep-view.js` changes. The existing painted 512×512 sRGB CanvasTextures and Three r170 MeshStandardMaterial remain; use meter-anchored UV repeats so tile is 0.30 × 0.30 m, plank courses 0.14 m, and u offset stays consistent across a same-finish gap. Original procedural albedo remains unmodified, dielectric metalness 0; artistic roughness tile 0.35, wet boards 0.55, linoleum 0.65, carpet 0.97, and other floors 0.9. These are non-measured approximate authored finish parameters, not calibrated material measurements. No added normal, displacement, occlusion maps or texture files. Exposed slab side faces remain the existing box treatment.

Factual scale references only: [Daltile Sierra data sheet](https://digitalassets.daltile.com/content/dam/Daltile/website/resources/products/sales-sheets/sierra/DAL_Sierra_SS.pdf#page=4) (30 cm tile) and [Junckers solid hardwood flooring information](https://www.junckers.com/Files/Files/PDF-Archive/en-001/B%205.0-Solid%20hardwood%20plank%20floorsProduct%20information-CA-20240523-160043.pdf#page=1) (140 mm plank). No manufacturer image, model, design, logo, or texture copied. Existing original Blueback procedural floor art and licensed shared human kit are reused; test was low-quality primitive body mode. Floor assets are generated at runtime, no downloads, no new dependency or third-party model. AXIOM GLB/KTX2, tier/streaming/IK and WebGPU modules reviewed; this direct Three scene doesn't import them, and introducing them would be an untested broader change.

## Paired measurements

`scene-probe.mjs` runs each revision's actual View.open using pinned Three 0.170.0 and native Canvas2D under Node (no renderer), checks scene graph geometry, raycasts each solid room fragment at its midpoint, confirms gaps and captures sampled texture fingerprints. Exact source blobs were reproduced from GitHub and verified; comparison uses original 14 and new 27 actual floor meshes, not just abstract plans. Fingerprints for unchanged source textures agree; all eight intended finishes appear, compared with four before. `scene-results.json` records each house.

| Metric | Parent | Candidate |
|---|---:|---:|
| Authored solid room intersections | 53 | 53 |
| Wrong finish intersections | 21 | 0 |
| Wrong finish horizontal length across houses | 323.1 m | 0 m |
| Total solid length across houses | 802.5 m | 802.5 m |
| Tale 3 floor gap (no raycast hit) | 2.5 m | 2.5 m |
| Floor top height | 0 m | 0 m |
| Floor draw-mesh count (all 13 houses, one loaded at a time) | 14 | 27 |
| Floor mesh triangles (all houses) | 168 | 324 |
| Maximum floor slabs in one house | 2 | 4 |
| Actual distinct painted floor finish fingerprints (all houses) | 4 | 8 |
| New texture downloads / model files | 0 | 0 |

### Real one-frame software-WebGL pair — Tale 3 bathroom threshold

390×844, emulated touch, `?quality=low`, reduced motion, fixed scene/player x=47 m, time=0, camera (47,2.1,15), look (47,1.25,-0.4), original lighting unchanged, no gameplay instrumentation in the draw. Both images visually inspected; tile now visibly reaches the bathroom, instead of wood continuing under white tiled wall. These are actual diagnostic renders, not gameplay screenshots or hardware FPS. Parent/candidate WebGL renderer.info: 57→58 calls, 5,556→5,568 triangles, 80 points unchanged, 46 geometries unchanged, 5→5 resident texture objects in this frame. Floor meshes use shared 512px maps, 12 triangles each, no new files. All tiers share bounded floor geometry, existing lighting/shadow/pixel-ratio policy retained; medium/high actual device rendering not verified.

| Before (rotten board across bathroom) | After (authored ceramic) |
|---|---|
| ![Parent](parent-touch.jpg) | ![Candidate](candidate-touch.jpg) |

## Tests actually executed

- Parent `node --test test-keep.mjs`: **5/5**; candidate existing + new `node --test tests/realism/keep-floor.test.mjs test-keep.mjs`: **8/8**. Includes all 13 houses from both starts (26 winning tape runs), word-for-word author text, narration inventory, build allowlist, no idle completion, every 1/40 m floor cell, no overlaps and original gap, material dimensions and roughness ordering. Module syntax via `node --input-type=module --check < axiom0-casino/floor/keep-view.js` passed. No changes to rule engine, level catalog, dialog, saves, UI, input, sound, NPCs or shared assets.
- Exact-source nested AXIOM0 sandbox `npm test` **51/51**; `node src/demo.js` exit 0, five sandbox settlements verified by witness and tampered record fell SILENT. No real transactions or shared services. Exact selected source file hashes verified against parent before local use.
- Chrome/Chromium 158.0.8127.0 software-WebGL: 2/2 actual **touch single-frame** captures with no page errors, before/after sample and metrics. Desktop 960×540 default/shadowless diagnostic both revisions crashed before pair was captured. Continuous actual game baseline desktop and mobile renderer crashed in this low-memory environment; reason not asserted to be a particular engine bug. Controlled rendering attempts also did not complete on the baseline.
- Separate real page `--disable-webgl` fallback with controlled rAF, actual keyboard ArrowRight and CDP touchStart/end events: **4/4** parent/candidate compact desktop 640×480 and touch 390×844, warning, movement 70→97.1667 px, pause/resume/restart, saved warning, no page errors. This establishes fallback logic and controls, not continuous 3D playability. Navigation buttons were invoked via original DOM click handlers; audio deliberately muted. Desktop/touch actual 3D playable regression remains blocked. No frame-time measurement, full root build, root/release/SaaS suite, CI, speaker or physical handset/GPU tests, nor production checks were run. Do not merge or deploy.

## Reproduce local diagnostics

Use two disposable copies of exact parent and candidate with their floor source and root package, named `parent` and `candidate`, beside the evidence scripts. For browser static testing copy the root build's pinned Three and generated GLTF loader to both `axiom0-casino/floor` directories; native original source and CSS/HTML stay as committed. The earlier local fixture used byte-identical matching source and verified cached package Three r170; the game source uses shipped loader and existing humans (quality=low intentionally selects primitives). Copy `probe.html` to both floor directories for diagnostics only (do not ship). Install Playwright in the disposable environment, set CHROMIUM to valid browser executable if needed; run `python probe_only.py` (normal desktop + touch pair), `python controlled-fallback.py`. Run `CANVAS_MODULE=/path/to/@napi-rs/canvas node scene-probe.mjs` with candidate root Three installed. This optional test-only module is not a game dependency. Re-run exact full build/release, actual WebGL desktop/touch continuous play, accessibility, full saves and audio checks before considering release.

## Aerospace SDK source-only evaluation (no integration)

[GeographicLib geodesic v2.2.0](https://github.com/geographiclib/geographiclib-js/tree/1faa63ce75c4d74ff491e486dda48bfbc3296645) for civilian surface arcs, geographic scenery/ground-track visualization and planetary ellipsoid approximations; not flight dynamics, targeting software, or live telemetry. Tag `v2.2.0` annotated object `ddd1119a73897277933a042aaaedc67b15f43f7e` resolves to commit `1faa63ce75c4d74ff491e486dda48bfbc3296645`. [Exact MIT license](https://github.com/geographiclib/geographiclib-js/blob/1faa63ce75c4d74ff491e486dda48bfbc3296645/LICENSE.txt): SPDX MIT, Charles Karney copyright 2011–2022; notice and license must accompany redistributed copies/substantial portions. Exact [package template](https://github.com/geographiclib/geographiclib-js/blob/1faa63ce75c4d74ff491e486dda48bfbc3296645/geodesic/package.json.in) lists no runtime dependencies (dev Mocha/minify); source tail exposes CommonJS/AMD/window global, so a modular ESM adapter and strict-CSP/browser worker check would be needed. The open package is a candidate, not a clearance of every published tarball. Maintenance/security and package artifact/integrity audit remain pending.

Locally retrieved and hash-verified the six exact template/source blobs, composed a disposable unminified bundle in upstream CMake order with version/date variables substituted (2025-08-22), SHA-256 `ec534643e8790a3bacfff1191206f514eb7741586f0a5e37c6afaa8394ed3d89`. Node 24 source-only four numerical groups passed: WGS84 equatorial 90° arc 10,018,754.171394622 m, 2° antimeridian crossing 222,638.98158654713 m, near-antipodal inverse/direct round trip (0.0000999999999933°, 179.9999°), illustrative radius 1,737,400 m spherical Moon quarter arc 2,729,101.5381734534 m. This is ellipsoid geometry, not terrain or orbit validation. Code was not imported or committed; no new dependencies, adapter, assets, SpaceX materials, or proprietary model acquired. Earlier NASA DSN evaluation, satellite.js and engine signed fixed-point gates remain pending. Keep aerospace SDK work isolated and coordinate civic/GIS ownership; do not suggest source-public means licensed.

## Handoff

Rotate next to **The Howard Mall** (verify shopper gait/floor contact before choosing a defect), then Infinite Queen/Paseo/oldest unverified titles. Retain all previous isolated candidates. Dedicated THE DON still at `3c733e5f91278e55f8f64594b7575380b902d237`; 29/230 approved original recordings previously reconciled, 201 outstanding; no new competing code. Other games, main, production, GIS, accounts and payout/payment/ledger systems untouched.


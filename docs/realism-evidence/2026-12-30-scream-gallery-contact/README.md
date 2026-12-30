# No One Can Hear You Scream — chapter 5 cabinet contact reserve

**HOLD — no merge, deployment, geographic expansion or map-affecting production change.** December 30, 2026 CST. Main baseline `d4c045bf766241eda33f7eeb719efb189fb69fcb`; dedicated Don branch `1c87fde006311308057cfebc6186f38cb372e8e6` unchanged. Existing #422 city lights and #545 character stride remain separate (the latter edits the actor functions, not the gallery or world disposal). This is the already-existing fictional interior only; not a recreation of an actual property.

## Verified defect and change

The chapter 5 gallery uses six closed blocks with thin planks in front. The 96 decorative cylinders sit 30 mm above those planks, their fronts protrude 260 mm, and the top row reaches 2.78 m above the 2.60 m cabinet. The original obstacles never represented the protruding shelf components. The candidate uses open-front timber cases with actual back, sides, floor, top and four supported shelves, keeping each original 2.8 × 2.6 × 0.7 m cabinet envelope and all six collision records exactly. The 96 jars retain the existing four-by-four arrangement in every cabinet but have a generic stepped glass profile and contact-seated metal lid. No additional location, geography, layout, collision or objective is introduced.

Original authored geometry; no branded mesh, logo or external texture imported. Size reference, **dimensions only**, [Fillmore Container half-gallon jar listing](https://www.fillmorecontainer.com/j68100-case6ball-kerr.html) (outside diameter 4.5 in / 114.3 mm; height 9.13 in / 231.9 mm). The candidate uses a generic 114 mm diameter / 232 mm closed height, not a licensed manufacturer model. Existing scene timber, dark shelf, glass-like opaque standard material (roughness .19 / metalness .25) and brass (roughness .45 / metalness .65) are retained. Not physically simulated refraction, transparency or rigid-body jars. No photographic reference or protected music copied. Existing vendored MIT Three.js r170 and asset pipeline used unchanged.

| Metric | Parent | Candidate |
|---|---:|---:|
| Existing shelf rows / jars | 24 / 96 | 24 / 96 |
| Jars with no full seated shelf support | 96 | 0 |
| Vertical gap between base and shelf | 30 mm | <0.002 mm tolerance |
| Front overhang | 260 mm | none |
| Closed jar diameter / height | 320 / 360 mm | 114 / 232 mm |
| Gallery world mesh objects | 165 | 95 |
| Gallery world mesh triangles (all objects, before frustum cull) | 7,320 | 23,736 |
| Jar batches | 96 individual | 2 instanced (body + lid) |
| Cabinet collision/marker arrays | original | exact equality |
| All other eight worlds' native mesh counts / triangles | original | exact equality |

Twelve radial segments, shared body 168 triangles and lid 48 triangles per instance; batch bounds computed once, disposed on world change. No new texture memory; two new unique geometry buffers replace 96 separately allocated cylinders. No new quality settings or shared engine changes: existing high/auto/low use identical mesh, existing pixel-ratio settings remain in control. Instancing reduces submissions but increases raw triangles; global batch can draw all jars even if only a cabinet is in view. This is not a frame-rate or mobile-hardware improvement claim.

## Native verification

Pinned exact local blobs for game modules, vendored engine/license, 20 voice files/transcripts, HTML/CSS and tests (all fetched sources, no replacement engine). Existing 29/29 Node tests passed baseline and candidate; new 2/4 baseline → 4/4 candidate on actual Three geometry, support, lid seating, case bounds, disposal and other-world metrics. Paired all nine obstacle and marker arrays exactly equal, eight unchanged world budgets exactly equal. See `native-metrics.json`. Parent is expected to fail the two new contact regressions.

Reproduce in disposable exact checkouts: copy `tests/no-one-can-hear-you-scream/*.js` and package.json into a copied game folder as in existing scream-release-gate; run `node --test tests/*.test.js` from that folder. Copy the added gallery test into both disposable copies for the parent defect reproduction. Pair `WORLD_METRICS` JSON by chapter. Actual Chromium fixture script is `tests/realism/scream-gallery-pair.py`; run against the two disposable repo roots using `BROWSER_PATH=/path/to/chromium python tests/realism/scream-gallery-pair.py BASELINE CANDIDATE OUTPUT`. It writes two temporary diagnostic files under disposable game roots; not part of the game.

## Actual paired browser verification

Local Chromium 158.0.8127.0, real WebGL 2 software renderer, offline localhost with the actual game files and same strict source CSP. Four sessions: parent/candidate desktop 900×600 high and mobile-emulated 390×740 low. Actual native keyboard and CDP touch holds moved right by at least 4.5 m and forward by at least 3.5 m; chapter 5 loaded, no objective state mutated, pause stopped movement, resume worked, chapter 2 → 5 returned, reload/continue restored chapter 5 and original spawn. Actual original 5.mp3 and 2.mp3 HTTP 200 observed in all four; no audible speaker/playback-timing assertion. No uncaught page errors, HTTP errors (ignoring favicon), non-local requests, or context loss observed in these tests. No deliberate context-loss recovery, full campaign, physical mobile device, full combined build, frame-time or hardware performance check. Initial launch retry: default Chromium wrapper unavailable, multiprocess alternate launch stalled; single-process existing Chromium succeeded. Baseline and candidate were run in two invocations using the same test code and conditions to avoid the first execution time limit; matched fixture matrices independently checked.

Fixed camera rendering of actual `makeWorld` at the same coordinates, light and projection per viewport (not a mocked scene; deterministic gas seed for the fixture only). Measurements:

| Matched fixture | Calls before → after | Rendered triangles before → after | GPU geometry buffers before → after |
|---|---:|---:|---:|
| Desktop | 86 → 52 | 4,004 → 22,580 | 65 → 21 |
| Touch | 49 → 35 | 1,440 → 21,120 | 34 → 14 |

Eight screenshots visually inspected: original detached oversized cylinders and solid blocks; new open cases, supported jars and visible caps; story UI and original amber scene retained. Portrait close-up crops cabinet sides by its narrower projection; gameplay screenshots show the existing portrait HUD and visible controls. Gameplay poses vary with actual input duration; only fixed fixture images have identical camera/projection. Global batching makes all 96 jars render even when only part of the gallery is visible; this is the major outstanding optimization (future per-case culling or lower-detail body profile), not a measured FPS improvement. This limitation and full release gates require review before any release.

[Desktop before](baseline-desktop-fixed.jpg) · [Desktop after](candidate-desktop-fixed.jpg) · [Touch before](baseline-touch-fixed.jpg) · [Touch after](candidate-touch-fixed.jpg)

[Desktop game before](baseline-desktop-game.jpg) · [Desktop game after](candidate-desktop-game.jpg) · [Touch game before](baseline-touch-game.jpg) · [Touch game after](candidate-touch-game.jpg) · [Browser diagnostics](browser.json)

No main, production, map, payment/ledger, save implementation, narration asset, city route, or shared engine mutation. 25 workflow definitions checked, including main/azure deployment triggers and test-only Scream PR gate; isolated branch cannot trigger those deployment pushes. Full repository and hosted release tests not run locally. Keep draft.

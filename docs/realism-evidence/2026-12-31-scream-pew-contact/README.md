# No One Can Hear You Scream — chapter 7 original pew floor contact

**RESERVE / DO NOT MERGE, DEPLOY, ACTIVATE OR ROLL BACK.** December 31, 2026 Central. Exact selected parent is prior gallery-contact draft [#652](https://github.com/therealstablegenius/blueback-gaming/pull/652), `e4a2d26d19effd44a182b10aebf972d848bbe588`, so the prior fixture repair stays intact. Main inspected `8f4e10e33d188008e725744a4d107a20137114cd`; dedicated `the-don-production` unchanged `1c87fde006311308057cfebc6186f38cb372e8e6`. This is an existing **fictional local interior** not new geographic coverage, a real building reconstruction, or a change to the city's map.

## Verified issue and small title-local repair

The existing twelve benches comprise a seat and back, but the entire assembly stops 245 mm above the actual floor. Add two generic timber end supports per bench, touching the floor and seat underside without any horizontal protrusion. Preserve the original 2.0 × 0.45 × 0.70 m seat box (center y=0.47 m), backrest, pose, original collision envelope and mission data. Each original-authored support is 0.18 × 0.245 × 0.60 m, located ±0.78 m from the seat center and resting exactly on floor y=0. It reuses the existing cached box geometry/material, a single instanced batch, computed culling bounds and parent's instance disposal. No external models, art, texture, sound, data, new engine, save/control or production code. General construction reference only: [New Holland Church Furniture pew support catalog, p. 8](https://sweets.construction.com/swts_content_files_nas/152134/Pew-Catalog-4090927.pdf#page=8), which identifies the function of end/intermediate structural supports; no geometry, product shape, catalog text or imagery copied. Dimensions are game-derived, not manufacturer measurements or a structural certification.

The original thick stylized seat (0.695 m top) and original back remain rather high for real-world seating; intentionally retained so visual and collision heights do not change. Original timber material roughness 0.84, metalness 0.12 unchanged; retains stylized lighting and is not a physical timber simulation, photorealistic claim, or load-bearing engineering certification.

| Metric | Parent | Candidate |
|---|---:|---:|
| Pew count | 12 | 12 |
| Unsupported pews | 12 | 0 |
| Unsupported vertical span | 245 mm | zero within 0.002 mm test tolerance |
| End supports | 0 | 24 |
| Entire chapter 7 scene mesh objects | 82 | 83 |
| Entire chapter 7 scene mesh triangles (pre-cull) | 2,868 | 3,156 |
| New instance batches / triangles | 0 / 0 | 1 / 288 |
| Additional texture bytes | 0 | 0 |
| All nine collision and marker arrays | original | exact equality |
| Other eight scenes' mesh counts and triangle budgets | original | exact equality |

Existing quality choices are untouched: same shared geometry/material on high/auto/low; existing resolution scaling controls quality. No new quality setting or texture tiers necessary for this tiny asset. One instanced batch can submit all 24 supports even when one is visible; no claimed FPS improvement.

## Native checks

Node v24.24.0; 57 exact parent files verified against Git blob IDs (including code, original narration, Three.js vendor/license, tests). Complete isolated suite 35/37 parent → 37/37 candidate, inherited 33/33 on each, new suite 2/4→4/4; the two expected parent failures specifically identify absence of grounded support batch and resource lifecycle. All nine original collision/marker arrays exactly equal; eight other world counts/triangles identical. Geometry tests use actual pinned Three, with a minimal Canvas API fixture only for texture construction; no raster or hardware claim from native tests. See native logs and source manifest.

## Browser checks
Actual local Chromium 158.0.8127.0 / WebGL 2 software SwiftShader: 4/4 paired game sessions (900×600 desktop high, 390×740 touch-emulated low, baseline and candidate); 4/4 fixed-camera renders. Real keyboard and CDP touch movement, pause freezes player, resume, chapter 2 swap, chapter 7 re-entry, reload/checkpoint restore and original chapter-7 narration request all passed. Existing narrative requests returned 200; not a measured audible playback or audio mix audition. No page errors, failed HTTP requests (favicon excepted), external requests or lost contexts. Matched camera/projection arrays for each profile. Eight JPEGs inspected: both supports visibly grounded in desktop fixture; portrait close-up crops part of the original pew body while both supports remain visible; original touch HUD/subtitle overlays obscure parts of the nearest pew during play. Exact original fixture uses existing scene lights/materials and fixed camera; screenshots of actual gameplay have normal simulation timing differences.

| Fixed-camera submitted metrics | Parent | Candidate |
|---|---:|---:|
| Desktop draw calls | 42 | 43 |
| Desktop triangles | 1,120 | 1,408 |
| Touch draw calls | 22 | 23 |
| Touch triangles | 252 | 540 |

Captured geometry counters and gameplay state are in browser.json. No dense-scene hardware timing, physical device, full chapter traversal, hardware FPS, production build or full CI claim.

## Reproduce
In two disposable source copies of the exact parent and candidate, copy the title-local tests into each `public/no-one-can-hear-you-scream/tests` along with its test package.json in the game root, as the repo gate does; copy the new regression to the parent as a negative control. Run `node --test tests/*.test.js` from each game root. Run `BROWSER_PATH=/path/to/chromium python tests/realism/scream-church-pew-pair.py <parent-root> <candidate-root> <output>` from the candidate. Harness only serves loopback and uses the pinned game source, real input and existing local narration. It adds a disposable fixture to each local copy; fixture files are not repository runtime files. The system Chromium launcher was missing its actual binary; a disposable test-only npm package @sparticuz/chromium@158.0.1 (MIT wrapper, npm integrity sha512-Dke+49EVhHZTFiaNV65V7+U0WCQMvQp1cDSs14zy5lSPu5hQgkv0Z13L9JOCfTKMGImHEhN9R/BlOugLE+G5Vw==, executable SHA256 78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121) supplied a real local Chromium headless shell. No browser package imported into the game or repo. Browser tool not a deployment dependency.

## Stability and release discipline

Read-only HTTP GET `/health`, `/kc-3d`, `/truth-ave`, `/no-one-can-hear-you-scream` final HTTP 200; availability only, NOT a complete map boot, movement or WebGL recovery check. Current main Worker [52931575254](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52931575254) and Azure [52930913288](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52930913288) concluded failure. [Monitor 52931189843](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52931189843) concluded success; not equivalent to a full boot. Map worker state `disabled_manually`. All 25 parent and 26 main workflow definitions inspected; main adds a school-only branch-specific deploy. No production workflow trigger matches the selected reserve branch or a draft stacking on #652. The Scream PR test/build workflow is read-only without deployment. No changes to any workflows; no dispatch. No new map expansion or assets, no live write, no main push, no rollback or release. Full campaign, shared build, real device, CI and map boot/recovery gates not certified. Keep #422, #545, #652 and THE DON's existing reserve work intact.

# Independent SimKit QA v94 — CDL inspection geometry, 27 Dec 2026

## Provenance and rotation

Official school source branch `school/simulation-laboratory-rooms-20261226`: head `194eb8022aa24a0db9316f13481be3345e9e14d1`, retrieved read-only. Roster and SIMKIT.md read. Official school QA workflow 52068503543 failed; earlier separately authorized school deployment 52068503539 succeeded. Never retriggered either. Previous local cumulative action QA parent `b566270484826039e13fbbbe65c478863e32e934` preserves ATC clearance, wind, forklift, construction, tug/ledger and prior preflight QA. Separate standards v93 still held six tractor assertions after its harness correction (196/202); those remain outside today's bounded fixture work.

CDL is tied for least recent unworked eligible action room, after reconciling separate earlier barber, broker and blacksmith reserves (local roster alone underreports that work). CDL chosen by ID. Bodywork is held by its separate owner. Next unworked action-room candidate: corrections (confirm current roster and other specialists before starting); older formal assessment-only/unsupported tracks not eligible for action-room promotion without an actual physical room. No new schedule.

## Confirmed defect, correction and quantitative boundary

The already-existing CDL walkaround had visible language describing discrepant hose and tire condition, while generic red fault geometry was placed near the floor, not on the specimen in the apparent location. This made the action-based inspection misleading. Direct Three raycasts from both tire sidewalls and above the curved hose hit ordinary dark material (`273846`) instead of the red marker. Two failures, two passes before.

The narrow change gives only the existing two CDL fault specimens explicit `visualFault` keys and modeled red marker strokes: tire face z=±.16, marker z=±.175, radius .85 and hub radius .4845; hose center y=.30, radius .115, marker y=.425, z≈.75. These are arbitrary classroom model units, not surveyed scales, real defect size, or true material mechanics. The geometry tests verify first-hit marker color, underlying real rendered sample surface and healthy-case negative assertions. The text explicitly labels the discrepancy marker as simulated. The actual original parked tractor-trailer, other rooms, report logic, class assessments and state are untouched.

Intended use: inspect detached fictional classroom models and practice orderly observation/reporting; never assess real vehicle roadworthiness or qualify a driver. Physics of actual wear, damage, pressure, driving routes, real equipment, GPS and instructor qualification are not validated.

## Evidence matrix

| Requirement | Baseline | Result | Remaining |
|---|---|---|---|
| Tire model visible discrepancy both sides | Ray hits dark tire in test, fails | Actual ray hits marker first, underlying tire face present; healthy tire no red | Real tire dimensions and material unvalidated |
| Hose model visible discrepancy | Ray hits dark hose, fails | Marker ray first above curved surface; healthy hose no red | No wear mechanics |
| Correct healthy conditions | 2 scoped test cases already pass | Lamp and coupling not marked or reported; all six ordered steps; wrong selection and repeat blocked | Instructor review |
| Local package | Partial snapshot cannot full-build | 17 exact transitive HTML/CSS/JS assets, 1,568,107 bytes, SHA-256 manifest, no formal decision data | Full school/campus release and normal gameplay not verified |
| Desktop/mobile actions | Prior handoff not specific to CDL conditions | Chromium desktop 1140×800 keyboard Enter and touch emulation 390×844 perform six actions each; accessible object selection, actual focus and zoom; four canvas screenshots visually inspected, all marked on the correct sample | Physical hardware/pointer hit target navigation, touch screen-reader accessibility and frame benchmarks remain |
| WebGL2 fault injection | Not CDL-specific | Actual `WEBGL_lose_context`, object/action/move/reset disabled, exact same JSON run state before/during/after; draw calls resume; report correctly completes | Physical GPU/driver failure behavior not measured |
| Privacy and offline | Not CDL-specific | Local worker route /cdl-school redirects action room; no primary Q&A controls, network disabled after initial load; zero external requests, failed requests, HTTP errors or page errors; export trainingOnly true, no personal fields | Cold offline reload/full campus index not verified |
| Narration/performance | No physical measurement | Browser voice inventory 0, no claim of playback or FPS; WebGL draw calls desktop 10,314 and mobile 28,795 (not frame samples) | Audible output, physical device timing, p50/p95/p99 input/frames, memory and GC |

Reproduction, in disposable snapshot with Node 24.24.0, Three.js 0.170.0 (MIT existing), Acorn and Playwright available:
- `node --test school-simulators/cdl-condition-geometry.test.mjs`: 2/4 baseline pass, 4/4 corrected pass. Geometry suite imports exact model source with unused vehicle helpers throwing, to avoid requiring a generated Three browser module; actual full dependency graph is used in browser.
- `node --test school-simulators/cdl-condition-geometry.test.mjs school-simulators/atc-clearance.test.mjs school-simulators/wind-visual.test.mjs school-simulators/forklift-cargo.test.mjs school-simulators/immersive.test.mjs school-simulators/worker.test.mjs`: 63/63, no skip or failure.
- `QA_OUTPUT_DIR=<output> node school-simulators/qa-cdl-pack.mjs`: narrow package success, all assets hash recorded.
- `QA_OUTPUT_DIR=<output> QA_ASSET_DIR=<output>/offline-assets/casino-floor CHROMIUM_PATH=<path> node school-simulators/qa-cdl-condition.mjs`: both devices pass. The first run's harness expected generic healthy-lamp feedback; actual UI correctly said that the lens was intact. Exact assertion corrected and both sizes rerun. No program change needed for that assertion.
- `node school-simulators/build.mjs`: attempted, exit 1 at missing `cdl-school.html` in selected partial snapshot. Cannot establish code defect from absent fixture; hold. Full repo test/release/SaaS/casino/audio and ordinary game integration not claimed or attempted in this partial school QA; separate owner coordinates full build.

Reference research: NASA-STD-7009B active version B dated 2024-03-05, [NASA primary source](https://standards.nasa.gov/node/263); [Khronos ratified WEBGL_lose_context](https://registry.khronos.org/webgl/extensions/WEBGL_lose_context/) revision 15 dated 2020-02-06. These inform verification, intended-use boundary and context fault injection only; no standards conformance, approval or certification. See companion eight-domain matrix. No real feeds, GPS, PII or charges.

**Release hold:** local reserve branch only, no remote push or production mutation, no PR/workflow/deployment. Narrow evidence cannot clear whole-school or game release. Freeze retained.

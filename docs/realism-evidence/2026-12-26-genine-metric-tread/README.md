# GENINE — metric wheelbase and tread, 2026-12-26

Branch `realism/genine-impala-metric-tread-20261226-1447`. Parent `df08325938995b18a39a74aa1ef76653dc0a1766` (the previous orbit candidate, including the curb and packed ORM chain). Main inspected `a4211711b8121dba8484ff7468dea0013f137a59`. Current main's source and the already-pushed orbit branch differed: the orbit, reflection and road contact fixes already existed independently. Discarded the exploratory main-based changes; this real candidate changes the axle dimensions only, plus tests/evidence. No release, no main merge.

## Verified defect and scope

The original stylized model used lateral wheel-center offsets ±0.846 m on both axles, and a 3.03 m wheelbase. Chevrolet's 1965 SS brochure lists a 119 in wheelbase, front tread 62.5 in, rear 62.4 in. [Publicly available historical brochure, p. 4–5](https://xr793.com/wp-content/uploads/2017/08/1965-Chevrolet-Full-Size.pdf#page=3). Reference dimensions only, not manufacturer artwork or CAD; no claim of perfect vehicle replication.

| Geometry | Parent | Child | Target |
|---|---:|---:|---:|
| Wheelbase | 3.0300 m | 3.0226 m | 3.0226 m |
| Front tread | 1.69200 m | 1.58750 m | 1.58750 m |
| Rear tread | 1.69200 m | 1.58496 m | 1.58496 m |
| Nominal tyre radius | 0.353 m | 0.353 m | Existing authored visual radius |
| Tire-to-road residual, upright | ~0 mm | ~0 mm | Existing prior candidate contact |
| Model triangles | 49,592 | 49,592 | No extra geometry |

Rear axle origin retained; front wheel opening follows the 7.4 mm front axle correction. Treads move wheel pivots inward by 52.25 mm front and 53.52 mm rear per side, without altering tire dimensions, meshes, textures, collision, route geometry, gameplay or save state. The wheel group name is retained; axle/side metadata helps test the four placements.

Original Blueback code/materials and existing Three r170; no external asset added, no new texture/LOD or draw budget. Preserve parent high/desktop packed ORM (R occlusion/G roughness/B metalness), coarse-pointer roughness-only tier, existing reduced-effect mode and lighting. No new shared engine API or cross-game dependency. No license or trademark endorsement claim. Remaining limitations: generic body/chassis/interior and tire model are not dimensionally validated against manufacturer specifications beyond wheelbase/tread; no suspension or full steering dynamics or differential wheel speed added; original stylized road and building environment retained.

## Reproducible verification

Hydrated exact affected parent source files and shared asset/module bytes via GitHub, with locally cached pinned Three 0.170.0. Node v24.24.0; parent 28/28 and child 30/30 actual scoped `npm run test:genine` checks (logs alongside). Parent 28 and candidate 30 include all existing routes, chapter/story, source map verification, voice-file/preview presence, save, prior road material/curb and contact groups. Two new tests check all four axle/tread centers, 288 rolling-contact samples over a revolution (four tires ×72 angles), and pause invariance. Geometry facet lift is bounded at 1.4 mm; not a dynamic physics claim.

Chromium 158.0.8127.0 software WebGL, desktop 960×640 and emulated touch 390×844, paired parent/child: deterministic chapter 1 road at z=30 m, x=0, reduced effects, angles 34/124. JPGs are actual same-camera before/after canvas captures, with both orbit views and road. All nine existing PBR maps requested/loaded (3/3 surface sets). Actual playable page also entered warning, skipped performance, drove/steered, paused, inspected via angle control, returned, resumed, braked and paused again. No console/page errors on these sessions. Audio explicitly off; audio timing/audible playback not tested. Diagnostic angle-change percentage (luma diff ≥8) parent→child desktop 31.952→31.976%, emulated touch 8.459→8.456%; real page desktop 30.031→30.058%, touch 8.760→8.728%. These establish preserved working orbit, not a new orbit innovation. Initial single percentage cutoff flagged the smaller portrait scene; the final device-specific thresholds were checked against the captured metrics successfully. Reproduce using `python tests/genine/impala-browser.py <built-parent-public> <built-child-public> --chromium <chromium-path> --out <dir>`. Local scoped static fixture did not run full deployment build or CI.

Short software-only synchronized 13 measured render samples after two warmups: median 9.3→5.0 ms, max 14.9→9.8 ms. This small nonrandom sequence on a shared CPU is not hardware FPS, performance-improvement evidence, a dense-scene benchmark, or a target-device guarantee. Hardware, full build, full portfolio tests, long sessions, complete 81-chapter visual playthrough and actual physical device remain HOLD. No production activity.

## Aerospace candidate intake (no import)

- NASA VTAD [Cassini model](https://science.nasa.gov/resource/cassini-3d-model/), NASA credit, 5.58 MB glTF published 2023-09-08. Existing NASA [media/usage terms](https://www.nasa.gov/nasa-brand-center/images-and-media/) permit many educational/informational uses but require checking individual third-party elements, commercial usage, trademark and endorsement constraints. Candidate HOLD until exact downloaded file provenance/hash, embedded textures/logo review, redistribution and licensing status, metric scale, triangle/texture budgets, LOD, and isolated renderer testing. No download/redistribution in this pass.
- [Basilisk v2.13.0](https://github.com/AVSLab/basilisk/releases/tag/v2.13.0), released 2026-12-22, pin `c6470606cb74641eeec80c9bd4dae344cdaa9fd6`. [ISC root LICENSE](https://github.com/AVSLab/basilisk/blob/c6470606cb74641eeec80c9bd4dae344cdaa9fd6/LICENSE) blob `5653a30d00e0f577e528bd4995edcd00c5e9a0a0`, copyright University of Colorado AVS Lab; retain notice and license in copies. Checked pinned pyproject, requirements and Conan build source: Python wheel/native modules and NumPy, sgp4, protobuf, SWIG, CMake, Conan dependencies, optional Rust. Not a direct browser SDK drop-in. Best candidate role is offline civilian orbital/rigid-body validation against Blueback's existing v5.4 JS core; lock versions, check transitive licenses/security and build reproducibility, benchmark an original reference scenario, export numerical fixtures only after reviewing redistribution rights. No install/code import, benchmark, or paid access this pass; prior GMAT/Satellite.js candidates retained.
- No SpaceX-specific asset or code newly acquired/cleared; public visibility alone is not permission. No spending.

Next rotation: Ozark Deep creature contact/motion (avoid active particle pool PR), then Sunken Town and Gulf Fleet. THE DON isolated branch remains `3c733e5f91278e55f8f64594b7575380b902d237` (29 original recordings matched, 201 cues outstanding); next dedicated work after approved assets or character review.

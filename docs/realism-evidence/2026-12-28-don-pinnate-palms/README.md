# THE DON — grounded pinnate palm scenery
December 28, 2026 CST · reserve only · parent `1b27fc0425a3dd01dc2c200fae58af28c51f10a7` · branch `the-don-production`.

## Verified defect and scope
The isolated renderer's coast/port/river/island/city/fortress props used a tilted 4.5-unit cylinder with seven five-sided cones. The bottom of its mesh was -0.010385 while the actual floor was -0.06: a 0.049615-unit visual gap. It depicted solid interlocking cones rather than feather foliage. The replacement is an original two-mesh palm with a gently curved scarred closed trunk, root collar, staggered arched rachises and connected folded paired leaflets. It stays at the same procedural positions, preserves the existing environment RNG sequence, game boundaries and collision semantics, and uses the existing low-device switch. The existing vegetation was decorative and remains decorative (no gameplay collision added). The other three episodes retain their rock props. The five other theme arenas are source-level candidates; only Episode 1 was browser-tested.

## Provenance and asset record
- Original Blueback Gaming / Howard Rice Media procedural geometry; no imported 3D, photographs, textures, audio, signatures, logos or copied code. Lawful textual botanical reference: UF/IFAS Extension, [FOR 246, wild date palm](https://edis.ifas.ufl.edu/publication/FR308), 2010, reviewed April 2025 (compound pinnate leaves, opposing leaflets, persistent stem scars, up to approximately 3 m leaves); [ENH21, ornamental palms](https://edis.ifas.ufl.edu/publication/EP009), date-palm entry (feather foliage, blue-green leaves). No reference photo or text copied, no reuse permission for photos inferred. The 4.575-unit trunk with a nominal ~6.1-unit total height and nominal 2–3-unit curved foliage is a deliberately young fictional date-palm analogue; arena scale is not calibrated to actual Earth metres or a real combat site. No species/site survey asserted.
- Source `public/the-don/environment-palm.js`, Three.js MIT r170, two indexed BufferGeometry meshes per tree, vertex color albedo, roughness .91 bark / .83 leaf, metalness 0, geometric normals, two-sided leaf surfaces. Zero raster maps; normal/displacement/AO textures and wind animation not supplied. No third-party dependencies or license changes. Crown stems attach inside trunk; trunk base is 0.015 units embedded below floor.
- Existing renderer static tiers only: high 32 rings/12 sides, 16 fronds×14 paired leaflets; mobile 18×8, 10×9. No extra medium mode, streaming or texture downloads introduced; no cross-game adoption asserted. Every tree uses existing disposal traversal.

## Before/after objective evidence
| Metric | Before | High after | Mobile after |
|---|---:|---:|---:|
| Meshes per palm | 8 | 2 | 2 |
| Triangles per palm | 134 | 2,968 | 1,184 |
| Leaflets per palm | 0 | 448 | 180 |
| Root floor gap (nominal arena units) | +.049615 | -.015 | -.015 |
| Top Y | 4.92424 | 6.09581 | 6.09647 |
| Six-tree triangle budget (all visible) | 804 | 17,808 | 7,104 |
| Matched-camera actual scene renderer calls (desktop) | 45 | 39 | — |
| Matched-camera actual scene rendered triangles (desktop) | 7,714 | 10,548 | — |
| Matched-camera actual scene renderer calls (touch) | 37 | — | 31 |
| Matched-camera actual scene rendered triangles (touch) | 7,474 | — | 8,524 |

Actual different quality profiles intentionally generate different original perimeter placement due to inherited RNG consumption, so equality is assessed strictly within each before/after profile. All 6 locations and exact camera/target matched within each pair. The extra triangles are intentional, within static quality budget; reduction in draw calls is not a frame-rate claim. Screenshots at fixed camera in real Episode 1 renderer (not fabricated or standalone model renders), matched desktop [before](before-desktop.jpg) / [after](after-desktop.jpg), touch [before](before-touch.jpg) / [after](after-touch.jpg). Visually reviewed both final pairs. Current leaves are still sparse stylized foliage; rocks, water and crates remain conspicuously blocky, not photoreal. No dense-scene frame-time or actual device GPU benchmark was run.

## Executed checks
- Exact source `render.js` parent blob `002081db683d54fd0621181b9db917c8c700f1b6`; all 29 unchanged approved narration blobs fetched and SHA verified. Three.js 0.170.0 from existing compatible installed copy. Native Node v24.24.0 scoped tests: 119/119 pinned baseline → 121/121 candidate (new tests verify trunk winding/nondegeneracy, geometry/roughness, embedded ground contact, exact rachis anchors, paired leaflet attachment and deterministic bounded tiers). Syntax checked. FFmpeg baseline and candidate 29/29 local original MP3 waveform checks. No newly approved recordings found in #105 (same 29 narration cues + excluded score); 201/230 still not supplied and no new audio generated.
- Actual Chromium 158.0.8127.0, software WebGL and emulated touch: 4/4 paired local sessions, desktop ally and touch Don, opening via real button had nonzero Web Audio RMS and advancing media clock, directional input moved player >.75 units, pause/inspection retained player/ally/progress/score, resume, zero uncaught page errors. Browser audio is analyzer evidence, not physical listening. Initial browser attempt failed because system Chromium binary was absent and alternative cached package lacked SwiftShader; reran successfully with compatible cached executable + libraries. See [raw browser results](browser-results.jsonl). No full nine-episode playthrough, physical speaker/device validation, full shared build, production check or CI run.
- Build source reviewed: existing recursive public-copy includes the added module, still uses the same pinned Three and relative module path. No build/workflow/config changes. Main and Don workflow files checked (24 and 6 respectively); no matching production push trigger for the-don-production. No release, merge or main push.

## Reproduce
Stage the parent and candidate public tree plus pinned r170 Three module and existing game-input into each local public/casino-floor path. Run `node --test the-don-tests/*.test.mjs`, `python the-don-tests/verify_reconciled_audio.py`, and `python the-don-tests/palm_environment_browser.py --before PARENT/public --after CANDIDATE/public --output OUTPUT --chromium CHROMIUM` (software WebGL capable Chromium; loopback only). Compare same-profile locations, cameras and calls in JSONL. Existing installed audio, mission, saves, user controls, original design and rig untouched. Retain candidate in reserve until all release gates and explicit authorization.

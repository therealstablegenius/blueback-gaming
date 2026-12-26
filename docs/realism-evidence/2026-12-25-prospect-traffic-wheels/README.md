# PROSPECT — grounded, distance-linked security-camera traffic wheels
**2026-12-25 CST | isolated candidate | RELEASE HOLD.** Exact main parent `a7bae7910faea83c1c382d08aa971af10cbc1c29`; branch `realism/prospect-traffic-wheels-20261225-1847`. Reviewed main gallery/routes, game sources, AXIOM engine asset pipeline, 52 open PRs and 16 prior realism branches. Prospect draft #136 changes `prospect.js` static screens, not the edited `prospect-outside.js`. Civic checkpoint and #199 aerospace NPC work untouched. This pass changes only the exterior camera traffic presentation, not real street coordinates or controllable vehicles.

## Verified defect and original change
The ten background cars and buses cross the two camera-scene lanes while all forty 0.38m-radius black cylinders have zero axle rotation. The original car heading transform already aligns local +X with the direction of travel. Meshes now rotate about local Z in the correct sign, using distance / original radius before the existing wrap resets the position. The center, 0.30m wheel width, axle offsets, lane centers, car speeds and route wrapping are preserved. One original closed, two-sided twenty-segment wheel includes a restrained five-spoke face, pooled by all cars in a single vertex-color PBR material. No branded model, external texture, song, survey or third-party code imported. The wheel is a visual rigid polygon, not tire deformation or driving physics. Existing traffic translation remains under reduced motion; the additional spinning spoke pattern freezes when the preference is active and resumes on live preference change. No new textures, lights, shadows, per-wheel materials, draw passes, per-frame geometry allocation or engine dependency.

Physical reference: [OpenStax University Physics 11.1 Rolling Motion](https://openstax.org/books/university-physics-volume-1/pages/11-1-rolling-motion) (standard no-slip relation, used as factual physical reference; no figure/text/code copied). Original game radius and width retained; five-spoke styling is invented, not a manufacturer model.

| Diagnostic | Before | Candidate |
|---|---:|---:|
| Distance-linked spinning wheels | 0 / 40 | 40 / 40 |
| 7,196 per-wheel no-wrap movement increments, cumulative absolute nominal arc-length mismatch | 1,909.066667 m | 3.12e-11 m |
| Exact car/axle/lane comparisons (1000 controlled steps) | baseline | 1000 / 1000 identical |
| New polygon support gap over 720 phase samples | static tire; not directly comparable | 0.000005–4.678437 mm |
| Wrap direction/phase checks | static | 10 / 10 |
| Welded edge closure / outward normals | original cylinder | zero unmatched edges; all candidate triangles outward |
| Geometry objects / material objects | 40 / 40 | 1 / 1 |
| Total CPU geometry attribute/index array bytes | 126,080 | 25,920 |
| Wheel triangle count, total world | 2,240 | 9,600 |
| Desktop Cam 2 sampled calls / triangles | 246 / 13,622 | 246 / 18,038 |
| Touch Cam 2 sampled calls / triangles | 133 / 6,906 | 133 / 9,114 |
| Desktop close study calls / triangles | 145 / 11,448 | 145 / 12,920 |
| Touch close study calls / triangles | 38 / 452 | 38 / 1,188 |

Geometry bytes are CPU buffer data accounting, not measured GPU heap. Same 20-segment/240-triangle geometry on all tiers; no added mobile-specific branch, compression or texture budget needed for this small shared procedural prop. The candidate increases sampled scene triangles (32.4% at desktop and 32.0% at touch Cam 2); no draw-call increase, no hardware FPS or frame-time claim, and no dense continuous benchmark completed. Need actual mobile/frame pacing before release.

## Reproducible evidence
[Desktop before](baseline-desktop-wheel.jpg) / [after](candidate-desktop-wheel.jpg) — identical close-study camera and car positions, actual source scene (fixture camera replaces the security camera just for this picture).
[Touch before](baseline-touch-wheel.jpg) / [after](candidate-touch-wheel.jpg).
[Actual Cam 2 desktop before](baseline-desktop-security.jpg) / [after](candidate-desktop-security.jpg); [actual Cam 2 touch before](baseline-touch-security.jpg) / [after](candidate-touch-security.jpg).
[CPU output](cpu-tests.log), [browser rows](browser-results.jsonl), [source manifest](fixture-manifest.json), [paired verification](pair-check.log).

Four scoped CPU groups pass: traffic parity through 1,000 steps and both lane headings; 7,196 actual movement probes (10 wraps separately); welded metric geometry, normals and support; media preference and camera invariance. Four actual source-page sessions (two revisions × 960×540 desktop and 390×700 emulated touch), each using keyboard W or touch movement (1.02m), board open/close (eight ride options, 13 street jobs, eight world jobs), fixture positioning to the camera bank followed by real E/USE, NEXT CAMERA, reduced-motion toggle, close/back inside. Real WebGL renders via Chromium 158.0.8127.0 SwiftShader; same seed, time, camera and car poses. The source page render calls were held only for intermediate input steps and the actual camera/close frames rendered with the real renderer; low primitive human fallback with `kit=off`; local source fixture (not continuous full built game or hardware). No page/shader errors or missing source JS/CSS/HTML on final four runs. The first baseline run found an obsolete test assumption (5 rides vs current 8); the second uncovered an omitted fixture CSS, both corrected in the test harness. Existing media/campaign/accounts/API requests blocked, no protected music played. Audio playback, whole crew mode, complete missions, high human assets, full build/root/CI, other game aliases and hardware remain untested. Not release-ready.

Reproduction from checked-out branch with parent commit, Three 0.170.0 and local Python Playwright + Chromium:

```sh
node docs/realism-evidence/2026-12-25-prospect-traffic-wheels/prepare-fixture.mjs /tmp/prospect-wheel-pair
PROSPECT_BASELINE=/tmp/prospect-wheel-pair/baseline/axiom0-casino/floor PROSPECT_CANDIDATE=/tmp/prospect-wheel-pair/candidate/axiom0-casino/floor node --test tests/prospect-traffic-wheels.test.mjs
FIXTURE_ROOT=/tmp/prospect-wheel-pair EVIDENCE_DIR=/tmp/prospect-wheel-pair/result CHROMIUM_PATH=/path/to/chromium python docs/realism-evidence/2026-12-25-prospect-traffic-wheels/capture.py
```

28 source blobs pinned at exact main; Three SHA-256 `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb`. Only source diff is `axiom0-casino/floor/prospect-outside.js`; scope ledger and reproduction artifacts separate.

## Aerospace code candidate evaluation (source-only; no import)
NASA/ESA [Web WorldWind v0.11.0](https://github.com/NASAWorldWind/WebWorldWind/releases/tag/v0.11.0), released 2022-06-24, exact commit [69fa12c44afac9e2ff0e90d75821a32fe5b48219](https://github.com/NASAWorldWind/WebWorldWind/commit/69fa12c44afac9e2ff0e90d75821a32fe5b48219). Source [README](https://github.com/NASAWorldWind/WebWorldWind/blob/69fa12c44afac9e2ff0e90d75821a32fe5b48219/README.md) explicitly states Apache-2.0 and four bundled third-party libraries: ES6-Promise (MIT), libtess.js (SGI Free Software License B), Proj4 (MIT), JSZip (MIT). [Package manifest](https://github.com/NASAWorldWind/WebWorldWind/blob/69fa12c44afac9e2ff0e90d75821a32fe5b48219/package.json) confirms version and SPDX Apache-2.0; exact blob `8be0900e82ba3c50be35f58ed20835321b9eed07`. The tree contains the Apache license PDF (blob `50747cf232d2fd3d9f1e2bea8299f2dd360868eb`) and third-party notices PDF (blob `e9e4a1fdb08f4540f769417cb0931989bc570840`); their contents not reviewed here. Commercial redistribution potentially allowed under Apache-2.0 subject to notices, license retention, modification identification and applicable third-party terms; no endorsement/trademark permission. [WorldWindow.js](https://github.com/NASAWorldWind/WebWorldWind/blob/69fa12c44afac9e2ff0e90d75821a32fe5b48219/src/WorldWindow.js) uses AMD, own globe, terrain, camera and GPU cache. README documents automatically retrieved remote terrain/imagery and Node 12.18-era build; current Blueback Three 0.170 engine uses ES modules, game-local renderers, glTF/KTX2 and strict CSP. Remote imagery/service terms not covered by source license. Last tagged release age and old Grunt/Karma dependency ranges merit a security and maintenance review; lockfile, exact bundled versions/notices, asset-service licensing, runtime/build and performance not verified. Consider a separate civilian globe/terrain adapter only after GIS coordination, dependency/license audit and browser/isolation tests; do not import an alternate renderer into Prospect. No source code, SpaceX/NASA models or datasets acquired/cleared/reused on this pass. Main's #199 optional KC3D aerospace NPC code is preexisting, not our integration. Existing aerospace SDK work unchanged.

[Coverage ledger](coverage.md). Next SHE DEVIL contact/environment; avoid existing weather/lighting. No main merge, deploy, account or payout changes.

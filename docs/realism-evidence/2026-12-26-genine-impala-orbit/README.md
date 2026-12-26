# GENINE — grounded hero vehicle and world-space finish, 2026-12-26 CST

**Release HOLD.** Main inspected at `347f046077d14e65df83f21a072b5ca7b4a72b42`. Work is a child of the already isolated Genine curb/ORM candidate `041fd23c0bc84f3313f6531ea5aa90715d20c763`, not the older main version of its render/road files. Separate half-kneel cast candidate untouched. Gallery, source routes, active PRs and prior coverage reviewed; no Genine-specific open PR surfaced in the inspected set. The high-impact reproducible parked showroom defect superseded River Run for this pass; River Run remains next. AXIOM opt-in materials/loader/quality API reviewed, but this independent Three r170 renderer does not import AXIOM; no migration or shared infrastructure edits.

## Verified defect and intervention

The paused car-inspection control previously set the orbit angle while the renderer still selected the driving camera. In addition, its original procedural skyline reflection and key direction were evaluated in view space, effectively attached to the camera. Tire torus radius is 0.287 + 0.066 m but pivot height and spin denominator were 0.356 m; asphalt datum is +0.010 m. Reuse the authored radius and road datum, distinguish the existing inspection state from pause, transform view-space normal/reflection to world axes, and show an original neutral 40 x 40 m matte inspection floor (road furniture hidden only during inspection). No new external vehicle model, material or audio, changes to mission logic, map, UI controls, saved progress or shared engine. Braking and the existing camera/road controls remain.

| Measurement | Exact parent | Candidate |
|---|---:|---:|
| Four tire lowest vertices above stage | 3.000015 mm | 0.000015 mm |
| Four tire lowest vertices relative to road top | -6.999985 mm | 0.000015 mm |
| Spin-derived distance for 100 m authored centerline | 99.157299 m | 99.999996 m |
| GPU paint sphere, 90-degree camera roll, aligned RGB sample MAE (0–255) | 16.822193 | 0.035111 |
| Car meshes / triangle count (actual Three geometry) | 35 / 49,592 | 35 / 49,592 |
| Desktop -90/+90 inspection screenshot RGB MAE | 0.2525 | 7.9805 |
| Emulated touch -90/+90 inspection screenshot RGB MAE | 0.2803 | 3.5739 |
| Scoped original Node test groups | 23/23 | 23/23 |
| Added exact-geometry groups | 0/2 (expected regression reproduction) | 2/2 |

Shader metric: software WebGL actual authored paint, sphere against dark background; same camera eye, rotated image pixels aligned, central 46,140 RGB channels. Max channel residual 189 → 24; rasterization sampling contributes residual. This isolates reflection coordinate behavior rather than claiming measured real paint reflectance. The screenshot difference is a coarse page-region signal including the small slider overlay, not a fidelity score. Tire road figure derives from the actual bounding box and authored renderer placement (not tire physics). Tests use nominal centerline distance; independent wheel lateral path, contact patch compression, camber and suspension are not modeled.

## Matched frame / playable evidence

Captured actual local source page with deterministic rAF and identical route, input and checkpoint; same driving camera and same inspection slider settings in paired images. JPEG copies are encodings of the original PNG captures; logs measure the original lossless image. Not concept art.

| Desktop 960x640 | Parent | Candidate |
|---|---|---|
| Driving, matched frame | [image](before-desktop-drive.jpg) | [image](after-desktop-drive.jpg) |
| Inspection -90 degrees | [image](before-desktop-left.jpg) | [image](after-desktop-left.jpg) |
| Inspection +90 degrees | [image](before-desktop-right.jpg) | [image](after-desktop-right.jpg) |

| Emulated touch 390x844 | Parent | Candidate |
|---|---|---|
| Driving, matched frame | [image](before-touch-drive.jpg) | [image](after-touch-drive.jpg) |
| Inspection -90 degrees | [image](before-touch-left.jpg) | [image](after-touch-left.jpg) |
| Inspection +90 degrees | [image](before-touch-right.jpg) | [image](after-touch-right.jpg) |

Four real-page Chromium 158 software SwiftShader sessions: warning, click/tap to enter, stage step, skip into actual drive, steer right, pause, inspect angles -90/+90/180, exit inspection, resume drive, pause and open/close archive; saved chapter 1 and sound off persisted. Road PBR status 3/3, zero page errors or failed HTTP responses except optional favicon excluded. Device is emulated, not physical hardware. Slider input events driven programmatically with actual game handlers; buttons used real mouse/touch. Full route completion, audible sound, canvas fallback, physical devices, dense scene and hardware frame pacing, full build and remote CI not run. Node direction test requiring media inventory and full integration test not run against partial checkout. Neither screenshots nor software clock are hardware FPS evidence. No new audio was auditioned.

Reproduction: checkout exact parent and candidate into sibling `before` and `after` directories (or equivalent fixture with their Genine and required local shared assets). Install repo dependencies including Three 0.170.0. Copy candidate's new test to parent to reproduce two failing assertions, run in each checkout:
```sh
node --test tests/genine/{core,nightmare,road-materials,road-surface}.test.mjs
node --test --test-name-pattern='each road|pause preserves|slow frame' tests/genine/direction.test.mjs
node --test tests/genine/impala-contact.test.mjs
```
Both actual test trees were fetched by content hash from the exact parent as appropriate; standalone local HTTP fixture served the existing shared road/ORM textures, Three r170 and relevant scene/map modules. For paired browser and shader evidence, run [run_browser.py](run_browser.py) and [shader_fixture.py](shader_fixture.py) from the directory containing both checkouts, with Python Playwright and Pillow and a Chromium executable (set CHROMIUM_BIN if outside Playwright's default). Scripts capture PNG and JSON into evidence/. Review [browser metrics](browser.json), [shader metrics](shader.json), [baseline failure](baseline-contact.log) and [candidate passes](candidate-contact.log). Existing Node logs are also included.

## Provenance, budgets and limitations

Existing Blueback original authored geometry and procedural textures only; no external asset imported or acquired, no cost, no claim of manufacturer verification or endorsement. The model remains an approximate fictional-world vehicle representation. No new textures; panoramic 512×256, nameplate 384×176, glow 128×128 remain as authored. Paint metalness/roughness 0.42/0.155, chrome 0.89/0.16, rubber 0/0.91 unchanged. Neutral floor albedo 0x343943, roughness 0.87, metalness 0; one additional 2-triangle mesh and material only visible in inspection; no new textures, no new road draws. Existing desktop full packed ORM and mobile roughness-only road quality tiers retained, no new LODs or compression. Reference for physically based material terminology: https://www.khronos.org/gltf/pbr/ (reference only; no code/assets taken). The custom single-sample synthetic sky is not scene ray tracing, true HDR or calibrated PBR; real cast shadows/contact patches, detailed interior and measured suspension remain next vehicle priorities. No accurate geographic footprint or vehicle specification asserted.

## Aerospace intake — candidate only

Satellite.js 7.2.0, exact commit `02cd3def8cd7a29ad2342c6382bea7d2098a893c`: [license](https://github.com/shashwatak/satellite-js/blob/02cd3def8cd7a29ad2342c6382bea7d2098a893c/LICENSE.md), [package](https://github.com/shashwatak/satellite-js/blob/02cd3def8cd7a29ad2342c6382bea7d2098a893c/package.json), [release](https://github.com/shashwatak/satellite-js/releases/tag/7.2.0). SPDX MIT; source header copyright 2013 Shashwat Kandadai, UCSC Jack Baskin School of Engineering. License permits commercial reuse and redistribution with original notice/permission; does not authorize third-party orbital data, marks or endorsement. ESM with no declared runtime dependencies; optional C++/Emscripten single-thread and pthread WASM builds and TypeScript build tooling. Release published 2026-11-11; appropriate candidate for civilian catalog orbit education and coordinate transforms, distinct from Blueback's existing aerospace kernel. Audit source-level third-party notices, npm tarball integrity/checksum, dependency/security and WASM/CSP/thread behavior, numerical reference vectors, browser bundle size and runtime before acceptance. No module imported, pinned dependency installed in repository, model/data acquired, or licensing claim for upstream assets. Earlier NASA Trick/Apollo candidate gates remain. No spending or production release.

## THE DON and rotation

Isolated `the-don-production` rechecked at `3c733e5f91278e55f8f64594b7575380b902d237`: prior approved-original catalog 29/230, two check-ins and 96 scoped groups; remaining 201 cues. No new approved cue-to-file reconciliation or actual playback/timing claimed here. No competing DON work. See [full coverage ledger](coverage.md); next River Run, Ozark Deep, Sunken Town, with other worker conflict checks, then outstanding queue. No main merge, force push or deploy.

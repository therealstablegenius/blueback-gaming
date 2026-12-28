# THE DON — original dress-shoe contour and grounded gait (reserve only)

December 27, 2026 CST. Pinned isolated parent `8a289bc50c9d0010428947852c1a44321039e3ca`; main inspected at `e64de03c770af9288aac719612e1beda03ee49f2`. Howard's freeze applies. No main push, merge, deployment or production changes.

## Verified defect and bounded correction

The fictional Don's two ellipsoid boots had broad, circular silhouettes, a single geometric contact pole and no flat sole: both actual triangulated soles measured zero planar area. Replace only his footwear with original continuous, indexed, tapered heel/toe meshes. Eight rings, 32 samples per ring, welded caps, vertex-colored sole/leather-like finish; reuse PBR shading (metalness 0, roughness .66). Root extends beneath the existing trouser cuff; ankle, bones, outfit, body scale, other actors and world coordinates preserved. Same two shoe meshes and no new texture, draw group, shader, network request or dependency in every quality tier. Geometry is original stylized art, not a scan, true-scale body or real-person measurement. All dimensions are local arena units, not calibrated metres. General footwear reference: Smithsonian NMAAHC, [Off-white oxford shoes worn by Cab Calloway](https://nmaahc.si.edu/object/nmaahc_2013.237.1ab), collection record 2013.237.1ab (museum search index consulted Dec 27; dimensions and separate leather sole/heel documented, media identified public-domain in indexed record; direct collection page unavailable during verification). No reference photograph, design, source model, text, logo or material file imported. Color and proportions are independently authored for the existing stylized Don; a fully realistic welt, stitching, separate stacked heel, laces and leather grain are still missing.

Use the 12-point convex hull of each shoe's actual vertex YZ projection as the rigid sole support during gait and recovery. A Don-only .10-radian max swing-side dorsiflexion adjustment preserves foot lift lost when the round ellipsoid is replaced by a flatter sole. Actual root motion, playable speed, camera, narration, saves, NPC logic, other actors and simulation unchanged. This is animation support geometry, not a physics contact/friction solver.

| Actual mesh / sampled pose checks | Parent | Candidate |
|---|---:|---:|
| Length per shoe (local units) | .462 | .369 (-20.13%) |
| Maximum width | .284 | .206454 (-27.30%) |
| Planar minimum-height triangle area per shoe | 0 | .057515 |
| Indexed nonpaired edges per shoe (includes original UV seams) | 84 | 0 |
| Vertices/triangles, pair | 442 / 704 | 516 / 1,024 |
| Mesh count, pair | 2 | 2 |
| Hull versus actual projected vertices, 481 angles | n/a | max abs error 0 |
| Grounded walking highest lower boot (actual world Y, three dt) | .008825 | .008000 |
| Max alternating foot separation, sampled at 1/60 s | .013734 | .024172 |
| Actual minimum floor clearance, 1,171 frames across 3 dt | .008000 | .008000 |
| Visible fixed scene calls (desktop / touch) | 18 / 20 | 18 / 20 |
| Visible fixed scene triangles (desktop / touch) | 4,810 / 4,834 | 5,130 / 5,154 |

Planar sole area describes local geometry, not actual contact pressure; the inherited visual clearance still keeps soles slightly above the analytic floor. No new mesh or draw-call count, but 320 more triangles for the pair. The first candidate reduced foot separation below the inherited gait threshold; fixed with small swing toe lift and reran all tests. Actual maximum nonrecovery body Y step at dt=.08 grew from .06178 to .06916 (within existing .12 gate); existing coarse dt recovery step up to .35742 remains unchanged and needs separate animation continuity work. No claims of measured FPS, exact fabrication or photorealism.

## Reproducible evidence

- 100 pinned pre-edit source, test, manifest and shared-module files fetched and byte-checked against Git blob SHA. Three 0.170.0 from exact cached npm tarball, no new package. Baseline 116/116 inherited Node tests; two of three new targeted groups fail on the unchanged parent (no flat sole or support hull), existing pose check passes. Candidate **119/119**, no skips. Across 1,171 actual sampled poses at dt=1/60, .04, .08, walk/start/stop/recovery/restore preserves game root, nonnegative support and alternating swing. All old animation and geometry groups passed. JavaScript syntax and Python harness syntax passed.
- 29/29 existing local recorded narration files independently decoded and waveform/timing verified by FFmpeg; 29/230 cues installed, 201 missing. Original recording source PR #105 still at previously reconciled SHA b29972b48883e69d31aa88e2a543b91ae6cc2338; main manifest empty. No new approved clips identified; no recording, score, historical quote, dialogue timing, campaign or likeness change.
- **4/4 paired actual loopback browser play cases**, Chromium 158.0.8127.0 SwiftShader: desktop keyboard 1366×768 alongside Don; emulated touch 390×844 playing as Don, before/after. Original opening plays with positive Web Audio measured signal; episode 1 launch, manual interact, actual movement >.75 units, pause/inspect/resume with unchanged player/companion/score/progress while paused, zero page errors. External requests blocked. Browser executable initially lacked adjacent graphics libs, corrected by using the cached Chromium bundle with SwiftShader libraries. Four fixed-camera before/after pairs use identical explicit camera, target, pose, renderer, lighting. Initial mobile framing clipped shoes; widened final matched mobile view. The parent front view touches the left edge, side and desktop pairs show the full footwear. Play screenshots are separate live gameplay events, not exact pose comparisons.
- Reproduce `node --test the-don-tests/*.test.mjs`, `python the-don-tests/verify_reconciled_audio.py`, and `python the-don-tests/dress_shoe_browser.py --before /path/to/baseline/public --after /path/to/candidate/public --output /tmp/evidence --chromium /path/to/chromium` with Playwright and Three r170 built or copied into the scoped static target (shared game-input.js copied from its exact source). `browser.jsonl`, both Node logs, target baseline failure, source manifest and 12 JPEGs are in this folder. No real-device audio listening, full nine-episode playthrough, full repository build/CI, dense-scene/frame-pacing or physical GPU benchmark executed. No release-ready claim.

## Scope and gate
One runtime file, two new scoped test files and this evidence/coverage directory only. Main gallery, current 60 unique universe IDs, routes, relevant PRs, 24 main and six isolated workflow sources inspected. Direct isolated ref fast-forward only after expected-head check; branch does not match production push triggers. No unrelated work integrated or deployment authorized. Portfolio coverage and next priorities in [coverage.md](coverage.md).

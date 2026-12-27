# THE DON — original auricle contact and cartilage (2026-12-27 CST)

**Reserve only.** Dedicated parent `aecbccbda24260a2f3296b598fa829b47f1b0773`; no merge, production upload, deployment or live changes. Main inspected independently at `4a203f218e3bb26363b57901980b734403e69b11`, refreshed to `e521f503136b91015325190365127b22e1858901`; no changes between these snapshots to workflow definitions, DON files, universe source, public gallery or asset router. Main DON narration still manifest-only. No new approved compatible audio arrived. Isolated 29 original recorded assets and nine-episode caption/speech sync remain byte-for-byte unchanged; 201 of 230 cues still await recordings. No new voice/music or dialogue.

## Scope and provenance

The prior Don ear is two intersecting scaled spheres per side, one dark insert; at close inspection they look like a solid oval with an attached smaller oval. Replace only those four meshes with two mirror-wound, closed indexed skin surfaces, each with a recessed bowl, raised rim, inner ridge, anterior relief and soft lower contour. The surface turns outward toward the existing inspection view and shares a single existing roughness .73 / metalness 0 PBR skin material. The medial portion embeds in the existing sculpt and the outer ridge projects past it throughout all five expression poses. No new texture, geometry dependency, network asset, recognizable likeness, bones or animation state. All dimensions are in existing head-local units, not a physically calibrated meter scale; authored proportions rather than measured anatomy. This is incremental stylized anatomy, not photorealistic skin or all character anatomy.

General anatomical landmark reference: Sutton & Geiger, *External Ear Anatomy*, StatPearls, NCBI Bookshelf, updated 18 August 2026, [text reference](https://www.ncbi.nlm.nih.gov/books/NBK470359/). Used general descriptions of the external ear's contours only; no image, copyrighted artwork, scan, code or copied text imported or redistributed. All geometry authored within this repository. Existing Three r170 and compatible shared input module reused; the AXIOM README, built asset config and manifest were inspected, but this scene is not currently an AXIOM-importing game. No new asset library dependency; #322 and #292 remain independently held.

## Measurements and tests

| Scoped geometry | Baseline | Candidate |
|---|---:|---:|
| Ear mesh count | 4 | 2 |
| Ear vertices | 884 | 644 |
| Ear triangles | 1,408 | 1,280 |
| Whole Don mesh count | 51 | 49 |
| Closed indexed ear surfaces | 0 continuous pinnae | 2 |

Candidate per ear: 322 vertices, 640 triangles, 960 manifold edges with opposite edge winding, positive signed volume .00100569 head-local units cubed, minimum triangle area .00001251. Outer ear span .186 head-local vertical units (same previous height); local maximum lateral x .33422 compared with .330 from prior outer ellipsoid. Helix above bowl .037 local units; inner ridge above trough .015. Ray contact test verifies medial rim embedded and lateral ridge >.035 beyond the surface for both ears in all five neutral/context poses; partner and civilian shells stay unchanged. Existing character movement, mood, garment, gait, save, recovery, narration and roles are covered in scoped tests. The previous exact Don mesh budget assertion was updated from 51 to 49 to account for the two fewer meshes; partner budget and all garment assertions retained.

Native Node 24.24.0: 103/103 prior tests passed on exact baseline; both new tests fail on unchanged parent (4 vs 2 meshes); 105/105 candidate tests passed. See raw logs. Existing Three version 0.170.0 from cached pinned npm tar; SHA512 `1502be2c4a587347c10fe27c83aa12132c8dce3a7e43b2acd42e7af1659aa0c44b5be4e434d5a67a759e1a0263575d3919dfa9ff6aa5d5972362f3623d9061b9`. No package installed into the repo; build-produced shared module recreated only in the local fixture. No new dependency added.

## Executed desktop/touch browser verification

Loopback Chromium 158.0.8127.0 (software WebGL/SwiftShader), with Three r170 and the exact isolated branch shared game-input.js blob `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`. External requests blocked. Both parent and candidate were played with real keyboard input on 1366×768 desktop (ally role), actual emulated touch at 390×844 (Don role), and pause/character inspection/resume. Both roles visible and correct; movement progressed; score, actor positions and progress were unchanged by inspection; zero uncaught page errors in all four cases. No full campaign playthrough or physical device test. The first exploratory browser paired pass used fallback input on some cases; final evidence reran both copies with the shared input resource served successfully.

The frozen neutral rig is imported from the actual branch JS, same renderer, lights, pose and exact camera in each profile. This is a mesh/render comparison, not a frame timing benchmark.

| Paired camera | Draws before → after | Visible triangles before → after |
|---|---:|---:|
| Desktop three-quarter | 42 → 40 | 16,480 → 16,352 |
| Touch tight three-quarter | 42 → 40 | 16,320 → 16,192 |
| Touch wider three-quarter detail | 46 → 44 | 17,312 → 17,184 |

See `before-browser.jsonl`, `after-browser.jsonl`, the desktop rig pair and actual playable inspection photos. The first tightly framed mobile rig image crops the outer edge; the additional `before-touch-detail.jpg` / `after-touch-detail.jpg` pair uses a wider identical camera, verifies both ear meshes and no errors, and keeps the head in frame. Actual mobile game inspection screenshots also keep the head in view. The extra paired frozen-rig check ran with `THE_DON_RIG_ONLY=1`; the playable cases were separately completed. The remaining ear/head overlap has a visible medial join at extreme close-up: these are closed but separate surfaces, not a welded fully anatomical head. Existing face, eyes, hair and garment surface still read as stylized, not photorealistic.

## Release gates and remaining work

All six isolated workflow definitions and 23 main workflow definitions were inspected (trigger inventory attached). Cloudflare is main-only, Azure main/azure-* only; main's Don test gate targets the-don-release, and voice worker push targets voices. No workflow triggered by an isolated push to the-don-production should publish. Other scheduled main mutators are independently tracked (e.g. #327); not altered or invoked here. No fresh workflow runs were returned for refreshed main at time of read. Existing main and isolated branches are not an integrated release candidate. Full build/CI, physical phone/controllers, full nine playable chapters, actual speaker playback and hardware FPS/frame timing not executed; no release allowed. Scope is just the original Don's ear geometry, not a shared 3D engine implementation, new assets or environment rewrite. Continue the rotating portfolio and the independent aerospace work per coverage ledger.

Reproduction: use pinned Three 0.170.0 in build-produced `public/casino-floor/three.module.js`, copy the matching shared input from `axiom0-casino/floor/game-input.js` into that build output, serve the branch public folder on loopback, run `node --test the-don-tests/*.test.mjs` and `THE_DON_BASE_URL=http://127.0.0.1:8784 THE_DON_VARIANT=after THE_DON_SCREENSHOT_DIR=/tmp/don-ear-evidence CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/auricle_browser.py`; repeat on parent and compare. No production requests are needed.

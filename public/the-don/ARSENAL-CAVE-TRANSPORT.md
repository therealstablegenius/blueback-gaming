# THE DON — Original cave transport art checkpoint (2026-12-26)

Feature parent: `b55d2f6ee2d4414091703b46ef42f7e13d9e3232` on `the-don-arsenal`.

## Creative and technical scope

The two existing cave course transport models now have distinct original, stylized PBR silhouettes rather than the same rectangular platform with an added shield:

- **Dustline Tactical Kart:** open cabin, amber chamfered nose, visible seat, connected side rails, integrated fictional signal lantern, and four exposed rotating wheels.
- **Shieldrunner Tactical Kart:** tall sculpted protected cabin, dark windshield, contrasting teal side guards, rear relief panel, roof signal lantern, and four rotating wheels.

The decorative lanterns replace the generic prop silhouette in the operation/inspection variants; the existing abstract auxiliary action, inputs, vehicle IDs, physics, checkpoints, cool-down, inventories and chapter/role contexts are unchanged. All geometry is original fictional scene art, not a real vehicle or weapon design. There are no imported assets, textures, new dependencies, new control paths, or additional graphics contexts. Both qualities share the existing three.js r170 vehicle factory and distance-driven animation clock. The legacy Garden standard models are unchanged.

## Model budget

Parent and candidate counts from the shared native model budget, verified by actual WebGL preview and chase telemetry. Counts are model geometry only, not device FPS, thermal or memory estimates.

| Vehicle | Parent detailed triangles / draws | New detailed | Parent reduced | New reduced |
|---|---:|---:|---:|---:|
| Dustline | 784 / 20 | 628 / 25 | 204 / 13 | 236 / 15 |
| Shieldrunner | 796 / 21 | 632 / 25 | 216 / 14 | 240 / 15 |
| **Two separate models** | **1,580 / 41** | **1,260 / 50** | **420 / 27** | **476 / 30** |

Detailed triangles decline **20.25%**; reduced triangles increase **13.33%** to keep the cabins, guard profiles and readable wheel inlays intact at small size. The reduced total is **62.22% below** the new detailed total. The extra nine detailed and three reduced draws across the two models are deliberate visual identity tradeoffs. Both reduced models remain below 350 triangles / 18 draws. This is stylized prototype art, not photorealistic or AAA certification.

Catalog remains **58 original inspectable entries in 12 domains**: 32 playable vehicle operations, 14 selectable utilities, two standard-issue items, ten inspection-only concepts. No roster or gameplay identifiers changed.

## Executed verification

- Reused the immediately prior scoped fixture only after hashing its files against the current feature head's Git tree (135 matching files, including all available executable source/test files and pinned shared Three.js/input build assets; four absent files were Markdown documentation). The shared Three.js r170 source and shared input match repository blobs `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`. No dependency copied into the commit.
- Native Node 24.24.0: parent **159/159**, candidate **161/161** scoped native test groups. The new art regression fails against the parent (old geometry budget), then passes after the change. The second regression checks all **36** cave vehicle/chapter/role combinations for the original five checkpoints, steering, auxiliary use/cooldown, and pause.
- Model tests verify named original PBR parts in both LODs, distinct open and protected silhouettes, rails meeting the chassis, outboard marks meeting the wheel faces, shared locker/operation geometry and synchronous wheel rotations. The native camera-fit regression checked **928** model/quality/turn combinations without clipping (min normalized fill 0.60395, max extent 0.84). Native geometry digest comparison: all **32** standard Garden models and **60** unaffected detailed/reduced vehicle model hierarchies, transforms, material values and mesh attribute/index bytes match the parent. Syntax and browser Python compilation pass.
- Chromium 158.0.8127.0 / Playwright / SwiftShader WebGL2: **4/4** vehicle handoffs (desktop Don chapters 1–2, touch-emulated ally chapters 8–9) with both preview tiers nonblank, matching native budgets and live chase model geometry, one operation canvas after preview disposal, auxiliary recharge, pause freeze and hangar cleanup. Four angle screenshots inspected; stylized visual quality remains a prototype. No uncaught page errors.
- Existing real WebGL running-gear regression: 4 models × 2 tiers × 2 viewports = **16** animation readback cases, 8 operation launches, all passed. Moving wheel/rotary geometry changes pixels; repeated pose and reset are exactly stable. Both cave transports, Tideglide and Deepwatch retain visible player and companion models, pause, and cleanup.

- Existing full catalog WebGL sweep: **232** nonblank pixel-readback cases (58 models × 2 qualities × 2 viewports), desktop/touch matching geometry, same inspection canvas, disposal and zero page errors. Separate-preview totals: **54,360 detailed / 11,740 reduced triangles** (78.40% reduced); maxima 2,604 / 344 triangles and 31 / 17 draws; minimum 4,081 nonbackground pixels.
- Existing controller browser regression: desktop Don and touch-emulated ally using a synthetic standard gamepad; menu, role, chapter, quality, motion/power, camera, lights, auxiliary rescue, pause, paused inspection, resume neutral gate, disconnect/re-arm, hangar disposal all passed with no page errors. The final browser batch ran against one newly started local HTTP server; a preceding attempted rerun had found the earlier server stopped and was discarded. No physical controller or device certification.

Reproduction: `node --test --test-concurrency=1 the-don-tests/*.test.mjs`; serve the scoped public files and built shared input/Three.js paths, then `CHROMIUM_EXECUTABLE=<browser> THE_DON_BASE_URL=<local-index> python the-don-tests/mobility_cave_kart_art_browser.py`.

## Coordination and release boundary

Main inspected at `b15a4ca9d784cc772e479f6e5b146bfc7702b6ef` (existing Blueback hyper engine, shared input, original aviation/fleet and ground vehicle contracts, hangar flight and original maritime visuals). The existing original arcade operation renderer, camera, inventory and control paths remain the appropriate reuse; no unrelated code transplant. Production at `3c733e5f91278e55f8f64594b7575380b902d237`; feature parent is 75 commits ahead / 33 behind production. Campaign, atlas and regional-map blobs agree between production and feature. Production character, game core and narration branches differ and need release reconciliation: no edits to character/facial/dialogue, narration, campaign/map, other games, casino/ledger, payments or accounts. No merge or deployment.

Not certified: physical mobile/controller devices, actual hardware FPS/thermal and memory profiling, complete nine-episode interactive playthrough, whole-repository build or independent realism/narration reconciliation. Next: original Tideglide and Deepwatch operation/inspection art refinement; continue the authorized integration gate rather than replacing story/character work.

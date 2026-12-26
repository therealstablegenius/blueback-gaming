# THE DON — Ground relief fleet art checkpoint (2026-12-26)

Feature parent: `6e4b226723bbe553bacefd6485e7cedeea7af79b` on `the-don-arsenal`.
This is original, stylized PBR game art—not a real vehicle design or training system.

## Creative scope

The actual operation renderer and the loadout/hangar inspection renderer already share the same vehicle LOD factory. Refine that source rather than importing a second fleet or adding another graphics context:

- **Cairn 6 Armored Transport:** sculpted escort chassis, crowned relief module and distinct blue rear band; six animated wheels.
- **Bastion Relief Carrier:** chamfered cab, low deck with contrasting paired cargo bays and visible running gear.
- **Apricot Mobile Clinic:** taller chamfered cabin, teal aid stripes and an original aid-door inlay rather than a real-world medical mark.
- **Stoneback Engineering Rover:** sculpted rear cab, amber tool pod and existing animated fictional inspection arm.
- **Mosaic Survey Crawler:** compact faceted deck, painted stripe and existing animated optical head.

All five use the original shared Three.js r170 PBR materials, LOD transition, animation clock, loadout, vehicle operation, partner and pause/cooldown systems. A low-tier wheel's color inlay is baked into its vertices once at model creation, not an extra draw, texture or per-frame allocation. Carrier/engineering skirts reveal the outside of the rotating wheel. Standard Garden models are unchanged; no new assets, imports, mechanics, world/campaign changes or real operational information.

## Geometry budget

Measured with the shared Three.js model-counter and actual WebGL preview. Values are model triangles / rendered draws, not FPS, real-world dimensions or GPU timings.

| Craft | Parent detailed | New detailed | Parent reduced | New reduced |
|---|---:|---:|---:|---:|
| Cairn | 1,176 / 30 | 1,200 / 31 | 240 / 14 | 264 / 15 |
| Bastion | 856 / 26 | 892 / 28 | 216 / 14 | 252 / 16 |
| Apricot | 820 / 23 | 864 / 25 | 204 / 13 | 248 / 15 |
| Stoneback | 832 / 24 | 860 / 25 | 216 / 14 | 244 / 15 |
| Mosaic | 1,264 / 26 | 1,288 / 27 | 228 / 12 | 252 / 13 |
| **Five models (separate previews)** | **4,948 / 129** | **5,104 / 136** | **1,104 / 67** | **1,260 / 74** |

Geometry grows by 156 triangles across the five individual previews at either tier. All five reduced models remain under 350 triangles and 18 draws; the sum of reduced triangles is 75.31% below detailed. The additions are deliberate; they improve the silhouette, material identity and running-gear readability rather than claiming reduced cost compared with the parent.

Inventory remains **58 entries across 12 domains**: 32 playable vehicles, 14 playable utilities, two standard-issue items and 10 inspection-only concepts. All 58 remain inspectable. Nine episodes and both roles retained.

## Verified on the exact feature-parent source and candidate

- Source: 86 unchanged scoped source/test files matched the connector's Git blob IDs; the modified renderer's original blob matched too. Shared Three.js and shared input build inputs matched repository source hashes. Comparison across all 32 standard model hierarchies, geometry attributes/indices, transforms and PBR parameters produced identical digests.
- Before: **155/155** scoped native test groups passed. After: **157/157** passed (Node 24.24.0). The new geometry regression failed against the parent at the missing named chassis, then passed against the candidate; 90 ground craft/episode/role starts preserve support timing, movement and cooldown. Existing catalog projection regression checked 928 model/turn/tier combinations without clipping.
- Actual Chromium 158.0.8127.0 / Playwright / SwiftShader WebGL2: ten ground operation handoffs (all five vehicles in desktop Don detailed and touch-emulated ally reduced). Both quality previews yielded nonblank pixel readback and matching geometry counts. Starting from preview removed the inspection canvas before creating the operation canvas; chase telemetry matched the inspected model tier; auxiliary cooldown, paused state and hangar disposal passed. No page errors. Visually inspected side-angle screenshots of the updated ground vehicles.
- Existing full catalog browser sweep passed 58 assets × 2 quality tiers × 2 viewports (**232 actual WebGL pixel/readback cases**) with identical desktop/touch geometry, one inspection canvas, and cleanup. Catalog maxima: 2,616 / 344 triangles and 31 / 17 draws; total separate-preview geometry 61,272 / 12,236 (80.03% reduced), minimum 4,081 nonbackground pixels. No page errors.
- Existing real-browser controller regression passed desktop Don and touch-emulated ally using a synthetic standard gamepad: role/chapter/quality selection, motion, camera, lights, rescue, pause, held-input neutral handshake, disconnect/rearm and hangar disposal. Existing graphics regression passed actual WebGL context loss/restoration on desktop ally and touch-emulated Don with the same canvas, preserved paused state, one static redraw after recovery or resize, idle zero-draw state and explicit resume. No hardware/controller certification.
- Exact browser regression: `CHROMIUM_EXECUTABLE=<browser> THE_DON_BASE_URL=<local-index> python the-don-tests/mobility_ground_relief_art_browser.py`; native: `node --test --test-concurrency=1 the-don-tests/*.test.mjs`.

## Coordination and limits

Production remains separate from feature work: feature parent 73 commits ahead / 33 behind `the-don-production` at `3c733e5f91278e55f8f64594b7575380b902d237`. Main inspected at `2f2b684628d2eb5f9a90d3cdaea19cac44d05d55`, later observed `6f474aba3883f34c73a1c37ed0ec09c564d88a08`. Campaign and regional map hashes match the shared foundation. The existing Blueback hyper engine, aviation, shared input and marine sources were reviewed for fit: retain the scoped arcade renderer/physics and reuse its authorized assets rather than transplant unrelated game or real-world mechanics. Do not modify character/facial/dialogue, narration, campaign/map, unrelated games, casino/ledger, payments or accounts. No merge or deployment.

Not certified: real hardware phones/controllers, hardware FPS/thermal profiling, complete nine-episode browser playthrough, whole-repository build or independent realism-branch reconciliation. These remain release-gate tasks.

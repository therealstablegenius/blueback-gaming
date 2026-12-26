# THE DON — Original fixed-wing fleet art (2026-12-26)

Feature parent: `873727b1007266c40bc13d2a329a3f654a44094f` on `the-don-arsenal`.

## Creative scope

Five existing fixed-wing craft now have separate stylized, original PBR silhouettes rather than variations of one generic hull and wing. The canonical Three.js r170 operation/locker model factory is still shared by both quality tiers.

- **Zephyr Escort Jet:** slender hull, swept crescent panels, dark rear surfaces and contrasting tip accents.
- **Aster Vanguard Fighter:** broad wedge hull, faceted stepped wing panels, amber visual inlays and paired decorative crests.
- **Solstice Dart Fighter:** needle silhouette, long delta panels, contrasting inlays and a single dorsal crest.
- **Cloudline Airlift:** broad cabin, raised long wings, cargo-door inlay, relief bands and an elevated tail crest.
- **Kite Surveyor UAV:** compact uncrewed wing with no pilot canopy, amber inlays and an original moving optical jewel. The existing survey animation clock drives both model tiers; no real-world surveillance system.

These are fictional decorative game shapes in abstract scene units, not real aircraft designs or operational procedures. No imported meshes, textures, marks, new dependencies, asset IDs, separate renderer or gameplay/physics changes. The Garden standard meshes are unchanged. Both roles, nine episodes, vehicles, controls, loadout and inventory retain their existing IDs and mechanics.

## Geometry budget

Actual preview draw and triangle counts from the shared WebGL renderer. Parent numbers measured on the exact parent native model factory; new values matched the native counts, desktop and touch-emulated browser preview, and the corresponding player model in the chase view.

| Model | Parent detailed triangles / draws | New detailed | Parent reduced | New reduced |
|---|---:|---:|---:|---:|
| Zephyr | 2,616 / 14 | 1,408 / 14 | 328 / 10 | 240 / 10 |
| Aster | 2,616 / 14 | 1,416 / 14 | 328 / 10 | 224 / 8 |
| Solstice | 2,616 / 14 | 1,368 / 12 | 328 / 10 | 188 / 7 |
| Cloudline | 2,616 / 14 | 1,468 / 19 | 328 / 10 | 264 / 12 |
| Kite | 2,616 / 14 | 828 / 15 | 328 / 10 | 172 / 9 |
| **Sum of five separate models** | **13,080 / 70** | **6,488 / 74** | **1,640 / 50** | **1,088 / 46** |

Detailed geometry is down **50.40%** and reduced geometry **33.66%** from the parent; the reduced total is **83.23% below** the new detailed total. Detailed draw count grows by four across the five separate previews to convey distinct art; reduced draws decline by four. Every reduced model is below the existing 350-triangle/18-draw ceiling. These are render geometry/draw figures, not hardware FPS, memory, throughput or thermal measurements.

Catalog remains **58 original inspectable entries in 12 domains**: 32 playable vehicle operations, 14 selectable utilities, two standard-issue items and ten inspection-only concepts.

## Verification

- Retrieved 131 scoped source/test/doc files, including the existing narration manifest, checked against their exact feature-parent Git blob hashes before editing. Deployed-shaped Three.js r170 and shared input files match existing repository blobs `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`. Local three module came from the existing pinned 0.170.0 package. No new vendor copy is committed.
- Parent **157/157**, candidate **159/159** scoped native test groups on Node 24.24.0. The new visual/geometry test fails on the parent (2,616 triangles versus new budget, then passes on the candidate); the unchanged simulation test also passes across **90** craft/role/chapter combinations. Named PBR art, two-tier silhouette and panel attachments, coordinated moving jewel, locker/model identity, pause and auxiliary are covered. Existing camera-fit test covers 928 model/quality/turn combinations, minimum projected fill 0.60395, maximum normalized extent 0.84, no clipping. In a separate native digest comparison, all 32 Garden standard trees and the 54 unaffected detailed/reduced vehicle trees matched the parent's model hierarchy, transforms, PBR attributes and mesh vertex/index bytes exactly. JavaScript syntax and Python browser spec compilation passed.
- Actual Chromium 158.0.8127.0 / Playwright / SwiftShader WebGL2: **10/10 vehicle handoffs** (all five models in desktop Don detailed and portrait touch-emulated ally reduced, episodes 5–9). Both preview tiers produced nonblank pixels at the stated counts; the preview canvas was disposed before the operation canvas, and the selected chase model's geometry agreed with preview. Auxiliary activation/cooldown, paused-state freeze and return-to-hangar disposal succeeded, no uncaught page errors. Inspected all ten detailed/reduced angle screenshots. These are browser-emulated touch checks, not physical-device certification.
- Existing real-browser full catalog sweep passed 58 models × 2 tiers × 2 viewports (**232 nonblank WebGL pixel-readback cases**) with identical desktop/touch geometry, one inspection canvas per viewport, complete cleanup and no uncaught page errors. Separate-preview totals: **54,680 detailed / 11,684 reduced triangles**, 78.63% LOD reduction; maxima 2,604 / 344 triangles and 31 / 17 draws; minimum 4,081 changed pixels. The desktop fixture's first narration-manifest request returned 404 before the exact empty feature manifest was installed; the game's fallback handled it and the touch fixture served the exact manifest. This sweep verifies visuals, not narration.
- Existing controller browser regression passed desktop Don and touch-emulated ally with a synthetic standard gamepad: menu/role/episode/detail selection, motion/power, view and light toggles, rescue, pause and paused inspection, held-input neutral handshake after resume, disconnect/re-arm and hangar disposal. No uncaught page errors. No physical controller certification or hardware performance claim.
- Native reproduction: `node --test --test-concurrency=1 the-don-tests/*.test.mjs`. Browser: `CHROMIUM_EXECUTABLE=<browser> THE_DON_BASE_URL=<local-index> python the-don-tests/mobility_fixed_wing_art_browser.py`.

## Coordination and release boundary

Main inspected at `b94cec40609e96d68541e60171d65d223a67f301`; production at `3c733e5f91278e55f8f64594b7575380b902d237`. Read existing main AxiomHyperEngine, Blueback fleet data/model, ground vehicle and hangar flight contracts; kept the existing authorized scoped arcade renderer, Three.js PBR, input and inventory systems rather than pulling in incompatible machinery. Main and production campaign blobs agree with feature; atlas and regional-map blobs agree between feature and production. The feature parent is 74 commits ahead / 33 behind production. The production character, narration and core implementations diverge and are not replaced. No character/facial/dialogue, narration, campaign/map, other games, casino/ledger, payments, accounts, main/production merge or deployment changes.

Not certified: real mobile/controller devices, hardware GPU timing/temperature/FPS, whole-repository build, complete nine-episode browser playthrough, and integrated release reconciliation with the separate realism/narration work. Next: preserve the exact branch contracts at the authorized release gate and continue original prototype interaction/geometry refinement without bulk imports.

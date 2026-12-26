# THE DON — Original watercraft art checkpoint (2026-12-26)

Feature parent: `9b0559d60cdb0182e34ebd7d1f9b3ad9c25d05fa` on `the-don-arsenal`.

## Creative scope

Two existing playable maritime craft received distinct original PBR art at both detailed and reduced levels:

- **Tideglide Hovercraft:** broad chamfered skirt and teal deck, ivory sculpted bridge, amber relief band and bow stripe, tinted windscreen, and twin animated amber ceremonial halos. Named supports connect the halos to the deck.
- **Deepwatch Explorer Submarine:** rounded blue explorer hull, forward observation jewel, ivory bridge crest, rescue markings, paired relief fins and one animated stern emblem. The detailed level adds accent windows, lamps and halo trim.

Both use the existing Three.js r170 mobility model factory, the same shared inspection/operation model adapter and existing deterministic decorative rotation clock. The original Garden standard meshes remain exactly unchanged. All dimensions and visual mechanisms are imaginary game scene art only; there are no imported assets, external services, operational procedures, new dependencies, new graphics contexts or changes to the fictional courses, controls, scoring, cooldowns, inventory, role or episode IDs. The catalog remains **58 inspectable entries across 12 domains: 32 playable vehicle operations, 14 selectable utilities, two standard-issue items, ten inspection-only concepts**.

## Verified model budgets

Model-only geometry and mesh draws, independently checked in the native factory and in WebGL inspection/chase rendering; not actual-device frame rate, memory or thermal measurements.

| Craft | Parent detailed triangles / draws | Updated detailed | Parent reduced | Updated reduced |
|---|---:|---:|---:|---:|
| Tideglide | 1,768 / 13 | 1,044 / 24 | 296 / 9 | 300 / 14 |
| Deepwatch | 2,516 / 15 | 1,268 / 20 | 344 / 10 | 284 / 12 |
| **Combined** | **4,284 / 28** | **2,312 / 44** | **640 / 19** | **584 / 26** |

Detailed geometry is **46.03% lower**; reduced geometry is **8.75% lower** than the parent combined, and the updated reduced combined total is **74.74% lower** than updated detailed. Draw counts intentionally rise (16 detailed and 7 reduced) to retain individual relief panels, recognizable bridges and animated halos. Each reduced model stays below 350 triangles and 18 draws; this is an engineering art prototype, not photorealistic or device performance certification.

## Executed evidence

- Scoped checkout reconstructed from the previous exact project fixture, after checking 137 files against the current feature Git blob inventory (all executable source/test files, including the shared Three.js and input modules against the prior pinned source blob SHAs; four absent/mismatched documentation files were not needed for tests). No fixture content or dependency is included in the commit.
- Node 24.24.0: parent **161/161** scoped test groups; candidate **163/163**. The new named-art/budget regression failed against the parent as expected and passed with the candidate. The two new regressions verify all **36** watercraft/chapter/role course starts, surface vs depth movement, both fictional auxiliary modes, cooldown and pause; model checks include named PBR parts, contact bounds, animation pivots and identical preview/operation budgets. Existing catalog camera fit: **928** model/tier/turn combinations, minimum normalized fill 0.60395, maximum extent 0.84. A separate native digest probe showed **32/32** standard Garden models and **60/60** unaffected operation tiers match the parent in model hierarchy, transforms, materials and geometry bytes. JS syntax and Python browser test compilation passed.
- Chromium 158.0.8127.0 / Playwright / SwiftShader WebGL2: **4/4** watercraft handoffs (desktop Don episodes 1–2; touch-emulated ally episodes 8–9), both inspection quality levels rendered nonblank and matched the real chase model telemetry. Existing fictional primary/rescue auxiliary activated and cooled down, pause froze the course, inspection canvas was disposed before launch and hangar cleanup returned to zero operation canvases. Four model angle screenshots reviewed. Zero uncaught page errors.
- Existing real WebGL running-gear regression: **16/16** model/tier/viewport animation readbacks, **8/8** course launches, player/companion visibility, pause and cleanup. Tideglide animated changes 729/726 pixels and Deepwatch 467/491 pixels (detailed/reduced) in the fixed readback; repeated pose and reset stable with zero changed pixels. These results establish visible motion, not performance.
- Existing whole-catalog WebGL sweep: **232/232** nonblank previews (58 models × 2 quality levels × 2 viewports), desktop/touch budgets match, one reused preview canvas, zero page errors and correct disposal. Separate-preview totals **52,388 detailed / 11,684 reduced triangles** (77.7% lower); maxima 2,604 / 340 triangles and 31 / 17 draws; minimum 4,081 nonbackground pixels.

- Existing synthetic standard-gamepad browser regression passed on desktop Don and touch-emulated ally: menu, role and chapter choice, quality, movement and power, camera, lights, rescue, pause, paused inspection, resume neutral gate, disconnect/re-arm and hangar disposal. Zero page errors. This is not physical controller certification.

Reproduction: `node --test --test-concurrency=1 the-don-tests/*.test.mjs`; serve scoped public paths with the existing shared Three.js and game-input build files, then `CHROMIUM_EXECUTABLE=<browser> THE_DON_BASE_URL=<local-index> python the-don-tests/mobility_watercraft_art_browser.py`. The initial system Chromium launcher was missing its binary and the first attempted separate process server was unavailable; successful results above use the available Chromium 158 executable and a newly started local server. No production-site tests.

## Coordination and release boundary

Inspected main `431c794f44fe5ab4d6d27e8305659617b5eae9fe` (AxiomHyperEngine graphics, existing shared arcade fleet and maritime render/campaign contracts), then rechecked main `d7e2eb4b05c47bece0ebd628d558e069665e9959` (no THE DON/graphics/engines changes in the intervening comparison). Production `3c733e5f91278e55f8f64594b7575380b902d237` is unchanged; the arsenal parent was 76 ahead / 33 behind production. The production and feature campaign, map and atlas are identical by source blob; production's separate character, narration and game-core work still requires release reconciliation. The current work does not edit those files, other games, casino/ledger, accounts or payments. No merge or deployment.

Not certified: physical mobile devices or hardware controller, on-device frame rate, GPU memory or thermal performance, full playthrough of all nine narrative episodes, whole-repository build or independent realism/narration integration. Next: evaluate turning a remaining original inspection-only rescue/support concept into a bounded optional game utility, with regression coverage and without modifying the realism worker's files.

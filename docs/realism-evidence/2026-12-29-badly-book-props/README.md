# Badly Broken — existing indoor tabletop contact (reserve only)
2026-12-29 CST. Exact baseline: `83e91f298e34b46bf66fc766ebf29ec47a37cd3d`.
Branch: `realism/badly-book-props-20261229-1947`. HOLD, no maps, production writes or release.

The current actual gallery, 60-door registry and /badly-broken route lead to the existing floor module. In the fifth chapter (zero-based 4), the 32-per-layer stack layout repeats its two rows with a partially shifted x coordinate. At cap it yields 90 solid intersections by the oriented-box separating-axis test, a 7.5 mm floor gap and a 2 mm gap between layers. The decorative blocks are unrelated to payment, casino balances or actual records. The original 2.4 x 1.2 m tabletop is an authored reference, not a measured real building. Book, room, material, existing count calculation and chapter flow are untouched.

Use eight columns and four non-overlapping rows behind the book with stable per-column yaw and existing 25 mm block thickness stacked flush against the authored tabletop. No new meshes, textures, dependencies, third-party asset, coordinate region, terrain, model acquisition, or shared renderer changes. Existing original procedural geometry/material kept (roughness .9, metalness 0). Exact parent and candidate differ by a single position/yaw expression plus comment, in a fictional interior only.

## Native before/after
Actual Three.js r170 InstancedMesh matrices and geometry vertices from the actual chapter's fill closure; independent horizontal OBB + vertical interval SAT and bounding checks.

| At cap | Parent | Candidate |
|--|--:|--:|
| Instances | 160 | 160 |
| Interpenetrating solid pair count | 90 | 0 |
| Worst bottom contact gap | 7.499978 mm | 0.0000145 mm |
| Worst upper contact gap | 2.000010 mm | 0.0000354 mm |
| Off-table or book intersections | 0 | 0 |
| Prop triangle budget | 1,920 | 1,920 |
| Instanced mesh count | 1 | 1 |

All five possible layers preserve aligned footprint; 160 instances unchanged; 12 triangles per box. High and existing low/touch use the same prop budget; no new draw calls expected, native count one instanced mesh; actual browser totals pending. No FPS claims. Existing game update uses the original fill function and its same mesh, geometry and material objects when count shrinks/regrows.

- Baseline 1/3 target native tests, candidate 3/3; expected negatives recorded.
- Local original game native test file 8/8 on both versions with RECORDING=1 because full audio folder is not checked out locally (catalog/text/logic checks executed; original recording existence/decoding not tested here).
- Local Chromium wrapper exists but its executable is absent. Actual paired desktop/touch offline game resume, chapter choice/refill, screenshot and exact-camera geometry captures are prepared as a contents-read draft-PR QA workflow, separate from the shared red production build. No browser, full build, physical phone, GPU frame time, full campaign, or audible playback result claimed until observed. CI also runs the original suite without RECORDING override on full checkout.
- Original `graphics/badly-chase-20261222-2047` (718c84a8) and `realism/badly-rv-continuity-20261225-2247` (12d82135) are not overwritten: their complete chapter 4 blocks matched pinned main byte-for-byte. This pass touches only that chapter's prop layout, not their RV or chase modifications. Reconcile independently after release authorization.
- All 25 current main workflows inspected. Production Azure triggers main/azure-**, Cloudflare main only, unrelated exact release branches only; this head matches none of the production push triggers. Existing graphics-live PR gate is validation only. New QA workflow requires exact head name, PR-only trigger and contents-read; no deployment or secrets.
- Main current [Cloudflare failure](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52648623081), [Azure failure](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52648623006). Separate [#629](https://github.com/therealstablegenius/blueback-gaming/pull/629) owns missing map import closure diagnosis. The monitor passed but does not certify map boot and recovery. No map-related file changed, no release gate cleared.
- Dedicated THE DON head `1c87fde006311308057cfebc6186f38cb372e8e6` preserved. #624 hosted reserve caption status 132/132 native, 29/29 original waveform checks, 4/4 paired browser; 201 audio clips still missing as last recorded there, not re-audited now. #627 final reserve civilian array evidence preserved separately.

## Hosted run 52658967152 — first validation, exact initial head
The native suite passed 11/11 including recording-file existence checks with full checkout, no RECORDING override. Desktop chapter resume and refill reached the intended UI/state but the fixture incorrectly omitted the existing asynchronous skinned human loader `kc3d/humans.js` (404), so the strict browser case was rejected; no complete browser pass was claimed. [First job](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52658967152), [initial artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52658967152/artifacts/18202123192). Test-only follow-up adds the exact existing licensed/project human source and already-present local body textures/GLBs in the temporary fixture, and builds the existing glTF loader via root-pinned esbuild 0.25.12, matching the production build procedure. No new map/character assets added to repository; only QA workflow and harness/evidence changed. Await true desktop rig upgrade, retain original low/touch conditions. Runtime blob remains `bc9892e823f4f4146a84eb947a2a992e9efd2d25`. The separate [shared graphics gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52658966967) failed on the same six KC assembled imports diagnosed in #629; no visual full build started, and the production hold remains.

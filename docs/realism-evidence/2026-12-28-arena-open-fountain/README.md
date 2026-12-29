# Killa City Arena — original open-basin fallback (reserve)
 
Pinned baseline: [26e9d8355c2e000f3901b760a326d3f97c985150](https://github.com/therealstablegenius/blueback-gaming/commit/26e9d8355c2e000f3901b760a326d3f97c985150). Scope: one scenery block in `axiom0-casino/floor/killa-city.js`; no change to ARENA_LAYOUT, server geometry, collider, camera, inputs, controls, save, audio, game state or other apps. Six inspected Arena branches (post-top, light, stable HUD and three Arena graphics/input branches) retain the identical fountain block. Active asset swap in kc-kit.js unchanged.

## Defect and asset provenance
The original solid cylinder cap reaches y=0.90 m, while the reflective water plane is at y=0.82 m; in fallback, the solid cap hides the water from above. The visually identical collision proxy remains a deliberately solid vaultable AABB. Replace only the solid **render mesh** with a revolved original profile containing a grounded plinth, a recessed inner floor at y=0.20 m and an open top. The rim and jet are unchanged and the existing asynchronous Paseo model still hides all three fallback meshes on success. Do not identify this fictional object as surveyed Paseo or Memorial Fountain geometry. Reference: [KC Parks, Memorial Fountain South](https://kcparks.org/places/liberty-memorial-fountain-south-2/), accessed Dec 28, 2026; public descriptive reference only for the physical idea of a basin collecting water. No copying of images, model, plans or text; no third-party assets acquired or redistributed. Geometry and selected dimensions are original game-space approximations, not externally measured dimensions. No new dependencies.

## Metrics (executed source-level V8 replay; not rendered)
| Metric | Before | Reserve |
|---|---:|---:|
| Foot radius / rim height | 3.4 m / 0.9 m | unchanged |
| Water height | 0.82 m (buried) | 0.82 m (open surface) |
| Recessed inner floor | none | 0.20 m |
| Rim freeboard | 0.08 m but occluded | 0.08 m |
| Polygon opening plan area, default / low | 0 | 25.18 / 24.69 m² analytical |
| Body index triangles, default / low | 128 / 128 | 512 / 256 |
| Body meshes | 1 | 1 |
| New external asset bytes / textures | 0 | 0 |

The existing concrete material remains roughness 0.6, nonmetal by default, color 0x8b8d92; water/jet PBR values unchanged. Counts are index triangles including degenerate pole triangles, not device benchmark results. 105 source replay assertions executed on exact baseline and proposed source across default/low x kit disabled/enabled, with 7 deliberately defective mutants rejected; source-side outside-block equality, unchanged swap members and collider, height/foot contact, water/rim clearances and quality tiers. See results.json. Transformed-source parse checks run in V8; native Node and actual browser testing not locally available because execution workspace failed before startup. Not claiming same-camera visual evidence until the exact-head gates run.

## Staged gates (not yet executed here)
Native Three.js 0.170 geometry/raycast test verifies 6 interior and 4 rim samples in each of four cases, mesh bounds, unchanged materials/swap/collider and indexed budgets. Exact-head workflow checks module syntax correctly using stdin ESM mode (nested axiom0-casino package is CommonJS), builds the static casino, and runs paired local actual-page desktop/default and touch/low solo movement, pause/resume and same-camera fountain screenshots; no production, no credentials. Fixture disables external kit assets to examine the fallback, and neutralizes headless pointer-lock permission; real hardware pointer lock, online co-op, installed landmark swap, full-game/full-portfolio suite, native device frame pacing and visual review remain HOLD. Existing graphics-live gate is read-only; do not update approved visual baselines without review. The 24 pinned workflows were inspected; no deployment trigger matches realism branch push or draft PR. No release authorization.

Prior Keeper #449 exact-head CI failed at syntax command (CommonJS package reports import outside module); its tests/build/browser were skipped. That separate branch remains untouched, not an indication of a Keeper runtime defect. See [run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52420785711). Existing SH9 #441 scoped CI passed, no deployment. 

### Hosted CI follow-up
Initial isolated head bc0f623f6edc95665bb581f886702d0987713ecc [run 52428519942](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52428519942) passed exact ESM syntax, native Three.js raycast/bounds/triangle tests and full casino static build. The actual-page paired browser harness failed the movement assertion on its first case, before screenshots. The fixture's virtual frame stepping is replaced by real RAF, a positive tick guard and real input movement polling; no scenery or game runtime changes in the follow-up. This is a fixture hypothesis, not a confirmed fix until rerun. No FPS or release claim.

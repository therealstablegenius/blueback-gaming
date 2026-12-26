# BADLY BROKEN — hero motorhome exterior continuity
2026-12-25 CST • isolated candidate `realism/badly-rv-continuity-20261225-2247` • release HOLD.

## Verified problem and scoped solution
Pinned main `2107d95d5afb36428eef2f0621f906ab2480c80c` already includes the original detailed `chaseRV` from graphics branch `graphics/badly-chase-20261222-2047` (head `718c84a8fecafa21c6a4dc9deff58ca8dac571d9`, ancestor of pinned main). The opening drive used it; the title, chapter 2 levee, chapter 3 parked coach, and optional chapter 3 driven coach still instantiated `rv` with wheels visually intersecting the closed flank. All four now use the existing detailed factory. The generic quarry obstacle retains `rv`; no shared noir-model edits or Black Salt changes. This is reuse of an existing original asset, not a new manufacturer's model, licensed scan or new reusable engine capability. No downloads at runtime. Rendering is the existing story-kit/walk-kit Three r170 path, not AXIOM adoption; engine pipeline and asset configuration inspected. 
Main advanced two commits to `6b6e664fab5789c890b8cff95264105b76df279c` while testing (anatomy tooling/workflow and NOAA feed), neither touching the scoped dependency set; the target blob still matched. No overlapping Badly open PR found; speech branch and prior audio worker untouched. Retain tested starting commit. Direct Git clone/ls-remote was blocked by TLS; fetched pinned sources via authorized GitHub connector and verified 24 Git blob hashes. Connector Git Data commits to isolated branch only.

## Measured evidence (meter game space)
| Check | Before | After |
|---|---:|---:|
| Body-flank hits within sampled upper nominal tire envelopes (each tier) | 1,256 / 1,404 | 0 / 1,404 |
| Neutral wheel mesh floor, four wheels | -5.623 mm | +0.000013 mm |
| Wheelbase | 4.8 m | 4.8 m |
| Track | 1.96 m | 2.09 m |
| Total visible span (incl. mirrors) | 2.46 m | 2.99 m |
| Fore/aft mesh bounds length | 8.60 m | 8.60 m |
| Height incl. antenna | 3.75 m | 3.75 m |
| Wheel rotation for 0.42 m movement | -1 rad × 4 | -1 rad × 4 |
| Sampled parked lamp intensity/distance/angle | 0 / 85 / .55 | same |

Ray test counts *visual body mesh* hits at absolute x > .8 m within .39 m radius around each nominal .42 m tire center, not collision physics or a full tire sweep. Wheel floor is neutral rotation Three mesh AABB; the full transformed AABB after wheel rotation is conservative and does not indicate true contact. Road widths, camera coordinates, light parameters, motion controls, collision thresholds, mission state and input are byte-identical in source; mirror clearance and all maneuver paths have not been exhaustively validated. Body paint, trim, glazing, marker lamps, rear ladder and panels belong to the existing original period-inspired design. General proportions sanity-checked against factual published [Winnebago Intent specifications](https://www.winnebago.com/models/product/specifications/motorhomes/class-a/intent) (modern Class A lengths approximately 28 ft 11 in–31 ft, width 8 ft 5 in, height 12 ft). Not an exact period/make, model or reconstruction; no images, branding or geometry used.

## Tier budgets and evidence
| Metric | Desktop before → after | Coarse-pointer mobile before → after |
|---|---:|---:|
| Coach mesh objects | 61 → 26 | 61 → 26 |
| Coach triangles | 3,056 → 6,786 | 3,056 → 3,494 |
| Geometry attribute/index bytes | 126,016 → 351,916 | 126,016 → 219,820 |
| Coach textures | 0 → 3 (two 256², one 256×128) | 0 → 1 (256×128) |
| Preview renderer calls | 66 → 32 | 59 → 31 |
| Preview renderer triangles | 146,146 → 149,876 | 42,910 → 43,562 |
| Levee renderer calls | 151 → 117 | 151 → 117 |
| Levee renderer triangles | 129,168 → 132,898 | 49,248 → 49,686 |

Existing source batches coach parts by material and caches original procedural albedo/linear roughness maps; mobile foregoes both enamel maps and selects simpler wheel/bevel geometry. No new LOD/streaming/compression claims; same existing quality selection (desktop vs LOW, not three independently verified tiers). No new render materials/shaders to shared engine; no new asset acquisition. No frame-time or FPS claims. 
Identical game-local camera and existing lighting for before/after preview; actual levee authored camera also captured. Desktop 960×540 and portrait touch 390×844, screenshots are real canvas output (not HUD). Portrait preview crops some body; corresponding authored levee pair shows complete coach. 
- [Desktop preview before](before-desktop-preview.jpg) / [after](after-desktop-preview.jpg); [desktop levee before](before-desktop-levee.jpg) / [after](after-desktop-levee.jpg).
- [Touch preview before](before-touch-preview.jpg) / [after](after-touch-preview.jpg); [touch levee before](before-touch-levee.jpg) / [after](after-touch-levee.jpg).

## Executed checks, reproduction and remaining release gate
- Original `test-badly.mjs`: 8/8 groups baseline and 8/8 candidate, with `RECORDING=1` to omit local MP3 inventory checks only; rule/dialogue metadata exercised, no audio heard or speech timing tested. Logs included.
- Four real local source-page software-WebGL Chromium 158.0.8127.0 (SwiftShader) sessions in `browser-results.json`: pair × desktop keyboard and emulated CDP touch. All pass, no page errors; warning and chapter 2 resume, authored scene/dialogue text, horse choice, movement >1m, release, chapter 2 persisted. Resumed from staged local save; voices disabled. Render held only during intermediate transitions/input to tolerate software renderer; simulation speed override `g.fast=4`; representative frames rendered directly. Not uninterrupted real-time play or hardware benchmark. Asset status noise excluded from console check; no full web deployment/bundle.
- `rv-continuity.test.mjs`: five groups pass validating exact four substitutions, generic coach preservation, observed geometry/tier budgets, input/output evidence and dialogue equivalence. This is a source/evidence test, not a replacement for rerunning browser harness.
- Reproduce scoped tests from repo root: `RECORDING=1 node --test test-badly.mjs` and `node --test docs/realism-evidence/2026-12-25-badly-rv/rv-continuity.test.mjs`. For full inventory use ordinary test without RECORDING on a full checkout.
- To rerun browser measurements, stage `before/floor` and `after/floor` in a separate local directory from each revision's `axiom0-casino/floor` (use git worktrees). Place existing Three 0.170.0 vendor build at `floor/three.module.js` in each staging tree; use Python Playwright and a local compatible Chromium with SwiftShader. Set `BADLY_STAGE`, `BADLY_OUTPUT`, `CHROMIUM_EXECUTABLE` and optional `CHROMIUM_LIB_DIR` / `BADLY_PORT`. Run `python docs/realism-evidence/2026-12-25-badly-rv/paired.py`; this adapted harness was syntax-checked after saving (staging/path flags added after the executed run). Run evidence assertions with `BADLY_RESULTS=/path/to/new/browser-results.json`. The before/after source tree was tested from exact pinned fetched files, Three from local cached npm package, no live services.
- HOLD: chapter 3 actual optional drive/parked scenes, chapter 1 full run, all choices/endings and full build/full CI, device hardware performance (dense scenes, memory/frame pacing), exact wheel contact under continuous motion and audible narration. Generic wheel collision remains a gameplay approximation. Keep original style, no deployment or production merge. 

## Aerospace acquisition assessment (research only)
Candidate **[satellite-js 7.2.0](https://github.com/shashwatak/satellite-js/releases/tag/7.2.0)**, pinned source `02cd3def8cd7a29ad2342c6382bea7d2098a893c`, exact [MIT license](https://github.com/shashwatak/satellite-js/blob/02cd3def8cd7a29ad2342c6382bea7d2098a893c/LICENSE.md) reviewed at that source (retain copyright and license permission notice including substantial portions, permitted use/redistribution/commercial; no warranty). TypeScript/ESM, package lists no runtime dependencies; reviewed top-level export, Vallado-derived SGP4 implementation and transforms; public [propagation docs](https://shashwatak.github.io/satellite-js/docs/propagation). Source blob identifiers recorded in manifest. Release/build includes Emscripten variants; do not add WASM threading, server headers or runtime deps to Blueback without compatibility review. Candidate for fictional civilian orbital education, not live tracking/targeting. An isolated adapter would require km→m, radians, explicit coordinate frame (TEME vs other ECI conventions), GMST/UTC time, WGS84 Earth transform, version pin, full transitive/NOTICE/security review, known civilian reference vectors, numerical tolerances, on-device CPU/bundle benchmarks and an approved import gate. No package/source actually imported, no test of aerospace code/runtime performance, no completeness or upstream safety claim. No newly cleared NASA/ESA/SpaceX models or data; public availability is not an asset-level redistribution license. Follow existing aerospace provenance and GIS coordination before acquiring; no spending.

## Rotation
See [coverage.md](coverage.md) for carried forward actual source inventory and current milestone, status, next candidates. THE DON isolation untouched; 29/230 original recordings installed, 201 remain; no matching approved source newly identified in reviewed branches/PRs. Next candidate SHOW ME THE DARK (inspect reserve and scene animation; avoid active graphics ownership), then other unvisited and new actual titles.

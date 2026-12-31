# Dungeon Chamber — original held lantern and luminous origin
**Reserve only.** Dec 31 2026. Child of exact prior grounded-gait reserve SHA `57d5787817de7f8c02f342c49cafc5136a16b2e6`; current main `175f3af813c5e4e5353dbe2b97421af8528f63b5` has pre-gait JS blob `43e8bdb2c569d811fdeea38676e2b39c926c273c`. Exact parent JS blob `61066a12ec4fc7dfd98eb78195d54be76d590a81`; candidate `6c6b52b` (verify full source checksum in input-manifest). Parent sconce change remains independent (not merged or overwritten). No map work, shared runtime, payment/settlement/ledger/account, state, mission, collision, inputs, navigation, sound or production edits. The runtime diff is one existing fictional character prop.

## Defect measured
The original lantern housing floats away from the right hand with no bail while its light sits 0.689 metric scene units above/forward of the glowing glass. Reuse the current procedural model, material and articulated pose; add an original semicircular wire bail (radius 0.095m, tube 0.010m, original cap radius 0.10m). Place its apex 0.240m above the housing center aligned to the hand center after the existing pose; keep housing upright as a gravity-hung approximation, reparent existing point light to the glass center. No extra lights, textures, audio, imports or dependencies. Existing quality tiers preserved; one bounded mesh uses 224 triangles in high/medium, 80 in mobile. Uses existing steel material (high PBR metalness .77 / roughness .42; medium/low Lambert fallback), procedural geometry and existing instance scale. Reference: [Smithsonian NMAH railroad hand-signal lantern, nmah_843167](https://americanhistory.si.edu/collections/object/nmah_843167), descriptive reference only for the functional wire handle/glass/frame relationship. The museum page lists image restrictions; no image, exact artifact geometry, trademark, model, or text copied. Original fictional silhouette and dimensions derived from existing scene, not a historically certified reproduction.

| Metric at matched gait samples | Exact parent | Candidate |
|---|---:|---:|
| Max hand-center to old housing top/new bail apex, 42 samples per tier | 0.597248 m | <1e-6 m |
| Idle hand to contact point | 0.478098 m | <1e-6 m |
| Point light to luminous glass center | 0.688767 m | 0 |
| Upright direction error | 0 | <1e-6 |
| Minimum lantern base clearance | 0.985 m | 0.394120 m (still clear) |
| Both feet above floor, 42 each tier | 0/42 | 0/42 |
| Root travel / highest sole | 2.10m / 0.11933m | unchanged |
| Draws high/medium | 118 | 119 |
| Triangles high/medium | 9,398 | 9,622 |
| Draws / triangles mobile | 111 / 6,570 | 112 / 6,650 |
| Point lights / intensity | 9 / 20 high, 7 medium/mobile | unchanged |

Native: 3/3 new tests across all 3 tiers and both motion modes; 3,000 pose/yaw/translation samples, original defect reconstructed with real Three world matrices. Complete prior gait suite 4/4 on exact parent versus exact current main old-gait blob; 3/3 functional gait tests rerun against new child. The old byte-scope test is correctly parent-specific, replaced by a new strict child source-diff assertion. Nested casino suite 51/51 after adding omitted **existing** opening video fixture to sparse checkout (initial 50/51 retained, missing file was test environment only); demo exit 0; honest sandbox SINGS and tamper case SILENT. No payout, ledger or settlement code touched.

Browser: actual Chromium 158 / software WebGL, 6 paired controlled-tick cases (high, medium, touch-mobile × parent/child) and 4 normal-motion unpaused RAF cases with real keyboard or CDP touch movement/release. All controlled cases completed existing open/claim/gate/exit-state route and wolf-eye toggle, no page errors or external requests. 42 equal-travel samples per tier; no foot regression, root travel and light count equal. Matched gameplay views and close views (test-only camera, same world pose, same deterministic seed) are in this folder. Candidate imagery visibly removes floating lantern and brings light down to the held prop. Near-hand/thigh highlights are more concentrated because the same light intensity now originates at its actual lower source; no light occlusion/shadow tracing or moving-finger grip simulation. Collision and dynamics of prop remain visual approximations. No claim of photorealism, hardware FPS, real device, WebGPU, full-game CI, production map boot, context recovery, or release readiness.

## Reproduce (from repository root)
Stage exact parent and candidate JS/HTML/CSS in separate folders alongside the same already pinned Three 0.170.0 module (MIT, SHA256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb). This module is cached for local testing, not added as a new committed dependency.
```sh
DUNGEON_BASELINE=baseline/dungeon-chamber.js DUNGEON_CANDIDATE=candidate/dungeon-chamber.js THREE_MODULE=baseline/three.module.js node --test tests/dungeon-lantern/contact.test.mjs
CHROMIUM=/path/to/chromium python tests/dungeon-lantern/paired_browser.py baseline candidate evidence
npm --prefix axiom0-casino test
node axiom0-casino/src/demo.js
```
Probe instrumentation applies only to disposable copied browser files (matrix/render metrics and optional close view); production runtime is not instrumented. Deployment workflow check and main read-only status in [production-readonly.txt](production-readonly.txt); branch workflows inspected. No production releases/rollbacks. [Rotation ledger](coverage.md).

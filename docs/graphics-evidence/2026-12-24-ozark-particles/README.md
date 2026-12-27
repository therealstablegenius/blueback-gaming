# Ozark Deep — graphics quality baseline and candidate, 2026-12-24 CST

**Disposition: hold.** [Live /dive](https://bluebackgaming.com/dive). Main observed 2fbae9bff6cc94ccb3ff21ec2281ae364ac20415 (table restart recovery). Local checkout 8d00b930d96e8d864369d3aefcc1af2a287704c8 is older; baseline source blob 80671a38be5fa1476c3f4f43c596d4e3d2a0be7f matches current main. Ozark HTML/CSS, dive-world/life/physics and phone-hud JS/CSS were also checked for matching blob IDs. Full local release suite is **not** evidence for exact current main. No current live asset byte hash confirmed.

## Live evidence and benchmark

Cloud Chromium viewport 1363×936 CSS px, hardware and rendering resolution unknown. Navigated /dive, reached the game, switched radio and narration off, clicked Dive, held C twice. Controls and depth/air HUD appeared; descent readout changed 2→8 ft/min, rounded depth remained 0. Run panel contained 30 frames, 23.0 s cut, 1 seal; **not** an FPS measurement. Title photography is not in-engine fidelity. At surface the scene showed stylized hills/flat cliffs, simplified water; deep cave never reached. No account, cash/real wagers, private location, actual listening or financial activity.

Peer targets (released, reference only; no purchases or commercial runtime benchmark): [Beyond Blue](https://www.beyondbluegame.com/) / [publisher press kit](https://www.beyondbluegame.com/press-kit/) documents a single-player aquatic narrative exploration game and expert-supported ocean depiction. Compare underwater ecology, orientation, narrative onboarding and movement; fictional freshwater lake is not the same ocean. [Three.js BufferAttribute](https://threejs.org/docs/#api/en/core/BufferAttribute) documents usage and updates. Use dynamic usage for frequently changed buffers; verify effects with actual GPU. Commercial peer hardware, settings, resolution, frame time, latency, memory, loading, and save/audio/network metrics were not measured; no direct relative score or performance claim. No copying assets/design.

Scoring (0 broken, 1 poor, 2 functional but below internal cinematic target, 3 polished genre quality, 4 measured comparable leading peer, 5 measured exceeds peer; U unverified). Baseline score only; no numerical upgrade without verified paired rendering. Status relative to the commercial benchmark: U = unverified; below/comparable/outperforming require like-for-like data. Internal visual gaps are not commercial comparisons.

| Category | Blueback baseline | Actual gap/evidence | Relative |
|---|---:|---|---|
| Materials/photorealism | 2 | Main menu photo vs visibly simplified rendered surface | U |
| Geometry/scale/detail | 2 | Faceted cliffs, stylized terrain; deep geometry unverified | U |
| Lighting/reflection/atmosphere | 2 | Simplified surface; source particle cache and wrap issue | U |
| Character/anatomy/rig/animation | U | Wildlife and diver animation not inspected at depth | U |
| Camera/effects/staging | 2 | First-person launch, no deep visibility check | U |
| Game feel and input | 2 | C changes descent readout, traversal/latency not verified | U |
| UI/navigation/onboarding | 2 | Dive, depth/air instructions visible; small/landscape U | U |
| Frame time/load/memory/scaling | U | Existing quality adaptation present, real performance U | U |
| Polish/recovery | 2 | Public launch worked; cave completion and save untested | U |

Additional metrics: gameplay depth, full controller/touch flow, assistive technology, audio/narrator listening, save/reload, network/multiplayer and reliability beyond launch all U. No real geospatial accuracy comparison: the game describes a fictional Ozarks lake; no physical player location collected. Casino demo and receipts not applicable to this pass (game is labeled play credits; prior cabinet evidence in portfolio). No “above industry leaders” result.

## Candidate: moving particle pools only

Fixed 30m marine snow wrapping in one step even after camera relocation; dynamic position-buffer usage; eliminate dependence on stale bounding spheres for three small fixed pools; hide empty bubbles/silt and skip unchanged uploads; stop snow drift when reduced motion selected. Capacity remains 1,600 + 240 + 400. Bubble/silt lifetimes and rise remain unchanged. Restores visibility logic, not new particles. Previously incorrectly culled pools may render more vertices; do not claim faster FPS. No asset changes, no third-party additions; existing source geometry and materials unchanged. No input, gameplay, diving physiology, score, RNG calls, shared audio, Ezmerelda, payments, auth, backend or maps changed.

## Executed validation

- Local casino build before and after succeeded. Engine 2/2, full local release 172/172, dive pack verification passed. CPU-only test of extracted actual shipped particle code against Three.js, AMD EPYC 9V74 host (no GPU): original 0/5, candidate 5/5. Cases: dynamic usage and stale culling policy, no empty pool uploads at surface, all 1,600 positions wrap at four displacements, no stationary reduced-motion buffer mutations, retirement/reuse of bubbles/silt including cave ceiling. These are state assertions, not actual GPU upload or draw measurements.
- Browser fixture initial baseline at 960×640 CSS captured three pictures, but failed on six nested texture requests (fixture route basename bug). Fixed routing to preserve subdirectories and MIME; subsequent browser attempt blocked by missing Chromium/headless executable in the environment. The incomplete baseline pictures are not valid comparisons; no after screenshots, mobile/landscape or performance samples accepted. Browser regression script is supplied for next run, not claimed as passing. No actual motion or audio verification in candidate.
- Reproduce with local dependencies, `npm run build:casino` on base and copy dist-casino/casino-floor/ozark-dive.js into a separate baseline dir. Build candidate and run `node --test deploy/test-ozark-particle-state.mjs` (set OZARK_SOURCE to prior JS for negative control). With an installed Chromium/Playwright: `BASELINE_ASSET_DIR=/absolute/baseline EVIDENCE_DIR=/absolute/evidence CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node deploy/test-ozark-particle-pools.mjs`. It intercepts requests locally; explicit low quality, DPR 1; 960×640 normal, 390×844 and 568×320 reduced motion emulation; muted fixture; 4/3/3/4 fixed steps surface/shallow/cave/idle, GPU finish timing intended for software comparison only. Do not mistake fixed fixture steps for real gameplay FPS. Browser code is syntax-checked, assertions not all executed.
- Gate: rerun actual exact-head build, seeded matched WebGL screenshots and control checks, actual device p50/p95/p99 frame times at stated resolution, real mobile landscape and screen reader, audio opt-in listening and save/recovery. Goal p95 ≤16.7ms on capable GPU; no measured win yet. Then repeat live smoke and hash after authorized release. No merge/deploy until evidence complete.

## Priority and rotation
P0 complete browser/device evidence and resolve performance cost if restoring particle draw visibility is expensive. P1 inspect cave silhouette, geological materials and visibility; credible underwater scattering/depth, ecology motion and camera/interaction. P2 only after measured budgets: authored detailed original models, PBR material variation, appropriate reflection/lighting, scalable LOD. See [portfolio](portfolio.md); current table recovery belongs to stability worker; GIS, THE DON and shared media belong to respective workers. No costs incurred.

# Oracle city — architectural light channels, 2026-12-24 CST

**Draft only.** Base and live at initial verification: `4168717e1b6182f60982c48d9e12680a86aed58f`. Live `/casino-floor/kc-world.js` SHA-256 `20675f493a55aedfe10526cf2cd4a21565c01d5ab492f9b2c4ea4f7cb9430835` matched parent bytes; health returned OK, DEMO_ONLY. No production writes or wagers. See [coverage matrix](portfolio.md) and the established [quality baseline](../../graphics-quality-baseline.md). Prior draft #110 (Pai Gow/Three Card) and #111 (Bingo) remain separate; this is exclusively the 3D skyline.

## Candidate
Ten Art Deco towers get original near-camera chamfered bronze pilasters and cornice geometry using the existing image-based light rig. Four tiers retain per-tier culling; 48 gold channels share the original audio-responsive material. Far LOD at 48 m (10% hysteresis) renders the exact original channel transforms via four instanced batches: no extra triangles there. Coarse/touch or explicit low quality uses legacy objects and original visuals; no change to global tuning. New procedural meshes only, no downloads, costs, third-party assets, real map data or music. Existing synthetic environment and simple window textures remain — this is stylized art, not a photorealistic city or actual global illumination.

The first whole-tower batching version regressed both poses (added 1,392 triangles); the second reduced faces and batched per tier but regressed the far pose. The final LOD version improved submission counts while preserving far geometry. Two independent final runs produced mixed CPU render duration. A genuine hardware benefit is **not proven**.

## Evidence
Actual built Three.js module, Chromium 158.0.8127.0 headless / ANGLE Vulkan SwiftShader software on virtual AMD EPYC 9V74. No physical GPU/iPhone or actual audio listening. Desktop 640×480 DPR1, mobile 390×520 DPR1 touch + coarse pointer + reduced motion, explicit low 640×480 DPR1 reduced motion. Two fixed camera poses, independent baseline/candidate factories, deterministic procedural random seed, matching built city light rig, ACES 1.05, no production bloom/composer; six alternating measured render submissions/version/pose after warmup, gl.finish/readPixels included. These wall-clock samples are not steady FPS, latency, memory, or hardware frame pacing. A second run builds the whole actual city graph and renders a deterministic single city shot. No external requests, user accounts, microphone or bets. 

| Component fixture | Actual calls before→after | Submitted triangles | Median ms run 1 | Median ms run 2 |
|---|---:|---:|---:|---:|
| Desktop near | 42→23 | 354→546 | 41.75→41.20 | 42.95→46.95 |
| Desktop far | 98→54 | 938→938 | 21.60→18.65 | 28.05→30.40 |
| Mobile near/far | 42→42 / 98→98 | 354→354 / 938→938 | 27.80→28.60 / 21.55→18.90 | 33.20→33.65 / 46.05→49.75 |
| Low near/far | 42→42 / 98→98 | 354→354 / 938→938 | 39.55→37.25 / 28.65→30.40 | 33.10→34.40 / 21.35→18.70 |

Actual city shot (not a full gameplay frame): desktop **506→341 calls (−32.6%)**, 75,054→76,218 triangles (+1.55%). Mobile 462→462, 50,108→50,108; low 504→504, 74,926→74,926. All three profiles passed graph parity: 17 towers, 20 obstacle records, 14 portal transforms/destinations, 12 disk positions, original band/kick-responsive colors under synthetic values, and same halo motion under respective preference. Actual desktop graph selects 10 trim LODs, mobile/low zero. No WebGL errors in these fixtures. Mobile and low facade, skyline and city JPEG pairs are bit-identical (hashes in [measurements](measurements.json)). Desktop facade and city pairs show small physical details in the original dark aesthetic; no whole-game quality leap.

- [Facade before](desktop-facade-before.jpg) / [after](desktop-facade-after.jpg)
- [City before](desktop-city-before.jpg) / [after](desktop-city-after.jpg)
- [Mobile identical](mobile-city-identical.jpg) / [low identical](low-city-identical.jpg)
- [Raw render samples, graph records and screenshot hashes](measurements.json)

Reproduce (run from repository root with installed Three.js, Playwright and Chromium):
```sh
git show 4168717e1b6182f60982c48d9e12680a86aed58f:axiom0-casino/floor/kc-world.js > /tmp/oracle-parent.js
npm run build:casino
BASELINE_ASSET=/tmp/oracle-parent.js WORLD_CHECK=1 WORLD_RENDER=1 node deploy/test-oracle-tower-trim.mjs
npm run test:release
npm run test:saas
npm run test:engine
```
Optional `PLAYWRIGHT_MODULE`, `CHROMIUM_EXECUTABLE_PATH`, `EVIDENCE_DIR` and `PROFILES` override the environment. Build passed; release 171/171, SaaS 5/5, engine 2/2. Full gameplay browser test, physical GPU and mobile input, exact production composer, end-to-end door/pointer routing, multiplayer, audio listening, context recovery, cold load/memory and full root regression were not completed on this pass. Do not release pending those gates.

## Industry benchmark / selected per-game scorecard

Peer: released *Cyberpunk 2077* Night City on PC, specifically documented Overdrive rendering. Different implementation, hardware/scale/settings; no comparative FPS, memory, latency, visual pixel scores or game-depth measurement. Public [CD Projekt RED/NVIDIA interview](https://www.nvidia.com/en-us/geforce/news/cyberpunk-2077-ray-tracing-overdrive-mode-interview/) describes path-traced light transport and many shadow-casting lights. Blueback's [Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html) and [PBR material](https://threejs.org/manual/pages/materials.html) approaches are supported, but not equivalent to path tracing. Do not copy commercial assets, designs or interfaces.

Rubric: 0 broken; 1 prototype; 2 coherent stylized; 3 convincing production fidelity; 4 demonstrably leading under comparable evidence; U unverified. Historical Oracle scene M/G/L/A/C/I/UI/P/R = 1/2/2/U/2/U/2/U/U. Preserve whole-scene score unchanged. Tower component M/G remains 1/2 (dark original window maps and simple geometry despite trim). Scores are qualitative, no average across U.

| Metric | Assessment against documented peer | Evidence / deficit |
|---|---|---|
| Materials, geometry, lighting/reflection/shadows/atmosphere | Below documented feature benchmark | Procedural repeating windows, original simplified towers, static synthetic reflection panels; no peer-level urban geometry, ray-traced lighting or dynamic GI. |
| Camera/effects/staging | Unverified | Fixed fixture camera, no game camera comparison or full compositor. |
| Animation/anatomy and movement, input/latency, game depth | Unverified | Synthetic light-response parity only. No character or player movement measurement. |
| Frame times, reliability, loads, memory, scalability | Unverified vs peer | Actual draw-count reduction vs own baseline, mixed virtual CPU elapsed durations; no matched peer/hardware. |
| UI, navigation, onboarding, desktop/mobile controls, accessibility | Unverified vs peer | Portal data and mobile/low rendering unchanged; no completed full interaction and a11y flow. |
| Audio, save/recovery, network, multiplayer | Unverified | No actual listening or accounts; graph-response parity is not listening or network behavior. |
| Map fidelity | Unverified | Authored simplified KC street grid; no surveyed-distance/geolocation comparison or collection. |
| Casino demo/receipt clarity | Unverified | Separate rotation; no wagering, rules, auth, backend, or receipt changes. |

No industry outperforming/comparable results verified this pass. Prioritized: (P0) reliability coordination, smoke full walk/casino workflow, regression gates and hardware traces; (P1) physical exterior PBR detail, meaningful light transport, individual window/recess geometry and accessible navigation; (P1) rotate to weakest unverified game (KC3D/new city variants or source-only rooms with their workers), before repeating Oracle. 

Live baseline reachability: all 17 selected guest GETs returned HTTP 200 (landing, floor, classic/royale, Truth variants, arena, highway, KC 3D, London, Don/mobility, Slaughterhouse 9, She Devil, Bingo, Solitaire, Dominoes). [Exact responses](live-routes.tsv). This is shell availability, not end-to-end operation. No deploy attempted. 

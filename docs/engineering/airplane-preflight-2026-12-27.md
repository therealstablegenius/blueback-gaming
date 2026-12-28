# Aircraft walkaround specialist — Dec 27, 2026 (19:00 CST)
**Disposition: tested reserve only.** Main 507fb0c2a24df4ba570019bcded71be0b0fe339d; separately authorized school branch baseline 194eb8022aa24a0db9316f13481be3345e9e14d1. Neither moved between initial/final checks. Main Cloudflare run 52187855128 succeeded, Azure 52187855074 failed; school QA 52068503543 failed even though isolated school deployment 52068503539 succeeded. Previous workflow inspection: deployment jobs restricted to main or exact school branch; no workflow changes on either ref since reviewed. No merge, direct Worker upload, credential modification, or deployment. Other game/source files untouched.

## Baseline and bounded change
Cloud browser read-only visit to school menu and its Aircraft walkaround link confirmed the live generic model room: stationary plane plus isolated wing/wheel/tag/lamp samples; 3D workspace ready, all position controls disabled for initial wing selection, "inspect selected component." No player session, data, wagering or account actions. Direct HTTP probes from shell were rejected (403 on 12 URLs); web search opens failed. Browser success means no broad outage inference; no other live game interaction/metrics were verified this pass. Prior 105 navigation inventory carried forward, not revalidated.

The separate detailed airframe study is the local comparable rendering baseline. The specialist read-only review confirmed its camera billboard tags and generic room's predeclared inspect/report behavior. New school-only primary entrance opens a physical workshop, with links back to both original component practice and detailed observation; no classroom assessments are removed or changed. No questions, score or credentials. No ordinary-game entrance yet. Original Blueback procedural high-wing from motor-pool.js reused unchanged; original code-generated cart, wheels, shaft, instrument, boards and floor. Standard mesh PBR, directional shadows, hemisphere light, calibrated display exposure chosen artistically (not measured photometry). No downloads, new licenses, OEM assets or costs.

## Model assumptions, verification, uncertainty
- Local SI meters, radians; 24 indexed angles, 15 degrees per action, radius R=9.5m. Two wheel centers at R +/- .37m, wheel radius .18m; angular increment = wheel path length / wheel radius. Reversibility checked to 1e-9, bounded angular wrap, deterministic action replay; static skids, no caster kinematics, no slip, forces, mass, braking or continuous vehicle time. Snap motion intentional and reduce-motion friendly.
- Mast emitter 0.75–2.50m in .25m steps, 7 increments; fixed board centers at radius 7.70m and documented four heights. Exact index and height required; absent board yields unavailable. Euclidean geometric center-to-center reference 9.50-.32-7.70=1.48m; +.25m bias = 1.73m, changes only indication. Board surface decorative thickness up to .01m; this is not a ray intersection, instrument calibration, accurate laser, EMVA characterization, actual maintenance procedure, inspection authority or serviceability determination. No actual aircraft telemetry. Records bounded at 8 station/mode keys, in memory only.
- Actual Three.js aircraft bounding box min(-5.590, .00476, -4.620), max(5.590,2.750,3.820); conservative horizontal radial limit 7.253m. Target foot outer/inner clearance checked analytically; cart/aircraft real-mesh AABB nonintersection at every indexed pose; continuous swept collision not implemented. Wheel contact center at radius and mast/beam geometry tested.
- NASA-STD-7009B Change 1 active per NASA official 2024-03-05 record, public technical reference only: https://standards.nasa.gov/standard/nasa/nasa-std-7009 . Requirements traceability and limitations here, not formal NASA acceptance or certification. Rotation geometry source: OpenStax University Physics 1 §10.1, https://openstax.org/books/university-physics-volume-1/pages/10-1-rotational-variables . Mathematical relationship only, no copied text or asset. No standards library adoption; ASAM/OSI/ANARI/etc applicability in matrix. Independent review limited to source gap, not model physics.

## Reproduce
From exact school baseline with installed project dependencies, run:
```
node school-simulators/build.mjs
node --test school-simulators/immersive.test.mjs school-simulators/preflight-workshop/preflight-workshop.test.mjs
BASELINE_PREVIEW=/path/to/unmodified/dist-school-preview CHROMIUM_EXECUTABLE=/path/to/chromium python docs/engineering/evidence/preflight-workshop-20261227/browser-test.py
```
School preview build passed; 44/44 Node tests (38 inherited + 6 new). Actual local Chromium 158.0.8127.0 ANGLE/SwiftShader Vulkan (software on virtual AMD EPYC 9V74 environment); DPR 1, 1280x800 desktop and 390x844 emulated mobile/reduced motion. Keyboard and touch parity, menu link, physical indexed cart x/z, mast, beam, nominal/bias/missing, reset, no horizontal overflow, zero page errors/external requests/HTTP errors; forced context loss disables physical controls, intentionally requires reload; no-WebGL fallback likewise. Optional narration is user-triggered local-service English voice only; screenshot confirms no local voice available here; actual playback/listening unverified. No remote voice used.

| Metric | Desktop baseline | Desktop candidate | Mobile baseline | Mobile candidate |
|---|---:|---:|---:|---:|
| Idle rAF p50/p95/p99 ms, 60 intervals | 16.7/16.7/16.8 | 16.7/16.7/16.8 | 16.7/16.8/16.8 | 16.7/16.7/16.8 |
| CPU action-render submission p50/p95/p99 ms, 12 samples | Not sampled | 1.6/2.8/2.8 | Not sampled | 1.5/2.3/2.3 |
| Renderer info calls/triangles (reported snapshot) | 3/1146 | 52/2322 | 3/1146 | 52/2322 |

Idle rAF measures browser callback cadence, not scene GPU rendering; event-driven draw on controls and resize, no continuous frame loop. Submission includes CPU state/geometry/render call, excludes GPU completion/input-to-photon. Small samples, no performance superiority, 60 FPS or physical phone claims. Added detail increases reported draw count; future instancing and physical-device testing prioritized.

## Dated industry scorecard — aircraft walkaround
Benchmark: released Microsoft Flight Simulator 2024, official hosted iniBuilds JN4 manual p.5 (Nov 2024) https://flightsimulator.azureedge.net/wp-content/uploads/2024/11/JN4_Jenny_FS24_Manual.pdf#page=5 documents actual interactive aircraft surfaces and tire status. Documented features only, not measured side by side; no purchased simulator, copyrighted asset or UI reused. Settings/hardware on commercial title unknown, no comparable performance measurements. Score **0** absent; **1** basic; **2** bounded capability with direct evidence; **3** measured comparable leading implementation; **U** unverified. No 3 or industry-leading result asserted.

| Rubric | Local baseline → reserve | Industry relationship |
|---|---|---|
| Photorealism/material/geometry | 1 → 1: procedural low detail, original cart, indexed board geometry | Below documented detailed airframe model |
| Lighting/shadows/reflection/atmosphere | 1 → 1: directional shadows/standard PBR; no HDR/GI measurements | Below aspirational target; commercial metrics U |
| Characters, rigging, animation | U → U: no avatar; indexed mechanical rolling/mast only | Below documented avatar walkaround and movable airframe surfaces |
| Camera and staging | 1 → 2: overview + cart close-up verified | Below free walkaround |
| Game-feel, task depth, input | 1 → 2: action-based alignment, fault isolation, missing target | Below real modeled component interactions; no latency comparison |
| UI/navigation/onboarding | 1 → 2: school link, instructions, responsive controls | U commercial equivalent |
| Accessibility/reduced motion | 1 → 2: keyboard/touch, labels/status, reduced motion, context fallback | U actual screen reader and commercial comparison |
| Frame pacing, load, memory | U → 1: software measurements, build and render snapshots | U comparable hardware/settings/load/GC |
| Audio | U → 1: written fallback and optional local TTS; no actual listening | U |
| Save/recovery | 1 → 1: bounded session-only record/reset; reload required after context loss | U comparative |
| Network/multiplayer/reliability | U → 1: no external requests, deliberately single-user only | U comparative |
| Real-world map / casino receipt | N/A | Other portfolio rows unchanged |

Verified local improvement: actual spatial board alignment and synthetic measurement/fault rather than a simple inspect button. Not a claim of physical validation or comparative industry win. Full site build, graphics CI, hardware GPU/mobile, accessible assistive-tech, audio listening, real calibration, instructional approval, and normal-game regression remain release blockers. Coordination: separate #279 and #281 retained; #348 aircraft-engine and #349 transport work are distinct; shared school menu/matrix edits must be reconciled in later authorized integration. 27-row matrix updated, next oldest eligible ATC. No changes to ordinary flight physics, casino, maps, live feeds or production. 

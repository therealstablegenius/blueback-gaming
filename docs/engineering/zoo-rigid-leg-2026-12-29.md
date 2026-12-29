# Zoo & biosecurity — fixed-length original articulated toy rig
2026-12-29 04:47 CST | **reserve only** | specialist: independent zoo specialist + Simulation Standards & Graphics lead.

## Exact lineage and release gate
School `school/simulation-laboratory-rooms-20261226` = `194eb8022aa24a0db9316f13481be3345e9e14d1` and CDL roster branch = `ed32a26704756eaf04a8c0181f5171a1bb3039cf` inspected with SIMKIT.md and roster. Main = `0de1b22e08a82f660b7c8807d7bea73c56a80009`; unchanged since prior audit. Stacked only from exact #386 `2e8528b531da219f5e89c4bde94bcce2b1f1d70c`, two commits ahead of isolated school base, no inherited workflow changes. #321 and #386 already enhance this room. No changes to normal game, map, assets on hosting, casino, audio, auth, payments or feeds. Parent branch verified. Prior school workflows reviewed, production triggers not applicable to this reserve name/PR target; new workflow exact reserve target/head, read-only checkout, loopback QA only. No deployment/merge/main push. Main Cloudflare run 52480661873 success; Azure run 52480661885 failed; not evidence of rendered production. Direct live retrieval unavailable through current browser/search environment, not a proven outage. Prior 139 historical source/alias inventory entries carried, no new live route verified.

## Requirement / independent baseline
ZOO-RIG-1: preserve original neutral skeleton, four hip/hoof positions, gait path, scripted refuge/left/right profiles, original meshes/materials and all existing action/record/fault rules. Rigid bone length must not telescope. Original implementation keyframed knee y,z and scaled a unit cylinder. Independent specialist sampled all 4 legs at 120 Hz, six seconds (721 samples × 4); reproduced separately in V8 exact parent math. New knee is positive-local-z intersection of circles centered at original hip and foot. Lengths hypot(.45,.12)=0.4657252408878 and hypot(.44,.12)=0.4560701700397 local model m; uniform animal scale .55 unchanged. Transform via pre-existing Three r170 quaternion, fixed-height cylinders with unchanged radii/materials. No real species, masses, contact force, joint constraints, biological parameters or real keeper/operating advice. No new assets or dependencies.

| Metric (local model m) | Exact #386 baseline | Candidate V8 analytical |
|---|---:|---:|
| Upper segment min–max | 0.402292348–0.504223297 | 0.465725241–0.465725241 |
| Lower segment min–max | 0.378506305–0.507054238 | 0.456070170–0.456070170 |
| Peak-to-peak / neutral | 21.89% / 28.18% | below 6e-16 m absolute span |
| Max length residual | varies | 2.7756e-16 |

Dimensions are fictional. Reachability proof: d in [.75,hypot(.89,.24)] = [.75,.9217917335], max reach .9217954109, only ~3.68e-6 m margin near full extension. Clamp numerical radicand only; near extension knee speed can be sharp; no guarantee of physiological smoothness or biological validity. No trajectory, hoof path or training state changes. Check all three profiles, 60/120 Hz/.013 s, continuous cycle sampled at .0001 local m, neutral and mirrored motion, unchanged report. 20/20 exact inherited/additional callbacks passed through V8 assertion adapter; not native Node. New native Three endpoint test uses exact shipped orientation and cylinder function, both endpoints and unscaled geometry through 721 frames × 4 legs × 3 profiles. Browser test captures actual desktop/touch reduced-motion and context loss, obstruction/record/refuge/export; screenshots in CI artifacts if run succeeds, not yet inspected. Actual hardware/listening/AT/physical mobile not available. No new input or globally injected telemetry; no user PII.

## Industry scorecard (Zoo & biosecurity / fictional miniature)
Reference: Frontier's released Planet Zoo PC (official [keeper/habitat reference](https://customersupport.frontier.co.uk/hc/en-us/articles/25598866629532-Launch-crashing-or-performance-issues-with-Planet-Zoo-on-PC), [offline/platform support](https://customersupport.frontier.co.uk/hc/en-us/articles/25599103112348-Planet-Zoo-on-Steam)). Documented habitat staffing, feeding/enrichment, cleaning, welfare and franchise/offline distinctions exceed this tiny scripted three-choice lab's scope, not a matched visual/performance test. No purchase or existing licensed assets copied. Scale 0 absent, 1 schematic, 2 repeatable local evidence, 3 validated intended use, 4 matched superiority evidence, U unverified. Grade local achievement separately from comparison: O outperforming, C comparable, B below documented scope, U unmatched.
| Axis | Blueback baseline → candidate | Benchmark |
|---|---|---|
| Material realism / geometry | 1→1 original procedural torso, no species calibration | U |
| Lighting/reflection/shadows/atmosphere | 1→1 simple light unchanged; no GI/HDR calibration | U |
| Anatomy/rig/motion | 1→2 analytical invariant; no biological calibration | U |
| Camera/cinematic effects | 1→1 unchanged | U |
| Gameplay depth, feel | 2→2 physical fixture/interlock/scripted observation, not full zoo management | B documented scope |
| Input latency/frame timing | U→U actual device; paired software CI pending | U |
| Load/memory/device scale | U→U | U |
| Desktop/mobile controls and onboarding | 2→2 prior software desktop/touch evidence, current rerun pending | U |
| Accessibility/reduced motion | 2→2 prior reduced motion emulation; actual AT not verified | U |
| Audio/narration | U→U actual listening not verified | U |
| Save/recovery | 2→2 local export and fail closed context loss prior evidence; no persistent save | U |
| Network/multiplayer/reliability | 1→1 local standalone (not multiplayer); full shared gates unknown | B for scope, U performance/reliability |
| Georeferencing / casino receipt | N/A | N/A |

Run `node --test school-simulators/zoo-room.test.mjs school-simulators/zoo-leg-geometry.test.mjs`; then all school/Institute tests. `node school-simulators/build.mjs`; copy exact preview and replace only two changed files from pinned #386 (workflow documents commands). Run `python school-simulators/zoo-fixed-leg-browser.py` with Chromium/ANGLE SwiftShader. Desktop 1280×800, mobile touch/reduced-motion 390×844, DPR 1, 60 RAF samples after warmup, renderer and buffer dimensions logged; software only. Same setup draw count targeted, no FPS claim. Screenshot detail times recorded, not pixel-locked. Exact CI results will be attached in PR comment; no actual performance comparison or industry-leading claim until comparable evidence.

Standards: [NASA-STD-7009B Change 1, active 2024-03-05](https://standards.nasa.gov/standard/NASA/NASA-STD-7009) public credibility principles only, no certification. [Three Quaternion](https://threejs.org/docs/pages/Quaternion.html); existing pinned Three r170 MIT verified prior pass, no new library or redistribution. Physics partial geometric only; spatial partial toy axes; synthetic render partial; agents unchanged scripted; distributed and atmosphere N/A; VV&A and hardware partial. No licensed standard/protocol/solver adoption. Matrix: docs/engineering/simulation-standards-coverage-20261229-0447-zoo.json. Next eligible swim; keep all regular-game opt-in integrations in reserve.

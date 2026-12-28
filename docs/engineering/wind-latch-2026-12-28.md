# Wind energy lab — energy-consistent virtual latch
2026-12-28 04:57 CST · Blueback Simulation Standards & Graphics Engineer · Wind specialist rotation

**Reserve only.** Exact parent draft #315 at `393e0145ce376ad2701708e8c99dca329a3b9ee9`; school base `194eb8022aa24a0db9316f13481be3345e9e14d1`; main inspected `992dfea289b87ef71f1d5c8d1f72a3321579e101`. Stacked reserve because this room is not on school or main; no merging unrelated work. Current roster and SIMKIT.md reread; wind oldest eligible following maritime duo #373. Independent wind specialist reproduced the parent behavior and reviewed the same-tick correction. Only three existing wind files changed; original Blueback geometry, materials, camera, controls, optional local narration, shared game and school menu untouched. No assets, paid dependencies, data or feeds added.

## Requirements, method and evidence
Parent near-stop completion freezes the rotor at nonzero angular velocity and residual kinetic energy. It was designed to allow a near-stop observation, but "held" text and frozen mesh could imply exact rest. Candidate uses a **fictional idealized latch** at the existing classroom threshold. Continuous hold damping and final constraint loss are distinct subsets of cumulative mechanical loss, not electricity. At latch, preserve rotor angle, simulation tick, generated energy and signed rotor work; transfer K=0.5 I omega² into loss, zero speed and transient powers. No changes to driving equation, inertia, damping, threshold or time step. Original parameters are fictional classroom assumptions, not wind-turbine specifications or operational guidance. No actual industrial fault isolation, safe clearance, aerodynamics validation or certification.

| Requirement | Evidence |
|---|---|
| W08: Complete only at eligible, finite, nonnegative fault state | Shared core/UI predicate, state rejection and unchanged state tests, early rejection in browser |
| W09: Residual energy accounted once at unchanged phase/time | Paired parent and candidate fixture, 60/120 Hz, repeat/reset rejection |
| W10: Distinguish hold and latch energy; show exact rest and status redundantly | Readable numeric meters, green visual status plus text, JSON; desktop keyboard and emulated touch |
| W11: No movement after latch, context-loss and no-WebGL fail closed | Targeted tests and actual browser context loss/reload; no permanent student records |
| W12: Existing school and normal gameplay preserved | 28 school action/shell checks and emulated mobile triple controls; ordinary game runtime not tested |

Deterministic sequence: synthetic 6 m/s airflow + fictional lamp for 5 s, then fault until the existing virtual near-stop threshold. At 60 Hz, fault takes 541 ticks (9.01667 s); 120 Hz 1082 ticks. Identical pre-latch numbers between parent and candidate. Parent after record retained 0.04998094946 rad/s and 0.01748666716 J at 60 Hz; candidate 0 rad/s and 0 J, with exactly 0.01748666716 J separate latch loss. At 120 Hz latch loss 0.01748743250 J; electric energy 91.87594293 / 91.87616450 J unchanged at either step size. Candidate absolute residual <2e-11 J in these two sequences. Numerical self-verification only; no empirical calibration, actual braking stress, thermal model, or convergence claim beyond two samples.

Reproduction: `node --test school-simulators/wind-room.test.mjs school-simulators/wind-latch.test.mjs` 17/17. Exact parent core supplied to `node school-simulators/wind-latch-benchmark.mjs path/to/parent/wind-core.js`. School + Institute suites 118/118, exact parent 110/110, eight new tests. School-only build: 63 base assets, 75 files in preview; 23 specialist rooms plus five bonus configurations. Build parent and candidate separately with `node school-simulators/build.mjs`; place parent output as baseline-preview and candidate as dist-school-preview, then run `python school-simulators/wind-latch-browser.py` (Playwright Chromium; optional CHROMIUM_EXECUTABLE). Run `node school-simulators/immersive-browser.mjs` against candidate local preview as specified by its script; 28 3D route/action and mobile truck checks passed. Evidence directory below, no production writes.

Browser: Chromium 158.0.8127.0, ANGLE SwiftShader software Vulkan on virtual AMD EPYC 9V74, DPR1. Desktop 1280×800 canvas 760×520; emulated reduced-motion touch 390×844 canvas 364×340. Parent and candidate both completed actual keyboard/touch interactions. Different wall-clock input timing, so browser energy values not like-for-like physics comparison. Desktop candidate latch 0.01713110 J, mobile 0.01625939 J; both exact zero angular speed; parent retained 0.04862326 and 0.04604574 rad/s. No page errors/external requests in paired exercise. Screenshots inspected; original deliberately simple geometry, not photoreal. Local export works, context loss disables credit/export, reload resets. No-WebGL fails closed.

60 requestAnimationFrame intervals after 12 warmup, ms p50/p95/p99, one run per profile; not GPU frame render times or guarantee:
| Profile | Parent idle | Parent active | Candidate idle | Candidate active |
|---|---:|---:|---:|---:|
| Desktop | 16.7/16.7/16.8 | 16.7/16.7/16.8 | 16.7/16.8/16.8 | 16.7/16.7/16.8 |
| Mobile reduced motion | 16.7/16.7/16.8 | 16.7/16.7/16.8 | 16.7/16.8/16.8 | 16.7/16.7/50.1 |
Mobile active tail exceeds 16.67 ms goal. Sample too short to infer performance change; physical device, GPU, memory, load, GC, input-to-photon and listening remain unknown.

## Dated scorecard and sources
Reference: released PC energy engineering game [Green With Energy](https://store.steampowered.com/app/890890/Green_With_Energy/) documents grid design, multiple renewable sources, weather/biome adaptation, storage and leaderboards. Feature-depth below this broader game; no matched hardware/resolution run, no purchase, no art/code copied, no direct quantitative comparison. Not a demonstrated market leader or exact micro-rotor equivalent. Closest public browser instructional reference [DOE Explore Wind Turbine](https://www.energy.gov/cmei/systems/explore-wind-turbine) describes component anatomy; [OpenFAST v5.0.0](https://github.com/OpenFAST/openfast/releases/tag/v5.0.0) public Apache-2.0 engineering package and [drivetrain theory](https://openfast.readthedocs.io/en/dev/source/user/simplified_elastodyn/theory.html) conceptual generalized angular motion only; [ServoDyn](https://openfast.readthedocs.io/en/main/source/user/servodyn/input.html) for distinction between controls and structural modeling. No software adopted; industrial coupled analysis far beyond this model. [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) 2024-03-05 guidance for traceability only. No conformance assertion. Other domain status in matrix.

Scores: 0 absent, 1 basic, 2 evidenced classroom demonstration, 3 independently comparable industry-grade performance; U unverified. Scope-specific, not normalized consumer score.
| Dimension | Parent → candidate | Cross-product judgement |
|---|---|---|
| Photoreal/material | 1→1 | Below aspirational high-end fidelity; comparable title metrics U |
| Geometry/scale/detail | 2→2 | Original miniature; DOE component breadth below, dimensional validation U |
| Lighting/GI/reflections/atmosphere | 1→1 | Basic; leader measurements U |
| Animation/rigging | 2→2 | Exact rest now consistent with state; no blade flex; title U |
| Camera/cinematic | 2→2 | Two functional views; title U |
| Gameplay feel/depth | 2→2 | Energy/fault action loop; broader grid gameplay below documented PC title; latency U |
| UI/accessibility/onboarding | 2→2 | Distinct loss and held state, keyboard/touch/reduced motion; assistive technology U |
| Frame pacing/load/memory | U→U | Local measured software rAF, mobile active p99 below target; comparable cross-title U |
| Audio | U→U | Existing optional narration; listening U |
| Polish/save/recovery | 2→2 | Local export, fail closed; reload needed; title U |
| Map fidelity/network/multiplayer | N/A | No shared map/network; game integration U |

Outperforming: none demonstrated; comparable: no matched measurement; below: documented grid-management breadth and aspirational fidelity targets; remaining cross-title metrics unverified. Portfolio inventory historical #272, 27-workstream matrix updated only wind; no claim all 110 historical navigation entries retested. Next blacksmith decorative nonweapon lab; wind next milestones real-device repeated tests, geometry/component detail, validated source parameters and opt-in I-70/KC compatibility. No questions in physical lab.

## Release
Public read-only HTTP route checks (see evidence) returned 200 at home, school, generic wind, KC3D, Truth Ave, I70, Diesel, London, Train, River Run, casino floor, Killa City, health and build; dedicated reserve wind room and /arena and /oracle aliases 404. No live rendering or gameplay claim. Current main Cloudflare 52256796418 and Azure 52256796235 failed; school QA 52068503543 failed; earlier isolated school deploy 52068503539 success. Sparse full build stops at local unstaged media/afrotron-promo.mp4; not evidence of remote missing asset. Full clean checkout/ordinary games, production graphics, device, audio and release gates remain blocked. No claims of real hardware 60 FPS or physical validation.

Prior exact workflow audit: 24 main and 25 school workflows; main since audited head 212e496872b822cc247ef0f06e7030217cdaad50 has zero workflow changes; parent vs school has no workflow changes. Production refs main, Azure/release, and exact school release ref do not match reserve branch. Draft stacked against #315 only, no deployment, no main/school changes. No cost, no new credentials.

# Show-Me Bullet graphics scorecard — December 25, 2026

## Production and source

The public lobby linked Show-Me Bullet, and [/train](https://bluebackgaming.com/train) redirected to the published train HTML with HTTP 200. The public [build manifest](https://bluebackgaming.com/build.json) reported commit [23c2c7c97bc1](https://github.com/therealstablegenius/blueback-gaming/commit/23c2c7c97bc15721feed5a3284ba8c89a336fb1c). The live train module, stylesheet, cab module and physics/trivia core matched Git blob hashes at that commit. This is a public asset check. Full mission, account, network and production audio coverage are unverified.

The train runs a procedural railway beside a spline through I-70 anchors. The 95 m offset is game geometry. The experience's trivia driving loop is intentionally fictional. No corridor error statistics or railway survey checks were made. Existing low-tier cab station lighting, geometry, transparent windshield and procedural material appearance were observed in the local comparison. Artwork and geometry came from the existing repository. This patch adds no assets.

## Candidate and method

The component previously redrew its 1024×512 cockpit canvas at the display cadence even when its visible data had stayed constant. The candidate skips the draw and texture invalidation only when all rendered values, arc endpoints, colors and warning visibility are identical. It preserves the existing 100 ms scheduling and physical lever update. For a fully stable display this saves one potential 2 MiB RGBA level-zero upload per skipped update. Actual driver transfers, mip costs and GPU memory are unmeasured.

Run the paired test using the workflow or with Node 24, installed Chromium/Playwright, built casino assets, the baseline files at the commit above, and candidate files. Use the `BULLET_ROOT`, `BULLET_BASE`, `BULLET_CANDIDATE`, `BULLET_PLAYWRIGHT_ROOT`, and `BULLET_EVIDENCE` environment variables from the workflow. The test opens the train through the regular HTML, starts an offline eastbound ride, applies one power notch, brakes, tests touch cancellation where applicable, and switches to chase. It uses a fixed simulation clock and RNG, local assets, software WebGL, muted audio and no aerial imagery or live network dependencies. Force 60 steady display updates and 12 state transitions including a fractional speed arc, thermal and slip thresholds, signal color and text, and the reduced-motion warning.

## Measured local results

Headless Chromium 158/ANGLE SwiftShader on an AMD EPYC 9V74 host. Low quality, emulated DPR 1. Local build asset tree with baseline train cab, train module, stylesheet, and core matching the live files. Software frame samples time JavaScript rendering and a WebGL finish after one warmup. One visit per profile and five samples per variant, so load and timing differences are noisy.

| Profile (CSS → framebuffer) | Steady texture invalidations | Warm script + finish median | Local start readiness |
|---|---:|---:|---:|
| Desktop 960×640 → 720×480 | 60 → 0 | 15.5 → 21.5 ms | 6.34 → 4.75 s |
| Portrait 390×844 → 292×633 | 60 → 0 | 28.2 → 21.4 ms | 6.44 → 5.60 s |
| Landscape 844×390 → 633×292 | 60 → 0 | 19.3 → 22.6 ms | 5.83 → 5.02 s |

The initial display and all 12 transitions in each profile were pixel-identical. Each changed display updated once. The resulting position and velocity from the same power input matched. Both emulated mobile profiles released the brake on touch cancellation and changed camera. Steady invalidations are a component count, and these timings do not establish a performance win.

## Benchmark and ratings

Scale 0 = broken, 1 = rudimentary, 2 = functional with clear gaps, 3 = polished, 4 = credible photoreal and independently verified across device profiles, 5 = demonstrably leading on this metric. U = insufficient evidence, N/A = outside this scene. This pass uses a released native PC genre reference, [Train Sim World 7](https://support.dovetailgames.com/hc/en-us/articles/35735377213458-Train-Sim-World-7-FAQ), and a mobile genre reference, [Train Simulator PRO USA](https://play.google.com/store/apps/details?id=com.mageeks.trainsimulatorprousa). Reference results are documented capabilities, with no matched hardware or hands-on session. No metric is established as outperforming or comparable.

| Metric | Blueback baseline → candidate | Comparison and backlog |
|---|---|---|
| Materials and photorealism | 2 → 2, low tier, broad matte surfaces and simple cab trim | Below documented PC rendering breadth. P1 original reference-based cab materials, interior detail and normal maps. |
| Geometry, environment, map fidelity | 2 → 2 for observed station; map U | Below documented native scene/LOD breadth. P1 anchor and alignment validation with mapping worker, station signage, model scale, quilted ground transitions and streaming LOD. |
| Lighting, indirect illumination, reflections, atmosphere | 2 → 2 at low tier | Below documented TSW7 shadow/LOD and enhanced lighting options. P1 calibrated daylight and desk exposure, profile glass against actual low/high GPU measurements. |
| Characters and rigging | U | Confirm passenger or character coverage in representative shots. |
| Camera and cinematic staging | 2 → 2 for cab/chase | Geometry and FOV remain partial comparison. Check trackside and sky, cockpit stability and lower-end landscape framing. |
| Game feel and input | 2 → 2 for basic desktop/touch interaction | Below documented simulation breadth (beginner/full modes, accessible driving aids). Physical latency U across all tiers. |
| UI, onboarding, accessibility | 2 → 2 for visible speed, brake and signal text, preserved reduced-motion alert | Below documented HUD personalization. P1 test sustained quiz readability, keyboard and assistive-tech access. |
| FPS, pacing, load, memory | U → U; steady-screen invalidation reduction independently counted | P0 test warm/cold on real GPU and phone with p50/p95/p99 presentation times and memory. 60 FPS is a target. Short local script submission and finish timings cannot establish frame pacing or rank. |
| Reliability, audio, save/recovery, online | U → U | P0 first complete ride/retry, listening test, two-guest question sync/reconnect, missing imagery fallback; coordinate network/release testing with stability worker. |

## Release status

The browser evidence checks component-level pixels and driving interactions with no real wagers or private accounts. The wider scene screenshots are illustrative: procedural background variation can change full-frame pixels between sessions. Physical GPU, representative mobile hardware, real listening and production smoke remain open. Draft only.


## 12:50 CST refresh on current main

Live manifest and train route served on December 25, 2026, with exact cab and train blobs from current main `403f1f2d16cba1fdfeb46145eecdfc2241d24573`. The earlier paired regression [run 51809791381](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51809791381) passed 207 release tests, five SaaS tests, and all three browser profiles. [Paired screenshots and measurements](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51809791381/artifacts/17858540603). The general graphics gate [51809793017](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51809793017) also passed. This refresh preserves the exact runtime change and adds comparisons of the normal-motion warning blink and lever rotation. No claim of physical hardware performance, latency, audio quality or leader superiority.

Reference supplement: [Dovetail controls guide](https://support.dovetailgames.com/hc/en-us/articles/36105734473234-Train-Sim-World-Controls-Guide) documents beginner controls and console/PC controls; [RailDriver support](https://support.dovetailgames.com/hc/en-us/articles/36143989872914-RailDriver-Desktop-Controller-for-Train-Sim-World) documents dedicated PC cab controls. Physical-cab controller support and comparable accessibility/latency remain unverified here.

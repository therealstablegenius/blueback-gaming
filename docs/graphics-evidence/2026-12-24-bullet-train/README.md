# Show-Me Bullet / Bullet Train — rotation, 2026-12-24 23:44–23:49 CST

## Scope and evidence
- Live: [train entry](https://bluebackgaming.com/train) resolved to [Bullet Train](https://bluebackgaming.com/casino-floor/bullet-train.html). Cloud Chrome screenshot 1363×936 image pixels, desktop layout; GPU, actual device DPR, browser build and hardware not exposed. Screenshot observed at 23:44 CST in audit conversation; no durable paired candidate screenshot.
- Menu rendered: night/snow roadside, faceted foliage, simple bus, low-contrast distance horizon; title, directions, riders, trivia/penalty description, expanded W/S, Space, X, H, V and 1–4 controls readable. Toggled online checkbox OFF and expanded Controls; both acknowledged. Radio off; no account, GPS permission, wager, reward or network ride. Ride not started: start calls jukebox and run selects music; we did not initiate protected music playback. No live cab, alternate camera or touch interaction claim.
- Current source inspected at [f795cf33](https://github.com/therealstablegenius/blueback-gaming/commit/f795cf3354188058d53bebfc25f471450b7b7630). All five selected train file blobs (cab, main game, core, CSS, HTML) matched local baseline 8d00b930 byte-for-byte. Local full build executes on that older checkout and is not full exact-main test. The candidate branch starts from refreshed main only if these touched blobs still match.
- Original design: futuristic trivia rail game, not a model of an existing commercial train or a claim real 600mph passenger railway exists. No new external assets/costs. Existing USGS attribution retained. GPS is virtual route anchoring, not player location: source samples spline between I-70 anchors, offsets track 95m; terrain is flat, towns approximate and bridges/stations procedural. Do not infer surveyed accuracy or a real rail route.

## Nine-axis quality baseline
Scale: 0 broken, 1 rudimentary/material gaps, 2 functional but below target, 3 polished with integrated evidence, 4 measured comparable leader, 5 measured above peer; U not verified. Scores are engineering judgments of limited live menu and source, not industry percentiles. No candidate score uplift until rendered and interaction-checked.

| Axis | Current provisional score /5 | Evidence / exact deficit |
|---|---:|---|
| Photorealism/material fidelity | 1 | Road texture and basic traffic visible; simplified trees, flat landscape; source metal/rough surfaces and high-detail synthetic PMREM, not captured HDR or scene-correct reflections. Cab/trains not visually inspected. |
| Geometry/scale/environment | 1 | Sparse stylized foliage and simple bus; source metric 1.435m rail gauge, train mesh profiles, I-70 spline, flat farmland and approximate towns. Landmark/terrain accuracy U. |
| Light/GI/reflections/shadows/atmosphere | 1 | Rendered dark fog/snow backdrop. Source has sun/hemisphere, weather and optional shadows; dormant zero-intensity headlight at origin, no active beam, no verified GI, obstruction or indirect light. |
| Anatomy/rigging/movement | U | Source cow box geometry and rotating axles; no character or motion validation. |
| Camera/effects/staging | 2 | Menu orbit visible, source four views and portrait FOV adaptation. In-play stability, transitions and shake U. |
| Game-feel/input | U | Controls discoverable; feel, brake timing, quiz feedback and latency not executed. |
| UI/legibility | 2 | Desktop menu text readable at observed resolution; native checkbox and expanded controls worked. HUD, touch, screen reader, low-vision and reduced-motion execution U. |
| Frame pacing/load/memory/scalability | U | Source quality tiers, software detection, instanced decor, chunked track; no measured timings, memory or device. |
| Polish/regression safety | 2 | Entry and two menu actions observed; no full ride, restart or regression proof. |

Scored axes 6/9, total 9/30 on those axes only; do not average unverified items into a portfolio score.

## Peer benchmarks (released, PC; not purchased or executed)
- [Train Sim World 6, official released-game feature list](https://react.dovetailgames.com/live/train-sim-world/articles/article/train-sim-world-6-play-now): named locomotives, fault handling (including lighting), platforms, temporary speed limits, announcements and settings.
- [TSW6 feature guide](https://live.trainsimworld.com/news/6-things-tsw6): lighting and wiper faults with remediation, configurable service variation. [Derail Valley official](https://www.derailvalley.com/): route, locomotive work and progression across its open world. Both useful PC reference, neither same browser/platform or comparable hardware. Blueback intentionally mixes trivia with rail driving; no attempt to copy assets, routes, train designs or interfaces.
- [Three.js SpotLight documentation](https://threejs.org/docs/pages/SpotLight.html): directional cone, candela intensity, finite distance, penumbra and decay; this is an appropriate web technique, not evidence of a commercial benchmark win.

| Metric | Classification | Comparison evidence / next reproducible method |
|---|---|---|
| Materials, model detail, animation | U | Peer images/docs vs Blueback menu only; capture matched cab/chase/station at 1920×1080 native on named GPU and settings; assess original materials, geometry and animation. |
| Functional lighting | Below *documented feature target*, not measured picture quality | TSW6 explicitly models lighting faults and restoration. Blueback source headlight had zero intensity with no updates; scope is visually working beam, not new gameplay faults. |
| Gameplay depth / feel | U | TSW6 runs services/faults, Derail Valley careers; Blueback trivia is different. Test independent campaigns, throttle/brake responsiveness and repeated route runs, without transactions. |
| Input latency, frame time, stability | U | Same hardware, resolution, quality and scene, 3×60s traces after warm-up; p50/p95/p99 CPU/GPU frame times and dropped frames, input-to-present with high-speed camera; 60 FPS target 16.67ms. |
| Load, memory, recovery, reliability | U | Cold/warm cache 3 trials, navigation-to-interactive, JS heap/texture allocations, context loss and restart. No destructive live testing. |
| Desktop/mobile controls, onboarding | U | Desktop menu controls verified only; compare instruction discovery, input sequences, completion and device support. Test 390×844, 844×390 and desktop with named device; distinguish emulation. |
| Navigation/accessibility | U | Keyboard traversal, actual screen reader, contrast, 44px targets, reduced motion, quiz and steering simultaneously. |
| Audio/voice | U | No listening; verify original effects and narration on actual hardware, opt-in radio, accessibility captions and mute. |
| Save + multiplayer/network | U | Local offline toggle worked, no network or save/recovery test; lawful controlled two local clients, disconnect/reconnect and state continuity, no real account or wager. |
| Georeferenced fidelity | U | Compare sampled virtual anchor/curve/bridge against licensed public centerlines/terrain in common CRS; report median/P95 distance and elevation, distinguish fictional track. |
| Demo / receipt clarity | N/A for this pass | Not casino cabinet. Train menu lists AFK; no credit or payout exercised. |

Outperforming: none measured. Comparable: none measured. Below: documented functional headlight gap only, not a measured peer performance ranking. Other peer metrics U. Real GPU/mobile/audio/gameplay and comparable leader evidence remain pending.

## Candidate: directional train-owned light
Previous source creates a PointLight with intensity 0 at scene origin and never updates it. Two existing visible nose lenses do not cast an actual beam. Candidate replaces the inactive point with one stable, shadowless spotlight and separate target in scene. It follows the lead in either heading, projects beyond the 22.45m nose toward rail height (1.69m), even when the lead mesh is hidden in cab view. Bounded 260m range, 12° half-angle, 0.6 penumbra, inverse-square decay 2. Daylight curve 4,000–120,000 cd is a chosen tuning range, not measured locomotive headlamp photometry. Zero intensity outside a running, non-derailed phase, stable object avoids light-count toggles. No extra shadow map; potential light leakage/overbrightness and shade cost need GPU/visual verification. Not volumetric, GI, reflection, or safety simulation. No assets purchased, no source changes to train physics, quiz, wallet/payout, narration/audio, GPS, backend, input, or multiplayer.

Test: `npm run build:casino && node --test deploy/test-bullet-train-headlight.mjs`. Built-module CPU scene graph, not WebGL pixels: 4/4 passed; 5 headings include both directions and hidden lead; 7 daylight points, 1 bounded no-shadow light, exact target tracking, state gating and built wiring. New test does not run automatically in existing main test scripts. Existing `node --test deploy/test-train-question-voice.mjs` blocked launching Chromium (missing headless shell executable), not a demonstrated game failure. No candidate/browser before-after or actual game performance measured.

## Priority and release decision
P0: Test paired built baseline/candidate screenshots at /train?sky=night&wx=clear and ?sky=day&wx=clear, cab/chase/trackside/sky, both directions, low/high quality and reduced-motion. In controlled local test avoid music and online/network, check HUD and narration unaffected; inspect shadowless light spill, snow exposure, fallback GPU load. Do not use real funds. Record actual hardware, browser, DPR, CSS and framebuffer size, GPU renderer, timings and visual comparisons.
P1: model original detailed foliage/terrain/rolling stock using metric references; draw/stream actual sourced terrain while preserving physics and track geometry; art-directed material/indirect light; improve input latency and mobile accessibility as verified. P2: cooperative trivia onboarding/network reliability handoff to stability owner.
Do not merge or deploy: concrete state tests only; actual WebGL, physical devices, audio and broader live interaction incomplete. No code shared with GIS, story, casino, THE DON or stability worker.

Local older-checkout build passed; engine 2/2, release 172/172, SaaS 5/5; combined with new CPU 4/4 = 183 passing assertions across these suites. Voice browser check not executed because Chromium could not launch. `git diff --check` clean. Main candidate CI and physical test remain pending.

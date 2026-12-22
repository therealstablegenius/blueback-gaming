# Start Yo Diesel — December 22, 2026 (CST)

## Scope, provenance and method

- Live /start-yo-diesel redirected to /casino-floor/diesel.html on build 7bd519ec3547. The initial live local-demo board loaded and the roll animation started; no production freight was completed, no wagers or funds exercised. Baseline HTML, CSS, JS and core assets downloaded from the live host matched the full build of that commit byte-for-byte. Current main fdce041a191ce89109abb1c301a19d08bd3bdc34 was synchronized before testing; its KC traffic, buses, driving/garage and associated tests are preserved.
- The new truck kit is original, authored from metre-scale procedural sections (not scanned or licensed commercial artwork). Paint, tires, trim, glass, dashboard, radiator, mirrors, tandem wheels and trailer fittings have their own surface descriptions. The low tier uses diffuse/roughness approximations; high adds an original synthetic equirectangular gradient probe, not captured HDR or actual scene reflections/GI. Existing board art, PBR road assets, sky/weather, depot layouts and existing audio remain in place. No purchases. Benchmarks: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), [Epic's Vehicle Art Setup](https://dev.epicgames.com/documentation/en-us/unreal-engine/vehicle-art-setup-in-unreal-engine?lang=en-US), as technique references; no proprietary assets reproduced.
- Local full build, disposable local server and isolated browser contexts. No production API, WebSocket or external traffic. Day/clear; test fixture supplies repeatable seed before the actual dice roll and quiz. Only lab instrumentation exposes state, freezes automatic RAF, advances the decorative dice timer, stages arrival at the chosen depot and advances the existing simulation while holding a real keyboard or emulated CDP touch input. This is not evidence that an entire 2.2-mile delivery was driven in real time. Keyboard/touch camera switch and actual yard dog, quiz answer, and resulting local simulated ledger observed. Same six/six roll, Chicago route, $50,000 starting simulated cash, $80,000 freight, $10,000 quiz answer, final $140,000. No change to core rules, physics, RNG distribution, wagering, rewards, audio, auth, wallet, backend or production data.
- Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader software rendering on shared AMD EPYC 9V74 x86-64 VM, not physical phone/graphics hardware. CSS viewports 960×640, 390×844, 320×568 (DPR 2), 568×320 respectively; actual drawing buffers listed below (compact pre-change DPR capped to 1.75). Each frame probe performs one warmup and four synchronous render + GL finish + 1-pixel readbacks; reported upper median is the larger of the two central values. Staged samples are not end-to-end interactive frame/latency or sustained FPS. Single initialization per profile; noise from cloud VM and texture compilation. No memory or physical GPU, thermal, loading-network or sustained 60 FPS claim.
- Four paired auto-quality reduced-motion profiles. All actual candidate buttons hit-tested at 44 CSS pixels or greater and inside viewport, driving/camera and drawer controls exercised. Multi-touch gas+steer and cancellation verified, keyboard drag verified. Original full board/drive/docking/quiz sequence passed in fixtures. Reduced motion removes board drift, dice spin/bounce, local storm particles and decorative depot flashes; shared weather effects remain outside this validation. Normal motion high-quality check separate. No complete accessibility or multiplayer certification.

## Visual comparisons

Left = original, right = candidate; screenshots of actual rendered local engine, not concept art. Same route and local start position, clear day. Chase cameras differ intentionally. Detail view uses the same lab inspection camera; all other screenshots are the playable cameras/HUD.

- [Tractor and trailer, close-up](desktop-rig.jpg)
- [Cab camera — black wall vs road view](desktop-cab.jpg)
- [Board](desktop-board.jpg)
- [Arrival at active freight door](desktop-arrival.jpg)
- [Portrait chase](mobile-chase.jpg), [compact cab](compact-cab.jpg), [landscape chase](landscape-chase.jpg)
- [Raw paired report](report.json)

## Actual default-tier software probes

| Profile | Buffer before → after | Board ms | Chase ms | Cab ms | Dock ms | Arrival ms |
|---|---|---:|---:|---:|---:|---:|
| Desktop | 960×640 → 720×480 | 146.5→130.2 | 328.3→150.3 | 346.7→122.5 | 242.7→137.4 | 294.9→106.0 |
| Portrait | 390×844 → 292×633 | 74.5→45.7 | 133.5→100.0 | 129.3→85.9 | 111.1→66.9 | 153.6→88.5 |
| Compact | 560×994 → 240×426 | 117.2→63.8 | 209.6→62.0 | 278.9→94.0 | 193.3→85.3 | 214.8→38.5 |
| Landscape | 568×320 → 426×240 | 134.6→56.6 | 99.7→53.1 | 174.9→51.5 | 106.6→35.8 | 75.9→52.3 |

Reduced resolution and shadow/geometry tiers account for much of the improvement; lower surface clarity is a trade-off, particularly compact software. Rendering the actual cab interior and putting more truck parts in view also changes draw/triangle counts. Software timing does not establish 60 FPS. High-quality real GPU profile remains the priority.

## Reproduction

Build with `npm run build:casino`. Save the four baseline assets from the matching live or main build outside dist-casino, set `BASELINE_ASSET_DIR` to that directory; install Playwright as a local dev tool, use `PLAYWRIGHT_MODULE` and `CHROMIUM_EXECUTABLE_PATH` if needed. Run:

```sh
PROFILES=desktop,mobile,compact,landscape VERSIONS=before,after node deploy/test-diesel-visual.mjs
PROFILES=desktop VERSIONS=after QUALITY=high MOTION=normal node deploy/test-diesel-visual.mjs
PROFILES=desktop VERSIONS=after FIXED_BUFFER=1 node deploy/test-diesel-visual.mjs
```

## Remaining gaps

The revised truck is still stylized, with low-complexity shape/paint, no scanned normal/roughness textures, no scene-correct glass optics, no driver anatomy or physically animated suspension, no detailed real-world assets, and a sparse repetitive environment. No industry-leading score. Next: real-scale cab and articulated suspension/reference material workflow, physically plausible lighting/reflections, weather-specific pavement, detailed depot architecture, vegetation/terrain streaming and independent physical-device performance + live multiplayer checks. Prioritize first the unmeasured Show-Me Bullet and Pinnacle Chess and newly developed Kansas City in 3D traffic/car/crowd systems, rotating back to weak city, casino props and character animation.

## Same-buffer and high-tier checks

At 960×640 actual buffer, desktop auto candidate with forced DPR1: board 216.3 ms, chase 362.1 ms, cab 339.0 ms, dock 126.6 ms, arrival 156.6 ms. Original at same buffer: 146.5, 328.3, 346.7, 242.7 and 294.9 ms. The board and chase are slower at equivalent pixel count; the automatic software tier's buffer reduction is consequential. Explicit high normal-motion desktop: 199.2, 283.2, 349.8, 185.7, 254.8 ms. High's board geometry and shadow/IBL are more expensive than the auto tier at its actual reduced buffer; comparisons have different camera/shadow settings and noisy upper median probes. High desktop and fixed-buffer passed the local keyboard drive, wheel articulation, camera drag/switch, staged arrival, yard dog and quiz. [High rig view](high-rig.jpg), [high report](report-high.json), [fixed-buffer report](report-fixed.json).

## Release gate

Full build and `npm run verify:saas`: 155 root + 51 nested + 129 release + 5 SaaS = 340 Node tests passed; 22 mock-only Peer Pay adapter checks passed, five-settlement/tamper demo SINGS/SILENT; 10 browser scenarios (eight paired plus explicit high and forced-buffer). See [regression log](regression.txt). No page errors, missing local assets or shader errors in these browser scenarios. No exact hardware performance, physical-mobile audio playback, network multiplayer, all weather or long-duration tests. Main release conditional on expected current main parent. Use existing Cloudflare workflow, no extra service creation.
a9a2a490aacdc2bba0eb2a29b58c6dba46b253f8bf67ddee9bae069b9e09ab4b  dist-casino/casino-floor/diesel.js
b08dad9dac38d38b582b0e02d063eba515a98643af2aaf9dde2573faf6fea726  dist-casino/casino-floor/diesel.css
bc727ed1113610ecb4bbb21322429ac50f7318f3eedea47b57c26fd8f7c7733f  dist-casino/casino-floor/diesel.html
e5d95448c777922e223cb765b60e736a2cd2adad68d6afe56a1eff9763741530  dist-casino/casino-floor/diesel-core.js

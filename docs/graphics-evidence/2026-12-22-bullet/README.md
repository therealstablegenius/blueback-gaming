# Show-Me Bullet — December 22, 2026 (CST)

## Scope, asset provenance and control

- Production `/show-me-bullet` and `/build.json` inspected; initial live build `f36dc21de93ac98b4a357266656dfca0e97bcf2b`. All seven downloaded train HTML/CSS/JS/core/trivia/narration files byte-matched that commit's full build. Live browser navigation timed out; no claim of successful live solo play from that attempt. Screenshots below are actual locally rendered game scenes made from the byte-matched baseline and candidate, not concept art.
- Original procedural mesh work: chamfered sectional coach shells, symmetric tapered end cars, separate painted metal, trim, rubber and windows, independent wheel/axle rotation tied to existing odometer; distinct cockpit surfaces, visible instruments and throttle; open station canopies with structural bays, columns, lights, benches and glazing; authored concrete/sleeper/fastener texture and narrow gauge rail heads/webs. No purchased/downloaded artwork, scan, AI concept plate, copied commercial asset or new external API. Buildings are fictional station approximations, not an architectural survey. The source's exact train route, stops, rules and geography remain as delivered by the street worker.
- Metallic/roughness materials follow the [Three.js PBR material documentation](https://threejs.org/docs/pages/MeshStandardMaterial.html). The high tier uses the pre-existing synthetic gradient PMREM environment, not HDRI, ray tracing, physically traced global illumination or accurate environment reflections. The fallback intentionally softens metal surfaces and omits shadow maps/PMREM. Local-origin, contiguous route chunks and per-material coach batches follow [Frustum](https://threejs.org/docs/pages/Frustum.html) and [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) guidance. The bounding sphere of moving instances is refreshed. Compare industry lighting targets with [Epic's Lumen performance guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine); Blueback is not using Lumen.
- Full local static build, disposable local server, isolated browser contexts; external requests, WebSockets, production API, wallets and wagers are blocked. Deterministic clear daylight and no external aerial imagery. A lab-only hook freezes automatic RAF/quiz slot scheduling, stages route position 15 km beyond the eastbound station (and equivalent westbound region), drives actual cameras and keyboard/touch controls, invokes a fixed next wall-clock quiz slot with seeded choice shuffle, and calls the existing train simulation for five seconds of acceleration and one second of braking. The fixture alone uses an artificial clock and seed. Correct answer uses the actual visible button and existing local credit state; no real credits. Test fixture hides an Ezmerelda nav overlay only after station capture for comparable scene framing; production does not hide it. Quiz voice auto-read is off in the local interaction fixture; separate existing narration unit tests cover voice formatting and lifecycle, not audible physical output.
- Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader on shared AMD EPYC 9V74 x86-64 VM (software rasterizer, not a physical GPU/phone). CSS 960×640 desktop, 390×844 portrait, 320×568 compact (emulated DPR2), 568×320 landscape. Three samples after one warmup per staged view: synchronous renderer.render, gl.finish and central-pixel readPixels wall-clock duration. Median is *not* FPS, p95 frame pacing, end-to-end control latency, or physical device measurement. Three.js reported triangles/calls and allocated geometry/texture counts are not unique polygon inventory or memory bytes. Initial time includes app navigation, module init and click/first staged render; network and GPU contention are uncontrolled. Reduced-motion enabled for default runs; explicit high run uses normal motion.

## Release requirements

The simulation core, 1,000-question bank and trivia narration module are byte-identical. No rules, economy, payout, auth, wallet, RNG implementation, audio backend, multiplayer protocol or street-data changes. Validate real touch brake hold/release/cancellation, camera cycling, portrait instrument framing, controls under trivia, mobile speed/weather drawer, correct answer, reverse-facing cab, no browser/shader/resource errors and repository-wide suites. Physical GPU evidence, live multiplayer/voice, external map imagery and actual sustained frame-paced play are not provided by this fixture.

## Screenshots and measurements

Left = baseline, right = auto candidate shown at equal CSS presentation sizes. Lower software resolution, different cab/chase framing, and different shadow settings are intentional; these are **not** identical workload comparisons.

- [Station and cockpit](station.jpg) · [eastbound cab](cab.jpg) · [chase](chase.jpg) · [trackside](side.jpg) · [westbound cab](west-cab.jpg).
- [Full instrument cluster in portrait](mobile-cab.jpg) · [portrait trivia and brake buttons](mobile-quiz.jpg) · [compact trivia](compact-quiz.jpg) · [landscape trivia](landscape-quiz.jpg).
- [Raw baseline + final auto data](report.json) · [explicit high same-buffer cab](high-cab.jpg) · [raw high data](high-report.json).

| Profile / quality | Actual buffer | Station ms | Cab ms | Chase ms | Side ms | Sky ms | West cab ms |
|---|---|---:|---:|---:|---:|---:|---:|
| Desktop baseline | 960×640 | 6284.8 | 4317.0 | 3934.9 | 2168.7 | 2915.2 | 3353.4 |
| Desktop auto | 720×480 | 1333.4 | 942.2 | 960.4 | 277.8 | 840.1 | 949.8 |
| Desktop high (same buffer) | 960×640 | 2633.9 | 2627.7 | 1622.0 | 392.7 | 2501.4 | 2465.5 |
| Portrait auto | 292×633 | 294.9 | 198.8 | 200.1 | 57.4 | 360.2 | 199.9 |
| Compact auto | 240×426 | 421.9 | 154.6 | 370.1 | 66.1 | 178.6 | 136.9 |
| Landscape auto | 426×240 | 373.7 | 150.3 | 392.1 | 58.9 | 282.4 | 137.2 |

Desktop station: baseline 1,976,538 submitted triangles; auto 542,210 (72.6% fewer), high 522,870 (73.5% fewer). The high tier's station median at the same 960×640 buffer (AA and shadows on) was 2,633.9 ms versus 6,284.8 ms baseline; the changed geometry/materials/framing still mean this is a practical visual workload comparison, not an isolated GPU microbenchmark. Draw calls at station rise from 902 to 1,147 auto / 1,067 high; allocated geometries rise from 957 to 1,181 auto / 1,138 high. Allocated textures fall from 68 to 40 auto / 38 high. No memory-byte, physical device FPS or overall latency conclusion. At auto tier the local first staged desktop render was 5,979 ms versus 11,416 ms baseline, but this timing includes test overhead and asset caching and is not a production load benchmark.

Identical isolated simulation endpoints in baseline and candidate: 15,900 m staged start, 15,906.4806885 m after 5s at notch 5, speed 2.93412096 m/s, then 1.88292384 m/s after 1s service brake; 0.96124047 brake engagement. The same fixed question 593 and shuffled choice order, actual correct button, one right/zero wrong and 252 disposable local demo credits were observed. All six camera sequences (baseline desktop, four candidate auto, explicit high normal motion) passed, zero uncaught page errors/shader errors/local resource errors. The phone profile controls were labeled, all at least 44 CSS px, within the viewport, and hit-testable with trivia open; speed and weather menus opened and closed. Only candidate mobile/compact/landscape was tested, not controlled mobile baseline. Existing 1,000 unique-question rotation and narration logic unchanged.

## Remaining work

P1: original or verified-license high-detail rolling stock and rail infrastructure reference kit; authentic station architecture, realistic coaches and seated engineer, physically correct cab optical surfaces, scanned/hand-authored normal, roughness and displacement maps; realistic trees, topography/embankments and landmarks aligned with verified map data; improve catenary, vehicle and animal anatomy, water and bridge detail; realistic photometric sky/lighting and reflection probes; compressed texture/mesh streaming and further draw-call reduction, context recovery; actual desktop integrated/discrete GPU and physical mobile device sustained frame traces, frame-time percentiles, input latency, measured memory and audio/network behavior. The renderer/fallback is still visibly stylized (especially flat terrain and repetitive trees), not ultra-photorealistic, and the software medians remain far from a 16.7ms sustained frame budget.

## Reproduction

Use Node 24+, full dependencies and local Playwright. Stage the baseline's seven train assets outside the working tree; `BASELINE_ASSET_DIR` points to that directory. The test starts a local server, intercepts external traffic and writes disposable screenshots and raw JSON.
```sh
npm run build:casino
PROFILES=desktop VERSIONS=before node deploy/test-bullet-visual.mjs
PROFILES=desktop,mobile,compact,landscape VERSIONS=after node deploy/test-bullet-visual.mjs
PROFILES=desktop QUALITY=high MOTION=normal FIXED_BUFFER=1 VERSIONS=after node deploy/test-bullet-visual.mjs
EXTRA_INPUTS=1 PROFILES=desktop,mobile VERSIONS=after node deploy/test-bullet-visual.mjs
npm run verify:saas
```

### Build SHA-256 (before and candidate)
```
bullet-train.js
  baseline  940fb4c4c5b90d5ede0be65837b51a96ba53b79c9d7fb5bc7c260cec7ed50010
  candidate ecd05c2a478856c15e0689bc0dd3ea3d4cfc941fcad04b851f5591c4c7e9b3f0
bullet-train.css
  baseline  e63b5629e27874275ae4158b493d1bc35ebbb006899b73581a8dbcd385337e3a
  candidate fd8c2a277348d813ee9ee74c35f56e66d344f0e89d1064f63478252f1b55824f
bullet-train.html
  baseline  53a5d569185186282fb64575d637268f00939a2a3d571f9870781a8a531dcf03
  candidate 87a04d3bf491d175d61f3f9e73398d5eeea08efc789c388b29df4ccf01efe52a
bullet-cab.js
  baseline  de37599bbcca7e4332e3fded7b62d6fe6b9ba8e6fe82779405f7abbb2532ebbc
  candidate 34514f876db909e98dabb989394674232d691533c3348978129595e584cf6a08
bullet-train-core.js
  baseline  6133007ef9d5fe1e8e210b3339c75b57a6d265ce53a7cee3651eb28a4b613c47
  candidate 6133007ef9d5fe1e8e210b3339c75b57a6d265ce53a7cee3651eb28a4b613c47
bullet-trivia-bank.js
  baseline  a08db02e94a7cbb859f0e634fc0c7d03965feed0ac2c242041220b85d17e326c
  candidate a08db02e94a7cbb859f0e634fc0c7d03965feed0ac2c242041220b85d17e326c
bullet-quiz-voice.js
  baseline  4092a69f9d950faef8770890750eef3f3e239db0811fcba20356ea82262f9de3
  candidate 4092a69f9d950faef8770890750eef3f3e239db0811fcba20356ea82262f9de3
```

## Regression gate

Full build and verification passed: 159 root + 51 nested + 130 release + 5 SaaS = 345 Node tests, plus 22 mock-only Peer Pay checks. The five-settlement witness demo passed and rejected the tampered record. [Full regression log](regression.log). This includes existing non-repeating 1,000-prompt rotation tests, narration formatting/cancellation/mute/timeout checks, all existing scene, game and backend test suites. No actual financial activity.

Two supplemental browser runs verified actual desktop/portrait horn dispatch (no stuck key), emergency hold and cancellation or keyboard release, and desktop mouse camera drag. Reduced motion asserted both cab and lead-coach roll exactly 0 and CSS alarm animation disabled. [Raw input checks](input-checks.json). The frozen-RAF fixture observed a negative initial elapsed scene time before any ride (first RAF timestamp predates the end of the expensive module initialization, in both the unmodified scheduling path and the candidate); its horn check establishes dispatch and stale-key safety only, not sound output or elapsed time correctness. Flag the existing initial-frame clock guard for the stability worker separately; the visual candidate does not modify the simulation scheduler. All eight browser scenarios passed. Release remains conditional on a fresh main sync, non-force fast-forward, Cloudflare verification and live HTTP/static/smoke evidence.

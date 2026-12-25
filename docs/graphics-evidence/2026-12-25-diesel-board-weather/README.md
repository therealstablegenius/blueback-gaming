# Start Yo Diesel — winter board readability, 2026-12-25 07:50 CST

**Hold / draft, not a live change.** Exact base main 74e4858a22fc4f252660e34ca0bd88d994a559bf; source Diesel JS blob c7f1a2247f1a647aaf55e7b446acbb6a58b5989f; shared ground shader blob 6df6cc6c4df0d5eb0dab880fb0c66b084bc9a444. This check complements, not replaces, the historical [Diesel scorecard](../2026-12-22-diesel/README.md).

## Current live observation
Public [Start Yo Diesel](https://bluebackgaming.com/start-yo-diesel) redirected to /casino-floor/diesel.html. Cloud browser 1363×936 CSS pixels, GPU/device/DPR not established; no physical hardware FPS claims. Setup showed 2–6 drivers, default one human and three AI, play-only/no cash value. Started, observed roll 4+5 and three broker choices (St. Paul, Milwaukee, Cleveland), chose St. Paul, entered actual chase scene; W held about 2.4s, HUD increased 0→1 mph and 650→845 rpm. No delivery/award/settlement or network manipulation. Clear/snow on ground/21°F HUD observed. Board artwork in world was severely washed out while side text remained readable; truck and lanes recognizable; terrain cone trees/box buildings stylized. Audio disabled/not listened. No physical device, latency or load/memory measurement.

## Fix and scope
The printed board (2700 × 2700 world units, dedicated texture/material) gets snow shading because the common classifier accepts large static opaque meshes. Keep the printed navigational diagram legible by applying the existing per-mesh snow opt-out. No new model, texture, external asset, cost, or copied material; existing project Truck It Up board art unchanged. All other terrain and road weather unchanged; original gameplay, routes, dice, score, payouts, wallet, network, input, audio, camera, settings, backend untouched. No campaign/sponsor asset change. This is a UI-in-world accessibility correction, not a photorealism overhaul.

## Rubric and dated baseline
0 broken; 1 primitive/major deficits; 2 coherent prototype; 3 demonstrated commercial-quality; 4 leading with comparable evidence; U unverified. Qualitative visual scores are not hardware/commercial measurements.
| Dimension | Live baseline | Candidate status / prioritized gap |
|---|---:|---|
| Photorealism/material fidelity | 2 | Detailed truck, simplified terrain; P1 original PBR ground/depot assets and validated lighting. |
| Geometry, scale & detail | 2 | 24 stops at 600m intervals, abstract board, not true geography. Preserve original design; do not label it georeferenced. |
| Light/indirect/reflection/shadow/atmosphere | 1 | Snow obscures board; opt-out CPU-proven. No measured GI/reflections. |
| Character/rig/motion | U | Truck movement visible, human character rig unreviewed. |
| Camera and staging | 2 | Board and chase observed; V cab/dock source controls, paired interaction pending. |
| Game feel / input | 2 | Roll/selection/W response observed; real input latency, wheel control, docking and long-run handling unverified. |
| UI / accessibility | 1 | Board art washed out; side panel readable. Pending snow/dry paired evidence, mobile/touch/reduced motion. |
| Performance/scalability | U | No current hardware FPS/frame time/load/memory; target 16.67 ms at 60 Hz only. |
| Polish/regression | 2 | Live initial flow worked; 4 CPU tests passed, exact build/browser gate pending. |
| Onboarding/navigation | 2 | Setup, broker, controls and cash-value disclosure visible. Full tutorial and keyboard-only journey U. |
| Audio | U | No real listening; voice/music off in live check. |
| Save/recovery/network | U | Local turns/AI verified in setup; recovery, online and checks of receipts/recording not audited. |
| Reliability | U | Short public smoke only; repeat sessions/physical devices pending. |

## Commercial references / evidence tiers
* [American Truck Simulator (publisher)](https://americantrucksimulator.com/) PC: detailed vehicles and recreated North American roads, cargo operations, configurable rigs, shared convoy weather/traffic. Diesel is **below documented feature/visual scope** for geographic environment, cabin customization and shared-world scope; numerical visual quality/latency/FPS/load/memory **unverified** (different genre subset/platform, no title run).
* [Truckers of Europe 3 (publisher Play listing)](https://play.google.com/store/apps/details?id=com.WandaSoftware.TruckersofEurope3) Android: detailed interiors, driving physics, traffic, day/night and control choices. Diesel is **below documented scope** for cabin/vehicle variety; **unverified** for physics, mobile usability, audio, FPS or reliability without same hardware tests.
* [Tabletopia (publisher Steam listing)](https://store.steampowered.com/app/402560) digital tabletop: online rooms, customizable camera, cross-device experience. Diesel's original single-device hybrid AI/drive/board mechanics are a distinct mode, not numerical superiority; **below documented online room scope**, **unverified** same-device usability, accessibility, load, latency and recovery.
* **Outperforming:** none measured. **Comparable:** no matched-device commercial metric. **Below:** qualitative documented scope as above. **Unverified:** all numeric commercial comparisons, actual listening, actual handheld performance, complete save/recovery, multiplayer networking, and broader reliability. No purchases, real wagers, invasive testing, private accounts or player location collection.

## Reproduction and gates
CPU actual shader scan (Node 24.24.0, locally installed Three): `DIESEL_BASELINE_FILE=/tmp/diesel-board-baseline.js node --test deploy/test-diesel-board-weather.mjs`: 4/4 passed. Source-only parity, same geometry/position/material/map/shadow, unchanged dry, snowy terrain/road still shaded while candidate board exempt. Syntax checks passed. Local disk and Chromium unavailable for complete build/gate; exact isolated CI requested.

Draft workflow pins baseline and runs full build, release and SaaS suites, plus local-server-only paired screenshots on desktop 960×640 and mobile emulation 390×844, DPR1, low quality + reduced motion, dry and snow, version before/after. The generic existing graphics gate runs separately. Browser test uses forced clear daylight and ground override, seeded randomness, blocked external/API/media/WS, real setup, roll, freight option, V/touch camera, W or touch gas, short synthetic drive and release. No delivery cash or real settlement. Report logs actual canvas buffer dimensions/software renderer, synthetic render+full-buffer readback timing (not actual FPS), draw/triangle counts and sampled printed-board pixel delta, screenshots of canvas and HUD/cab. No before/after screenshot result until artifact review. A failed or unexecuted gate means hold. Remove or generalize the temporary exact-base workflow before merge, re-sync main, rerun tests, verify real desktop and mobile readability and live asset/route following existing authorized release process. No merge/deploy on this pass.

Next priority: P0 paired evidence and physical desktop/mobile; P1 original depot/site detail, validated cab posture/gauges, touch/readability and full delivery flow; P2 tune texture/compression and LOD using measurements. Coordinate actual game rules, recording, receipt and shared radio with existing respective workers; do not change them here. Next fairness pass separate new independent title or previously untested series, not overlapping civic/GIS or voice work.

# Blueback 3D engineering baseline — 2026-12-21 UTC

## Evidence and scoring

Source baseline: `d77f3ff` (main). Live lobby initially served `6812d2880ca1`; live hallway/Oracle displayed build `88a5d440a8be` as active development advanced. Do not compare screenshots from different builds as a controlled benchmark. Live desktop browser visual checks: hallway, Oracle, River Run. Other entries are inventory, not visual certification. Local hallway comparisons are controlled against the same d77f3ff base with only the patch under review.

Rubric (0–4 in each dimension): 0 = unavailable/broken, 1 = primitive prototype, 2 = coherent stylized/preproduction, 3 = convincing production-quality, 4 = demonstrably photoreal/industry-leading under comparable evidence. U = unmeasured; do not average U or extrapolate from concept plates. Dimensions: M materials, G geometry/scale, L illumination/reflections/atmosphere, A character/motion, C camera/staging, I input/game feel, UI legibility/integration, P frame pacing/load/memory/scalability, R polish/regression. A score of 4 requires comparative evidence on equivalent hardware, not a feature list or image. No FPS claim was verified this run.

| Experience | Current evidence | M/G/L/A/C/I/UI/P/R | Next upgrade / assessment |
|---|---|---|---|
| Hallway and doors | Live high-quality art-deco photo plates and layered perspective links (not a true traversable mesh scene); navigation visible. | 2/1/2/U/2/U/2/U/U | P1 framing patch verified locally; long-term geometry, probe lighting, actual camera depth. |
| Oracle City / Sanctum / casino hall / chess arena / amphitheater | Live rendered after initial loading; gold neon, repeated window patterns and simplified pavement/geometry. | 1/2/2/U/2/U/2/U/U | P1 physical materials, occlusion and real-scale architecture; measure cold boot. Preserve authored art direction. |
| River Run | Live running-boat scene started at river mile 366.9. Faceted hull, repeating gray-brown water, flat blue sky, sparse spherical trees; throttle key response not verified. | 1/1/1/U/2/U/2/U/U | P1 multi-scale river normals, sky/IBL consistency, hero hull and shoreline vegetation; active changes upstream so isolate later. |
| Classic 777 / Royale / 3D casino floor, standalone cabinets, Orbital | Live listed; source available; visual not verified. | U/U/U/U/U/U/U/U/U | P1 inspection of original cabinets, reel faces, glass/metal, audio-preserving interaction. |
| Blackjack, poker, baccarat, roulette, craps, tunk, pitty-pat, solitaire, dominoes, 777 duel | Live listed; 3D/table rendering and each room's controls not verified. | U/U/U/U/U/U/U/U/U | P1 table surfaces, chip/card proportions, legibility; verify practice-only controls without financial changes. |
| Truth Ave open world (Kansas City) | Source includes nine landmark GLBs, eight material map sets and city/atlas/human/vehicle modules; live listed. | U/U/U/U/U/U/U/U/U | P1 verify gameplay with original assets versus fallback; characterize loading and frustum/LOD. |
| Truth Ave Relay | Separate live navigation entry and source entry. | U/U/U/U/U/U/U/U/U | P1 audit separately from open-world identity. |
| Killa City Arena | Source/door listed. | U/U/U/U/U/U/U/U/U | P1 scene/material/animation and visual-performance review. |
| I-70 | Source/door listed. | U/U/U/U/U/U/U/U/U | P1 road surface, landscape/LOD and traffic. |
| River Ledger (St. Louis) | Source/door listed. | U/U/U/U/U/U/U/U/U | Verify landmark geometry and materials. |
| Ash Ledger (Columbia) | Source/door listed. | U/U/U/U/U/U/U/U/U | Verify architecture, streets and lighting. |
| Walls Ledger (Jefferson City) | Source/door listed. | U/U/U/U/U/U/U/U/U | Verify Capitol, bluffs, street and interior materials. |
| Estates (house, ranch, horses, farm, jet, air patrol) | Source/door listed; four house floors recently added. | U/U/U/U/U/U/U/U/U | Verify each indoor/outdoor subscene, cockpit, animals and locomotion. |
| Ozark Deep | Source/door listed. | U/U/U/U/U/U/U/U/U | Underwater attenuation, volumetric depth, caustics, fish. |
| Sunken Town | Source/door listed as plate-based mini dive. | U/U/U/U/U/U/U/U/U | Plate quality and transition baseline; distinguish from mesh-based Ozark Deep. |
| Sky Run | Source/door listed. | U/U/U/U/U/U/U/U/U | Vegetation, wing, atmospheric perspective, terrain. |
| Truck It Up / Start Yo Diesel | Source/door listed. | U/U/U/U/U/U/U/U/U | Cab and truck geometry, board/table material, steering responsiveness. |
| Show-Me Bullet | Source/door listed. | U/U/U/U/U/U/U/U/U | Rail motion, terrain streaming and train interior. |
| Blueback Heist | Source/door listed. | U/U/U/U/U/U/U/U/U | Scene/animation and co-op interaction audit. |
| Pinnacle Chess | Source/door listed, separate board and arena. | U/U/U/U/U/U/U/U/U | Piece fidelity, board material, camera and move clarity. |
| TV Lounge, ELI Studio | Source/doors listed as adjacent experiences. | U/U/U/U/U/U/U/U/U | Preserve media/audio; audit any 3D presentation. |

| She Devil | New live lobby entry and source modules (mission/story, six vehicle types). | U/U/U/U/U/U/U/U/U | P1 inspect mesh/animation fidelity, scene handoffs and voice/UI separation. |
| Paseo | New live lobby entry and source modules (route, street and mansion). | U/U/U/U/U/U/U/U/U | P1 inspect street scale, human animation, interior and driving camera. |
| Prospect | New live lobby entry and source modules (garage, outside, missions). | U/U/U/U/U/U/U/U/U | P1 inspect vehicle geometry, garage materials, mission transitions and crews. |

Re-inventory current navigation/build list every cycle. Rotate until all U dimensions have evidence; revisit lowest-scoring verified components. Priority P1 = immediate investigation; P2 = planned enhancement.

## First controlled upgrade — hallway composition

Collected locally from the full static build using headless Chromium (serverless build, software renderer), CSS viewport 1280×720 and 390×844, device scale factor 1, reduced-motion preference. Asset responses served from the built tree; application APIs unavailable in this isolated fixture. This is a layout measurement, not a GPU benchmark or real iPhone test.

| Viewport | Corridor top before → after | Visible corridor before → after | Visible percentage before → after |
|---|---:|---:|---:|
| 1280×720 | 530.5 → 256.5 px | 189.5 → 463.5 px | 33.8% → 94.6% |
| 390×844 | 571.7 → 345.7 px | 272.3 → 452.5 px | 60.2% → 100% |

Both viewports: all ten door centers remained hit-testable, all three shortcut links retained, Next changed Flagship to Midnight Royale, floor door navigated to #/floor, no horizontal overflow, no uncaught page errors during this test. Full release suite 80/80 and SaaS 5/5 pass; build passes. Audio playback, actual mobile hardware, multiplayer and GPU frame pacing were not verified by this test. Existing visual assets unchanged. Desktop corridor width was reduced from 1032 to 871 px to fit more of the composition in shorter viewports. No gameplay, financial, voice or backend logic modified.

Evidence (local built pages; JPEG-encoded screenshots at original resolution): [desktop before](graphics-evidence/2026-12-21/before-hall-desktop.jpg) · [desktop after](graphics-evidence/2026-12-21/after-hall-desktop.jpg) · [mobile before](graphics-evidence/2026-12-21/before-hall-mobile.jpg) · [mobile after](graphics-evidence/2026-12-21/after-hall-mobile.jpg).

## Benchmark and acceptance

- Epic Games [Lumen Performance Guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine) — scalable GI/reflections and explicit 30/60 FPS budgets. Blueback is not running Lumen; adopt the principle of measured quality tiers, not equivalent-feature claims.
- Khronos [KTX GPU texture container](https://www.khronos.org/ktx/) — Basis Universal/KTX2 is a candidate for portable compressed glTF textures and memory reduction, subject to tested decoder and asset pipeline.
- Source already contains Three.js PBR materials and exposure/tone-map implementations; check actual integration and asset licenses/provenance scene by scene.
- Proposed performance gate: measure cold/warm loads, 60 s movement frame-time median and p95 (target <=16.7 ms on specified capable hardware), peak memory, GPU draw calls, actual render resolution, browser/GPU details, and lowered quality fallback on actual mobile hardware. Hold hardware and routes constant for before/after; no claim of AAA or superiority until independently reproducible comparative evidence.
- No proprietary asset copying. Preserve controls, motion preferences, audio, voice, door navigation, play-credit semantics, game rules, authentication, wallet/payment/RNG and multiplayer. Verify real device/user experience separately from build tests.

## River Run — controlled lighting study (2026-12-21, 01:49–01:56 CST)

Current source and live lobby stamp at start: `36bd68f36607`. Live navigation now includes She Devil, Paseo and Prospect (inventoried above); current live River Run menu loaded with its hero boat plate. Actual in-game mesh fidelity is still far below that plate. No purchase or external asset used.

**Finding.** The scene uses a procedural bright daytime PMREM environment at all times. The shared KC sky changes direct/hemisphere lighting with time/weather but not the scene environment; Three r170's renderer supplies `scene.environmentIntensity` for scene-environment-backed standard materials. Clear-night reflections therefore stay implausibly bright. A scene-specific callback attenuates the existing probe using daylight and the weather sunlight factor, without rebaking textures or changing gameplay. Clear day = 1; final candidate clear night = 0.32; clear daylight transition is continuous. This is *not* dynamic reflection/GI or an actual HDR capture. Original in-repository procedural assets only.

**Evidence:** local static build in headless Chromium/ANGLE SwiftShader (software), fixed random seed 12345, forced clear day/night, reduced motion preference, DPR 1, viewport/canvas 960×540 desktop and 390×844 mobile emulation. External weather/API/audio network calls blocked in fixture. Captured JPEG during stationary first-person chase start. Mean JPEG 8-bit grayscale in water ROI (x=200..429, y=260..389; uncalibrated, not physical luminance): day 130.66 before versus 130.69 first candidate (same clear-day intensity as final candidate); night 99.00 before versus 25.06 in rejected first candidate. That candidate made the hull too dark. Final revised night capture unexpectedly displayed a green flat surface, not reliable water evidence (concurrent software render test; cause unverified); its 32.91 grayscale number must NOT be treated as successful water comparison. Keep release held until isolated retest demonstrates stable visible water and on-screen navigation.

| Measurement | Result |
|---|---|
| Build / release / SaaS after revised source | PASS / 83 of 83 / 5 of 5 |
| Legacy root suite on first candidate | 21 of 21 plus 22 mock Peer Pay checks pass; no real transfers |
| Desktop input smoke | First candidate and revised night: CAST OFF reaches run; holding W until a rendered simulation step increases throttle to 0.075 and speed to 0.077 mph; no page or shader errors captured. Baseline short fixed hold was timing-sensitive on software renderer. |
| Mobile | baseline renders, overlays crowd the HUD; after-candidate mobile boot exceeded 90 s in shared test fixture. Real device and touch hit-testing unverified. |
| Performance | software sample only: the initial desktop night RAF intervals were 50–1000 ms (4 samples); final revised night 333–1850 ms (3 samples under concurrent work). These are noisy CPU-render/capture observations, not a hardware GPU benchmark, device FPS or a performance improvement claim. No validated memory or 60 FPS result. |

Controlled screenshots: [day before](graphics-evidence/2026-12-21-river/before-desktop-day.jpg) · [day after (first candidate, same daylight intensity)](graphics-evidence/2026-12-21-river/after-desktop-day.jpg) · [night before](graphics-evidence/2026-12-21-river/before-desktop-night.jpg) · [rejected dark candidate](graphics-evidence/2026-12-21-river/rejected-desktop-night.jpg) · [inconclusive revised night capture](graphics-evidence/2026-12-21-river/inconclusive-desktop-night.jpg) · [mobile baseline](graphics-evidence/2026-12-21-river/before-mobile-day.jpg).

**Score:** River Run remains M/G/L/A/C/I/UI/P/R = 1/1/1/U/2/U/1/U/U. UI score revised down from 2 because the mobile start toast, voice/music overlay and HUD compete for the same space (visible in baseline); do not infer touch reachability from synthetic events. Successful desktop input smoke is not a responsiveness benchmark. No verified quality-score uplift.

**Backlog:** P1 isolate and validate the water rendering at dusk/night on hardware and mobile; keep navigation hazards legible. P1 distinct low-frequency swell/fine ripple spectra to reduce obvious repetition (see NVIDIA [GPU Gems, Effective Water Simulation from Physical Models](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models)), original detailed hull geometry and materials, shoreline trees/terrain LOD, HUD/voice/music placement and reduced-motion treatment. P1 audit newly found games; continue rotation through casino cabinets, tables, Truth Ave and arena. No changes to gameplay, economy, backend, controls or audio; no declaration of production/AAA readiness.

### Follow-up isolated retest (01:57–01:58 CST) — still held

The revised build reached run in both viewports. Desktop W raised throttle to 0.0501 and speed to 0.0344 mph; mobile emulation dispatched synthetic throttle pointerdown/up and raised throttle to 0.075 and 0.077 mph. No page/shader errors. Cast-off-to-capture-and-smoke elapsed 33.7/34.8 s, respectively (includes boot, frame wait, screenshot and input, not a cold-load-only metric). Three desktop RAF samples ranged 717–1383 ms; five mobile samples 16.7–1066.5 ms; not hardware FPS. **Neither new visual capture is valid**: the launch concept plate was partially visible on desktop and covering most of the mobile gameplay view, despite five rendered callback waits and reduced-motion preference. Existing `riverboat-art.js` polls menu/end state every 800 ms and uses a CSS 0.6 s opacity transition; the next comparison must explicitly wait for computed backdrop opacity 0 and a fully rendered gameplay frame. Inspect immediate plate removal/reduced motion separately. Do not use the concept image as evidence of real-time photorealism. [Desktop retest](graphics-evidence/2026-12-21-river/isolated-desktop-night.jpg) · [Mobile retest](graphics-evidence/2026-12-21-river/isolated-mobile-day.jpg). No verified hit-testing on mobile, no comparable night evidence, so do not merge or deploy this candidate.

Continuation: branch `graphics/river-lighting-20261221` carries the study and all current evidence; sync main and resume the visual gate from this branch only after inspecting newer changes. Production stayed on the existing main branch.

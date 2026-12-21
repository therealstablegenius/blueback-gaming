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

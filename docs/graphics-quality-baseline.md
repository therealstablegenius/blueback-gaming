# Blueback 3D engineering baseline — 2026-12-21 UTC

## Evidence and scoring

Source baseline: `d77f3ff` (main). Live lobby initially served `6812d2880ca1`; live hallway/Oracle displayed build `88a5d440a8be` as active development advanced. Do not compare screenshots from different builds as a controlled benchmark. Live desktop browser visual checks: hallway, Oracle, River Run. Other entries are inventory, not visual certification. Local hallway comparisons are controlled against the same d77f3ff base with only the patch under review.

Rubric (0–4 in each dimension): 0 = unavailable/broken, 1 = primitive prototype, 2 = coherent stylized/preproduction, 3 = convincing production-quality, 4 = demonstrably photoreal/industry-leading under comparable evidence. U = unmeasured; do not average U or extrapolate from concept plates. Dimensions: M materials, G geometry/scale, L illumination/reflections/atmosphere, A character/motion, C camera/staging, I input/game feel, UI legibility/integration, P frame pacing/load/memory/scalability, R polish/regression. A score of 4 requires comparative evidence on equivalent hardware, not a feature list or image. No FPS claim was verified this run.

| Experience | Current evidence | M/G/L/A/C/I/UI/P/R | Next upgrade / assessment |
|---|---|---|---|
| Hallway and doors | Live high-quality art-deco photo plates and layered perspective links (not a true traversable mesh scene); navigation visible. | 2/1/2/U/2/U/2/U/U | P1 framing patch verified locally; long-term geometry, probe lighting, actual camera depth. |
| Oracle City / Sanctum / casino hall / chess arena / amphitheater | Live rendered after initial loading; gold neon, repeated window patterns and simplified pavement/geometry. | 1/2/2/U/2/U/2/U/U | P1 physical materials, occlusion and real-scale architecture; measure cold boot. Preserve authored art direction. |
| River Run | Live route and current build verified. Local desktop/mobile boat starts and controls respond; fixed blocked touch controls and launch-art handoff in isolated test (see below). Faceted hull, repeated water, sparse trees remain. | 1/1/1/U/2/U/2/U/U | P1 actual water fidelity/visibility, sky/IBL consistency, hero hull and shoreline vegetation; mobile stability and hardware validation. |
| Oracle casino hall — 4 walk-up cabinet props (not the standalone game) | Local actual 3D screenshots: placeholder blocks vs isolated instanced beveled models, unchanged 4 physical hit volumes. Keyboard and touch entry verified in fixture. | 2/2/1/U/1/2/2/U/U | Improve nearby seating, scale cues, shadow contact, higher-resolution original material details; hardware frame pacing and live smoke. |
| Classic 777 / Royale / 3D casino floor, standalone cabinets, Orbital | Live listed; source available; visual not verified. | U/U/U/U/U/U/U/U/U | P1 inspection of original cabinets, reel faces, glass/metal, audio-preserving interaction. |
| Blackjack, poker, baccarat, roulette, craps, tunk, pitty-pat, solitaire, dominoes, 777 duel | Live listed; 3D/table rendering and each room's controls not verified. | U/U/U/U/U/U/U/U/U | P1 table surfaces, chip/card proportions, legibility; verify practice-only controls without financial changes. |
| Truth Ave open world (Kansas City) | Source includes nine landmark GLBs, eight material map sets and city/atlas/human/vehicle modules; live listed. | U/U/U/U/U/U/U/U/U | P1 verify gameplay with original assets versus fallback; characterize loading and frustum/LOD. |
| Kansas City Werewolf in London | Live /london launch, nine tasks and pause verified; OpenStreetMap unavailable in this session, offline block grid rendered. Opening had unrelated Missouri highway art. London landmark/intro candidate below; citywide material and geometry remain primitive. | 1/1/1/1/2/2/2/U/U (candidate) | P1 recognizable landmark/road geometry, city-specific spawn and lane metadata, human/wolf rigging, believable night lighting, actual mobile HUD and performance. Dubai and World Tour advertised as upcoming, not verified playable. |
| Truth Ave Relay | Separate live navigation entry and source entry. | U/U/U/U/U/U/U/U/U | P1 audit separately from open-world identity. |
| Killa City Arena | Current live solo scene inspected: luminous simplified block buildings, repeated window patterns, rudimentary lighting and large HUD. Touch composition candidate assessed below. | 1/1/1/U/1/2/1/U/U | P1 touch composition and cinematic physical facade/terrain geometry; original environment PBR and real hardware performance. |
| I-70 | Source/door listed. | U/U/U/U/U/U/U/U/U | P1 road surface, landscape/LOD and traffic. |
| River Ledger (St. Louis) | Source/door listed. | U/U/U/U/U/U/U/U/U | Verify landmark geometry and materials. |
| Ash Ledger (Columbia) | Source/door listed. | U/U/U/U/U/U/U/U/U | Verify architecture, streets and lighting. |
| Walls Ledger (Jefferson City) | Source/door listed. | U/U/U/U/U/U/U/U/U | Verify Capitol, bluffs, street and interior materials. |
| Estates (house, ranch, horses, farm, jet, air patrol) | Source/door listed; four house floors recently added. | U/U/U/U/U/U/U/U/U | Verify each indoor/outdoor subscene, cockpit, animals and locomotion. |
| Estates ranch raid / defense (embedded subscene) | `estate-raid.js` and `estate-raid-core.js` are in the current build; `estates.js` exposes ranch-fight controls and network events. Not independently verified or started on production. | U/U/U/U/U/U/U/U/U | Audit combat rig/motion, landscape, visibility and UI in a local no-stakes fixture; preserve ownership, live network, tolls and rules. |
| Ozark Deep | Source/door listed. | U/U/U/U/U/U/U/U/U | Underwater attenuation, volumetric depth, caustics, fish. |
| Sunken Town | Source/door listed as plate-based mini dive. | U/U/U/U/U/U/U/U/U | Plate quality and transition baseline; distinguish from mesh-based Ozark Deep. |
| Sky Run | Source/door listed. | U/U/U/U/U/U/U/U/U | Vegetation, wing, atmospheric perspective, terrain. |
| Truck It Up / Start Yo Diesel | Source/door listed. | U/U/U/U/U/U/U/U/U | Cab and truck geometry, board/table material, steering responsiveness. |
| Show-Me Bullet | Source/door listed. | U/U/U/U/U/U/U/U/U | Rail motion, terrain streaming and train interior. |
| Blueback Heist | Source/door listed. | U/U/U/U/U/U/U/U/U | Scene/animation and co-op interaction audit. |
| Pinnacle Chess | Source/door listed, separate board and arena. | U/U/U/U/U/U/U/U/U | Piece fidelity, board material, camera and move clarity. |
| TV Lounge, ELI Studio | Source/doors listed as adjacent experiences. | U/U/U/U/U/U/U/U/U | Preserve media/audio; audit any 3D presentation. |

| She Devil | Live guest launch: Jazz District, six mission/vehicle modes; street and touch upgrade tested locally below. Whole-game fidelity remains primitive. | 1/1/1/1/1/2/2/U/U (candidate) | P1 original human rig/locomotion, vehicle models, architecture/IBL, remaining mission and audio verification. |
| Paseo | Live lobby entry and source modules (route, street and mansion). | U/U/U/U/U/U/U/U/U | P1 inspect street scale, human animation, interior and driving camera. |
| Prospect | Live lobby entry and source modules (garage, outside, missions). | U/U/U/U/U/U/U/U/U | P1 inspect vehicle geometry, garage materials, mission transitions and crews. |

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

## River Run — playable presentation / touch controls (2026-12-21 CST)

Source base and live lobby stamp: `36bd68f36607`. Live /river-run returned HTTP 200 with old polling artwork module and inaccessible `aria-hidden` touch group. The previous [lighting study](https://github.com/therealstablegenius/blueback-gaming/tree/graphics/river-lighting-20261221) remains held separately. **This candidate changes no material, 3D geometry, renderer, physics, economy, audio or backend logic.** It fixes an immediate obstruction: launch/result artwork is only visible during those panels; an observer follows the actual panel state instead of polling every 800 ms, and the artwork is removed from layout/paint when the game starts. Touch controls have a dedicated strip and labeled group with 48 px minimum height; music, voice, navigation and instruments are separated. The low-state alerts remain red, but no longer blink under reduced-motion preference. Desktop compact-width voice card no longer covers fuel and GPS.

Evidence: full static build served in disposable Chromium contexts, seeded Math.random = 12345, clear day/night query, DPR 1, reduced-motion preference, actual CSS viewport = canvas size. Local route fixture blocks external APIs/media; no production game/account/wallet transactions. Browser-observed handoff delay uses requestAnimationFrame polling of menu hidden and art hidden/opacity zero, not hardware paint latency. The 0 ms values mean both states observed in the same callback. Actual CDP touchStart/touchEnd at the visible throttle center and touchscreen CAM/AUTO taps; no programmatically bypassed overlay. Desktop held W until simulation responds. End/replay tested in local fixture only, with a no-award end state.

| Viewport | Artwork-clear delay before → after | Hit-testable touch controls before → after | Local input |
|---|---:|---:|---|
| 960×540 desktop, clear night | 1363.8 → 0 ms | not applicable | W throttle; result/menu artwork restored |
| 960×540 desktop, clear day | 2559.3 → 0 ms | not applicable | W throttle |
| 390×844 mobile portrait | 2577 → 0 ms | 0/7 → 7/7 | Throttle, camera, autopilot on/off |
| 844×390 mobile landscape | not measured → 0 ms | not measured → 7/7 | Throttle, camera, autopilot on/off |
| 320×568 mobile portrait | not measured → 0 ms | not measured → 7/7 | Throttle, camera, autopilot on/off |

All five candidate scenarios reached run without captured page/shader errors; all three touch viewports had 7/7 button centers hit-testable; reduced-motion low-state alert had computed animation `none`; artwork had computed display `none`. In the 390×844 fixture throttle reached 0.2085 and speed 0.3844 mph after the touch hold (duration variable). No claim about latency or physical-device accessibility. Existing media player and voice card remain visible; external playback not tested. At 320×568 the initial toast/music still occupy much of the scene, and GPS/next text spacing needs work; an extra narrow-screen adjustment was deliberately excluded from the tested candidate when its retest was not complete. No complete WCAG claim.

**Performance, not a device benchmark:** ANGLE Vulkan SwiftShader (software GPU emulation; host CPU model not reliably surfaced), viewport/canvas sizes above, local fixture. Short post-capture stationary rAF sample medians, milliseconds:

| View | Before median (n) | After median (n) | Before/after boot to menu + decoded artwork |
|---|---:|---:|---:|
| desktop night | 433.2 (10) | 466.7 (10) | 2696/3441 ms |
| mobile portrait | 350.1 (11) | 366.7 (11) | 3101/2437 ms |
| desktop day | 441.6 (10) | 433.3 (9) | 2954/2921 ms |
| mobile landscape | — | 399.9 (9) | —/2859 ms |
| small portrait | — | 358.4 (10) | —/2656 ms |

These short, noisy software-render samples do not establish an FPS target, memory improvement, hardware load time or performance improvement. The prior missing-water screenshot recurred in desktop base captures (green river surface); after captures show water, but since renderer/materials are unchanged, the cause and fix are NOT established. Hold the lighting candidate independently. UI score 1→2 (previous local baseline obstruction versus demonstrated reachability, not production polish). All other scores unchanged: M/G/L/A/C/I/UI/P/R = 1/1/1/U/2/U/2/U/U. Prioritize inspection of water mesh visibility on hardware, multi-scale procedural waves, original hull and vegetation, followed by casino cabinets and unmeasured games.

Build, release 84/84 including added art state/accessibility test, SaaS 5/5, root legacy 21/21 plus 22 mock Peer Pay checks pass. No real transfers or new assets purchased. Existing images retained. References: [Three scene environment](https://threejs.org/docs/pages/Scene.html), [MDN reduced-motion guidance](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using_for_accessibility). The scene-intensity benchmark informs the held study, not a feature shipped here.

Screenshots (actual local gameplay, not artwork plates): [portrait before](graphics-evidence/2026-12-21-river-ui/before-mobile-day.jpg) · [portrait after](graphics-evidence/2026-12-21-river-ui/after-mobile-day.jpg) · [landscape after](graphics-evidence/2026-12-21-river-ui/after-mobile-landscape.jpg) · [small after](graphics-evidence/2026-12-21-river-ui/after-mobile-small.jpg) · [day desktop before](graphics-evidence/2026-12-21-river-ui/before-desktop-day.jpg) · [day desktop after](graphics-evidence/2026-12-21-river-ui/after-desktop-day.jpg) · [night desktop before](graphics-evidence/2026-12-21-river-ui/before-desktop-night.jpg) · [night desktop after](graphics-evidence/2026-12-21-river-ui/after-desktop-night.jpg). Raw measurement logs: [before](graphics-evidence/2026-12-21-river-ui/before.jsonl), [after](graphics-evidence/2026-12-21-river-ui/after.jsonl).

## Oracle casino hall — original walk-up cabinet meshes (2026-12-21 CST)

Base source and live `/casino-floor/` build stamp: `f46a2a306cd9`. Four physical walk-up displays were untextured rectangular blocks with flat cream faces and orange caps. The **standalone 777 game/reel implementation is not changed or evaluated here**. New procedural original beveled silhouette in metres, tapered display, physical control shelf and buttons, toe kick, door/handle, enamel and metallic trim, and 512×512 static illustrative reel art. The illustrated 7–BAR–7 is not an outcome; it is labeled display only. Reuses the existing environment probe. No downloaded, purchased, or copied art. No claimed live GI, glass transmission, HDR asset set, or physical reel dynamics.

The design uses 14 instanced parts × 4 displays (11 unique geometries, 6 materials, 1 shared artwork texture, 1,928 visible model triangles across all 4, excluding invisible hit boxes). Each part issues one instanced submission for the four copies rather than four separate meshes; actual scene-wide GPU draw calls were not measured. This reduced the scene mesh total from 1,972 in the unbatched study to 1,930 versus 1,924 in the original scene. All four established 1.7×2.6×0.9 hit boxes, collision circles, destinations, and physical placements preserved; one additional existing classic portal separate from these props. No new animation, controls, game rules, voice/audio or backend changes. Table pit, dominoes, doors, dealers and standalone modes remain separate backlog entries.

**Controlled local fixture**: built casino static pages, intercepted origin, external API/media blocked, fixed seed, existing debug camera at (-68.1, 1.7, 7.2), same orientation, DPR 1, prefers-reduced-motion: reduce. A stub destination proves route activation without starting a game or making transactions. Desktop center-ray + Enter, emulated mobile center-ray + actual touchscreen tap on screen (baseline mobile Enter). Both final viewport checks, plus a second candidate run on each viewport, had 5 classic portals (4 physical walk-up hit volumes) and reached the exact unchanged route `/cabinet?mode=classic`; no recorded uncaught page/shader errors. No full accessibility, real phone, multiplayer, audio or actual wagering test; visual art is static. Tested renderer was Chromium on ANGLE Vulkan SwiftShader software emulation, not representative gaming hardware; CPU model not reliably available. The query was `?quality=low#/walk`; actual device pixels matched viewport, tier label reported ULTRA in this short sample and is not a quality certification. Boot interval is navigation to scene/debug readiness (not completed load). rAF observations are 11 short stationary intervals after capture, not a 60-second movement benchmark. Renderer counters are allocation counts, not bytes; its render calls/triangles reflect only the final composer pass and are invalid as whole-scene measurements.

| Viewport | Boot readiness (ms) | rAF median (ms) | Allocated geometries/textures |
|---|---:|---:|---:|
| Desktop 960×540 | 6860 → 6590 | 250.1 → 266.7 | 1112/67 → 1118/68 |
| Mobile emulated 390×844 | 4424 → 4659 | 183.3 → 166.8 | 654/50 → 662/51 |

Repetition of the batched candidate passed both viewport interactions again: desktop boot 6987 ms, median rAF 233.4 ms; mobile boot 4095 ms, median rAF 183.3 ms. See [repeat raw log](graphics-evidence/2026-12-21-cabinets/repeat.jsonl). An earlier unbatched prototype had one desktop scene-readiness timeout, followed by successful desktop retry and mobile entry, and higher noisy mobile intervals. The batched design reduced overhead but does not establish improved FPS; the data do not demonstrate 60 FPS, nor equivalence on hardware. Priority P1: repeat on real GPU/phone and 60-second movement, assess texture budgets/disposal, contact shadows, glass and wear detail, scale, and next rotate to Truth Ave / card tables and other unaudited games. Preserve the standalone machines. Ratings for this component only M/G/L/A/C/I/UI/P/R: original 1/1/1/U/1/1/1/U/U; candidate 2/2/1/U/1/2/2/U/U. No AAA or photorealism certification: basic geometry and highlights improved, but still simplified/stylized and overlay covers much of the environment.

Benchmark references: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), metallic-roughness and environment lighting; [Khronos glTF 2.0 reference](https://www.khronos.org/assets/uploads/developers/presentations/gltf20-reference-guide.pdf), PBR material maps. Neither demonstrates Blueback has AAA rendering; benchmark next steps include separate surface roughness/normal/occlusion maps, contact illumination, original high-resolution reference textures and comparable real hardware tests.

Build, full release 84/84, SaaS 5/5, root legacy 21/21 + 22 mocked Peer Pay adapter checks pass. No live money or external media interactions. Evidence: [desktop before](graphics-evidence/2026-12-21-cabinets/before-desktop.jpg) · [desktop after](graphics-evidence/2026-12-21-cabinets/after-desktop.jpg) · [mobile before](graphics-evidence/2026-12-21-cabinets/before-mobile.jpg) · [mobile after](graphics-evidence/2026-12-21-cabinets/after-mobile.jpg). Raw logs: [baseline](graphics-evidence/2026-12-21-cabinets/before.jsonl), [batched candidate](graphics-evidence/2026-12-21-cabinets/after.jsonl), [initial unbatched attempt](graphics-evidence/2026-12-21-cabinets/unbatched-attempt.jsonl), [unbatched desktop retry](graphics-evidence/2026-12-21-cabinets/unbatched-desktop-retry.log).

## Live visual rotation — 2026-12-21, 04:35–04:40 America/Chicago

Direct interactive desktop cloud-Chromium inspection (1363×936 CSS viewport, hardware unknown, production stamp `839368e6f6e7` before the subsequent parlor release). These are qualitative visual observations, not comparable hardware-performance measurements or verified multiplayer/betting tests. Current source and live lobby stamp at the next pass: `c82e72f9ca9f`; newly added parlor games need independent play-testing. The Truth Ave landing explicitly presents concept art and links to the playable Relay; treat artwork and actual runtime as different evidence, not independent games unless the source/navigation demonstrates separate gameplay.

| Experience | Observed runtime / limitations | M/G/L/A/C/I/UI/P/R | Backlog |
|---|---|---|---|
| Classic 777 | Demo credits loaded; cream/gold graphic reels, flat web layout rather than a modeled cabinet; machine selector visible; no spin/wager. | 2/1/1/U/2/U/2/U/U | Original reel/cabinet geometry, glass, brushed metal, accessible input and animation. |
| Blackjack | Guest practice table loaded: enlarged stylized card previews, flat green board, sticky controls partly conceal player's hand; no bet or move. | 1/1/1/U/1/U/1/U/U | P1 action-bar layout/card visibility, physical felt/chips/table, independent practice regression. |
| Dominoes | Guest table loaded; large pip previews separate from text-based tile controls and board; no tile play. | 1/1/1/U/1/U/2/U/U | P1 consistent physical tiles (pips, bevel, contact), readable board and tile interaction. |
| Truth Ave / Relay | Offline KC-block-grid fallback when street atlas unavailable; W moved GPS/task distance; dark low-detail brick boxes, orange task cylinder, congested HUD. | 1/1/1/U/1/1/1/U/U | P1 resilient local city asset pipeline and exposure; verify actual landmarks and locomotion. |
| Killa City Arena | Solo deployment, cyan-lit block buildings and basic weapon mesh; no combat performed. | 1/1/2/U/1/U/2/U/U | P1 architectural identity, surface detail, animation and safe solo responsiveness tests. |
| I-70 | Drove using W; road/car near black, bright sign panels, transient sign pole near spawn camera, overlapping toast/music and HUD. | 1/1/1/U/1/1/1/U/U | P1 local night illumination and accessible controls below; original vehicle geometry, road textures and HUD remain. |
| River Run | Vivid launch art differs from visible faceted hull, bright gray ripple water and sparse trees. | 1/1/1/U/2/U/2/U/U | Physical water shading/shoreline, vessel geometry, hardware. |
| Truck It Up | Four-seat setup reached board; low contrast and tiny truck pieces; no dice rolled. | 1/1/1/U/1/U/1/U/U | Board lighting/material, readable labels and camera, no rule changes. |
| Show-Me Bullet | Solo cabin loaded; black uprights, plain track walls, cockpit/trivia overlap; no answers. | 1/1/1/U/1/U/2/U/U | Train/scenery fidelity and panel placement. |
| Sky Run | Free-flight spawn, flat grass terrain with abrupt horizon, simplified wing/human; no takeoff. | 1/1/1/U/1/U/2/U/U | Terrain continuity, wing geometry and cockpit cameras. |
| Ozark Deep | Lake surface with simplistic hills and trees, transparent blue water and silhouettes; brief C hold did not establish a depth change (timing/focus uncertain). | 1/1/1/U/1/U/2/U/U | Underwater locomotion verification, physically plausible water/volume. |
| She Devil | Night mission initialized; pink lighting, repetitive windows, small block-form character, strong story captions; no movement. | 1/1/1/1/1/U/2/U/U | Hero character/rig and authentic streets; preserve narrative. |
| Spades, Bid Whist, Texas Hold'em, video poker, Three Card, Pai Gow, Bingo, Trucker Bingo | New main source inventory at `c82e72f9ca9f`; not individually exercised live. | U/U/U/U/U/U/U/U/U | Verify each independently in practice and assess physical tables/UI. |

Earlier hallway, Oracle and walk-up cabinet observations remain valid for their stated builds. All U scores require direct measurement; no overall AAA or 60 FPS score is justified.

## I-70 nighttime visibility — isolated candidate from `c82e72f9ca9f`

Original existing Three.js procedural scene; only I-70 scene illumination and touch control semantics changed. Rebalanced night-only hemisphere/directional illumination and added a single vehicle-relative, warm spotlight with softened penumbra, bounded throw (64 world units), inverse-square decay and no shadow map. Target attached to the player at local +Z, following east/west direction and both vehicle types; day path adds no light. Accessible touch controls expose the group and steer names rather than hiding all controls from assistive technology. No new model, texture, external service, cost, gameplay, rules, wallet, RNG, auth or backend modification. This is local direct lighting, not ray-traced GI, certified photometry or realistic vehicle geometry. Benchmark: [Three.js SpotLight documentation](https://threejs.org/docs/pages/SpotLight.html) and [lights manual](https://threejs.org/manual/pages/lights.html).

Local static build fixture, seeded procedural art, identical spawn (open road, 110 world units; stationary), clear weather, explicit night/day, DPR 1, reduced motion enabled, real Chromium WebGL via ANGLE Vulkan SwiftShader (software, CPU host unspecified), external requests/live media/API blocked. Actual user keyboard W and mobile CDP touch GAS hold for 1.5 s, no wagering. Desktop night and day 960×540; mobile night motorcycle 390×844. One initial baseline mobile boot timed out without JS errors; independent retry passed. Short 11-interval rAF samples are noisy, software-renderer only and varied with concurrent execution; they cannot establish 60 FPS or a hardware speedup.

| Screen-space 8-bit JPEG luma sample (0–255; Rec.709 weights on RGB; not calibrated luminance) | Before → candidate |
|---|---:|
| Desktop night rear body, x453–498 y365–381 | 6.79 → 40.09 |
| Desktop night road near right lane, x510–540 y335–365 | 3.65 → 16.39 |
| Desktop night road ahead, x458–480 y285–320 | 0.08 → 13.44 |
| Desktop day same three regions | 119.43 → 119.43; 49.43 → 49.43; 19.56 → 19.56 |
| Mobile night adjacent pavement x135–155 y425–485 | 1.78 → 16.85 (first candidate screenshot; final mobile accessibility run retained separately in log) |

These are matched local fixed-region measurements, not photometric certification. Road and body read more clearly; far pavement remains dark, vehicle geometry primitive, and existing HUD overlap remains. Night lighting qualitative score changes from 1 to 2 (coherent stylized visibility, substantially short of photoreal), all other score dimensions unchanged except input remains responsive in the fixture and accessibility labels now present. Performance grade remains U. Follow-up: separate HUD composition/overlap, real phone plus GPU measurement, normal/roughness-mapped asphalt, traffic light/geometry and camera obstruction work.

Screenshots and browser logs: [desktop before](graphics-evidence/2026-12-21-i70/before-desktop-night.jpg), [desktop after](graphics-evidence/2026-12-21-i70/after-desktop-night.jpg), [mobile before](graphics-evidence/2026-12-21-i70/before-mobile-night.jpg), [mobile after](graphics-evidence/2026-12-21-i70/after-mobile-night.jpg), [measurements](graphics-evidence/2026-12-21-i70/probe.jsonl).

## Blackjack — focused table geometry, material and hand visibility (2026-12-21, 06:49 CST)

Source / live lobby build: `c9348af05e95` (the stability worker's voice release). Direct cloud-Chromium guest practice launch at 1363×936 showed the player's two 78×110 px cards at y838–948 and the sticky controls at y876–936. Only the top of each physical card was readable without scrolling; the enlarged 3D preview contained the same hand but is deliberately aria-hidden decoration, not a replacement for the named DOM cards. No live card action, wager or payment was made.

**Isolated visual candidate.** Blackjack-focused table now places dealer/opponent side by side and the player's hand on its own full-width row, with the same labeled cards and unchanged action buttons following naturally in flow. The completed hand follows the same visual reading order; no data, score, hidden-card visibility, actions, or rules changed. The 3D canvas stays visible (smaller framing on active blackjack only). Original rounded extruded card silhouette, 0.007 thickness/width ratio instead of a thick rectangular block, neutral ivory print with aspect-corrected mirrored ranks/suits, dielectric high-roughness stock and ink, procedurally woven felt via metallic-roughness materials and existing environment probe. A single cached soft contact-shadow texture is a painted approximation, not dynamic shadowing or GI. Original deterministic artwork, no new licenses, assets purchased, or network dependencies. Other table/slot scene paths retain the existing materials and geometry. Benchmark: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) (metallic-roughness PBR + environment) and [ShapeGeometry](https://threejs.org/docs/pages/ShapeGeometry.html) (original curved profile).

**Controlled evidence:** one local, in-memory practice server; identical two cards, room identity, viewport, DPR 1 and reduced motion across baseline and candidate. The before route substitutes only the three original built assets; reload uses final full build. External access blocked. Real Chromium WebGL renderer ANGLE Vulkan SwiftShader software, not a physical gaming device; CPU host unspecified. Geometric visible fraction is viewport-intersecting card area less overlap from controls, divided by card area (not an image or contrast calculation). Measured candidate ready time is reload to active DOM and rendered WebGL flag; not cold network load, frame pacing or hardware FPS. For short screens the candidate may be scrolled to controls; those snapshots are not matched-scroll comparisons. Detailed logs record initial and scrolled states.

| Viewport | Player card area unobstructed before → final | Preview height before → final | Candidate ready (ms) |
|---|---:|---:|---:|
| Desktop 1363×936 | 34.5% → 100% | 262.1 → 159.1 px | 684 |
| Emulated mobile 390×844 | 96.4% → 100% | 144.3 → 143.5 px | 575 |
| Short desktop 960×540 | 0% → 100% | 151.2 → 112 px | 543 |
| Short mobile 320×568 | 100% → 87.5% at reload, 100% after scroll | 130 → 112 px | 637 |
| Dominoes emulated mobile 390×844 | unchanged controls and tile labels; player-hand metric N/A | 144.3 → 144.3 px | 409 |

All four blackjack fixture viewports used actual keyboard/mouse or touchscreen actions to pause (Stand disabled), resume and complete the practice round using Stand; finished hand/score appeared, no uncaught page/shader errors. The original and revised labels and initial cards matched; the smaller viewport needs scrolling to see the player hand and action bar together. No horizontal overflow. Dominoes fixture verifies unchanged tile labels, preview height and initial controls, no tile play. No live betting, payout, wallet, auth or backend changes; existing setup, audio, voice, restart/stop code paths preserved (audible playback and full real-device screen-reader/60 FPS testing remain unverified). Release suite 84/84, SaaS 5/5, core/parlor 29/29, mock transport 22/22. Build succeeded. Existing automated room tests cover practice tables and multi-seat rules; no claim of physical-device, full live multiplayer or financial-flow validation.

Score for blackjack component M/G/L/A/C/I/UI/P/R 1/1/1/U/1/U/1/U/U → 2/2/1/U/2/2/2/U/U. Original printed stock and thickness closer to real cards; still stylized flat board, limited lighting, no physically modeled casino table, hands/dealer or certified performance. Score 2 means coherent stylization, not AAA-level photorealism. P1: camera/scene larger physical table, felt micro-normal and well-lit hands/animation, contrast, physical device profiling, then rotate card games, Dominoes and Truth Ave. Current switch list includes new parlor games; individual visual tests and scores remain U.

Evidence: [desktop before](graphics-evidence/2026-12-21-blackjack/before-desktop.jpg) · [desktop after](graphics-evidence/2026-12-21-blackjack/after-desktop.jpg) · [mobile before](graphics-evidence/2026-12-21-blackjack/before-mobile.jpg) · [mobile after](graphics-evidence/2026-12-21-blackjack/after-mobile.jpg) · [raw metrics](graphics-evidence/2026-12-21-blackjack/probe.jsonl). Other short-viewport, finished-hand and Dominoes images are also in that folder. Reproduce with optional `deploy/test-blackjack-visual.mjs`: provide `BASELINE_ASSET_DIR` containing the three prior built assets, `PLAYWRIGHT_MODULE` if Playwright is not locally installed/resolvable and `CHROMIUM_EXECUTABLE_PATH` if using an explicit Chromium binary. Run after building the candidate, on localhost only. `EVIDENCE_DIR` optionally selects screenshots directory.

Independent desktop repeat using the checked-in optional probe and keyboard Enter for Stand again verified an unobstructed hand and completed practice result: [repeat log](graphics-evidence/2026-12-21-blackjack/keyboard-repeat.jsonl). An initial repeat reached the 30 s readiness timeout; the probe now explicitly handles already-completed random opening hands by starting a new practice round locally. The subsequent run passed; timeout cause not conclusively established ([initial log](graphics-evidence/2026-12-21-blackjack/keyboard-initial-timeout.jsonl)). No claim of flawless boot reliability.

## Dominoes — physical tile identity and board readability (2026-12-21, 07:46 CST rotation)

Source and live starting build: `a0e7348722b2`. Live guest practice at 1363×936: seven numeric-only hand buttons (e.g. “3 5”, no explicit accessible name), 43 px height, separate enlarged pip preview above the playable table. Empty board and four actions present. No live tile placement, wager, purchase, redemption or transfer. This pass intentionally addresses the visual disconnect between the tile preview and the actual hand/chain rather than trying to improve the appearance via screen filters.

**Candidate:** original rounded polymer tile bodies with 0.27 depth/width ratio, aspect-correct dark pip marks on neutral ivory PBR artwork, and woven copper-brown table material. Uses existing Three.js lighting/environment; pips are painted recess approximations, not true bored holes, and surface weave is procedural color, not displacement or normal mapping. The live hand and board render matching conventional 0–6 pip constellations, each with exact server-projected “Domino X and Y” accessibility names; selection is announced with aria-pressed, keyboard focus survives the existing rerender, and selected appearance and focus have separate outlines. The board remains non-interactive. 44 px minimum tile height, 88 px wide desktop / 80 px mobile; controls move into natural document flow and the decorative stage is compact only in Dominoes. Existing hit-test targets, indices, legal-action checks, selection, pause/resume, audio, Ezmerelda, room/seat/score logic and network protocol remain unchanged. No assets purchased or external dependencies; all new art is original deterministic procedural canvas/CSS geometry. Benchmark: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) (metallic-roughness PBR with environment), [RoundedBoxGeometry](https://threejs.org/docs/pages/RoundedBoxGeometry.html) (rounded edge geometry). No claim of ray-traced GI, measured physically calibrated materials, HDR photographic environment, or AAA quality.

**Controlled fixture:** local in-memory practice server, same room and exact shuffled hand across before and after reload; prior built CSS/JS/WebGL bundle substituted in the baseline, final built files in candidate. Chromium 158 using ANGLE Vulkan SwiftShader software renderer, AMD EPYC 9V74 host CPU identification exposed by /proc/cpuinfo (allocation/clock unknown), viewport DPR 1, reduced-motion enabled, external requests blocked. All four cases verify correct 0–6 pip positions, 7×7 px dots, names and select state, unchanged initial game action availability, no horizontal overflow and no uncaught page/shader errors. Board pips and selected hand values checked against actual practice placement (and AI reply). All four used 3D raycast selection, actual keyboard Enter / touchscreen taps, pause/resume (which intentionally clears selection), reselect and place one local practice tile, with no live wallet/payment calls. Existing Blackjack desktop probe repeated successfully (card identity and stage composition preserved, pause/resume/Stand practice round). These are limited local interaction tests, not live multi-user, audio or hardware performance assurance.

| CSS viewport | Decorative preview height before → candidate | Candidate canvas px | Control bar bottom (candidate initial → scrolled) | Candidate ready ms |
|---|---:|---:|---:|---:|
| 1363×936 | 262.1 → 177.8 | 680×178 | 702 → 702 | 2942 |
| 390×844 | 144.3 → 135.0 | 390×135 | 821 → 821 | 498 |
| 960×540 | 151.2 → 112.0 | 680×112 | 598 → 540 | 557 |
| 320×568 | 130.0 → 112.0 | 320×112 | 818 → 454 | 572 |

The desktop 1363×936 and mobile 390×844 hand and controls fit in the viewport at reload. Shorter viewports can require scrolling; local baseline and candidate scroll-restoration positions differ on the smallest viewport, so do not treat the baseline/after screenshot as a matched-scroll comparison there. On all four, the full initial hand and controls were visible after scrolling to the latter. The control-bottom metric is geometric position in CSS pixels, not response latency. Ready measures reload-to-DOM-and-WebGL flag, not cold network loading or frame pacing. The larger desktop ready sample may reflect host contention; no actual GPU/mobile FPS or memory benchmark, and no speedup claim. On-demand stage rendering makes a generic idle rAF FPS claim misleading. A test initially timed out because the probe omitted reselecting after the existing pause resets selection; updated test verified the correct behavior. A later concurrent release build temporarily removed a built asset during the short-mobile case; isolated repeat then passed. See raw logs.

Full final build passed; release suite 84/84, SaaS 5/5, core/parlor 29/29, mock payment transport 22/22. No backend, game rules, betting, wallet, payout, auth or RNG source modified. No real money transactions. Score for Dominoes M/G/L/A/C/I/UI/P/R: 1/1/1/U/1/U/2/U/U → 2/2/1/U/2/2/2/U/U. Score 2 is coherent stylization, not photorealism. Remaining priority: fully modeled board chain in 3D with correct orientation and spatial movement, physical pips, accurate light/probe, contact shadows, room geometry and opponent animation; profile actual capable/mobile GPU and screen-reader, game-feel, full round and real multiplayer/audio. Continue rotating coverage: Truth Ave, Oracle, She Devil, Paseo, Prospect and under-tested parlor rooms, followed by remaining inventory.

Evidence: [desktop before](graphics-evidence/2026-12-21-dominoes/before-desktop.jpg) · [desktop after](graphics-evidence/2026-12-21-dominoes/after-desktop.jpg) · [desktop after a practice move](graphics-evidence/2026-12-21-dominoes/played-desktop.jpg) · [mobile before](graphics-evidence/2026-12-21-dominoes/before-mobile.jpg) · [mobile after](graphics-evidence/2026-12-21-dominoes/after-mobile.jpg) · [mobile after a practice move](graphics-evidence/2026-12-21-dominoes/played-mobile.jpg) · [raw four-view metrics](graphics-evidence/2026-12-21-dominoes/probe.jsonl) · [Blackjack repeat](graphics-evidence/2026-12-21-dominoes/blackjack-repeat.jsonl). Optional local-only probe `deploy/test-dominoes-visual.mjs` takes BASELINE_ASSET_DIR, PLAYWRIGHT_MODULE, CHROMIUM_EXECUTABLE_PATH, EVIDENCE_DIR and optional VISUAL_CASE. Build before running; do not run a rebuilding test concurrently with the fixture.

## Killa City Arena — responsive HUD and touch ergonomics (2026-12-21, 10:47 CST rotation)

Source and live starting build: `6642eb7fb219`. Fresh live low-quality desktop solo launch displayed 100 health, 250 nonredeemable demo credits and the simplified luminous block buildings; Escape opened pause. No live purchase, real wager, extraction, transfer or payout. The existing scene still has primitive architecture, repeated window patterns and exaggerated light effects rather than the reference-grade physically realistic environment. A separate facade/material candidate from the previous pass (`f34b9b09d4ea`) remains isolated because actual frame-pacing evidence was inconclusive; it is **not** included here.

**Scope:** preserve the exact 3D renderer, scene geometry, mechanics, controls and simulation. Touch-only arena CSS composes a compact top status grid and bottom control dock; primary/secondary action pages share the same footprint, with Fire, Aim, Pause and More always accessible. More has an accessible name and expanded status; focused buttons have visible outlines. The movement joystick is retained. Caption and toast stack independently above controls; title can scroll instead of clipping its heading. Reduced-motion preference stops the title's automatic camera orbit, not the active gameplay camera. Desktop fixed-position HUD anchors and all existing input handlers are retained except the presentation-only More toggle. No new 3D assets, materials, network dependencies or costs. Existing combat, voice, audio, network and economic logic unchanged. Benchmark: [W3C C44](https://www.w3.org/WAI/WCAG22/Techniques/css/C44) (44 CSS-pixel touch targets) and [W3C SCR40](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR40) (reduced-motion preference in JavaScript). These are design checks, not an accessibility certification.

**Method:** local production builds; deterministic procedural seed, identical fixed camera/spawn, explicit low quality/clear weather, DPR 1, reduced motion enabled. Chromium 158, WebGL ANGLE Vulkan SwiftShader software renderer, AMD EPYC 9V74 identified host (actual CPU allocation unknown); all external requests and API requests blocked. Recorded before/after screenshots and CSS rectangles/hit testing. Touch targets measured in CSS px, overlap pairs counted where intersection area exceeds 1 CSS px²; HUD pair count covers visible status panels and weather chip. Actual touchscreen taps and CDP joystick movement, pause/resume, menu interactions; desktop keyboard. The baseline's automatic title orbit is deliberately not frozen in the title screenshot. Fixture pauses gameplay and sets the matched viewpoint after entering solo. Not a physical mobile device, cold network load test, full multiplayer/combat/boss stress test, audible sound/voice test, or complete assistive-technology test. No 60 FPS or performance improvement claimed; shader/geometry pipeline unchanged. On the first trial 320px weather chip still overlapped the controls; width and safe-area clearance corrected, then repeated.

| Touch viewport | Primary overlaps before → candidate (targets / target-HUD / HUD-HUD) | More page overlaps before → candidate | Title heading y before → candidate (CSS px) |
|---|---:|---:|---:|
| 390×844 | 2 / 12 / 3 → 0 / 0 / 0 | 3 / 12 / 3 → 0 / 0 / 0 | −60.5 → 35 |
| 320×568 | 5 / 13 / 3 → 0 / 0 / 0 | 6 / 14 / 3 → 0 / 0 / 0 | −263.3 → 50 |
| 844×390 | 0 / 5 / 2 → 0 / 0 / 0 | 0 / 6 / 2 → 0 / 0 / 0 | −135.5 → 35 |
| 1024×768 | 0 / 3 / 1 → 0 / 0 / 0 | 0 / 3 / 1 → 0 / 0 / 0 | 52.5 → 35 |

All four candidates: 17 original actions reachable across two pages; button size at least 44×44 CSS px, all button and joystick centers hit-testable, More remains in one position, no horizontal overflow. Actual movement displaced the local runner from z=30 to below z=29.7, paused position stayed fixed, pause/resume, shop open/close (no purchase), music state toggle, settings and quit passed. Initial scene canvas dimensions, collider data, health/credits/kills/online state equal across matched builds. Title yaw unchanged over four rendered frames with reduced-motion preference enabled. No uncaught page or shader errors. No real credits or financial operations. The ready samples (baseline/candidate in ms: 2270/2186, 2140/1615, 1497/1757, 1707/2200) are local DOM+WebGL frame readiness, not a cold network or frame-time benchmark; software host variability prevents conclusions about speed.

Graphic fidelity remains **1/4** for materials, geometry and lighting; touch UI legibility improves **1→2/4** (coherent stylized, not AAA) and input remains 2/4. A, P and broad regression score remain U. P1 remaining: original physically realistic facade/road meshes, wet/dry material and contact lighting; separate combat-populated HUD and very-large-caption stress, actual phone and GPU profiling, real multiplayer and audio validation. The inventory now includes the playable-source London entry and distinguishes advertised future cities from verified gameplay.

Evidence: [portrait before](graphics-evidence/2026-12-21-arena-touch/before-portrait.jpg) · [portrait after](graphics-evidence/2026-12-21-arena-touch/after-portrait.jpg) · [small before](graphics-evidence/2026-12-21-arena-touch/before-small.jpg) · [small after](graphics-evidence/2026-12-21-arena-touch/after-small.jpg) · [landscape before](graphics-evidence/2026-12-21-arena-touch/before-landscape.jpg) · [landscape after](graphics-evidence/2026-12-21-arena-touch/after-landscape.jpg) · [tablet before](graphics-evidence/2026-12-21-arena-touch/before-tablet.jpg) · [tablet after](graphics-evidence/2026-12-21-arena-touch/after-tablet.jpg) · [raw measurements](graphics-evidence/2026-12-21-arena-touch/probe.jsonl). Additional title and More-page screenshots in the same folder. Reproduce with `deploy/test-arena-touch.mjs` after building candidate; supply BASELINE_ASSET_DIR (original built killa-city.html/css/js), optionally PLAYWRIGHT_MODULE, CHROMIUM_EXECUTABLE_PATH, EVIDENCE_DIR, VISUAL_CASE. Use localhost only.

Desktop 960×540: all measured HUD rectangles matched exactly, actual keyboard W moved the runner and P paused/resumed, settings and quit passed, credits unchanged; title yaw froze under reduced motion. No uncaught page or shader errors. Ready 2049→1843 ms in this local run; draw-call counts vary with active scene state at capture and are not a controlled GPU benchmark. Desktop [before](graphics-evidence/2026-12-21-arena-touch/before-desktop.jpg) · [after](graphics-evidence/2026-12-21-arena-touch/after-desktop.jpg).

Build and local gate: full casino build passed; visual/interaction probe passed all five paired viewport cases; release 85/85, SaaS 5/5, core/parlor 29/29, mock transport 22/22. No backend, rule, payout, betting, wallet, authentication, RNG, voice/audio or multiplayer source files modified. Front-end-only patch; release still contingent on unchanged main and existing authorized CI/Cloudflare rollout.

## Kansas City Werewolf in London — first live city audit and landmark pass (2026-12-21, 11:43 CST)

Source and live starting build: `dc05f210b9a9`. Fresh production `/london` redirected to `/casino-floor/truth-ave.html?city=ldn`. Desktop cloud browser (1363×936): initial intro displayed a Missouri Interstate 70 image and wrong geography in its alt description. London entered successfully; the run showed nine London tasks, 100 health, 250 nonredeemable demo credits, initially offline then 24/7 grid with one runner. OpenStreetMap returned no map on this visit, so the game used simplified fallback blocks. Visible safe-house scene: near-black ground, simple brick boxes, repeating emissive windows and large gold cylinder task marker; voice caption and minimap present, GPS changed slightly with input and P opened pause. No live task completed, no purchase, wager, transfer or paid Howard mode. Pause still listed Missouri transportation/feed links and HUD's "East Side Grid" street label; separate content/atlas follow-up, not changed. No external network/OSM repair asserted.

**Original concept artwork vs runtime:** a newly generated independent London night panorama (ImageGen, original prompt: Westminster/Elizabeth Tower, Thames, bridge, moon, wet riverside and warm architectural lighting; no movie characters, proprietary game assets, text or logos), compressed to WebP 1536×512, 132,670 bytes, SHA256 `a2e66596c7a4ff2c6a66f55dfed83671b35ef6ef7df6b79b9a434df4ebcd1d1d`. This is fictional concept art, **not** a photo or real-time renderer capture; visible caption explicitly says so. Original generated 2172×724 PNG not shipped; no asset purchase/license fee. London uses that real file instead of the old embedded 1,342,271-byte Missouri JPEG-module (uncompressed served-file sizes, not transfer timing). Existing city and other game art loader remains unchanged except an opt-in London-only branch; `photo=off` still disables the art, a missing London image stays hidden instead of showing Missouri. Intro uses safe top-aligned scrolling when content exceeds the viewport, clear focus and no clipped heading; honors reduced-motion for the London introductory camera orbit. Does not alter actual gameplay camera or voice.

**Runtime 3D improvement:** Elizabeth Tower's previous four unmarked glowing disks replaced with original procedural Roman numeral clock dials, a simplified iron mullion pattern, opal-glass color gradient, blue and gilt details, decorative static 11:55 hands (not a real-time clock), night/day emissive response from the existing city lighting, batched gold rims, shallow limestone cornices/pilasters and pointed window insets on the existing shaft. The real clock's 7 m dials, opal glass and restored blue/gold ironwork are documented by [UK Parliament](https://www.parliament.uk/mps-lords-and-offices/offices/commons/media-relations-group/news/north-dial-of-the-elizabeth-tower-revealed/). The art is a simplified new interpretation, not the exact 324-pane design. Existing tower footprint, clock location in the authored model, mission/task location, collision height, neighboring Palace, bridges, warder count and Eye animation are not changed. Physical metallic/roughness materials and existing limestone world-space PBR preserved; no new real-time shadow, GI, ray tracing or glass transmission claim. [Three.js material benchmark](https://threejs.org/manual/pages/materials.html). Four dials, four rims, 84 relief pieces and 12 window inserts grouped into four instanced meshes; the 256px low-quality/512px full-quality texture is shared by all four dials (RGBA8 with typical complete mip chain ~0.33/1.33 MiB estimated, not measured device memory). Eight original individual draw submissions replaced with four batched objects when all visible; actual renderer stats depend on visibility, bloom/shadow passes and dynamic scene contents. No new runtime dependency.

**Paired evidence method:** local production builds, same deterministic seed, night, offline fallback, same elevated diagnostic camera poses (not the normal player view), browser Chromium 158/ANGLE Vulkan SwiftShader, AMD EPYC 9V74 host (allocated cores unknown), DPR 1, reduced motion enabled, no external or API requests. `readyMs` is time from navigation to DOM/art/start readiness, not a cold-network or GPU benchmark. Renderer counts are from one rendered frame at each matched pose; adaptive scaling can differ at far view. `rAF` samples are only 12 intervals per build, affected by software rendering and host contention, not presented frames, not physical-device results. No reliable FPS gain, GPU memory benchmark or 60 FPS claim. The candidate art-only route probe passed all four cases: KC existing image, London new file, `photo=off`, and deliberately unavailable London image (hide rather than use wrong art); see [route fixtures](graphics-evidence/2026-12-21-london/art-routing.jsonl).

| Profile (CSS viewport) | Ready ms before → after | Close calls / triangles before → after | Close canvas px | rAF median / p95 ms before → after |
|---|---:|---:|---|---:|
| Desktop low 960×540 | 6381 → 4239 | 217 / 83404 → 213 / 85656 | 864×486 both | 958.3 / 1316.6 → 266.7 / 783.4 |
| Mobile-emulated low 390×844 | 5366 → 4280 | 31 / 66618 → 27 / 68870 | 351×759 both | 216.7 / 400.0 → 258.4 / 383.3 |

Full tier uses a post-processing composer: renderer.info at sampling represents the final full-screen composite, not total scene call/triangle counts. Do not compare those counts with low tier. Actual scene frame timing remains unknown. Desktop/mobile low-tier samples show a small 2,252-triangle increase but four fewer calls at both camera poses; mobile low median increased by ~42 ms whereas p95 slightly decreased. The samples are very noisy; we cannot certify a performance improvement or a physical-device frame-time budget. Desktop low geometry handles 483→479 and textures 38→39; mobile low handles 256→240 and textures 26→27 (not byte counts; these are per-renderer resource handles at sampled poses).

Actual local desktop-low keyboard backward movement (>0.35m), P pause/resume, exact position held when paused, health/credits/task, road and collider digests matched; mobile-low finger swipe moved the intro 375 CSS px and touch joystick, More/Pause and resume worked. Intro heading top now visible (desktop −54→230px, mobile −414→201px), respectful reduced-motion title camera remained fixed across rendered frames, no horizontal overflow. The mobile launch button now requires scrolling rather than displaying an intro with inaccessible clipped art/heading; certified via swipe and tap, not a screen-reader audit. Both low builds test all six warders and existing Eye presence, 2,297 collision entries and 10 roads with matching digest. No shader errors, uncaught page exceptions or local asset errors. Earlier aborted probe corrected a fixture-only bad expected instance count (72→84). No full quest, real multiplayer/audio, paid mode or connected-city navigation verified.

Scoring (0–4, U unmeasured) for London landmark/launch scope M/G/L/A/C/I/UI/P/R: 1/1/1/1/1/2/1/U/U → 2/2/1/1/2/2/2/U/U. At citywide scope M and G remain 1; a detailed clock alone does not change those scores. Inspecting actual rendered images shows much clearer clock hands/numerals and tower relief but stylized roof, neighboring architecture, windows, ground and characters remain far below concept-art quality. P1: resolve OSM fallback and city-specific labels, original geometrically modeled entire Palace and Tower stone/iron/glass with plausible illumination/contact shadows, density/LOD and local texture variation, original wolf/human/horse anatomical geometry, rigging and locomotion, native phone and GPU measurements. Separate stability/graphics tasks should keep all financial and multiplayer state untouched.

Evidence: [desktop intro before](graphics-evidence/2026-12-21-london/before-desktop-low-intro.jpg) · [desktop intro after](graphics-evidence/2026-12-21-london/after-desktop-low-intro.jpg) · [clock before](graphics-evidence/2026-12-21-london/before-desktop-low-dial.jpg) · [clock after](graphics-evidence/2026-12-21-london/after-desktop-low-dial.jpg) · [mobile before](graphics-evidence/2026-12-21-london/before-mobile-low-intro.jpg) · [mobile after](graphics-evidence/2026-12-21-london/after-mobile-low-intro.jpg) · [mobile dial before](graphics-evidence/2026-12-21-london/before-mobile-low-dial.jpg) · [mobile dial after](graphics-evidence/2026-12-21-london/after-mobile-low-dial.jpg) · [raw metrics](graphics-evidence/2026-12-21-london/probe.jsonl). Optional test `deploy/test-london-visual.mjs` takes BASELINE_ASSET_DIR, PLAYWRIGHT_MODULE, CHROMIUM_EXECUTABLE_PATH, EVIDENCE_DIR, VISUAL_CASE and ART_ONLY; run local production build before it, not concurrently with a rebuilding suite.

Desktop full 960×540 paired pass: ready 6464→10288ms, near canvas 864×486 in both, renderer geometry/texture handles 1251/52→1245/53. Composer enabled in both; 12 rAF median/p95 1458.3/2283.2→50.0/783.3ms. This anomalously large cadence difference plus slower candidate initial ready time are explicitly inconclusive on a shared software host; no speedup claim. All matched state/digests, keyboard, pause/resume, reduced-motion orbit, 512px dial texture and batch counts, shader/asset/uncaught errors passed. [Full-tier before](graphics-evidence/2026-12-21-london/before-desktop-full-dial.jpg) · [full-tier after](graphics-evidence/2026-12-21-london/after-desktop-full-dial.jpg). Three paired profiles passed; bounded asset and draw-call costs verified on low tier. Actual physical-device and real GPU performance evidence still outstanding.

Release candidate gates: full production build PASS; all three paired visual/interaction profiles and four isolated art routing cases PASS; release 85/85, SaaS 5/5, core/parlor 29/29, mock Peer Pay transport 22/22 (no real transfer). Narrow London opt-in changes only; shared KC art routing tested, no backend, betting, wallet, payout, auth, RNG, game mechanics, audio or multiplayer source changed. Release depends on current main and existing CI/Cloudflare authorization; even if deployed, the real GPU/device performance goal remains unverified.

## She Devil — 18th & Vine street-material and touch pass (2026-12-21, 12:47 CST)

Starting source/live build `4fef2effbaba2`; fresh production `/she-devil` redirects to the distinct six-mission game. At 1363×936 cloud browser: the intro and Mission 1 card load, guest/test-token play launches into the Jazz District. Observed before patch: repetitive near-black windows on plain brown boxes, flat white sidewalk separated by a thin green gap, weak daytime contrast of the hex HUD against the sky, spherical pink lamp heads, rigid block-like runner limbs. Caption, route GPS and mission counter present. A short W hold did not produce an observable location change in that cloud session; controlled local input verifies responsiveness separately. No mission end, gem pickup or real purchase, and no live multiplayer or audio fidelity claim.

**Scope and provenance.** Only She Devil HTML/CSS/JS and test/evidence. Original authored procedural sRGB brick/mortar/glazing and night emission atlas; 512×512 maps on desktop and 256×256 on coarse-pointer/explicit low (explicit `quality=high` override), capped anisotropy 4/2. Varied panes, sills, lintels, blinds, masonry grain and warm, selectively lit interior emission. Roof faces sample a neutral roof strip instead of the windows. This is stylized textured geometry, not scanned architecture, physically accurate glazing, real reflection or dynamic GI. Existing MeshStandardMaterial and ACES pipeline, light strength/day-night behavior and instanced buildings retained. Warmer ordinary lamp color distinguishes street lighting from the curse's magenta effects. Sidewalks now use a continuous 3-vertex cross-section with actual curb surfaces and vertex color, replacing the flat ribbon without new per-side meshes or changed road width/route limits. Original map procedural seed is isolated; no new network assets, libraries or costs. Benchmark: [Three.js physically based MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [color management](https://threejs.org/manual/pages/color-management.html). Two existing texture objects retained; estimated RGBA8 + full mip chain for the two facade maps 0.67 MiB at 256 and 2.67 MiB at 512 (estimates, not measured GPU allocation). The first experimental candidate added a bump texture and independent curb meshes. Controlled seeded fixture detected different building and doll placement (Three.js UUID allocation consumes global Math.random), so **rejected that candidate**. Final candidate deliberately keeps the same number of render texture/material/mesh allocations before gameplay spawning, integrates curb into the original two sidewalk meshes and preserves all explicit gameplay random calls; no global RNG patch or override in production.

**UI:** coarse-pointer HUD organized into status/hex left, minimap right, speed/gems above two touch clusters. Preserve original action IDs/handlers, flight-only climb/descend and fight controls, add readable arrow names and remove erroneous aria-hidden from touch controls; first mission and card scroll in short viewports. Focus-visible outlines. Desktop hex label receives a dark background for daylight legibility. Reduced-motion preference suppresses HUD pulse/ring vibration and bar transition, and stops non-interactive end camera orbit without modifying gameplay camera or combat/movement/doll effects. This is not a full screen-reader or reduced-motion certification; story pages and other transient overlays require expanded stress testing.

**Method:** local paired production builds, localhost only, deterministic seed, explicit day/cloudy and night/clear, DPR 1, reduced motion, all external/API requests blocked. Chromium 158 / ANGLE Vulkan SwiftShader software rendering; no physical phone or dedicated GPU benchmark. Initial scene identity and procedural state checked before input. Actual keyboard/touch throttle to displacement >0.35 m; then freeze local-only fixture phase/pose, camera matched to the existing normal gameplay follow camera, snapshot actual rendered canvas. Sample 12 rAF intervals at the stationary pose; not presented frames or real GPU time. Ready = DOM/story/module available, not route or network-ready. Resource handles are counts not bytes. No claim of 60 FPS or measured GPU speedup. Before/after screenshots and raw metrics in `graphics-evidence/2026-12-21-she-devil`.

**Paired results (local Chromium, AMD EPYC 9V74 host, allocated cores unknown; SwiftShader, DPR 1):**

| Profile | Input before → after | Draw calls | Triangles | Ready (ms) | 12 rAF median / p95 (ms) |
|---|---|---:|---:|---:|---:|
| Desktop foot day 960×540 | Pass → pass | 150→150 | 28,838→31,738 | 636→455 | 225.0/366.6→258.3/366.6 |
| Mobile foot day 390×844 | Blocked → pass | 101→100 | 23,588→25,528 | 406→521 | 116.7/350.0→158.4/266.7 |
| Desktop car night 960×540 | Pass → pass | 214→214 | 50,560→53,908 | 476→443 | 249.9/533.4→158.3/533.3 |
| Mobile plane night 390×844 | Blocked → pass | 69→68 | 23,432→21,992 | 492→443 | 175.0/416.7→166.7/250.0 |

Four paired tests verified equal initial seeded route, building transforms, spawned entities/dolls, gems, rings, start count, render canvas size and matched camera poses; resource handle counts identical within each pair. No renderer errors. Before: both mobile gas-button centers failed hit testing and actual positive forward movement timeout. After: both centers hit their correct controls, actual touch moved +0.63 m (foot) and +0.71 m (plane); all visible mobile control hit targets ≥44×44 CSS px, within viewport, and tested HUD blocks no longer overlap. These are local controlled tests, not physical-phone or end-to-end multiplayer verification. Candidate retains original action logic. Median and p95 vary; the added curb geometry has a measurable triangle cost, but no extra draw submissions at these poses; software frame intervals cannot substantiate real-world FPS. Actual iOS/Android device, GPU frame pacing and load budgets remain unverified.

**Scores:** street material/geometry/lighting/character/camera/input/UI/performance/regression (0–4, rubric above) before 1/1/1/1/1/U/1/U/U → after 2/2/1/1/1/2/2/U/U. Whole-game M/G/L/A/C remain 1 because vehicle models, character rig and larger environment are still prototype geometry. No ultra-photoreal or AAA claim. Next P1: original human rig and motion, hero vehicles, physically credible glass/environment response, wider architectural variety, remaining mission transitions, real-device thermal/performance and screen-reader/audio/multiplayer coverage.

Evidence: [desktop street before](graphics-evidence/2026-12-21-she-devil/before-desktop-foot-scene.jpg) · [after](graphics-evidence/2026-12-21-she-devil/after-desktop-foot-scene.jpg) · [mobile blocked controls](graphics-evidence/2026-12-21-she-devil/before-mobile-foot-blocked-touch.jpg) · [mobile after](graphics-evidence/2026-12-21-she-devil/after-mobile-foot-scene.jpg) · [night car before](graphics-evidence/2026-12-21-she-devil/before-desktop-car-night-scene.jpg) · [after](graphics-evidence/2026-12-21-she-devil/after-desktop-car-night-scene.jpg) · [mobile flight before](graphics-evidence/2026-12-21-she-devil/before-mobile-plane-scene.jpg) · [after](graphics-evidence/2026-12-21-she-devil/after-mobile-plane-scene.jpg) · [raw paired metrics](graphics-evidence/2026-12-21-she-devil/probe.jsonl). Reproduce with `deploy/test-she-devil-visual.mjs`, baseline directory from original build and local Playwright/Chromium; inspect fixture for optional environment parameters. Local test only, never in live play.

Additional candidate-only mission smoke (local same software environment): bike 640×360 keyboard +0.36 m; truck 320×568 touch +0.73 m; boat 844×390 landscape touch +0.53 m. Truck locally triggered fight HUD: five 44×48 CSS px buttons reachable, no aria-hidden, actual block hold/release passed. These are launch/input checks, not full mission completion. [Bike](graphics-evidence/2026-12-21-she-devil/after-desktop-bike-scene.jpg) · [Truck and fight](graphics-evidence/2026-12-21-she-devil/after-mobile-truck-small-fight.jpg) · [Boat landscape](graphics-evidence/2026-12-21-she-devil/after-mobile-boat-landscape-scene.jpg) · [Smoke metrics](graphics-evidence/2026-12-21-she-devil/mission-smoke.jsonl).

Release candidate gates: full production casino build passed; four paired visual/input profiles and three extra candidate mission launch/input checks passed (two confirmed baseline mobile input failures resolved); release 85/85, SaaS 5/5, core/parlor 29/29 and mock Peer Pay 22/22. No actual wagers/transfers; no backend, RNG, payout, wallet, auth, audio, multiplayer, game rules or other game source changes. Release contingent on main still matching the validated base and existing authorized CI/Cloudflare path. Physical phone/GPU and audio verification remain open.

### 2026-12-21 — London original environment kit, Nine Nightmares branch integration (preview)

Target branch `london-nine-nightmares`, synchronized to 9396850e06c956b163d35d0e3d4bbfc32ba08846 (five commits ahead of main e142067). Original procedural kit authored for Blueback; 16 GLB model payloads across Georgian terrace, stone civic hall, Victorian shopfront, lantern, bench, railing, bollard, and street module. Shared 512/256 texture derivatives, gzip per model, about 2.7 MB on disk; no purchased assets. Original authoring scripts retained. Low uses baked facades and approximate Lambert distance shading, high uses metallic/roughness PBR and loads one detailed bay near the camera; preserve underlying collider extents and live OSM building polygons. Texture derivatives are lossy JPEG, not KTX2 GPU compression. No real GI/reflection, creature rig or interior overhaul. Five prop types are explicitly non-colliding scenery. Runtime model errors fall back to base scene. Existing nightmare stages, lycan rules, deterministic time and seals are unchanged at source level; runtime random consumption from visual objects is not claimed bit-for-bit invariant. Preview only with `?city=ldn&london-assets=1`, no production/main deployment.

Initial prototype local on main: desktop low 960×540 Chromium SwiftShader, AMD EPYC 9V74 host, deterministic offline fixture, 7 synchronized framebuffer readback samples after 2 warmups; same 2,297 collider records, road hash and spawn; actual movement, pause/resume passed, 8 model categories loaded, zero page/asset shader errors. Ready 4.50→4.30 s, assets ready 5.22 s. Street median 131.6→161.3 ms; near 311.9→751.5 ms. Another diagnostic browser overlapped part of the candidate sampling, confounding timing; this is a release hold, not a credible measured GPU slowdown or FPS. Default-only mobile build on main (opt-in gate present) confirmed zero asset requests, exact road/collider hashes and spawn, movement/pause/resume. Initial visuals show better lit windows and recognizable facade design, not photoreal scene quality. Revised preview replaces expensive distant window shading with simpler baked Lambert and reduces hero geometry to a single bay. Target branch full build: release 95/95, SaaS 5/5, core/parlor 29/29, mock peer-pay 22/22. New mechanical test verifies gzip/GLB headers, all 16 SHA-256s, geometry buffer ranges, both texture tiers, build copy and explicit opt-in. Actual mobile/full-graphics evaluation remains in progress or unverified at publication; no 60 FPS claim, no physical-device benchmark. Open issues: mapped London, original rigged werewolf and humans, detailed nightmare interiors, practical reflection/lighting, sidewalk prop collision design, more coverage, device memory/thermal/input.

Rubric M/G/L/A/C/I/UI/P/R (0–4/U as defined above; initial open street prototype only) 1/1/1/1/1/2/2/U/U → 2/2/1/1/1/2/2/U/U. No award/AAA claim. See `graphics-evidence/2026-12-21-london-kit/initial-paired.jsonl` and paired screenshots there; these are initial prototype on main, not exact Nine Nightmares candidate. Later target branch captures supersede these only when paired tests are complete.

Target Nine Nightmares branch paired mobile emulation completed after the first graphics commit: Chromium 390×844 CSS/physical canvas at DPR 1, reduced-motion, SwiftShader software rendering, AMD EPYC 9V74; 7 gl.finish+readPixels samples per pose (not presented frames). Exact 2,283 collision bounds, roads and spawn equal; actual touch displacement 1.10 / 1.04 m, pause/resume and unchanged health/task/demo credits verified. Both versions zero page errors and preview asset warnings. Before/after ready 3.17/2.71 s; kit ready 4.43 s. Street median 101.9/65.2 ms with 24/33 draws; close facade median 159.3/311.9 ms with 219/235 draws. Close textures 34/55 handles (not measured allocated bytes). 8/8 model categories loaded. Performance is mixed and close-view regression remains a hold, regardless of improvement in street timing. Physical device and production deployment not verified. Target branch [paired metrics](graphics-evidence/2026-12-21-london-kit/target-mobile.jsonl), [before street](graphics-evidence/2026-12-21-london-kit/before-mobile-low-street.jpg), [after street](graphics-evidence/2026-12-21-london-kit/after-mobile-low-street.jpg), [before facade](graphics-evidence/2026-12-21-london-kit/before-mobile-low-facade.jpg), [after facade](graphics-evidence/2026-12-21-london-kit/after-mobile-low-facade.jpg).

### 2026-12-21 — London kit released by default

Howard asked for the kit in the live game. On for all London players, `&london-assets=0` switches it off, coarse-pointer devices use the low tier. The close-facade software timing regression above is still open and unmeasured on physical phones.

## Ozark Deep — original karst material, 2026-12-21 CST

Source synchronized from main `ffa0d32434cc18d677ec9514f47ca5579d3735fc`
(tree `d2af016d856c9ce2779a7bc38cd9f17618729b8a`); main contains the newly
integrated London moon/nightmare cue and original environment kit. Rechecked
the production Ozark Deep route at `/casino-floor/ozark-dive.html?quality=low`.
The title opens with coherent lake artwork and legible instructions; this is a
2D opening illustration, not evidence of live photorealistic 3D rendering.
No production dive/treasure, credit or account action taken.

**Specific confirmed defect:** the original curved surface-net cave uses the
shared manufactured limestone masonry map, whose rectangular mortared joints
are visible in the natural tunnel. The UVs change projection axes based on
vertex normals and smear at transitions; the flashlight reveals this clearly.
The isolated material candidate replaces the cave-only texture set with an
original periodic mineral/erosion field and three-axis, normal-weighted
2 m projection. Natural bedding and irregular pits replace square joints.
Base color, roughness, indirect occlusion and approximate normal perturbation
are evaluated continuously in metre space. This uses the existing Three.js
metallic/roughness lighting path; the rock is dielectric, no displacement, GI,
ray tracing, reflections, or physically simulated light transport is claimed.
The unchanged surface, caves, bluff, buildings, player, wildlife and lighting
remain prototype-grade. Existing cut limestone remains on masonry/other props.

Reference methods: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html)
(metallic/roughness material convention), [Unity triplanar projection](https://docs.unity3d.com/Packages/com.unity.shadergraph@10.0/manual/Triplanar-Node.html)
(blended coordinate axes for irregular surfaces). These are public technique
references, not recreation of another title or assets. See
[authoring source and provenance](../tools/ozark-material-source/README.md).
Three new 512×512 WebP files add 307,212 bytes of source assets; the existing
limestone is still used elsewhere. GPU allocation and real network transfer
time have not been measured. Shader sampling adds work at both quality tiers;
do not infer a speedup from no new draw calls. No new cost.

**Regression boundary:** no modification to cave SDF, collision, dive physics,
treasure locations, ciphers, monsters, oxygen/decompression, AFK state,
wallet/auth/RNG, audio, Ezmerelda, input or backend. Shared loader change adds
one material ID only. Source-reviewed existing Ozark touch controls are
`aria-hidden` and existing alert blink/zone transition animations lack a
reduced-motion override; track separately, do not claim accessible gameplay
or WCAG conformance. Prior all-game baseline inventory and per-game priorities
retained; next rotation prioritize unverified Paseo/Prospect and original
standalone 3D tables rather than repeating London every cycle.

Decoded asset checks: all three maps are 512×512 RGB; ORM metallic byte is
exactly zero throughout, roughness byte range 154–230, and quantized normal-map
vector length is 0.990–1.004. Mean across-wrap per-channel difference is
1.70/1.87 (albedo), 1.57/1.38 (normal), 0.19/0.34 (ORM), horizontal/vertical on
a 0–255 scale. Periodicity is generated from the source field; lossy color
compression can leave minor edge differences. These measurements verify map
encoding properties, not perceptual equivalence to scanned rock. Existing
scene RNG code remains unchanged; asynchronous loader/UUID timing and live
simulation trajectories are not asserted bit-for-bit identical.

**Current quality evaluation (local desktop, cave diagnostic + surface launch):**
whole game M/G/L/A/C/I/UI/P/R = 1/1/1/U/1/2/1/U/2, both before and candidate.
Cave material-only M 1 → 2 (prototype-stone to coherent layered rock with
reduced visible UV smearing); geometry and lighting intentionally unchanged.
The surface still has low-poly green hills, sparse conifers and simplistic
water; the voice caption overlies part of the dive computer in the desktop
launch. The flashlight hotspot still clips much of the material contrast.
P1 backlog: underwater attenuation and caustics, calibrated lamp falloff with
light-conserving material values, actual rock formation/debris silhouettes;
dive computer and Ezmerelda panel spacing/accessibility; realistic wildlife
anatomy, rigging and propulsion. P2: LODs, lower tier sample budget and texture
streaming; validate actual hardware frame-time, load and memory before release.

**Controlled desktop low result:** 960×540 actual canvas at DPR 1, Chromium
158.0.8127.0, ANGLE Vulkan SwiftShader software renderer, AMD EPYC 9V74 host
(allocated cores unknown). Local isolated built scene, external requests
blocked, same seed, reduced-motion preference enabled. Start and C-key descent
and F light toggle confirmed in both; diagnostic moved the local camera to
(0, −118, −445) and froze the gameplay state to compare the same tunnel wall
and ceiling. EZ caption left visible; HUD hidden for the two comparison poses.
Cave geometry digest (positions/normals/indices) equal, 11,308 vertices in
both. Zero captured JS/shader/asset errors and WebGL errors in both.
Build passed; release tests 96/96 and SaaS 5/5 passed including existing
dive source/physics, multiplayer and voice guardrails.

| Local metric (desktop low, before → after) | Result |
|---|---:|
| Navigation to game export | 2689 → 1503 ms |
| Direct render + gl.finish, 5 samples median (no composer/readback) | 2.6 → 1.5 ms |
| Render draw calls (one frame; visible dynamic objects vary) | 72 → 70 |
| Submitted triangles (one frame) | 239946 → 240450 |
| Renderer texture handle count (not VRAM bytes) | 111 → 91 |

The short direct-render call samples exclude presentation and may not capture
the real software-render bottleneck (screen capture and animation were much
slower); they are not FPS, latency improvement or a real-device benchmark.
Texture counts and visible dynamic object variation are not proof of memory or
draw-call savings. Real frame pacing, physical-device/mobile and complete
accessibility remain release gates.

Desktop evidence: [wall before](graphics-evidence/2026-12-21-ozark-karst/before-desktop-low-wall.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-desktop-low-wall.jpg);
[ceiling before](graphics-evidence/2026-12-21-ozark-karst/before-desktop-low-ceiling.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-desktop-low-ceiling.jpg);
[surface before](graphics-evidence/2026-12-21-ozark-karst/before-desktop-low-surface.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-desktop-low-surface.jpg).
[Raw desktop data](graphics-evidence/2026-12-21-ozark-karst/desktop-report.json).
The candidate is isolated on `graphics/ozark-karst-20261221`; no main merge
or Cloudflare deployment. Mobile baseline Playwright tap initially timed out
at the light button (canvas intercepted synthetic tap), so the follow-up uses
actual CDP touch events with visible center hit checks; do not label that
initial run a candidate failure. Additional paired mobile/full tests pending.

### Phone portrait continuation

Paired actual CDP touch descent and flashlight control passed in both versions
at 390×844 canvas, DPR 1, reduced-motion preference, same emulated renderer
and host. Both button centers hit their intended `KeyC` and `KeyF` elements.
Observed vertical displacement 0.0425/0.0396 m while held (variable simulated
duration), light toggled, same cave geometry digest and 11,308 vertices.
Zero captured JS/shader/asset errors and WebGL errors. This is emulation,
not a physical phone or a latency benchmark. The mobile launch screenshot
shows GPS, dive computer, and Ezmerelda caption overlapping; **P1 fix before
claiming polished/accessible mobile HUD**. Controls remained usable in this
narrow test, not all interactions or accessibility modes.

| Local metric (phone low, before → after) | Result |
|---|---:|
| Navigation to game export | 1587 → 1269 ms |
| Direct render + gl.finish, 5 samples median | 0.8 → 0.8 ms |
| Render draw calls / submitted triangles | 37/236304 → 37/236304 |
| Renderer texture handles (not VRAM) | 83 → 71 |

Same limitations as the desktop measurements apply; no FPS or memory
improvement inferred. [Wall before](graphics-evidence/2026-12-21-ozark-karst/before-phone-low-wall.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-phone-low-wall.jpg);
[ceiling before](graphics-evidence/2026-12-21-ozark-karst/before-phone-low-ceiling.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-phone-low-ceiling.jpg);
[surface before](graphics-evidence/2026-12-21-ozark-karst/before-phone-low-surface.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-phone-low-surface.jpg).
[Raw phone data](graphics-evidence/2026-12-21-ozark-karst/phone-report.json).
Full tier paired test remains in progress; production hold unchanged.

### Full desktop tier continuation and release decision

Paired 960×540 desktop full tier passed: actual keyboard descent and lamp
toggle, full-tier wall/ceiling image captures and texture URLs, zero captured
JS/shader/asset/WebGL errors. Full-quality cave shell has 18,465 vertices in
both; positions, normals and index digest matched across before/after at
this tier. All three paired profiles (desktop low, phone low, desktop full)
completed. The visual defect is reduced at each matched pose. The rest of the
scene is still prototype-grade: the outdoor bluff and loose stones retain the
old material outside the cave, the hard flashlight hotspot, simplified
silhouettes and dark repetitive stone remain. Existing voice caption is
preserved; audible playback, motion/voice quality, full dive completion,
multiplayer across other games and physical mobile clients were not verified.

| Local metric (desktop full, before → after) | Result |
|---|---:|
| Navigation to game export | 2409 → 2444 ms |
| Direct render + gl.finish, 5 samples median | 1.0 → 5.2 ms |
| Render draw calls / submitted triangles | 72/254166 → 70/254670 |
| Renderer texture handles (not VRAM) | 125 → 104 |

**Hold:** full-tier direct-render timing worsened in this short software
sample, while low-tier samples were flat/mixed. These are not actual presented
frame times (the direct measurements specifically exclude the composer);
no performance improvement, true 60 FPS, physical device or GPU memory
benchmark is established, and additional texture sampling needs profiling.
Optimize the triplanar path or bake stable UVs where appropriate, retain
material fidelity, and repeat real hardware frame-time and memory tests with
a representative cave route. Fix P1 HUD overlap and reduced-motion/a11y
issues as separate, tested changes. No merge or Cloudflare deployment; main
and production visuals are not claimed updated by this candidate.

Full tier evidence: [wall before](graphics-evidence/2026-12-21-ozark-karst/before-desktop-full-wall.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-desktop-full-wall.jpg);
[ceiling before](graphics-evidence/2026-12-21-ozark-karst/before-desktop-full-ceiling.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-desktop-full-ceiling.jpg);
[surface before](graphics-evidence/2026-12-21-ozark-karst/before-desktop-full-surface.jpg)
→ [after](graphics-evidence/2026-12-21-ozark-karst/after-desktop-full-surface.jpg).
[Raw full tier data](graphics-evidence/2026-12-21-ozark-karst/full-report.json).

Reproduce fixture from repository root after `npm run build:casino`:
`BASELINE_ASSET_DIR=/path/to/exact/original/built/casino-floor PLAYWRIGHT_MODULE=playwright CHROMIUM_EXECUTABLE_PATH=/path/to/chromium EVIDENCE_DIR=/tmp/ozark-evidence node deploy/test-ozark-karst.mjs`.
The fixture may be run one profile at a time with PROFILE=desktop-low,
phone-low or desktop-full (comma-separated values supported); archive each
report before another invocation overwrites report.json. Full checks concluded
successfully, but the visual candidate's unresolved full-tier timing signal
and physical-device/accessibility gaps preclude deployment.

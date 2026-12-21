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

| She Devil | Live lobby entry and source modules (mission/story, six vehicle types). | U/U/U/U/U/U/U/U/U | P1 inspect mesh/animation fidelity, scene handoffs and voice/UI separation. |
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

# Vehicle operations — original arcade expansion

This isolated feature adds a selectable 21-vehicle fleet, original procedural geometry, an AI companion craft, cockpit/station and chase cameras, a five-gate course, and nine fictional underground operations-center sectors. Campaign completion, inventory and character/dialogue files remain unchanged. No imported military model pack, real-world facility layout, external audio, or operational training mechanics are included.

## Fleet

| Class | Original vehicles | Playable functions |
| --- | --- | --- |
| Fighter jets | Zephyr Escort, Aster Vanguard, Solstice Dart | Cockpit, chase, elevation, steering, power, signal beacon |
| Helicopters | Wren Lift, Orchid Lift | Cockpit, chase, animated rotors, elevation |
| Airlift and unmanned | Cloudline Airlift, Kite Surveyor | Cockpit or remote station, formation course |
| Personal aerial craft (10) | Petal Wing, Spark Flight Bike, Veil Cloud Glider, Humming Fan Board, Arc Halo Pod, Mistral Twin Lift, Lark Sky Trike, Comet Jet Sled, Lumen Ring Flyer, Drift Canopy Flyer | Open flight deck or cockpit, chase, distinct handling and silhouettes |
| Hovercraft | Tideglide | Bridge, chase, coastal route, rescue beacon |
| Tactical karts | Dustline, Shieldrunner | Driver station, chase, cave exploration and abstract rapid-pulse visual effects |
| Submarine | Deepwatch Explorer | Control room, underwater course, depth, survey pulse, rescue beacon, lights, power and system reserve |

Both protagonist and companion roles are selectable. In companion mode the fictional Don accompanies the player in a second vehicle; in protagonist mode a fictional coalition partner accompanies the player. The original release did not include physical cockpit characters or new spoken dialogue; see the metric crew/radio upgrade below. Steering, forward pace, elevation/depth and checkpoint scoring are game abstractions, not physical aircraft or submarine systems. Auxiliary effects consume reserve and have a cooldown.

## Underground centers

From the campaign home choose Vehicle operations, or use **Cave operations center** in the briefing for any episode. The episode number and kart selection are carried into the hangar. Each center features illuminated elevated decks, banks of fictional consoles, broad cavern areas, rock arches and pillars, and shared driving-route geometry with sector-specific identity and colors.

1. Ember Vault
2. Cedar Hollow
3. Silver Atrium
4. Echo Nexus
5. Amber Grotto
6. Jade Hall
7. Meridian Cavern
8. Lantern Citadel
9. Garden Core

All nine ground arenas now have a visible original rock arch and a green minimap marker near the starting area. Approach the cave indicated by the HUD, then press E, use the touch Interact button, select Enter cave, or use the existing controller interaction mapping. The surface simulation pauses in place while an embedded cave kart operation opens with the current episode and role. Return to the surface mission using the top bar or the embedded return link; the original ground run resumes. The centers currently share modular architecture, not seamless underground terrain meshes. Interior pedestrian interaction, individual narrative objectives, and persistent cave inventory are future integration work.

## Controls and performance

WASD or arrow keys steer and change elevation/depth; +/− changes power; C switches cameras; Space triggers the primary auxiliary; Escape pauses. Touch controls provide the same basic motions and visible command buttons. A standard gamepad's left stick, bumpers and primary button are integrated for steering, power and auxiliary. Position and movement pause when the game is paused or loses focus.

Geometry is procedurally constructed using the existing Blueback Three.js module and physically based standard materials, low-segment primitives, locally generated terrain and shared scene resources. The original renderer had no downloaded textures or new binary assets; the later radio/asset-loader upgrade is documented below. The renderer caps device pixel ratio, disposes geometry/materials on exit and releases its WebGL context. Explicit vehicle LOD variants, performance profiling on target mobile hardware, and full controller-menu navigation are not yet included.

## Verification

- `node --test the-don-tests/*.test.mjs`: 23 passing test groups, including 42 vehicle/role runs, all nine cave sectors, pause, bounded simulation state and auxiliary cooldown/reserve.
- `the-don-tests/mobility_browser.py`: Chromium software WebGL, all 21 desktop selections and five touch-emulated mobile selections successfully exercised station and chase views, movement, auxiliary, pause and resource release with no page errors.
- `the-don-tests/mobility_links_browser.py`: checks every briefing link and opens episode 9 with the chosen campaign role and kart.
- `the-don-tests/cave_entrance_browser.py`: browser regression for entering an actual arena portal, kart gameplay, frozen ground state and returning to the same surface run in both roles.
- Physical devices, physical gamepads, production deployment and high-fidelity FPS benchmarking were not tested.

## Fleet geometry and quality checkpoint — December 23, 2026 (Kansas City)

All 21 playable vehicles now have two explicit operation-only mesh tiers; the original standard display mesh remains the default for headquarters callers. Detailed mode smooths curved PBR shells, adds fictional canopy/instrument surfaces, hull trim, running lights, rotorcraft panels, kart hubs, and individual silhouettes for the Aster and Kite. Reduced mode keeps the recognizable body and animated rotor silhouette with fewer segments and ornaments. These are original stylized visual assets, not accurate replicas or detailed real-world systems.

- Hangar **Render detail**: Auto uses a reduced tier and pixel-ratio cap of 1 on narrow/touch devices; desktop Auto switches vehicle detail with a 36/44 game-unit distance hysteresis. Detailed and Reduced explicitly override distance. Both player and partner use the same rules; their rotors use the same simulation clock on both tiers. Existing movement, camera, controls, nine cave sectors, and course completion are unchanged.
- `TheDonMobility.graphics()` returns actual latest renderer triangle/draw-call counts, pixel ratio, active vehicle LODs and visible flags during a run, and null after returning to the hangar. This is renderer-counter instrumentation, not an FPS or physical-device benchmark.
- Geometry check: 21/21 models, detailed 696–2,616 triangles / 7–17 meshes; reduced 100–336 triangles / 4–10 meshes. Both tiers have finite geometry and PBR standard materials. No imported model or texture downloads. Both tiers are disposed with the vehicle scene; only one tier is visible per vehicle.
- Isolated Node 24: **33/33** groups passed, including the original 30 groups and new all-fleet geometry, LOD hysteresis, and graphics-quality checks. Chromium 158 software WebGL: **24/24** detail-mode trials (six desktop craft and two touch-emulated mobile craft, three quality modes each; both roles). Render counters, model reductions, manual override, auto resolution, camera, pause and resource release passed with zero uncaught page errors.
- Example actual chase-view scene counters, detailed → reduced: desktop Zephyr 9,386 → 4,978 triangles; desktop Wren 7,106 → 4,722; mobile Deepwatch 13,660 → 9,316 with pixel ratio 1.4 → 1. Cave kart scene remains draw-call heavy (268 → 254 draws); static scenery batching is the next optimization candidate. Scene counts vary with camera/frustum. No physical-device FPS claim.
- Reuse review: main's existing `aero-vehicles.js` groups same-material parts and animates vehicle assemblies; the existing `boat-core.js` and `truth-ave-carphysics.js` are real-route/road-specific and intentionally not imported. The existing Axiom Hyper Engine has adaptive quality concepts; the new setting applies lightweight device/camera-based quality using the shipped Three.js runtime without importing another renderer or modifying unrelated games.
- Branch integration: tested against arsenal head `edda55ea067297c9597bfa10a3ff0f0b55603cb1`. The production branch advanced independently to `0f307cbb89c2c7426d94e946802a2f3e2a2d0482` with a character rig. This milestone changes only mobility assets/UI/tests and does not overwrite or merge that rig. A coordinated integration test against both workers' revisions remains a release-gate requirement.

## Cave draw-call checkpoint — December 23, 2026 (Kansas City)

A follow-up addresses the biggest measured render bottleneck. The nine existing fictional cave sectors each retain all 230 original scenery placements, colors, geometry dimensions and rotations. The renderer now instances them into 20 batches (five adjacent-section pairs, four geometry/material batches per pair) using three shared geometries and three PBR materials. Pair-sized bounds preserve coarse frustum culling, and the instance buffers are disposed with the scene. No gameplay, environment layout, cave routing, dialogue, or real-world data changed.

- Fixed Garden Core chase camera, software WebGL, reduced quality, identical 960×540 canvas/state: **254 → 44 actual draw calls**, an **82.7% reduction**; 9,764 rendered triangles in both revisions. Pixel comparison across the two rendered images gave mean absolute RGB difference 0.00076/255; no material visual change observed by that quantitative check.
- Isolated Node 24 final suite: **34/34 groups**, including all nine distinct cave palettes, all 230 instance transforms, finite bounds, shared asset count, and original campaign/role regressions.
- Final `cave_scenery_browser.py`: **9/9** sectors in actual Chromium 158 software WebGL, five desktop (ally) and four touch-emulated mobile (Don). All opened, changed camera, paused and released their scene, zero uncaught page errors; reduced chase-view draw counts 44 desktop / 46 mobile. Optional `THE_DON_BASELINE_MOBILITY_URL` compares a local checkout of the prior feature revision at the exact same render state, including pixel difference via Pillow.
- Previous LOD revision's full `mobility_browser.py` regression completed **26/26** (21 desktop and five touch-mobile craft): actual movement, camera, auxiliary, pause, hangar disposal, no uncaught page errors. The post-batching browser test specifically re-verifies all cave sectors; the complete 26-case suite was not rerun after batching.
- Prior commit: `2df2d95e921e5f548528771d8b6cf494ccc8ab13`. These counts are measured rendering counters, not a guarantee of FPS or physical hardware performance. The release gate still needs integration with the current realism branch, full campaign playthrough, physical phone/gamepad and frame timing tests.

## Standard-controller usability checkpoint — December 23, 2026 (Kansas City)

The existing 21-craft hangar and all nine sector selections now support standard-mapped gamepad navigation without a mouse: D-pad up/down moves focus, left/right changes a focused select field (or moves focus between other controls), A / cross activates a focused button. During the operation the stick and bumpers retain steering/elevation/power; A / cross activates the auxiliary, Y / triangle changes the camera, X / square toggles lights, Menu / Options pauses/resumes, and B / circle activates the submarine rescue signal or returns to the hangar while paused. Completion also supports controller return. Keyboard and touch controls remain available.

The original isolated controller module adds a neutral handshake, finite-axis deadzone, edge-only discrete commands, and disconnect/device-swap detection. Disconnecting during a run pauses the simulation instead of leaving the course advancing uncontrolled; reconnecting or returning from focus loss requires released controls before accepting commands. Starting from the hangar also requires a fresh neutral state, so a held launch button cannot spend a charge. One existing frame-loop path handles both menus and gameplay, with no additional WebGL context, model or audio assets.

Verification:
- Isolated Node 24: **37/37** test groups passed, including three new controller groups and unchanged tests covering all 21 craft in both roles, nine caves, original campaign and asset LOD.
- Chromium 158 software WebGL: **2/2** actual browser tests with virtual standard controller (desktop Don and touch-emulated mobile ally). Verified hangar navigation, sector/quality/role selection, launch hold guard, simulated movement/power, non-repeating camera, lights, submarine rescue, pause freeze, disconnect/reconnect handshake and hangar scene disposal. No uncaught page errors.
- This is a virtual Gamepad API test, not a physical Xbox/PlayStation controller, mobile hardware or FPS benchmark. Non-standard controllers are intentionally not interpreted without a mapping. No geometry or movement rules changed.
- Production and main were inspected separately; the latest realism branch has its own full-body camera work and is not merged or edited here. Release-gate integration and physical device testing remain open.
- Final existing keyboard/touch regression: **26/26** trials, all 21 desktop craft and five emulated-mobile craft; movement, camera, auxiliary, pause and hangar disposal passed with no uncaught page errors.
- Final cave regression: **9/9** sectors, desktop ally / mobile Don; reduced chase view retained actual 44 desktop / 46 mobile draw calls. No new geometry or material costs, no physical hardware frame-time claim.

## Metric crew, radio and after-action upgrade

- `DonCharacterFactory.js`: original sculpted procedural face, jacket/flight-gear styling, independent shoulder/elbow/wrist and hip/knee/ankle pivots. Both character roles are normalized **standing** to 1.82 m, then posed without shrinking; reduced mode uses this lightweight factory, detailed mode preserves the existing more elaborate sculpted rig. Vehicle-mounted wrists/head/arms follow simulated steering and pitch. Reduced-mode seated leg and static launch crew meshes are batched, retaining the animated upper body. Uncrewed Kite remains uncrewed.
- `PlayerScaleManager.js`: compensates scaled imported seat anchors; target metric visual envelopes: cave rover 4.6 m length × 2 m width × 1.75 m height (hull); crewed fighter 11 m long and 1.1 m canopy width; submersible 6.5 m long, 2.2 m cylindrical-equivalent hull diameter (overall width/height larger due to fins and tower). Transparent canopy/dome makes crew visible; exact character height is a standing measurement, not seated bounding-box height. Human-size standing reference figures, 2.2 m doors, 1 m safety barriers and 24 m launch frame in cave areas. Rendering dimensions are independent of existing arcade physics/gate clearance; the cavern courses have not been narrowed or rebuilt.
- `HumanScaleCameraRig.js`: actual local -Z forward vehicle convention, 0.1 m near plane, preset cockpit floor/seat eye levels, 60–65 degree base lenses (up to six additional degrees with speed), smoothly damped 6.8/9.5/13.5 m ground/sub/air chase offsets; explicit snap on mode change and no scaled-matrix offsets. The metric values are visual design targets, not certified real-world vehicle engineering dimensions.
- `FullScaleAssetLoader.js`: optional lazy GLTF/GLB visual pipeline uses the same pinned Three.js 0.170.0 module. Build copies Draco and Basis/KTX2 decoder workers/WASM from the pinned npm dependency to same-origin `the-don/asset-loaders/`; no placeholder CDN endpoints. `createFullScaleAssetLoader(renderer)` → `loadMetricAsset(url,{axis:'y',targetMeters:1.82,groundToZero:true})` returns scene, animations and metric dimensions. Dispose loader workers on scene exit; caller owns loaded model GPU resources. Mobility-only CSP permits self-hosted WASM, blob decoder workers and local embedded texture blob reads without broadening external network access. No external avatar or licensed asset was imported. Invalid spans fail explicitly. Use approved same-origin GLBs only unless explicitly configured otherwise.
- `DonHudExtensions.js` and `DonHudControls.js`: role-specific satirical scripted callouts, domain/launch/cave/high-pace/low-reserve/completion triggers, warning priority/rearm, pause-safe queue, opt-in/out persistent browser generic English speech, generated recorded radio squelch, and text fallback. Real simulation telemetry, no scraping body text; no cloned or imitated voice. Voice and squelch settings independent, both initially on. The result panel uses actual elapsed time, craft-adjusted par, reserve, rescue usage and cleared checkpoints; missed checkpoints cannot earn a flawless headline. Personal bests are local and separated by role, craft and sector, with all gates required. Save an 800×480 PNG, copy your score or open X's prefilled composer (no automated posting). D-pad/left stick and A/Cross navigate the three share actions, B/Circle returns to hangar; the existing controller poller is reused.
- User-provided launch positioning: direct Blueback URL and optional clips for social, creator-owned distribution via itch.io/Newgrounds subject to their current policies, and technical Three.js/WebGL community showcases. No publishing or social posting is performed by this feature.

### Verification for this revision

19/19 isolated Node groups passed (metric normalization, all 21 model tiers, input, voice queue, grade/PB, actual rescue and camera). Actual Chromium software WebGL: one desktop operation completed 5/5 gates, S+ record, steering/camera, virtual controller share/copy/export, 800×480 valid PNG and two touch-emulated mobile craft checks; two existing controller tests, 24 detail-mode trials, and all nine cave scenes (63–84 reduced-mode actual draw calls, cave instance count unchanged). GLTF parser normalized same-origin binary GLB and Draco-compressed test models, loaded an embedded uncompressed KTX2 texture and fetched same-origin Draco/Basis WASM. Actual Basis-compressed KTX2 transcoding and physical controller/device audio were not exercised locally. Browser speech, clipboard and X were stubbed only to test application wiring; actual speech sound varies by browser. Existing full game/production release tests must pass before deploying.

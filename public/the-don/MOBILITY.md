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

Both protagonist and companion roles are selectable. In companion mode the fictional Don accompanies the player in a second vehicle; in protagonist mode a fictional coalition partner accompanies the player. No physical cockpit character model or new spoken dialogue is included. Steering, forward pace, elevation/depth and checkpoint scoring are game abstractions, not physical aircraft or submarine systems. Auxiliary effects consume reserve and have a cooldown.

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

Geometry is procedurally constructed using the existing Blueback Three.js module and physically based standard materials, low-segment primitives, locally generated terrain and shared scene resources. There are no downloaded textures or new binary assets. The renderer caps device pixel ratio, disposes geometry/materials on exit and releases its WebGL context. Explicit vehicle LOD variants, performance profiling on target mobile hardware, and full controller-menu navigation are not yet included.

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


## Relief fleet expansion — December 23, 2026 (Kansas City)
The fleet grows from **21 to 29 selectable craft**: Cairn 6 armored transport, Bastion relief carrier, Apricot mobile clinic, Stoneback engineering rover, Mosaic remote survey crawler, Silt rescue skiff, Puffer remote survey catamaran and Albatross relief ship. All run the existing fictional five-gate arcade course in either role (five new open-ground vehicles and three surface vehicles), with distinct pace, handling, station labels, auxiliary signals and separate two-tier original PBR geometry. The existing cave karts remain cave-only and all nine cave sectors are unchanged. The new ground corridor is generic, not a real map. Wheels and inspection heads animate from the mobility simulation clock; station/chase, controller, keyboard/touch and local best course records reuse existing systems. No functional real-world medical, engineering, weapon, navigation or surveillance mechanism is implied.

- Eight new model budgets: detailed **820–1,308 triangles / 7–30 meshes**; reduced **124–240 triangles / 5–14 meshes**. All use MeshStandardMaterial and finite geometry; each reduced tier has under 30% of its detailed triangle count. Shared geometry and input remain local; no binary or texture imports. These are deliberately stylized prototype vehicles and scenery, not photorealistic replicas.
- Branch source fixture: **39/39 Node groups**, including 58 complete craft/role course runs, all 144 new craft/episode/role initializations, animated LOD consistency and catalog checks. Syntax checks passed.
- Chromium 158 software WebGL: **38/38** mobility trials (29 desktop, nine touch-emulated mobile) exercised movement, camera, auxiliary, pause and disposal; **16/16** additional model-quality trials (eight craft × two tiers, four desktop Don / four touch-mobile ally) verified actual render counters and catalog-to-hangar role/vehicle navigation. Zero uncaught page errors in those trials. Example high→low actual scene counts: desktop Cairn 4,742→2,870 triangles / 93→61 draws; mobile Mosaic 4,658→2,678 triangles / 71→45 draws with resolution cap 1.4→1. Screenshots inspected on desktop and mobile; scenery is basic.
- Inspected main at `d2f26d6690c3583aa2db5d3482baf18eecb2358d` and production at `309337ec31e01f9160c6fc7691aafdbef674a3cc` at start. Main contains the earlier mobility implementation and Blueback aviation, marine, vehicle/physics and graphics references; the production branch advanced with separate character work. This feature builds on arsenal `e9cb75980f70f78eef1a9148da4d9e02e1a8ebdd`; no realism files or shared campaign files were edited. Coordinated integration and the release gate remain required.
- Next: meaningful support checkpoint interactions and differentiated cockpit/terrain art; physical devices, controller hardware, actual frame timing, full campaign playthrough, integrated build and deployment are not verified by this milestone.

## Relief checkpoint interaction — December 23, 2026 (Kansas City)
The eight relief craft have a separate optional support score alongside normal course clearance. Each route uses five fictional checkpoints; approach a ring, align within its game radius, activate the existing auxiliary when the HUD prompts, then clear the ring. An accepted checkpoint changes its ring color and reports a discrete accessible status. Each craft uses a thematic action label (escort check-in, supply delivery, aid rendezvous, inspection, survey or rescue check-in). Missing a gate loses its support credit; repeat signals never double count. Support actions share the existing ten-unit reserve cost and two-second game cooldown, and a held keyboard action only activates once until released. This is a game mechanic detached from actual medical, military, marine or engineering operations.

The result screen displays support completions and a local per-craft best. The existing Garden profile is normalized safely and retains its prior achievements; support records are bounded by cleared gates and never uploaded. No campaign progression or character files change. The new support chase view places the craft clear of the bottom console; current checkpoint feedback uses existing rings, not new geometry/contexts. The render counters from the earlier fleet revision remain specific to that revision.

Verification: **42/42 Node groups** on the isolated source fixture, with all 144 relief craft/role/episode combinations independently clearing five support checkpoints; tests cover misses, pause, cooldown, held inputs, duplicate signals and bounded local storage. The preceding fleet checkpoint also completed the full four-case arsenal inventory browser regression (desktop/mobile × both roles) and two-case virtual standard controller browser regression. Physical hardware, FPS benchmarks, all-nine campaign playthrough, coordinated realism integration and production deployment remain unexecuted.

Final support browser verification (Chromium 158 software WebGL): **3/3** actual checkpoint trials (keyboard/Cairn/Don, touch/Silt/ally, virtual standard controller/Mosaic/Don), each activated and cleared the first support ring, verified pause and disposed its scene. The keyboard trial continued to the actual result screen and verified a persisted local 1/5 best. Actual desktop/mobile screenshots confirmed the final chase framing keeps the vehicle above the bottom console. The same final code passed **2/2** pre-existing standard virtual controller tests, including submarine rescue, disconnect/reconnect and hangar navigation. No uncaught page errors in those five trials. Full fleet browser/quality runs apply to the preceding commit; this run does not claim real device FPS or release readiness.

## Open-route scenery batching — December 24, 2026 (Kansas City)
The open sky, personal-flight, surface, ground and submarine routes retain the exact prior hill, cloud, ripple, reef and marker placements. Repeated PBR scenery is now instanced in bounded adjacent chunks, sharing geometry and materials. No new models, textures, physics, campaign, character, controls or map changes. Existing ground lane/edge batching and the nine cave sectors remain untouched. `TheDonMobility.graphics().openScenery` reports instance and batch counts outside caves.

- 46 instances → 5 batches for sky/personal; 56 → 6 for surface; 30 → 3 for ground; 54 → 8 for submarine. Node 24 isolated source fixture: **43/43** test groups passed, including the exact original transforms, finite bounds, shared materials/geometries, all 29 craft in both roles, 144 relief routes, nine caves, inventory and core campaign/character continuity.
- Chromium 158 software WebGL: **10/10 fixed-state comparisons**, five representative craft × two positions, two desktop Don and three touch-emulated mobile ally craft. Actual non-flat canvas pixels matched the prior revision exactly in every comparison (mean RGB difference 0.0/255). All scenes disposed after rendering, zero uncaught page errors.
- Start-position actual reduced-quality draw calls, before → after: Zephyr 66→31; Spark 38→22; Silt 43→19; Cairn 61→39; Deepwatch 63→29. Mid-route draw calls also fell in every case (20–40% fewer). Trade-off: coarser culling submits extra triangles in some views (e.g. mid-route Deepwatch 5,368→8,224), so this is a draw-call optimization, **not** a measured FPS or total GPU-time improvement. No physical hardware benchmark.
- Inspected main at `36f1e435c0e52d5249a293bd3ee7396213374052`, production at `32c944d5cb601770b527f2f2e35ad4fd88eb2e9e`, and tested against arsenal `c7057c7a05f71df9803cf16266ba4b6811515170`. The production branch has independent realism changes; no merge or deployment was attempted. Full integrated campaign browser playthrough and physical mobile/controller performance verification remain release-gate work.

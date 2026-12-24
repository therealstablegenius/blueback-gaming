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

# Aerospace simulated reality — rollout plan

Howard's hyper-aerospace kernel (Dec 25, 2026) lives in `axiom0-casino/floor/`:

| File | What it is |
|---|---|
| `aerospace-core.js` | HyperAerospaceCore: RK4 6-DOF solver, WGS-84 → ENU geodesy, 1976 standard atmosphere, Mach drag, GNC autopilot, Q32.32 deterministic hash |
| `aerospace-subsystems.js` | Reaction wheels, propellant slosh, IMU and star-tracker sensors |
| `aerospace-rig.js` | Binds a .glb (NASA 3D Resources) or procedural mesh to the core, with thruster plumes (uses the repo's `gltf.js`) |
| `aerospace-starship.js` | Procedural 50 m steel orbital vehicle with flaps and engine bells (original shape, no real markings) |
| `aerospace-hud.js` | Glass-cockpit telemetry readout: attitude ladder, speed and Mach, altitude and vertical speed, heading, the state hash, flight dynamics and subsystems (compact on phones). Show it in every flying game. |
| `aerospace-bridge.js`, `aerospace-worker.js`, `aerospace-bridge-slots.js` | 240 Hz physics worker; lock-free shared memory when the page is cross-origin isolated, posted snapshots otherwise |

Tests: `test-aerospace.mjs` (in `npm test`).

## Rules for every update

1. One game per run, in the order below. Mark it done here with the date and what changed.
2. Fit the kernel where it makes the game more real: flight, falling, drag, wind, altitude, speed of sound, attitude. A game that has no flight or speed gets the atmosphere and geodesy layer only (real air density and temperature for its height, positions from real latitude and longitude), or is skipped with a note.
3. Never change a game's story, words, characters or the way it is won. Never remove a feature. Keep phone play (sideways too) working.
4. Never add Cross-Origin-Opener-Policy or Cross-Origin-Embedder-Policy headers: they break the site's video embeds. Use the posted-snapshot path.
5. Never claim NASA certification, endorsement or flight-readiness in the games or the site. "Built on public aerospace models" is fine. NASA 3D Resources models are used only when downloaded from NASA's own repository and credited.
6. Before pushing: `npm test`, `npm run build:casino`, `npm run test:release`, `npm run test:saas`, and in `axiom0-casino/`: `npm test && node src/demo.js`. Open the changed game in a headless browser and look at it. If anything fails, do not push; write what failed here.
7. Commit as Howard Rice <therealstablegenius@users.noreply.github.com> and push to `main` (it deploys to bluebackgaming.com).

## Order

- [x] Sky Run (`paramotor.js`): paramotor flight on the core: real air density with altitude, drag, wind, autopilot waypoints for the routes — **done 2026-12-25**: the airborne track steps a HyperAerospaceCore (RK4), the 1976 atmosphere sets true airspeed, sink and motor push for the height above sea level (trick rules stay in indicated airspeed), N engages a GNC route autopilot to the next food stop (desktop key; no new touch button, to keep the phone grid as is), and the telemetry readout sits under the game's own panels.
- [x] Blueback Estates (`estates.js`): the STRATUS SJ50 jet and helicopters on the core; airstrip takeoff and landing — **done 2026-12-25**: every hangar aircraft (SJ50, Skylark, Mule, Red Tail, Longbow) now moves on a HyperAerospaceCore from the strip roll to the rollout (RK4 with the kernel's gravity and Coriolis; the 1976 atmosphere sets density and speed of sound, so air keeps thinning above 11 km; drag rises past Mach 0.75), opt-in in `jet-core.js` so The Hangar (gate70) is unchanged; autoland still lands all five on the 1,200 m strip; the telemetry readout sits under the game's panels. Estates has no helicopters (the Air Patrol is a turboprop shared with other games), so none were changed.
- [x] Kansas City in 3D (`kc-3d.js`): fly and paraglider modes on the core, with the telemetry readout (altitude, speed, Mach) — **done 2026-12-25**: the Apex 300 (Fly mode) and the paraglider now move on a HyperAerospaceCore through a small `kc-flight.js` track (every move is the kernel's RK4 step; walls, roofs, landing and the map edge work as before); the 1976 atmosphere sets the air at your height above sea level, so the Apex's fans push and lift a little less higher up (top speed still 300 mph) and the paraglider flies at true airspeed for its height; the telemetry readout shows in both, drawn over the 3D view and under every panel and button. `DuctedCraft` is unchanged unless given a track.
- [x] Truth Ave (`truth-ave.js`): helicopter and anything airborne on the core — **done 2026-12-26**: every round the player fires now flies on a HyperAerospaceCore through a small `truth-ave-ballistics.js` (each step is the kernel's RK4 with its altitude gravity and Coriolis; the 1976 atmosphere gives the air at the city's real height above sea level, so drag follows air density and climbs through the transonic rise); drag is matched to the armory's old tuning at the muzzle, so the guns handle as before, and the plasma launcher keeps its arc. Opt-in in `truth-ave-armory.js`, so Killa City (which shares the armory) is unchanged. Truth Ave has no helicopter or aircraft (the runner's jumps and grapple stay on the game's own movement core, which sets how runs are won), so nothing else changed; no telemetry readout, since nothing in it flies a craft. Same day: after the kernel was restored to v5.1 (the morning's v5.2/v5.3 commits had emptied it, so Sky Run, Estates and KC 3D could not load and the build check refused every deploy from 15:22 UTC), the v5.2/v5.3 terms (Cl_beta, Cl_p, Cm_q, Cn_r, all default 0, so flights are unchanged) were put back on top.
- [ ] Cave World (`cave-world.js`): flying mode on the core (drag and attitude)
- [ ] Show-Me Bullet (`bullet-train.js`): 600 mph aero drag and speed of sound from the standard atmosphere
- [ ] I-70 (`i70.js`): the Highway Patrol helicopter
- [ ] A launch showcase: the procedural orbital vehicle on the estate's private airstrip (a new scene in Estates, not a new game)
- [ ] Every other game: atmosphere and geodesy layer, or skip with a reason

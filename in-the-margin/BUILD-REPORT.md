# IN THE MARGIN — BUILD-REPORT (Build 1)

**Date:** 2026-12-23 · **Label:** Blueback Gaming (Howard Rice Media) · **Status:** LOCAL BUILD ONLY.
Not deployed (not bluebackgaming.com, not itch.io), not pushed to GitHub. Howard approves both later.
**How to open:** serve or open `game/index.html` (a static server is cleanest:
`python3 -m http.server --directory game`, then browse to it). No build step.

---

## ⚠ Read first — run status of Howard's supplied code

Howard has **not yet given the go-ahead to run/execute his supplied code**. Every
supplied system below was integrated **as source text only** and statically
syntax-checked. None of the `range-*.js` modules has been executed, rendered, or
playtested. The game's own original code (library hub, finale, save/timetrial
logic) is unit-tested. A live playtest requires Howard's run approval.

## ⚠ The unified build (MandingoRangeComplete.html)

The task brief says Howard supplied a unified `MandingoRangeComplete.html` that
supersedes the modular assembly. **That file is not present in this workspace** —
searched `~/workspace` (filename patterns + content search for its HUD ids
`#minimap`, `#ui-timer`, `#ui-records`): no copy exists, and the arrived
head/HUD scaffolding is therefore not available as source text. Nothing was
fabricated in its name. Consequences, all reversible the moment the real file lands:

- The game remains the **modular assembly** of Howard's verbatim vendor modules
  (below) — which the brief confirms contain every system in full.
- The unified build's refactors (audio buses renamed windBus/fallBus/ropeBus with
  a simpler update signature; traversal/paraglider taking `mods` directly) could
  **not** be adopted, because their source never arrived. The modular wiring
  achieves the same data flow via the adapter object + `opts.mods` (documented in
  02-architecture.md). When the unified file arrives, it becomes canonical and
  this assembly should be reconciled against it.
- The two features that exist **only** in the unified spec — **Live Topographical
  Radar Minimap** and the **3-Peak Traverse Time-Trial & Leaderboard** — were
  **implemented from Howard's written spec** as original game code
  (`js/minimap.js`, `js/timetrial.js`), and the **merged HUD layout**
  (ALTITUDE/VARIO, SLOPE/GRIP, WIND/SOLAR TIME) was adopted. These are labeled
  implemented-from-spec wherever they appear, never supplied-verbatim.

## What was built

**The game:** Library hub (mission board, nine mountains, lock states, leaderboard
box) → the Mandingo Range Expedition (Mountains 1–3, one continuous climb) → the
9th Mountain gate (Howard the Afro Guru turns you back) → the Finale Ledger page
(write your name + plea in the margin; soul saved). Mountains 4–8 are honestly
labeled "EXPEDITION NOT YET CHARTED" placeholders — not playable, never claimed to be.

### Supplied by Howard — provenance & integration status

All twelve systems were supplied by Howard as source, saved verbatim in `vendor/`,
and integrated into `game/js/` as `range-*.js`. **Status for every row:
INTEGRATED, NOT RUN-TESTED (pending Howard's run approval).**

| # | System | Verbatim source | Integrated as | Notes |
|---|--------|-----------------|---------------|-------|
| 1 | Range sim kit — `MandingoTerrainField` (deterministic ridged-multifractal terrain, 3 massifs), slope/altitude shader (laterite/basalt/mist), sector physics (wind shear, scree slide >34°, hypoxia stamina, bracing), telemetry design | `vendor/MandingoRangeSim.html` | `range-sim.js` | Truncated `https://unpkg.com` importmap replaced: module imports `three`, resolved by the game's importmap to the locally vendored Three.js r170 — the same build Howard's other Blueback games use. Nimba friction set to **μ = 0.22** per Howard's spec (kit source listed 0.28 in the sector function; his brief governs). Solver extended with HR/O₂/temp physiology + an `opts` gate (below). |
| 2 | Ecosystem — basalt columns, laterite boulders, baobabs, gallery forest, wind-sway tussock grass, Fouta waterfalls + gorge river, summit moss/lichen, hoodoos, orographic clouds; colliders + depenetration | `vendor/MandingoEcosystemAndFeatures.js` | `range-ecosystem.js` | Wired `new MandingoEcosystem(scene, field)` after terrain; `ecosystem.update(elapsed, activeWind, player.pos)` per frame after physics. **Reconstruction flagged:** the waterfall and cloud shader blocks arrived with formatting damage (one-line strings) per the handoff; the integrated shaders reproduce the pasted GLSL logic faithfully (same uniforms, flow/foam math, radial-wisp alpha) in clean multi-line form. |
| 3 | Vertical traversal — grapple (75 m raycast vs colliders + terrain raymarch, catenary rope, reel-in w/ stamina, momentum release), piton wall-climb (F, W/S, A/D shimmy, drop at 0 stamina), ledge mantle onto caprock | `vendor/MandingoVerticalTraversal.js` | `range-traversal.js` | Instantiated after the ecosystem; `traversal.update(...)` runs before `ecosystem.update`; solver gravity gated on `(!traversal.isClimbing && traversal.grappleState === 'IDLE')` per Howard's instruction (extended to also gate while rappelling). **Reconstruction flagged:** the wall-climb block of the paste arrived flattened; it was reconstructed faithfully in the saved vendor file and carried over unchanged. One wiring addition: the piton-strike audio call inside `togglePitonClimb` (audio engine injected). The module's own key/mouse bindings require pointer lock; the game drives the same actions from its drag-look/touch input so they work without pointer lock. |
| 4 | Audio foley engine — pink-noise buses (Harmattan wind by speed+altitude, spatial waterfall roar from the ecosystem's 3 fall coords, rope friction), piton strike (impact + 2840 Hz ring), beacon chime, surface-dependent footsteps | `vendor/MandingoAudioEngine.js` | `range-audio.js` | `init()` on expedition entry (user-gesture chain from the mission-board click). Rope bus fed via an adapter object exposing `grappleState` (traversal) + `isRappelling` (rappel), per Howard's wiring notes. Runs alongside the game's house ambience engine (whispers/drone/stamps); the mute button gates both. |
| 5 | Rappel controller — G stake anchor, S feed (120 m max), W jumar (stamina), Shift friction brake, Space kick-off, wind pendulum, radial tether, auto-detach | `vendor/MandingoRappelController.js` | `range-rappel.js` | `bindPlayer(player, traversal)`; `rappel.update(dt, keys, activeWind)` after the solver; gravity gate includes `rappel.isRappelling` (suspended states), per the wiring note. G driven from the game's key handler (module's own binding is pointer-lock-gated). |
| 6 | Summit beacons — volumetric light pillars (Fouta/Nimba/Loma), capture radius, compass HUD (heading, max-alt record, per-peak distance/SYNCED pips), capture chime | `vendor/MandingoSummitBeacons.js` | `range-beacons.js` | **Beacon capture is the summit-completion event:** the game polls capture flags; a new capture stamps the peak into the Ledger progress store and the Library mission board. The peaks-list pattern extends to all nine as they're built; Build 1 keeps the three real peaks. |
| 7 | Paraglider — V deploy, airspeed/sink polar, bank steering, orographic ridge lift (decays with AGL), 5 thermal columns, returns vario | `vendor/MandingoParaglider.js` | `range-paraglider.js` | While deployed, ground/climb/rappel physics stand down (Howard's note); the returned vario is surfaced on the HUD (merged ALTITUDE/VARIO readout). Touchdown auto-stows. V driven from the game's key handler. |
| 8 | Wildlife — 24 Crowned Eagles (thermal soaring, shader wing-flap), 36 Klipspringers (bound uphill when player < 38 m) | `vendor/MandingoWildlifeSystem.js` | `range-wildlife.js` | `wildlife.update(dt, elapsed, player.pos)` per frame. |
| 9 | Weather cycle — diurnal sun arc driving terrain `uSunDir`, Rayleigh/Mie-style sky dome (golden hour, night), T time-warp, Harmattan storm build-up, lightning near Loma + synthesized thunder via the audio engine; returns 24 h clock string | `vendor/MandingoWeatherCycle.js` | `range-weather.js` | **Background reconciled per the note:** the weather sky dome owns the background — `scene.background` stays null and the base wiring no longer copies sector fog color into it (terrain-shader fog blending is unaffected). Clock string shown on the HUD (merged WIND/SOLAR TIME readout). |
| 10 | Player skills — 4 disciplines (Crag & Ironcraft, Aero-Thermal Flight, High-Altitude Endurance, Pathfinder & Survey), XP from real play, 4 tiers of passive multipliers, actives Z Flare / X Updraft Pulse / C Adrenaline Surge, Tab matrix modal, hotbar + cooldowns, own localStorage store | `vendor/MandingoPlayerSkills.js` | `range-skills.js` | `bindSystems(...)` after all other systems; `skills.update(...)` every frame; `getModifiers()` wired into the solver: **scree grip bonus → effective friction on Sector 2, wind resistance mult → wind shear, hypoxia drain mult → O₂ stamina penalty** (slide force + damping use the same effective friction). Skills' own update applies grapple-range/piton-cap upgrades to traversal. **Reconstruction flagged:** template literals in `_renderModal` and the hotbar cooldown lines arrived damaged; reconstructed faithfully in the saved vendor file, carried over. KeyC note: in this build C is the Adrenaline key (per the skills spec); bracing is Shift-while-stationary + touch CROUCH. |

| 11 | Jungle serpents (danger layer) — 14 African Rock Pythons (11.5–16.3 m, 42 articulated spine segments, procedural scale/saddle-blotch shader w/ sun glint, forked tongues), proximity AI (turn + lunge inside 24 m; knockback + stamina drain inside 3.2 m); 10 canopy Emerald Tree Boas, heads track player | `vendor/MandingoJungleSerpents.js` | `range-serpents.js` | Instantiated after the ecosystem; `pythonMat.uniforms.uSunDir` synced from the terrain material every frame so the weather cycle's sun drives the serpents too; `update(dt, elapsed, player)` in the physics loop. This is the fight/evade hazard for the low routes — serpents are the ravine threat complementing the peaks' environmental hazards. **Reconstruction flagged:** the paste's tail arrived flattened; the segment-propagation and boa blocks were reconstructed faithfully in the saved vendor file and carried over. The module stores an audio-engine ref but never calls it (wired with null). |
| 12 | Expanded watershed & fauna — 3 tributaries (Fouta Creek, Nimba Torrent, Loma Run) into the main gorge river, whitewater shaders, plunge pools, **swim physics (buoyancy + downstream drag — the SWIM traversal)**; hippo pod (threat-yawn <18 m, shove <4.5 m), leopards (rosette shader, stalk/flee), mandrill troop, bongos, turaco/hornbill flocks, softshell turtles | `vendor/MandingoExpandedWatershedAndFauna.js` | `range-watershed.js` | **Unsent dependency noted:** the module references a "MandingoRiverAndFaunaKit" for the main river that Howard has NOT sent — but it carries its own `getMainRiverX` math identical to the river the ecosystem module already builds, so it is wired against the ecosystem's river. **Referenced-but-not-received:** Howard's intro text mentions crocodiles, silverbacks, and elephants as existing — they are in NO received module and were NOT invented for this build. **Reconstruction flagged:** the bird (turaco) shader arrived damaged; reconstructed faithfully in the saved vendor file. **Swim reconciliation:** the tributary buoyancy sets `player.grounded = true` while in water — the watershed update runs AFTER the solver each frame so its buoyancy/grounded state wins for that frame (the solver's gravity is not double-applied in water), and the game derives a `swimming` flag from the module's own `getTributaryWaterLevel` query, surfaced on the HUD ("SWIMMING · CURRENT → RIVER"). |

### Implemented from Howard's written spec (NOT supplied code)

| Feature | File | Spec points implemented |
|---|---|---|
| Live Topographical Radar Minimap | `js/minimap.js` (game code) | Top-right canvas; pre-rendered elevation-contour base from the terrain field; player heading cone; thermal rings (paraglider thermals); active flare dots (skills flares); beacon dots red→green on capture. |
| 3-Peak Traverse Time-Trial & Leaderboard | `js/timetrial.js` (game code) | Timer starts on expedition launch (`#ui-timer`); split per beacon capture; finish on the third peak; top-5 personal records in localStorage (`#ui-records` in HUD + leaderboard box in the Library). Own store key `inTheMargin.timetrial.v1`, labeled and distinct. |
| Unified merged HUD layout | `index.html` / `expedition.js` | ALTITUDE/VARIO, SLOPE/GRIP, WIND/SOLAR TIME combined readouts, adopted from the unified spec. |

### Game code (original, written for this project)

Library hub + mission board, Guru gate with canvas-drawn Afro Guru, finale Ledger
page (name + plea → soul saved), expedition wiring (scene assembly, keyboard/touch/
drag-look input, HUD, gust warnings), the paranormal layer (apparition silhouettes,
sector-scaled whisper gain, transcription stamps), house WebAudio ambience engine,
and the Ledger progress save.

### Persistence — three distinct, labeled stores

| Key | Owner | Holds |
|---|---|---|
| `inTheMargin.save.v1` | game (`save.js`) | Ledger progress: climbed peaks, margin entry, mute |
| `mandingo_expedition_skills_v1` | Howard's skills module | discipline XP/levels, beaconsSynced |
| `inTheMargin.timetrial.v1` | game (`timetrial.js`) | top-5 traverse records (total + splits) |

## Controls (Build 1)

WASD/arrows move · drag look · Shift run / stationary brace / rappel brake ·
E or LMB grapple · F piton climb · G belay rappel · R release rope · V paraglider ·
T time-warp · Z flare · X updraft pulse · C adrenaline · TAB skills · Space jump /
vault / kick-off · 1/2/3 sector warp · M mute. Touch: joystick + RUN/CROUCH/GRAPPLE/
PITON buttons at phone width (keyboard-only systems are desktop-first in Build 1
and labeled as such in the docs).

## Verification (what was actually run)

- **Syntax:** every JS module in `game/js/` passes `node --check` (ES-module mode) —
  21/21 files, including all twelve integrated supplied modules. (Syntax check only —
  the supplied code was NOT executed, per Howard's pending run approval.)
- **Unit tests (game's own logic only):** `tests/logic.test.mjs` — **ALL PASS**:
  nine-mountain data + real peaks in slots 1–3, finale lock/unlock logic, save
  round-trip/dedupe/corruption fallback, time-trial splits/finish/record-keeping.
- **Static serving:** local HTTP server over `game/` — **23/23 assets return 200**
  (index, CSS, all JS incl. vendored Three.js r170). No missing-asset errors.
- **Phone width:** no headless browser exists on this VM, so no rendered screenshot
  could be captured — stated plainly rather than faked. Instead: markup/CSS audit —
  coarse-pointer media query reveals the touch UI, HUD telemetry wraps with a
  560 px breakpoint, minimap shrinks to 118 px, mission board grid is
  `minmax(240px,1fr)`, touch buttons are ≥52 px. **A rendered phone-width check
  remains outstanding and should happen in the first approved playtest.**
- **Not verified:** WebGL rendering, frame performance (the ecosystem's placement
  loops sample the terrain heavily at construction), pointer-lock flows in the
  supplied modules (bypassed by design in the wiring), audio output. All await
  Howard's run approval.

## File map

See `02-architecture.md` for the full tree. Start at `game/index.html`;
project docs are `01-project-overview.md` … `06-progress-tracker.md` in this folder;
Howard's verbatim supplied sources are preserved in `vendor/`.

## Open items for Howard

1. **Run approval** — may the supplied stack be executed for a live playtest?
2. **The unified file** — `MandingoRangeComplete.html` is not in the workspace;
   when it arrives it supersedes this modular assembly as canonical and the two
   spec features + refactors get reconciled against it.
3. Working names for peaks 4–8 (Axiom, Oriole, Afro, Margin, Ledger) — rename freely.
4. Deployment (bluebackgaming.com / itch.io) — only on his word, after a playtest.


---

# BUILD 2 ADDENDUM — Roads, the Mandingo Freeway, the Fleet, the Blade (2026-12-23)

**Status: LOCAL BUILD ONLY, same as Build 1.** Everything below is game code
written for this project (or Howard's own assets pulled with provenance),
integrated as source and syntax-checked. **Nothing has been run** — Howard's
run approval still gates the first playtest of the whole game.

Howard's directives, in the order he gave them (2026-12-23): *"Add roads for
vehicles make it functional"* → *"Every village is connected by the Mandingo
freeway"* → *"a 500 mile circle track that drives through the mountains in a
figure 8 with all the car assets from blueback gaming — truck, motorcycles
and paragliders — set up like I-70, based off a map in 3d"* → *"Add all our
tomb raider and blade assets"* → clarified: *"Yes I am using those movies as
reference for skills I want to pull."*

## 1. The Mandingo Freeway — a 500-mile figure-8 (`js/roads.js`)

**Design: map first, then terrain.** The Freeway is defined as a top-down
route map — a parametric Lissajous figure-8, `x = 150 + 900·sin(t)`,
`z = 1500·sin(2t)` — sampled at 900 points, laid over the terrain field,
graded, and built as geometry. The two lobes run east and west, each sweeping
the full north–south length of the range; the loop crosses itself at the
**Central Interchange**, benched into a pass in the gorge corridor east of
the Nimba crest. The road drives *through* the mountains — and the guardrail
holds: the Freeway runs the valley and the flanks; **no road climbs a
summit**, and the jeep's own slope limit (below) enforces the same rule
off-road. The eight peaks are still stamped on foot.

**Scale (stated once, used by every readout):** the loop's planar design
length is **12,918.9 terrain units**. World scale = **62.286 story-meters per
terrain unit**, chosen so the circuit measures **exactly 500.0 story-miles**.
One story mile ≈ 25.84 units. Mileposts, exit spacing, and the Freeway Run
all read at this scale. The speedometer reads true m/s → mph (top jeep speed
46 units/s ≈ 103 mph — honest interstate pace).

**Interstate character (I-70 is Howard's stated template):** a divided dual
carriageway ribbon (21 units wide) with a shader-painted median, gold double
median lines, lane dashes and edge lines; **maximum grade 8.5%** on the
Freeway vs 16% on spurs (grade-limiting sweeps over the sampled profile,
blended back toward the terrain so the road sits in its country); **bridges**
where the loop crosses the main gorge river and the three tributaries —
detected from the watershed module's own river math (mirrored read-only, per
project pattern), with level decks, rails, and piers; **exit ramps at all
nine villages** (sites found by a deterministic gentle-ground search beside
each interchange, so every village is genuinely on the Freeway); spur roads
to the **Pilgrim Stair base, stable, garage, and a helipad clearing** at the
Mansion cluster; **rest areas** at both lobe tips; **mile-marker posts every
story mile** (~500); and original signage — green exit boards per village and
a red-over-blue **Mandingo Freeway shield drawn for this game** (it evokes
the interstate system; it is not the I-70/FHWA shield art).

**Route graph:** nodes = 9 village interchanges + Central Interchange + 2
rest areas + the Mansion cluster; primary edges = the Freeway segments
between ring nodes (with unit + story-mile lengths); ramp/spur edges for the
rest. Queries exposed for the other systems: `pointAtS(s, laneOffset)`
(position/heading along the loop), `nearestRoad(x, z)` (loop + ramps +
spurs, with road elevation), `nearestOnLoop`, `sampleAt(t)`,
`minimapPolylines()`.

**Minimap:** the existing topo radar now overlays the road network (Freeway
in gold, spurs faint) in normal view, and **switches to a full figure-8
track map while driving** — whole circuit, village interchanges, traffic
dots, next Freeway Run checkpoint lit green.

**Village working names** (Howard's to approve/rename, per spec rule):
Bassa Foothold (Exit 1, Fouta — the Freeway Run start/finish), Terrace Gate,
Ironroot (Nimba), Ferryman's Rest, Scree Hollow, The Nine Benches, Kpelle
Crossing, Mansa's Rest (Loma), Cloudgate (Mount Mandingo).

## 2. Jeep driving (`js/vehicles.js`)

The player vehicle is the fleet's **OV-250 Crew Cab 4X4** (see §4), parked at
the Mansion garage and at every village. **[J] / touch DRIVE** enters and
exits. Driving physics: throttle/brake/steering with speed-sensitive turn,
rolling drag, and slope resistance from the road profile on-road or the
terrain off it; surface table (Freeway 46 units/s cap, ramp 24, spur 22,
off-road 12) with grip by surface; **Nimba scree slips** off-road through
the sector friction pattern; ecosystem collisions at vehicle radius using
the ecosystem's own depenetration pattern; the fleet model's own
`aero.update()` animates wheels and steering. **The guardrail, enforced:**
off-road above ~26° uphill the jeep strains and stalls; above 34° it slides.
HUD gains a **DRIVE row** (mph · gear · surface), the objective line carries
Freeway/bridge/stall state, and a **chase camera** replaces the eye camera
while driving. Touch: the existing joystick drives (Y throttle, X steer),
CROUCH becomes the brake, DRIVE button toggles. While driving, the traversal
family stands down exactly as it does for the paraglider.

## 3. Traffic (`js/traffic.js`) + the Freeway Run (`js/freewayrun.js`)

**Traffic:** 15 fleet vehicles — Dually trucks (slow), Crew Cabs, Orbiter GT
cars, Valkyrie and Interceptor motorcycles (quick) — run the figure-8 on the
route graph in both directions, keeping right (lane offset flips with
direction), easing off for the vehicle ahead and for the player's jeep; the
jeep likewise can't ghost through them (`trafficAhead` speed cap). Three
**paragliders circle the paraglider module's own thermals** overhead.

**The Freeway Run (the mission):** drive the full figure-8. The clock starts
crossing **Exit 1 · Bassa Foothold**, splits at each village interchange in
loop order, and finishes back at Exit 1. Records persist top-5 under their
own labeled store **`inTheMargin.freewayrun.v1`** — the same store pattern
as the 3-Peak Traverse. Splits and the finish are announced on the HUD;
checkpoints light on the track map.

## 4. Asset inventory — Blueback Gaming fleet pull

**PULLED (copied, provenance in file headers, sources unmodified):**

| Asset | From | To | Notes |
|---|---|---|---|
| `aero-models.js` — specs for 5 vehicles (Orbiter GT car, OV-250 Crew Cab, OV-450 Dually trucks, OV-X1 Valkyrie + OV-X9 Interceptor motorcycles) incl. road physics numbers | I-70 Run build (`~/workspace/itch-uploads/i70-run/`) | `game/js/fleet/aero-models.js` | Verbatim below the provenance header |
| `aero-vehicles.js` — procedural 3D builders for all five (`buildAero(id)`), with wheel/steer/lean animation (`userData.aero.update`) | I-70 Run build | `game/js/fleet/aero-vehicles.js` | Only change: three.js import resolves via this game's importmap |

**INVENTORIED, NOT PULLED (honest reasons, nothing faked):**

| Candidate | Why not pulled |
|---|---|
| I-70 kit GLBs (`i70-kit-road.glb`, guardrail, `i70-kit-sign-kc.glb`) + `i70-kit-loaders.js` + `gltf.js` | Built for I-70 Run's chunked, straight-segment interstate world and Kansas City branding; the Mandingo Freeway is a continuous curved figure-8 — the kit's straight road segments cannot pave it, and KC signage is the wrong world. The Freeway's own ribbon/signage system (§1) does the job natively. |
| `i70-route.js` / `i70-exits.js` | Real-world MoDOT GPS route data for Missouri's I-70 — pattern reference for the interchange table only; the data describes another world and was not imported. |
| Paraglider staging data (`blueback-gaming-paraglider/` flight-model/route JSONs, KC/St. Louis art) | The flight model itself is already in this game as Howard's supplied paraglider module; the staging data is KC/St. Louis routes — wrong world. Ambient traffic gliders ride the module's thermals instead. |
| `truth-ave-traffic.js` | Truth Ave's traffic is city-grid logic; Freeway traffic was written new on the route graph. Pattern reference only. |
| Truck It Up (`~/workspace/truck-it-up/`) | Board game + native app packages; contains no reusable 3D vehicle assets. The fleet's trucks come from the I-70 Run garage (above). |
| Frogger (`~/workspace/frogger/`) | Single-file PWA service app; the motorcycle is a service concept there, not a model. Fleet motorcycles come from the aero garage. |
| DreamBook staging | Crash-guard app material; no vehicle assets exist there to pull. |

## 5. "Tomb Raider and Blade assets" — inventory, honestly

Searched: all workspace staging folders, the blueback-gaming repo, and the
itch upload folders, for tomb/raider/ruins/adventure and blade/vampire/
hunter projects and files.

- **No distinct "Tomb Raider" project exists** in anything reachable — no
  files, no build, no asset folder under any matching name or theme.
- **No distinct "Blade" project exists** either. Nearest neighbors, for the
  record: **Black Salt** (Howard's horror trilogy) exists locally as a
  concept document only — the games live on bluebackgaming.com and their
  code is not in reachable staging, so there was nothing local to pull;
  **Werewolf London** survives locally as review/cue documents plus
  `london-nightmare.js` inside the Truth Ave build (that module belongs to
  Truth Ave and was left in place — it is a nightmare-mode city module, not
  a blade/hunter asset set).
- **What genuinely matched and WAS pulled:** Howard's own **Tactical Blade**
  from the Truth Ave ArsenalSystem — the blade weapon and its edge set
  (Factory Edge / Carbon Edge / EMP Emitter). The full arsenal + armory
  sources are archived **byte-identical** at `game/assets/blueback-armory/`
  (reference copies — not imported, not run), and the blade itself is live
  data in `js/armory.js`. Its AfroKoin shop pricing does **not** carry over:
  this game has no shop currency; the blade is expedition kit earned through
  the BLADE discipline.
- **Nothing was invented, and nothing unrelated was relabeled** as Tomb
  Raider or Blade material. No third-party franchise assets are used
  anywhere in this game.
- **Infinite Queen slot:** `js/armory.js` carries the labeled, empty
  Infinite Queen armory slot — Howard's directed pull stands open until
  that source arrives (it is in none of the searched locations).

## 6. Two new disciplines — RAIDER & BLADE (`js/skills-plus.js`)

Howard's clarification (2026-12-23): *"Yes I am using those movies as
reference for skills I want to pull."* Recorded here as his stated design
reference, per his direction. **In the game itself the disciplines are
original mechanics with original names** — no franchise characters, titles,
or branding appear in any shipped code, HUD text, or asset.

**How they extend (never fork) Howard's skills module:** `MandingoPlayerSkills`
serializes its whole state object to its own store
(`mandingo_expedition_skills_v1`) and its `awardXP(branchKey, n)` engine is
generic over branch keys. The companion module registers the two new branch
records into `skills.state` (persisted by the module's own `_saveState()` —
same store, same key, no second store), earns all XP through
`skills.awardXP()` (same level×100 thresholds, same Tier-4 cap, same toasts
and chimes), and exposes passives in the same shape as `getModifiers()`.
**Vendor module internals are not modified.**

**RAIDER & Reliccraft** — acrobatics, relics, water. XP from actual play:
grapple shots (+2), piton work (+2), beacon captures (+40), glides
(+3 / 5 s), swimming (+3 / 6 s), hard landings survived (+4), night travel
(+1 / 50 m).

| Tier | Passives / unlocks |
|---|---|
| 1 | Baseline — fall impact ×1.0, swim exertion ×1.0 |
| 2 | **Relic Sense [Q]** (minimap ping to nearest village/beacon/stair); fall impact ×0.7; swim exertion ×0.8; catalog scan ×1.25 *(Build 2 catalog hook)* |
| 3 | Fall impact ×0.45; swim exertion ×0.6; breath ×1.5 *(plunge pools)*; trap sense 12 m *(Build 2 traps hook)*; catalog scan ×1.5 |
| 4 | Fall impact ×0.25; swim exertion ×0.45; breath ×2.2; trap sense 22 m; catalog scan ×2.0 |

**BLADE — Night Hunter's Craft** — the fight verb for the danger layer.
XP: serpent-ground survival (+4 / 8 s inside a python's 24 m), blade escapes
(+15), predator detection (+2 / 10 s inside the sense ring), night travel
(+2 / 25 m), beacon captures (+10).

| Tier | Passives / unlocks |
|---|---|
| 1 | Tactical Blade reach 2.6 m (the armory base spec); predator sense 30 m (WX row + minimap) |
| 2 | **Blade Escape [B]** — player-side shove clear of a predator in reach + stamina save; escape cooldown ×0.7; reach 3.1 m; sense 55 m |
| 3 | **Thrown Blade [N]** — tracking throw, marks a predator on the minimap 30 s (range 18 m); Carbon Edge damage ×1.3; reach 3.6 m; sense 75 m; escape cooldown ×0.5 |
| 4 | **Night Stalk** — sense radius ×2 at night (90 m base); thrown range 26 m; reach 4.2 m; escape cooldown ×0.3 |

Design honesty notes: predator positions are **read, never written** — the
Blade Escape moves the *player* (the same player fields the serpent module
itself writes when it constricts). The danger layer's animals are read and
escaped, never farmed. Two small **game-side rules** were introduced by this
module (game code, flagged for Howard — he can strike either): hard landings
now cost stamina (scaled by RAIDER fall grace), and swimming costs a stamina
trickle (scaled by RAIDER swim tiers). Neither touches vendor code.

## 7. Verification (what was actually run)

- **Syntax:** `node --check` — **12/12 new/changed files pass** (roads,
  vehicles, traffic, freewayrun, armory, skills-plus, minimap, expedition,
  both fleet copies, both archived armory sources). Full game/js sweep
  remains 21+ files clean including all Build 1 modules.
- **Unit tests (game logic only):** `tests/freewayrun.test.mjs` — **ALL
  PASS** (run start/split/finish discipline, wrong-interchange rejection,
  records sort + top-5 cap, store round-trip). `tests/logic.test.mjs` —
  **ALL PASS** (unchanged Build 1 suite).
- **Not verified:** WebGL rendering of the Freeway/traffic/fleet models,
  driving feel, frame performance (the loop samples the terrain field 900×
  plus village searches at construction), phone-width rendering of the
  track map. All await Howard's run approval and the first playtest — the
  same outstanding check Build 1 already carries.

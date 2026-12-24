# IN THE MARGIN — 06 · Progress Tracker

**Current:** Build 1 — 2026-12-23. Local only. Not deployed, not pushed.

## The Supplied Stack (all from Howard, integrated as source text)

| System | Source | Integrated | Run-tested |
|---|---|---|---|
| Range sim kit (terrain/shader/sector physics/HUD design) | `vendor/MandingoRangeSim.html` | YES — `range-sim.js` | **NO — pending Howard's run approval** |
| Ecosystem (10 features + colliders) | `vendor/MandingoEcosystemAndFeatures.js` | YES — `range-ecosystem.js` | NO — pending approval |
| Vertical traversal (grapple/piton/mantle) | `vendor/MandingoVerticalTraversal.js` | YES — `range-traversal.js` | NO — pending approval |
| Audio foley engine | `vendor/MandingoAudioEngine.js` | YES — `range-audio.js` | NO — pending approval |
| Rappel controller | `vendor/MandingoRappelController.js` | YES — `range-rappel.js` | NO — pending approval |
| Summit beacons + compass | `vendor/MandingoSummitBeacons.js` | YES — `range-beacons.js` | NO — pending approval |
| Paraglider (FLY mode) | `vendor/MandingoParaglider.js` | YES — `range-paraglider.js` | NO — pending approval |
| Wildlife (eagles/klipspringers) | `vendor/MandingoWildlifeSystem.js` | YES — `range-wildlife.js` | NO — pending approval |
| Weather cycle (sun/sky/storms) | `vendor/MandingoWeatherCycle.js` | YES — `range-weather.js` | NO — pending approval |
| Player skills (XP/tiers/abilities) | `vendor/MandingoPlayerSkills.js` | YES — `range-skills.js` | NO — pending approval |

Reconstructions flagged (faithful, from the logic in the pastes): waterfall + cloud
shader blocks (ecosystem), the wall-climb block (traversal — reconstructed in the
saved vendor file), template literals in `_renderModal` + hotbar cooldown lines
(skills — reconstructed in the saved vendor file). Details in BUILD-REPORT.md.

## Game-Code Systems (written for this game)

| System | Status |
|---|---|
| Library hub + mission board (9 mountains, lock states) | BUILT, logic-tested |
| Guru gate (turn-back) + finale Ledger page (name + plea, saved) | BUILT, logic-tested |
| Expedition wiring: input (keyboard/touch/drag-look), HUD telemetry + VARIO + clock | BUILT (syntax-checked; runtime pending the same run approval, since it drives the supplied stack) |
| Paranormal layer: apparitions, whisper gain by sector, transcription stamps | BUILT (same runtime caveat) |
| Beacon capture → Ledger margin stamp → mission board | BUILT (same runtime caveat) |
| Skills modifiers wired into solver (scree grip §2, wind resistance, hypoxia mult) | BUILT (same runtime caveat) |

## Mountains

| # | Peak | Status |
|---|---|---|
| 1 | Fouta Massif (1,500 m · Harmattan shear) | In the Range Expedition — stamp on beacon capture |
| 2 | Nimba Iron Ridge (1,750 m · scree μ=0.22, slides >34°) | In the Range Expedition |
| 3 | Loma Mansa Summit (1,945 m · hypoxic whiteout ~18 m vis) | In the Range Expedition |
| 4 | Mount Axiom (working name) — flight sector | NOT CHARTED (honest placeholder) |
| 5 | Mount Oriole (working name) — stealth sector | NOT CHARTED |
| 6 | Mount Afro (working name) — squad sector | NOT CHARTED |
| 7 | Mount Margin (working name) — gauntlet | NOT CHARTED |
| 8 | Mount Ledger (working name) — last gate climb | NOT CHARTED |
| 9 | Mount Mandingo — the Finale | Gate + Ledger page BUILT; sealed until 8 climbed (+ labeled DEV/TEST path) |

## Build 2 — The Living World (PLANNED — with directed exceptions below)
Spec: **07-build2-living-world-spec.md** (directed by Howard 2026-12-23). The
phase list below is a design commitment list; the roads/freeway/fleet/skills
work Howard directed separately on 2026-12-23 is recorded in the update
section at the bottom of this file.

| Phase | Scope | Status |
|---|---|---|
| B2.0 | Gate: Build 1 run approval + playtest + rendered phone check | BLOCKED on run approval |
| B2.1–B2.2 | 5,000 semi-soul inhabitants: Tier-0 sim + memory store; Tier-1/Tier-2 presence & dialogue | PLANNED |
| B2.3 | Living jungle: routines, food chain, biophony, plant growth | PLANNED |
| B2.4 | Open world + landscaping; nine base villages (storehouse/lodging) | PLANNED — village SITES + freeway ramps placed by `js/roads.js` (see update below); buildings/services still planned |
| B2.5 | Exploration & education: explorables, Journal, Catalog, lore shelves | PLANNED |
| B2.6 | The Guru's Mansion: Pilgrim Stair, household, anchored save, fast travel | PLANNED |
| B2.7 | Fleet & social: stable/horseback, garage/jeeps, aircraft, Nightclub, music player | PARTIALLY BUILT AS SOURCE — see below (Howard directed the roads/jeep/freeway work directly on 2026-12-23, ahead of the B2.0 gate; still NOT run-tested) |

## Update — 2026-12-23 (Howard's directives, built as source, NOT run-tested)

Howard directed, in sequence: roads for vehicles → every village connected by
the **Mandingo Freeway** → the Freeway as a **500-mile figure-8** through the
mountains, I-70 as template, fleet assets pulled from Blueback Gaming → the
**Freeway Run** mission → Tomb Raider / Blade asset pull, clarified by Howard
as **skills** modeled on those archetypes. All built as source and
syntax-checked; nothing executed; the B2.0 run-approval gate still stands
over everything. Details in BUILD-REPORT.md, "Build 2 Addendum".

| System | Status |
|---|---|
| Mandingo Freeway — figure-8 loop (parametric map, graded, bridged), 9 village exits, Mansion spurs, route graph, signage/mile markers (`js/roads.js`) | BUILT (source) |
| Jeep driving — fleet OV-250 Crew Cab, on/off-road physics, slope guardrail, ecosystem collisions (`js/vehicles.js`) | BUILT (source) |
| Freeway traffic — 15 fleet vehicles on the graph + thermal paragliders (`js/traffic.js`) | BUILT (source) |
| Freeway Run mission — splits at all 9 interchanges, records store `inTheMargin.freewayrun.v1` (`js/freewayrun.js`) | BUILT, logic-tested |
| Fleet pull — I-70 Run aero garage copied to `js/fleet/` (car, 2 trucks, 2 motorcycles + spec data) | PULLED (provenance in file headers) |
| Armory — Truth Ave Tactical Blade + edges as data (`js/armory.js`); full arsenal sources archived byte-identical in `game/assets/blueback-armory/` | PULLED |
| RAIDER + BLADE disciplines — extend Howard's skills store via its own awardXP engine (`js/skills-plus.js`) | BUILT (source) |
| Tomb Raider / Blade *projects* | DO NOT EXIST in reachable sources (searched workspace + repos) — see BUILD-REPORT addendum for the full inventory; nothing was invented or relabeled |
| Infinite Queen skills + armory | STILL NOT RECEIVED — labeled open slot in `js/armory.js` |

Open decisions added: village/landmark names (working names in roads.js);
Freeway Run start at Bassa Foothold (specced default); hard-landing + swim
stamina rules introduced by skills-plus (game code, Howard can strike them).

## Update — 2026-12-23, first real run (Howard: "Fix the game in the margin make sure it plays as it should set a worker to maintain its game playing")
The game had never been run. It crashed on every frame (`field.mat` was never set), so nobody had seen a mountain. Now `tests/play.mjs` plays it in a real browser: 19 checks, all three open mountains climbed from foot to beacon.
- Fixed: the crash; walking at about 40 m/s (now 7, or 12.5 running); scree that threw you at 100 m/s² (now gravity less friction); ground that didn't match what was drawn; falling through the tops of rocks; Mount Prospect starting on its own summit; a second run that could never be timed; the compass (north was marked south); old peak names on it; panels over the Mute and Library buttons; Tab crashing the skills page; the jeep steering backwards; keys firing twice; keys left behind after quitting; no climbing, flying, rappelling or jumping by thumb on phones.
- Added: mouse look, a hint when a slope is too steep, terrain faces you can climb with pitons, wing physics with a standard atmosphere, bank and load (true airspeed, glide ratio, G and air density on the dial), and `minds.js`: each animal remembers how you treated it, and trusted eagles mark the nearest thermal. Rules and memory, not real minds.
- The worker: `.github/workflows/in-the-margin.yml` plays the game before every deploy and plays the live one daily, puts the tested copy back if it broke, and opens an issue.
- Still not made: mountains 4 to 8, so the ninth can't be reached except by the test button. Not tried: a real phone, a real graphics card.

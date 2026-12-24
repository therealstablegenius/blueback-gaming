# IN THE MARGIN — 02 · Architecture

## File Map

```
in-the-margin/
  01..06-*.md               6-file context scaffold (this documentation set)
  BUILD-REPORT.md           Build 1 report: built / placeholder / verification
  tests/logic.test.mjs      Unit tests for the game's own pure logic modules
  vendor/                   Howard's supplied code, VERBATIM as he gave it:
    MandingoRangeSim.html             the range simulation kit (terrain/physics/HUD)
    MandingoEcosystemAndFeatures.js   10-feature ecosystem expansion
    MandingoVerticalTraversal.js      grapple / piton climb / mantle
    MandingoAudioEngine.js            synthesized WebAudio foley
    MandingoRappelController.js       belay rappel
    MandingoSummitBeacons.js          summit beacons + compass HUD
    MandingoParaglider.js             FLY traversal mode
    MandingoWildlifeSystem.js         eagles + klipspringers
    MandingoWeatherCycle.js           diurnal cycle + storms
    MandingoPlayerSkills.js           progression layer (XP/tiers/abilities)
  game/                     The playable build (static, no build step)
    index.html              Library hub · Game (3D + HUD) · Guru gate · Finale
    css/style.css           House style: near-black, gold, phone-width HUD/touch
    js/three.module.js      Three.js r170 vendored from Howard's Truth Ave build
    js/mountains.js         [game code] nine-mountain data + lock logic
    js/save.js              [game code] Ledger progress store (localStorage)
    js/audio.js             [game code] house WebAudio: ambience, whispers, stamps
    js/library.js           [game code] mission board, Guru gate, finale page
    js/main.js              [game code] boot + screen routing
    js/expedition.js        [game code] wiring: scene, input, HUD, paranormal layer
    js/range-sim.js         [Howard kit] terrain kernel, shader, sector physics
    js/range-ecosystem.js   [Howard] ecosystem + colliders
    js/range-traversal.js   [Howard] grapple / piton / mantle
    js/range-audio.js       [Howard] foley engine
    js/range-rappel.js      [Howard] belay rappel
    js/range-beacons.js     [Howard] beacons + compass (capture = summit stamp)
    js/range-paraglider.js  [Howard] paraglider flight
    js/range-wildlife.js    [Howard] wildlife
    js/range-weather.js     [Howard] weather/sky cycle (owns scene background)
    js/range-skills.js      [Howard] skills progression (own localStorage store)
```

## Wiring Order (expedition frame loop, per Howard's notes)

1. `traversal.update(dt, elapsed, player, keys)` — may take ownership of the player.
2. Gravity gate: the solver's gravity line runs only when
   `!traversal.isClimbing && traversal.grappleState === 'IDLE' && !rappel.isRappelling`.
3. `stepRangePhysics(field, player, input, dt, elapsed, { traversalActive, mods })` —
   `mods = skills.getModifiers()`: scree grip bonus applies to effective friction on
   Sector 2, wind-resistance mult scales wind shear, hypoxia drain mult scales the
   O₂-driven stamina penalty.
4. `rappel.update(dt, keys, activeWind)` — its own pendulum gravity + tether.
5. `skills.update(...)` — XP accrual, subsystem upgrades (grapple range, piton cap),
   cooldowns/hotbar, flare physics.
6. `ecosystem.update(elapsed, activeWind, player.pos)` — wind-synced shaders +
   collider depenetration.
7. `wildlife.update`, `weather.update` (returns the 24 h clock string for the HUD;
   the weather sky dome owns the background — `scene.background` stays null),
   `beacons.update` (capture flips a peak's flag and plays the chime).
8. Capture → Ledger stamp: the game polls beacon flags; a new capture writes the
   peak into the Ledger progress store and stamps the Library mission board.
9. Foley: `mandingoAudio.update(dt, player, activeWind, adapter, friction)` where the
   adapter exposes `grappleState` (traversal) and `isRappelling` (rappel) to the
   rope-friction bus. The piton-strike call lives inside `togglePitonClimb`
   (traversal's `audioEngine` is injected with the foley engine).
10. Paraglider exception: while `paraglider.deployed`, ground/climb/rappel physics
    stand down; the paraglider integrates flight itself and returns the vario climb
    rate, shown on the HUD VARIO readout. Touchdown auto-stows.

## Two Persistence Stores (distinct, labeled)

| Store | Key | Holds | Owner |
|---|---|---|---|
| Ledger progress | `inTheMargin.save.v1` | climbed peaks, margin entry (name + plea), mute | game code (`save.js`) |
| Skills progression | `mandingo_expedition_skills_v1` | discipline XP/levels, beaconsSynced count | Howard's skills module |

Neither store overwrites the other. Beacon captures are mirrored into both by design:
the beacons module counts them for skill XP; the game stamps them into the Ledger.

## Run Status

Howard has NOT yet given the go-ahead to run/execute his supplied code. All
`range-*.js` modules are integrated as source text and statically syntax-checked
only — they have not been executed. The game's own code paths that do not touch the
supplied stack (library, finale, save logic) are unit-tested. See BUILD-REPORT.md.

## Platform direction (Howard, 2026-12-23)
Phones work through the fixes and remain supported, but the MAIN platform is now tablet, PC, and large-format screens. Design and performance budgets target large screens first: full telemetry HUD layouts, keyboard/mouse as the primary control scheme, higher visual density budgets. Phone-width remains a verified fallback, not the design constraint.

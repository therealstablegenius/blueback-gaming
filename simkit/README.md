# Blueback SimKit

The shared simulation-classroom runtime behind Blueback Gaming's teaching
games: a fixed-step clock, an event bus, scenario decks, rig manifests,
control-axis dynamics, and a local practice log — small, dependency-free
ES modules a host game opts into, one import at a time.

## The integration contract

- **Opt-in, always.** Nothing in this package reaches into a game. A host
  imports what it uses; the host keeps its own assets, camera, rendering and
  game loop. SimKit supplies the classroom layer — decks, axes, rigs, events,
  telemetry — and nothing else.
- **Focus is a view, not a pass.** `ScenarioEngine.focus(i)` records that a
  step was looked at. Only `ScenarioEngine.submit(choice)` checks an answer.
  Hosts must not treat looking as learning.
- **Rigs resolve through the registry.** `simkit-rig.js` registers every rig
  manifest with the shared `RigRegistry` (`single`, `doubles`, `triples`,
  `river-run-boat`). A manifest is `{ kind, label, stations(), build() }`:
  stations are the points a view or a checklist can walk; `build()` returns
  the rig spec. Hosts call `RIG_REGISTRY.get(id)` — they never re-declare a
  rig.
- **Events flow on the bus.** Hosts emit their own event types on a SimKit
  `EventBus`; the `Telemetry` recorder subscribes to the wildcard and keeps
  dwell per step plus the decision stream.
- **Telemetry is local, bounded, and boring by design.** Snapshots carry
  `schema: "blueback-simkit-1"` and `educationalOnly: true`, at most
  `CONFIG.maxEvents` events, and **no personal data** — no names, no accounts,
  no network. A practice log leaves the machine only when the player downloads
  it (`downloadLog`) to their own disk.
- **Audio goes through the engine.** Speech and tones route through
  `AudioEngine` (`speak`, `beep`, `stop`) so every host sounds through one
  path; hosts that synthesize their own sounds keep their synthesis and let
  the engine own the `AudioContext`.
- **Disclaimers travel with the content.** The aviation and law material is
  fictional classroom content. The disclaimers in `simkit-aviation.js` and
  `simkit-law.js` are part of the material and are kept wherever it is used:
  not real aircraft procedures, clearances or operating limits; not legal
  advice or a real court record.
- **Classroom models, honestly labeled.** The dynamics are handling models for
  teaching — articulation, axis lag, envelope stops — not calibrated to any
  real vehicle, vessel or aircraft, and never presented as certification.

## Files

| File | Role |
| --- | --- |
| `simkit-core.js` | CONFIG, EventBus, RigRegistry, ScenarioEngine, Telemetry, fixedStepper, AudioEngine, downloadLog |
| `simkit-dynamics.js` | Yard articulation model and flight control-axis model, stepped at the fixed dt |
| `simkit-rig.js` | Rig configurations, layouts, and the shared RIG_REGISTRY (yard rigs + the River Run boat) |
| `simkit-aviation.js` | Fictional walkaround and tower decks with tower scene frames |
| `simkit-court-view.js` | The classroom courtroom 3D view — **host-provided dependency:** imports `./three.module.js`, which the host supplies beside it |
| `simkit-law.js` | Fictional case file and the evidence / trial / moot lesson tracks |

## Validation gates

A change to this package is not done until:

1. Every module passes `node --check`.
2. The repo suite stays green, including `test-simkit.mjs` (registry,
   determinism, decks completable, telemetry schema, package integrity) and
   each host game's own tests.
3. The package copies in this folder stay byte-identical to the vendored
   copies the games run (`axiom0-casino/floor/simkit-*.js`) — one runtime,
   two shelves, never a fork.

Play credits only. No campaign content. No real money, ever.

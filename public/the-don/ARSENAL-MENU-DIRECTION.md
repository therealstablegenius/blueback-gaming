# THE DON — controller direction and activation arbitration

2026-12-28 · reserve only · `the-don-arsenal`

## Player-facing correction

The vehicle hangar used two merged direction flags. On Start or Close,
a simultaneous opposite D-pad pair plus A could activate the focused control.
On a select field, left+right picked right; at the end of the list, a
directional press dispatched an unnecessary change event. The equipment
locker also let cancelled direction chords fall through to A activation.

Both menus now use a single shared `menuDirection` decision in the existing
standard-controller input module. Back keeps its existing priority. Vertical
movement takes precedence over horizontal movement; opposing directions cancel
without activation. One valid orthogonal direction still works. A cancelled
chord does not move focus or activate a control. Horizontal select movement
skips disabled options and dispatches one actual change only when selection
changes. Ordinary A, Back, direction-only focus changes, the neutral handshake,
equipment-domain shoulders, touch and keyboard handlers are preserved.
No character, dialogue, camera, route, mission, balancing or asset files changed.

## Executed evidence

Pinned read-only heads:
- Main: `ac2fed8d8470034103553cfbd600a474370cacad`
- Development production: `1c87fde006311308057cfebc6186f38cb372e8e6`
- Arsenal parent: `949fe6295f62438cd2d9a188642c7c8092b01cd3`

The native executor was unavailable (workspace handshake failure). The exact
fetched parent and candidate module bodies and actual vehicle HTML were
exercised in V8 with the existing event-loop and menu fixtures, explicit import
bindings and minimal URL/Event/EventTarget and strict/deep assertion adapters.
No browser, real GPU or Node ESM runner was available.

- Existing 18 groups: 18/18 passed on parent and candidate.
- Three new regression groups: 0/3 on parent, 3/3 on candidate.
- Total parent: 18/21; candidate: 21/21.
- Start/Close chord coverage: nine episodes × two roles × standalone/embedded
  (36 contexts), with fresh A still able to start the selected operation.
- Selection coverage: opposing chords, vertical priority, skipping a disabled
  option, no change event at the boundary and normal horizontal adjustment.
- Existing controller tests cover neutral/resume, pause, Back, replay,
  inspection, Garden record refresh, relief taps and ordinary auxiliary hold.
- Source registry read in V8: 58 unique catalog IDs across 12 domains;
  33 playable vehicles, 20 utilities, two standard-issue entries, three
  concept-only entries; nine cave contexts and 12 relief craft.
  This is an inventory check, not a new visual or gameplay certification.

Native follow-up:
```sh
node --check public/the-don/mobility-input.js
node --check public/the-don/arsenal-menu-pad.js
node --check public/the-don/mobility.js
node --test the-don-tests/mobility-resume-controls.test.mjs the-don-tests/arsenal-menu-pad.test.mjs
```

Runtime source grows by 759 characters. The shared decision runs only for
menu button edges; no new render loop, geometry, texture, external dependency,
storage write, or production path. Native desktop/mobile browser, real
controller, GPU and repository-wide release gates remain unexecuted.

## Release boundary

Inspected the six arsenal workflow definitions and the 24 main definitions;
the development-production workflow blob set is identical to arsenal. No
production push workflow matches `the-don-arsenal`. Draft PR #266 remains
open and non-mergeable: the reserve branch was 133 commits ahead and 42
behind production development before this change. Do not resolve divergence
by replacing campaign or realism files. No main merge, force push, production
Worker upload, deployment, or change to any casino/ledger or unrelated game.

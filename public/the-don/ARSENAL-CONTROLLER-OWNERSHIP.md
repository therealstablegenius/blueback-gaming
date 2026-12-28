# THE DON — stable controller ownership
Dec. 28, 2026 · reserve only · the-don-arsenal

## Player-facing problem and correction
A second standard controller plugged into a lower browser slot displaced the
active driver even though the active controller remained connected. In the
vehicle event loop this produced a false disconnect and paused an otherwise
valid course. In the campaign locker it could also remove focus navigation
from the current player until a neutral pad appeared.

MobilityInput now retains the current connected standard controller by its
existing index/id identity, then chooses the first eligible replacement only
if the owner disappears or no longer reports standard mapping. Browser slot
order and another controller's held buttons/axes cannot replace the owner.
A real disconnect still sets lost and preserves the neutral handshake for the
replacement; requireNeutral retains ownership, while a full reset continues
to release it. No multiplayer or new controller mapping is introduced.
The existing locker, hangar, course, pause, and recovery flows consume the
same input object without changing their gameplay, role or navigation rules.

## Executed verification
Read-only heads checked before this change:
- main: 71b76d77df16750ffb655c01e3d572113383a564
- the-don-production: 1c87fde006311308057cfebc6186f38cb372e8e6
- the-don-arsenal: 2f4673d2b90e9d0655d50402f37b50713837ae32

The native executor was unavailable (workspace connection handshake failed).
Executed the fetched parent and candidate module bodies with the three actual
test files in a V8 harness. Imports used the fetched source module exports;
the vehicle tests used the real mobility.js body and mobility.html with their
existing fake DOM/draw sink. Only Node test/assert, URL, Event and EventTarget
were adapted. This is neither native Node nor rendered browser verification.

| Scoped fixture groups | Parent | Candidate |
|---|---:|---:|
| Existing input, locker and vehicle event-loop groups | 27/27 | 27/27 |
| New ownership regression groups | 0/3 | 3/3 |
| Total | 27/30 | 30/30 |

The parent reproduced all three failures: false owner loss, incorrect locker
focus, and unintended course pause. The candidate passes all three. The new
event-loop group covers 2 roles × 9 episodes × standalone/embedded = 36
contexts, with live in-game steering and throttle updates, guest held
buttons (including pause and action), changed slot ordering, true loss and
deliberate neutral handoff. Existing fixtures still cover all 33 craft and
role/episode combinations, pause/inspection, return, records and chord rules.

Native repeat from a checkout:
```sh
node --test the-don-tests/mobility-input.test.mjs the-don-tests/arsenal-menu-pad.test.mjs the-don-tests/mobility-resume-controls.test.mjs
```

Registry rechecked using actual catalog/fleet module exports: 58 unique
entries / 12 domains; 33 vehicle operations, 20 utilities, two standard
issue items and three inspection-only concepts. All 58 have an inspection
registration, 12 relief craft and nine cave contexts remain. This is a
source-registry check, not a new rendered-model budget or playthrough result.
No models or audio changed. Runtime source grows by 408 characters; reuse
the one existing per-poll pad array, with at most one additional small
device-list scan when the connected owner cannot be found. No added mesh,
texture, render loop, dependency or storage operation.

## Integration and release
Inspected all six push/schedule/manual workflow definitions on the feature
parent (identical in campaign development) and the 24 current main workflow
definitions. No production-deploy push trigger matches the-don-arsenal.
Existing draft PR #266 targets the-don-production; it is open, draft and
not mergeable (feature was 135 commits ahead / 42 behind before this change).
Retain that draft and reconcile only jointly with campaign/realism workers.
No character, facial, dialogue, terrain, story, casino or unrelated file
was edited. No main merge, force push, production upload or deployment.

Remaining: native Node repeat, paired desktop/touch Chromium with two virtual
controllers, physical controller hotplug and physical mobile tests, hardware
GPU/frame-time tests, conflict-aware reserve integration, complete nine
episode gate verification.

# THE DON — swept arcade checkpoint clearance

2026-12-28 · reserve only · `the-don-arsenal`

## Change

The fictional vehicle course used the player position at the **end** of a
simulation frame to score the checkpoint ring, even if the vehicle had
crossed that ring earlier in the frame. Steering near a radius could award
a missed ring, or penalize a correctly crossed ring. This applied across
the existing land, air, underwater and surface craft.

Retain the previous in-game position and interpolate between it and the
updated position at the plane of the ring. Use that position for the
existing circular radius test. Exact radius and plane boundaries remain
inclusive; an already-passed ring remains skipped. The existing single
checkpoint ledger, support credit for a marked and cleared ring, debrief,
replay and Garden bests use this one decision. No ring dimensions,
course layouts, speed/handling values, input mappings, inventories,
auxiliary costs, rescue mechanics, episode data or renderer changes.
Scores remain fictional game values; no real vehicle operating procedures.

The adjustment adds 330 UTF-8 source bytes, three scalar
position values and only scalar arithmetic during a crossing. No new
models, materials, textures, contexts, dependencies, storage keys or
render-loop allocations. No measured FPS/GPU claims.

## Regression evidence

Pinned branch parents:
- main `2bdb50124eb4a26c51cd328601f798455ee346fe`
- production development `1c87fde006311308057cfebc6186f38cb372e8e6`
- arsenal `4cf28712dbe53e85bf5daf777153354c15f8c7c3`

The workspace executor failed to connect. Executed the **actual fetched**
mobility-core, Garden profile, hangar, record and input module bodies in a
V8 JavaScript isolate with their real dependencies bound explicitly and a
synchronous test/assert harness. This is focused logic execution, **not**
native Node module-loading, full repository CI or live-browser evidence.
No gameplay logic was stubbed.

- Existing tests: 47/47 on parent and candidate across 11 test files.
- Four new regressions: 0/4 parent; 4/4 candidate.
- Combined: 51/51 candidate. The two directional crossing tests each
  exercise 33 craft × 9 episodes × 2 roles × 3 frame lengths (1,782
  combinations each), including the twelve relief variants. Additional
  checks cover vertical crossing, exact boundary and skipped rings.
- Prior recorded catalog: 58 entries, 33 playable vehicle operations,
  20 selectable utilities. This change re-exercised the 33-vehicle fleet
  and 12 support variants; it did not re-render or expand the art catalog.

Reproduce in a native checkout:
```sh
node --check public/the-don/mobility-core.js
node --test the-don-tests/mobility-crossing.test.mjs the-don-tests/mobility.test.mjs the-don-tests/mobility-guidance.test.mjs the-don-tests/mobility-debrief.test.mjs the-don-tests/mobility-replay.test.mjs the-don-tests/relief-support.test.mjs the-don-tests/mobility-records.test.mjs the-don-tests/mobility-input.test.mjs the-don-tests/mobility-readiness.test.mjs the-don-tests/mobility-hangar.test.mjs the-don-tests/mobility-progress.test.mjs the-don-tests/mobility-comparison.test.mjs
```

## Release/coordination boundary

All six arsenal and 24 main workflow definitions reviewed at the pinned
heads; no production push trigger matches this branch. Production and
main were inspected read-only. Draft PR #266 remains open, unmergeable,
review-only; comparison before this checkpoint was 130 ahead / 42 behind
production development. The previous integration handoff records 13
conflict blocks across five shared files. No conflict resolution or
integration with the realism worker attempted. Only the arsenal-owned
mobility core, its new test and this note change. No character, face,
dialogue, terrain, audio, account, payment, casino or unrelated game edits.

Pending: native scoped Node suite, actual in-browser driving at variable
frame rates, mobile/controller checks, combined nine-episode campaign,
GPU and audio measurements, and coordinated reserve integration. Do not
merge main, deploy, or otherwise publish without Howard's release gate
and express authorization.

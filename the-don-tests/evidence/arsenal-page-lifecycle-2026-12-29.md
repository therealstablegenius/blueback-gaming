# THE DON — preview page lifecycle continuity (reserve only)

December 29, 2026 Central. Exact feature parent:
`200dac24736dc7171a626bd4a8fdb8eeaa6259b4`.

## Confirmed defect and minimal change

The isolated equipment/vehicle turntable ended drag on blur, document
visibility loss and pointer cancellation, but not on distinct page lifecycle
notifications. When native capture remained present and a stale movement
arrived after a pagehide notification, the parent turned the model and drew
again. This matters on cached navigation and interruptions; the reproduction
injects lifecycle events, rather than asserting that every browser delivers
them in the same order.

Reuse the existing idempotent drag cancellation on window `pagehide` and
document `freeze`; remove both listeners during normal or failed graphics
teardown. Do not dispose or redraw on these events: preserve the selected
model, its two LODs, pose, camera cache, graphics context and focus. New input
must come through a fresh captured press. No change to map/terrain,
inventory, vehicle mechanics, campaign, character, dialogue, or shared engine.

## Evidence

- Exact parent native suite: 355/355, 71 test files. Candidate native suite:
  355/355 with the existing interruption regression expanded to cover
  pagehide and freeze across all 58 original model entries (116 added
  event cases, normal blur/visibility/capture checks retained). The expanded
  regression fails on the unmodified parent at Lumen Pulse / pagehide:
  stale movement caused 7 draws instead of 6.
- Exact parent and candidate Node 24.24.0, using
  `node --test --test-concurrency=1 the-don-tests/*.test.mjs`.
  The geometry tests use the actual local Three.js model geometry. The native
  preview lifecycle harness has a synthetic renderer and events.
- Actual Chromium 158.0.8127.0 with Playwright/software WebGL:
  `arsenal_page_lifecycle_browser.py` fails on the exact parent at
  desktop native capture retained after synthetic pagehide; candidate
  passes desktop Iris and portrait touch-emulated Deepwatch, two lifecycle
  events each, four fresh gesture recoveries, unchanged detail tier and
  successful cleanup. Browser-rendered high/low triangles: Iris 432/120,
  Deepwatch 1268/284. No new geometry, textures, render loop, context or
  redraw per lifecycle event; counts are not hardware frame rate.
- The actual integration script `arsenal_preview_drag_browser.py`:
  2/4 cases completed (desktop Don locker and hangar, episode 9). Both retained
  nine episodes, normal horizontal/vertical gestures, keyboard rotation,
  detail tiers, same-model reopen, ordinary mouse chord, cleanup and no
  unintended launch/page errors. The 150-second outer test time limit expired
  as touch integration began; no completed full touch interaction case. The
  focused touch WebGL lifecycle case above passed.
- The unchanged branch source/test dependencies were verified against the
  parent Git tree. Existing deployed-shape Three.js and game-input
  bundles match `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and
  `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`. The existing regional map
  and narration manifest were read-only dependencies; no newly acquired
  geography or map files included in this change.

## Reserve / release status

58 original inspectable items (33 playable vehicles, 20 selectable utilities,
two standard-issue, three prototypes); all nine episodes and both roles,
including the 594 craft/role/episode regression, remain unchanged.
Main inspected at `19f041ec242dbd4e5087467e7bcc2085ce7c3ba4`,
production at `1c87fde006311308057cfebc6186f38cb372e8e6`.
Campaign and existing regional map blob hashes match across all three
branches (respectively `b1d38e5d38679508a349b490212c0e98b0d7f39b` and
`759b6498c445947d3ac0296768eb515e53b7e64c`). Feature parent 163 ahead
and 42 behind production; six feature workflow
definitions checked with no push-to-feature production trigger, and no push
Actions run was recorded on the prior feature commit. Draft PR #266 remains
reserve only. Main deployment workflows reported failure; actual deployment
record API was not accessible. No release request or shared-map gate inferred.

Still unexecuted: physical mobile/pen/controller, real OS suspend/BFCache
navigation, hardware performance, full nine-episode playthrough, full repository
build and production/shared-map release gates. The existing scheduled Map
worker is still active, separately tracked as P0 issue #615; no workflow or map
configuration was edited by this feature milestone.

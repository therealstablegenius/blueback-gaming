# Equipment turntable — same-model re-entry (reserve checkpoint, 2026-12-26)

## Change
Both the briefing utility button and equipment list can inspect the same
original model. Repeating the open action used to dispose the visible
model, build both geometry tiers again, discard its eight camera slots,
reset the chosen detail and angle, and perform a new static draw.

When the requested model is already visible, retain the exact Three.js
scene, model, heading, LOD, fitted camera cache and rendered metrics.
Transfer the accessible expanded state to the latest opener, cancel any
in-progress drag and focus the existing preview heading. The user may
close from either entry point; explicit dismissal still returns focus to
the latest visible opener. Detect a lost GL flag even before its browser
event; never publish stale ready metrics. Recovery renders the retained
pose once. A different asset or closed/unavailable preview retains the
original fresh-build and disposal behavior.

No new asset, geometry, texture, sound, shared engine/input module, timer,
RAF, gameplay mechanic, inventory, character/facial/dialogue file or campaign
change. The same preview implementation serves the existing locker and
vehicle hangar.

## Verification

The exact parent is `208cc1b9bc70f63286ce2c38ae9c4202534ea5d1`.
Fetched 39 Don runtime/site files and 55 native test files at that immutable
ref; all matched their Git blob hashes, as did the edited browser source
before editing. The locally provided, branch-provenanced Three.js r170
(`6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`) and shared game input
(`4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`) matched too.
This was a scoped source fixture, not a full repository checkout/build.

- Node 24.24.0: `node --test the-don-tests/*.test.mjs`:
  parent **191/191**, candidate **193/193**, zero failures or skips.
- Two new regression groups both fail on the exact parent and pass after
  the patch. Retained Three.js identity, camera, low LOD, 45-degree pose,
  expanded state, close focus and exact one-time disposal are tested for
  all 58 canonical models, with three redundant open calls per model.
  The existing cache test now explicitly switches to a different ID
  and back to verify that real selection changes still invalidate cameras.
- 174 repeat opens avoided 174 replacement model builds and 174 static
  renderer calls in the CPU lifecycle test; each avoided cold fit would
  traverse both LODs (348 fit traversals in total). These are observed
  lifecycle counts plus the known cold-fit contract, not GPU frame times,
  draw-call totals, FPS, memory or battery measurements.
- Context interruption test verifies the pre-event GL flag, retained
  resources, blocked controls, no stale metrics, exactly one restore draw,
  retained camera/LOD, latest opener focus and fresh rebuild after closing.
- JavaScript syntax and Python browser script compilation passed.
  Extended the existing isolated locker/hangar browser test for desktop Don
  and portrait-emulated ally (same-element canvas, heading, LOD, duplicate
  catalog opener, focus, cleanup, role/episode). Attempted Playwright with
  the installed Chromium launcher; it exited 127 because
  `/usr/lib/chromium/chromium` is missing. No browser case ran. Actual
  WebGL readback, hardware controller/phone, FPS, full nine-episode
  playthrough, full build and integrated release gate remain outstanding.

## Asset inventory

Measured each canonical display model using the branch's Three.js build,
then disposed it. All 58 have nonzero detailed geometry and lower reduced
geometry; 12 domains, no duplicate model library or newly imported art.

| Type | Count | Detailed triangles/model | Reduced triangles/model |
| --- | ---: | ---: | ---: |
| Separate vehicle operations | 33 | 356–2,604 | 106–340 |
| Selectable utilities | 18 | 176–1,224 | 96–320 |
| Standard issue | 2 | 392–1,352 | 212–332 |
| Inspection-only concepts | 5 | 256–672 | 120–176 |

Aggregate triangles across separate previews: 52,540 detailed / 11,658
reduced; not scene-level simultaneous geometry. No geometry change.

## Release freeze and coordination

Main `933ebdfae554bdfdb3c16215f8d565af8a7132b2`, foundation
`3c733e5f91278e55f8f64594b7575380b902d237`, arsenal parent above reviewed.
All three have the same campaign and regional-map blobs
(`b1d38e5d38679508a349b490212c0e98b0d7f39b`,
`759b6498c445947d3ac0296768eb515e53b7e64c`); main's shared input matches
the arsenal copy. Main's older turntable and shared flight, marine,
vehicle batching, terrain and NPC interfaces reviewed; no real operational
models or external assets imported. Keep the existing original arcade
fleet and utility mechanics isolated.

Before this checkpoint arsenal was 88 commits ahead of and 33 behind
production; character and narration branches remain distinct. Draft #266
is for coordination and review only, not an integrated release candidate.
The 6 arsenal workflow definitions and 23 main definitions were reviewed:
deploy push triggers are main (Azure build also matches `azure-**`),
voice recording matches `voices`, and the Don release gate matches
`the-don-release`. No declared reserve push trigger would deploy here.
No workflow dispatch, merge, live deployment or other game/ledger/account
change. Coordinate reconciliation with realism/campaign owners before a
separate authorized release. Next priority: executable browser verification,
followed by review of the remaining five original inspection-only concepts.

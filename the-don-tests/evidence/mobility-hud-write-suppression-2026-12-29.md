# THE DON — live vehicle HUD write suppression (reserve)
Date: 2026-12-29 (Kansas City)

## Scope and provenance
- Main inspected: `0de1b22e08a82f660b7c8807d7bea73c56a80009`; production: `1c87fde006311308057cfebc6186f38cb372e8e6`; arsenal parent: `23526f01a0cab92bcae8908b9a57dcd3b5b63832`.
- Arsenal was 150 commits ahead / 42 behind the independent production foundation. Do not merge or replace the realism worker's files in this checkpoint.
- Existing shared-input, vehicle, terrain and aerospace HUD source headers were reviewed on main. The Don retains its separate fictional arcade state, existing UI, PBR/LOD renderer, courses, nine chapters, input and scoring. Main's specialized physics and real terrain are not imported into this fictional course.
- Only mobility HUD presentation changes. Existing immutable labels (craft, role, station, sector), rounded pace/depth/power/reserve labels, view-state commands and visibility state are written only on change. The numeric progress bars retain their exact unrounded values and still update whenever those values change. Existing per-frame course stepping, renderer calls, ring guidance, cooldown, controller and keyboard handlers are unchanged.

## Executed paired regression
- Local executor was unavailable. Ran exact fetched mobility source, core, input, Garden profile, records, hangar and graphics adapter with the existing instrumented event-loop test fixture inside the V8 isolate. ES module imports were bound to exact fetched modules; Node test/assert, URL/URLSearchParams, Event and file-read primitives had small test-only substitutes. No browser or real renderer.
- Same expanded test file, same fixture, 33 craft × 2 roles × 9 episodes = 594 contexts.
- Parent: 19/20 groups passed; new regression failed: 370,746 redundant assignments to the traced text, hidden, value, disabled and title properties (first context Zephyr / Don / episode 1).
- Candidate: 20/20 groups passed, zero redundant assignments to those properties in the same scripted sequence. Dynamic text and precise bars updated, the cooldown and pause labels remained correct, camera/lights switched, and fresh controller actions still took effect.
- The instrumented sequence includes steady movement, controller steering and throttle, auxiliary activation, pause, camera/light changes and resume. The remaining 19 existing groups cover role/chapter context, controller ownership and neutral gates, inspection, filtering, replay/debrief recording, and keyboard relief behavior.
- The redundant-assignment count is a fake-DOM measurement, not a browser MutationObserver count, CPU time, GPU timing or FPS benchmark. No asset meshes or geometry were changed, so no new triangle/draw count claims are made.

## Release limits and next priority
Native Node, actual desktop/mobile browser, physical controller, GPU frame-time, combined production/arsenal integration, all-nine end-to-end release gates and deployment are unexecuted. Next: pair actual mobile/desktop WebGL course render and HUD profiling, then reconcile the production foundation without overwriting independent character/dialogue changes.

Branch workflow inspection: the six workflows on this feature and the current main workflow headers have no push-to-production trigger for `the-don-arsenal`. Existing draft PR #266 targets `the-don-production`. No main merge, production upload or deployment authorized or initiated.

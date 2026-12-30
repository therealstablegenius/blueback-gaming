# THE DON — equipment and fleet inspection: two-contact gesture guard

December 29, 2026 (Central). Reserve-only milestone on `the-don-arsenal`.
A second finger could leave the original preview touch captured until the
browser classified a pinch or scroll. A delayed movement of that first finger
could then rotate the model while the player was trying to use a two-contact
gesture. The actual locker reproduced retained capture on the original branch.

## Change

- Observe secondary touch contact in the document capture phase only while
  the existing preview renderer exists; release only the active preview
  touch. No event default is prevented or propagation stopped. A second
  finger may start outside the canvas. Mouse and pen input are not treated
  as touches. A new primary touch can turn again after the gesture ends.
- The existing eight poses, 36 CSS-pixel turn steps, static WebGL rendering,
  reduced/detailed LOD, frame cache, context restoration, keyboard/controller
  semantics, role/episode choices and inventory are untouched. One passive
  listener per retained context, removed on teardown; no additional drawing,
  model, mesh, texture, physics runtime, animation loop or network request.
- Current catalog at the tested commit: 58 original inspectable assets across
  12 domains, including 33 playable vehicles, 20 selectable utilities, two
  standard-issue items and three inspection-only concepts. All nine episodes
  and both roles are intact. Existing source is the authority for these
  counts, not older milestone inventory totals.

## Executed validation

Exact parent `3b7e872e15e076367621cb733cc976ef34556538`.
Retrieved/verified 118 scoped source/native-test files against the parent
Git tree (including the lifecycle test before changes), plus the portable
browser regression scripts and deployed-shape shared Three.js r170 and
game-input blobs `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and
`4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`.

- Node 24.24.0, 71 native test files, serialized: **355/355 parent;
  356/356 candidate**. New regression fails on the original implementation
  (first capture remains true), then passes for all 58 assets. It verifies
  no pose or render change after second contact, no capture theft, retention
  of the camera and LOD, fresh primary contact, mouse/touch separation and
  listener removal. Real model geometry; native lifecycle render sink is
  synthetic. Existing all-model fit: 928 pose/LOD combinations, 618,088
  vertices tested, maximum normalized extent 0.84.
- Chromium 158.0.8127.0 using software WebGL, actual integrated touch-emulated
  locker (companion, episode 9, Iris Compass) and hangar (Don, episode 9,
  Deepwatch), **2/2** candidate cases. The original locker fails the early
  secondary-contact capture assertion. Candidate cases exercise a native
  first touch, injected early secondary notification and stale movement,
  native CDP two-contact gestures, fresh native turns, unchanged reduced LOD
  and cleanup. Actual renderer triangle counts: Iris 432 detailed / 120
  reduced; Deepwatch 1,268 / 284. No page errors. The local static snapshot did
  not include recorded narration/manifest; audio was not tested.
- Existing focused real Chromium lifecycle and primary-contact fixtures:
  **4/4** (two desktop and two touch-emulated cases). Real capture, injected
  pagehide/freeze and stale contact events, fresh contact, LOD and teardown.
  These are not measurements of real OS suspension or physical pinch zoom.
- JS syntax check and new Python script compilation passed.
- Full production build, integrated desktop nine-episode playthrough,
  physical phone/gamepad, hardware FPS/GPU timing and audio checks were not
  executed. These results do not meet the production release gate.

## Release boundary

Main `83e91f298e34b46bf66fc766ebf29ec47a37cd3d` and production
`1c87fde006311308057cfebc6186f38cb372e8e6` inspected; the feature parent is
164 commits ahead / 42 behind production. No attempted merge or shared
runtime update. Campaign and existing regional-map Git blobs remain
`b1d38e5d38679508a349b490212c0e98b0d7f39b` and
`759b6498c445947d3ac0296768eb515e53b7e64c` on all three heads. The feature
branch's six workflow files have no push trigger matching this branch;
main's separate THE DON release gate targets `the-don-release` only. No
production release, main push, map acquisition/expansion, new asset imports,
character/dialogue edits, or payments/casino changes are part of this patch.

Next: coordinate integration of the independent production work only under
Howard's authorization, then complete the integrated release checks.

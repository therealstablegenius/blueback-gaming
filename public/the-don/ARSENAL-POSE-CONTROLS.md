# THE DON — direct model pose controls (reserve, December 26, 2026)

The equipment locker and vehicle hangar share one static Three.js inspection
turntable. Both now expose native **Rotate left**, **Rotate right**, and
**Reset view** buttons, so touch and standard-layout controller players no
longer need to make seven successive clockwise turns to move backwards.
Reset returns to the initial angle without changing the selected detail level
or asset. Zero-angle resets are no-ops. The existing drag, keyboard arrows,
Home/Escape, controller focus/A/B, filters and role/episode selection remain.
The new controls disable during graphics loss or unavailable previews; if
a focused control becomes disabled, focus returns to the inspection heading.
Closing explicitly returns focus to its opener and releases the render context.

No extra animation loop, geometry, material, texture, external asset,
graphics context, mission effect or storage key. The buttons reuse the
existing eight detents and cached camera; they do not rerun a vertex fit
when revisiting an existing detent. The catalog retains 58 original
inspectable entries across 12 domains (33 separate playable vehicle
operations, 18 selectable utilities, two standard-issue displays and five
inspection-only concepts). Nine episodes and both playable roles are unchanged.
No real-world operational procedures or equipment specifications added.

## Source and test evidence

Feature parent: `48c650656202d20105f2e94ba071726b964aca60`.
Main inspected at `1311fb41a9ef6afb390237bdf2ec875063a9bba3`.
Production inspected at `3c733e5f91278e55f8f64594b7575380b902d237`.
Before this milestone, the feature was 93 commits ahead and 33 behind
production. Do not merge or overwrite separate character, face or narration
work; coordinated integration and release validation remain open.

- 153 source/test/dependency files retrieved in the isolated fixture; each
  matched its parent Git blob before changes. Existing shared Three.js
  r170 blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and shared
  game-input `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881` reused exactly.
- Native Node 24.24.0: parent **198/198**; candidate **199/199**,
  zero failures/skips. New focused test fails on the parent expectedly.
  All 58 entries exercised for reverse/reset, cached poses, no redraw
  at zero, retained reduced LOD, simulated interruption/recovery,
  render failure, focus return and disposal. Hangar controller fixture
  additionally verifies A activation with both new controls, exact
  draw counts, no storage writes and no course start.
- JS syntax check and Python compilation passed. Runtime delta **829
  bytes** across the shared preview module and two host markup files.
- Actual loopback Chromium 158.0.8127.0 software WebGL:
  desktop Don and portrait touch-emulated ally, both locker and hangar,
  **4/4** successful pointer/touch inspection cases. Iris Compass
  432/120 detailed/reduced rendered triangles; Deepwatch Explorer
  1,268/284. Verified reverse (315°), reset (0°), existing pointer/drag,
  desktop keyboard, unchanged geometry, same-canvas reuse, context
  disposal, role/chapter continuity and zero uncaught page errors.
- Hangar layout regression **4/4**: 320, 390, 844 and 1,366 CSS-pixel
  viewports; all preview buttons at least 44 CSS pixels tall, no
  horizontal overflow, reverse/reset reachable, relief filter and
  course start/pause/reset all pass with zero uncaught page errors.
  Corrected a pre-existing stale browser assertion from 10 to 12
  relief craft; independently confirmed all 12 IDs against the
  unchanged branch registry. The original assertion failed after the
  narrow layout had already passed.
- Campaign synthetic standard-controller run: desktop Don episode 9
  passed the entire menu, direct reverse/reset, 116 reduced triangles,
  filters, domain navigation, reconnect, launch and X utility regression.
  Portrait ally also exercised both pose controls and reached the later
  controller-reconnect assertion, which failed because the existing harness
  connected first and set held A in a separate evaluated call. That allowed
  an unintended neutral poll between them. Updated the harness to set held
  A and connection in one operation. A full rerun is in progress at this
  checkpoint; no physical controller or completed portrait-controller
  pass is claimed yet.

## Release and remaining checks

The feature and main workflow triggers were inspected. None of the
production deployment push triggers match the existing `the-don-arsenal`
branch; the separate DON release gate is scoped to `the-don-release`.
Draft PR #266 is retained for review only. Feature commits are reserve
only; no production branch changes, merge, live upload or deployment.
The new runtime was checked with representative real software-WebGL
renders plus native model checks, not a new exhaustive 58-model GPU
sweep. No physical phone/controller, real GPU frame-time measurement,
screen reader/device audit, full nine-episode playthrough, integrated
realism/arsenal build or full-repository release gate was executed.

### Completed controller rerun (same runtime and tests)

The atomic reconnect fixture completed **2/2** actual Chromium cases.
Desktop Don episode 9 (Bridge Guard, 116 reduced rendered triangles) and
390×844 portrait touch-emulated ally episode 4 (Caretaker, 120 reduced
rendered triangles). Both used synthetic standard controller input for
reverse/reset, detail selection, equipment domain jumps and filters,
neutral/disconnect/reconnect, briefing launch and X utility activation.
Both reported zero uncaught page errors. This resolves the earlier
harness timing failure without a runtime change. All other release
limitations above remain; physical controller and real-device testing
were not performed. The verified runtime commit is
`7187bb22619202a7ed5da5186f614deccbc6932a`.

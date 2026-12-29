# THE DON — primary-contact continuity (reserve only)

December 29, 2026 Central. Candidate parent: `443879dde8ce4f76f0db69abf16a3cb94771a55a`.
A captured preview drag could still consume movement after its initiating
primary contact disappeared when another button kept the pointer active.
Pointer Events expose primary contact in the low bit of `buttons`: left
mouse, pen tip, or touch. Gate both capture acquisition and retained motion
on that bit; cancel a stale drag before coordinate processing. A valid
mouse chord with primary still held turns normally. When the primary contact
is released, re-arm only through a new valid press. No change to the camera,
heading increments, existing capture checks, context recovery, accessibility
controls, loadout state, game controls or course physics.

## Exact candidate and tests

- 116 scoped retrieved source/test files matched parent Git blob SHA-1s; the
  local deployed-shape Three.js 0.170.0 and game-input bundles matched
  `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and
  `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`. Existing regional map and
  narration manifest were read-only test dependencies, verified as
  `759b6498c445947d3ac0296768eb515e53b7e64c` and
  `ae28a6b2c840d012136b4e8aba67401144e884ed`.
- Node 24.24.0: exact parent 354/354, candidate 355/355 with
  `node --test --test-concurrency=1 the-don-tests/*.test.mjs`. New test
  reproduces the parent failure (capture remains held) and passes candidate
  over all 58 originals: 290 loss cases (secondary-only, middle-only,
  absent mouse contact, pen barrel without tip, absent touch contact).
  Tests assert zero stale draws/turns, unchanged camera, capture release,
  invalid initial press rejection and fresh contact recovery. Normal chords
  still turn. Real Three model geometry is used with a synthetic render sink.
- Actual Chromium 158.0.8127.0 / Playwright software WebGL: 4/4 candidate
  full locker/hangar interaction checks, desktop Don and portrait touch-emulated
  ally, episode 9. Tests cover normal horizontal/vertical gestures, desktop
  mouse chord and release, pose buttons, reduced detail, repeated inspection
  continuity, cleanup and no unintended mission start/page errors. The parent
  passed both desktop actual-chord checks; the parent full browser sweep
  timed out before completing the touch cases.
- Additional `arsenal_primary_contact_browser.py`: actual static WebGL
  preview with native browser pointer capture, injected stale PointerEvent
  (not physical device input). Exact parent failed the capture-release assertion
  on desktop. Candidate 2/2: desktop Iris and touch-emulated Deepwatch,
  no stale turn, fresh real contact turns and LOD/cleanup succeed. Candidate
  browser fixtures use the existing model module and no external assets.
- Observed detailed/reduced rendered triangles: Iris 432/120; Deepwatch
  1268/284. Measured in browser, unchanged from parent desktop. No added
  geometry, textures, dependencies, contexts, animation loops or GPU draws.
  These are render geometry counters, not FPS/temperature measurements.

## Scope and reserve gate

Verified registry: 58 inspectable original entries, 12 domains (33 vehicle
entries, 20 selectable utilities, 2 standard-issue items, 3 design concepts).
All nine campaign chapters are intact; the 594 role/chapter/craft suite
remains green. This patch does not add catalog entries or map data.

Cross-check: main `829736141031806d5b3200eb0d256484767776e1`, production
`1c87fde006311308057cfebc6186f38cb372e8e6`; the feature parent was 162 ahead
and 42 behind production. Campaign and regional-map hashes match all three
branch snapshots. No character/facial/dialogue/narration, campaign, map,
shared runtime, unrelated game, casino, payments, ledger or account changes.
Branch's six workflow definitions checked: no production deploy is triggered
by a push to this feature branch; existing reserve draft PR #266 remains
unmerged. No map expansion or deployment authorized or performed.

Not executed: physical phone/pen/controller, hardware FPS/temperature, full
nine-episode playthrough, full repository build, release reconciliation and
actual production map/browser gate. The API did not expose deployment records;
GitHub Actions runs were reviewed separately. Reserve only; no main or
production branch write.

# Inspect an uncommitted episode utility — reserve checkpoint, 2026-12-28

**Reserve only — no release, main merge, production upload, or deployment.**
Parent: `41c993aaf2a061f9221bae6278ad37333e89af64`.

## Player change

The nine-episode campaign plan's existing scoped pin editor now provides
**Inspect candidate model** for the selected utility, even when that utility
is incompatible with the edited chapter. Inspecting, rotating, switching
detail, closing, or changing the candidate does not equip, unlock, consume,
or persist equipment. The existing explicit pin/reset actions still control
the single role/episode utility slot. The accessible name identifies both
the item and the edited episode; explicit preview dismissal returns focus to
its live opener. Changing chapter/item or closing the editor releases its
preview, and a hidden or invalid candidate action cannot open a stale model
or persist invalid input. The same native button supports touch, keyboard
and the existing standard-controller menu.

Reuse: the existing lazy shared Three.js model turntable, PBR materials,
two LODs, rotation and resource lifecycle. No new GPU context beyond the
existing preview context, frame loop, meshes, textures or dependencies.
Runtime UI source +1,215 bytes. No character/face/dialogue/narration,
campaign, terrain, payment, account, casino, or unrelated game changes.

## Verified evidence

- Source snapshot verified against the parent: 108 exact game and test
  blobs (including trailing newline normalization where required); package
  and regional map also matched. Shared Three.js 0.170.0 staged from the
  cached pinned tarball. Scoped snapshot, not the whole repo build.
- Parent native suite 264/264; new focused test failed on parent as expected
  (candidate inspection absent). Candidate native suite 265/265 passed.
  The new contract exercises all 360 combinations (20 utilities x nine
  episodes x two roles), including unavailable items, candidate/chapter
  changes, invalid synthetic clicks, editor/plan collapse, and zero writes.
- Real loopback Chromium 158.0.8127.0 (software WebGL), 2/2 candidate
  inspection browser sessions: desktop The Don with synthetic standard
  controller A/B, and portrait touch-emulated Companion. Both rendered
  Float Petal in detailed/reduced tiers (1,224/320 rendered triangles),
  rotated the model, dismissed it, inspected other candidates, released
  stale renders and confirmed no changes to saved or active loadout.
  This is measured geometry, not a hardware FPS benchmark.
- Existing campaign pin editor browser regression also passed 2/2 sessions
  (both roles): all nine rows, compatible/incompatible previews, explicit
  pin/reset, role-local persistence, reload and selected-episode launch.
- Syntax checked runtime JS and new Python browser test.
- Catalog unchanged: 58/58 inspectable entries, 33 playable vehicle
  operations, 20 playable utilities, two standard issue items, three
  inspection-only concepts, across 12 domains. Asset/vehicle implementation
  and verified native dynamics/LOD tests are reused, not newly authored.
- Full repository build/release gates, physical controller/mobile,
  narration and complete nine-episode playthrough not executed. Local
  snapshot omits the optional shared gameplay input module and narration
  files; campaign menus use the existing standalone controller path.
  No production checks or writes.

## Reproduction

Stage the repository's pinned Three.js build at
`public/casino-floor/three.module.js` using the existing build-copy contract.
Run:

```sh
node --test the-don-tests/*.test.mjs
node --check public/the-don/arsenal-ui.js
python -m py_compile the-don-tests/arsenal_pin_candidate_browser.py
# Serve the built assets on loopback; install a compatible Chromium.
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  python the-don-tests/arsenal_pin_candidate_browser.py
```

## Coordination

At inspection, main was `992dfea289b87ef71f1d5c8d1f72a3321579e101`,
production foundation `31e042f57a09a113cd9ebe2149b812ed5a609d2e`.
The arsenal branch was 125 ahead and 41 behind production: character and
shared-file integration remains a deliberate, separately tested reserve
task. Draft PR #266 remains the review target (not a merge authorization).
All six branch workflow definitions were read: their push triggers match
main, azure-**, or voices, not the-don-arsenal. The main Don release gate
matches the-don-release only. No manual workflow dispatch or deploy.

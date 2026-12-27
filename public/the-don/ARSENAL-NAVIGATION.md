# THE DON — Iris Compass and Lifeline Beacon navigation checkpoint
2026-12-27 · Reserve only · No release or deployment

## Playable equipment
Two existing original devices now communicate the kind of fictional arena
objective, cardinal direction, whole arena-unit distance, and relevant
interaction-range status rather than displaying a generic objective/gate cue.

- **Iris Compass** (3 charges, 8 seconds cooldown, 6 seconds active):
  nearest waiting survivor/module, active escort to the evacuation gate,
  relief beacon, fictional machine challenge, or extraction gate. An active
  escort takes priority over another waiting survivor. Contact/collection
  range matches the existing strict <4 game-unit interaction boundary; relay
  range matches the strict <11 game-unit player proximity boundary. No machine
  interaction threshold is invented.
- **Lifeline Beacon** (3 charges, 10 seconds cooldown, 8 seconds active):
  the existing evacuation gate with context: objective pending, escort to
  gate, extraction open, or gate not required during a relay episode.
  Gate proximity matches the strict <5 game-unit boundary and does not imply
  that extraction is available. No route/pathfinding or real geographic
  coordinates are exposed.

The read-only navigation report is returned only during an active guide and
an active/paused attempt. No utility can advance an objective, move a game
actor, alter health, spend more than its existing capacity, or change a
mission clock or score. Both devices have distinct action/accessible labels
using the existing V, touch and mapped gamepad action. Existing chapter/role
loadout selections and pins, cooldowns, models, animation, debrief and
mission structure are unchanged. The only behavior decision in this
checkpoint is to prioritize an already-following survivor in Iris guidance;
the underlying campaign rules are untouched.

## Verified before reserve commit
Repository parent 56be11c1eaa75b44ff5e32fce237c7d73504bc38.
Reconstructed exact branch files via GitHub reads; 107/107 staged source/test
files checked against their Git blob hashes before edits. Three.js r170
6bc781491ae24ffd29ee22c8f019cdb67c2c61b7 and shared input
4b86115c18a3ec456b8ac33fc3445f1d6ce1d881 staged solely for tests; neither
is part of this commit.

- Node 24.24.0: exact parent 241/241; candidate **245/245**, zero failures
  or skips (15.535 seconds wall time reported by Node for the full scoped
  suite, not game FPS). Four new native test groups fail against the parent
  as expected and pass on candidate. Coverage includes all 36 combinations
  of nine chapters × two roles × two devices, exact proximity boundaries,
  pause/expiry/retry, immutable navigation snapshots, and terminal cleanup.
  Genuine deterministic movement, survivor contact and arrival cases use
  the existing game step in all survivor chapters and both roles, without
  teleporting or changing objectives. Boundary fixtures intentionally
  position the player to test exact inequalities.
- Existing DOM handler fixture verifies both named action/accessible labels,
  activation and contextual HUD; this is not browser/device certification.
- Asset inspection using native Three.js geometry: Iris 432 detailed / 120
  reduced triangles (72.2% reduction), 12/8 meshes; Lifeline 428/140
  triangles (67.3% reduction), 15/8 meshes. Both original PBR/LOD assets are
  unchanged. No new assets, triangles, textures, requests, contexts or render
  loops. Runtime source delta +1,908 bytes across two JS modules, +578 bytes
  summed deterministic gzip deltas. Catalog remains 58 entries, 12 domains,
  33 playable vehicle operations, 20 playable utilities, two standard issue
  items and three inspection-only concepts. No measured GPU frame rate.
- Syntax checks for both runtime modules and Python browser harness pass.
  A three-input local Playwright regression was added and attempted;
  Chromium wrapper exits because /usr/lib/chromium/chromium is missing.
  No page reached. WebGL visuals, browser input/viewport behavior, physical
  hardware, full nine-episode browser completion and the integrated production
  build/release gates remain unexecuted.

Reproduce from the full checkout with the existing shipped Three.js/input
served under public/casino-floor:
    node --test --test-concurrency=1 the-don-tests/*.test.mjs
    node --check public/the-don/arsenal.js
    node --check public/the-don/arsenal-ui.js
    THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/arsenal_navigation_browser.py

## Integration and release freeze
Inspected main 9bf2373db22ee3baba8caef0148b3544141f71ba and foundation
b18c3d7caa3b27059e15eb212aaa05865f8f714d. Both share the exact campaign
b1d38e5d38679508a349b490212c0e98b0d7f39b and shared input blob with this
feature. Core/render have diverged; the independent character rig, recovery,
face and audio work was not integrated, edited or overwritten. A final pre-commit recheck found foundation advanced to
f1b99578d9826d94a8fc6ea4ca7eaac0f55de7b6 (media-readiness/narration and
its tests/evidence only). No changed paths overlap this milestone. The parent
feature is 112 commits ahead / 37 behind that foundation; draft PR #266 has
merge conflicts and is not a release candidate.

Checked 6 feature and 24 main workflow triggers. Declared Cloudflare/Azure
production branch pushes are main (Azure also checks azure-**); a separate
Don gate targets the-don-release and voices targets voices. No declared
production push trigger matches the-don-arsenal. No production/main changes,
PR merge, workflow dispatch or deployment by this checkpoint. Retain the
draft PR, coordinate a separate reserve integration with the realism worker,
and rerun browser tests on a working Chromium and actual devices next.

# THE DON — equipped utility locator (reserve)

December 28, 2026, Kansas City. **Review only. No deployment.**

## Player improvement

The mission loadout now offers **Find equipped utility**, a direct link to
the existing inspection action for the effective role/episode utility. It
opens the catalog if needed, keeps a matching search/readiness/domain view
intact, and moves focus to the exact asset's existing **Inspect 3D model**
button. If the current view excludes it, the action deliberately opens the
equipped utility's domain, with utility readiness and an empty search. This
also makes previously saved chapter-incompatible pins findable without
pretending they can activate in that chapter.

The action neither equips nor pins nor writes to storage. It closes any
prior inspection, does not allocate a preview on its own, and lets the
player deliberately inspect using keyboard, touch or a standard controller.
No new assets, rendering contexts, geometry, network requests, simulation
rules, campaign changes, or dialogue/character files. The only runtime
change is the existing arsenal UI module (+1,348 bytes, +346 gzip bytes).
This is navigation efficiency, not a GPU/FPS or network benchmark.

The canonical catalog still has **58 unique inspectable originals across
12 domains**: 33 playable vehicle operations, 20 playable selectable
utilities, two standard-issue assets, and three inspection-only concepts.
Those are feature-branch capabilities, not live-release claims.

## Verified evidence

- Exact arsenal parent `1fd6e462708aca569dc53e61d412a0de13dfa41c`.
  Source snapshot obtained via pinned GitHub reads; 39 JS/HTML/CSS files
  and 69 native-test/map/browser-test files verified against their Git
  blob hashes before edits. The existing Three.js r170 module was verified
  as repository blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`,
  shared input `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`, and narration
  manifest `ae28a6b2c840d012136b4e8aba67401144e884ed` (test fixture only).
- Node 24.24.0: unchanged parent **261/261** tests passed. The new
  DOM-handler regression fails on the unchanged runtime and passes on
  the candidate. Candidate full scoped native suite **262/262**, no
  failures or skips (26.86 seconds on the final rerun). All 18 role/episode combinations
  exercise closed catalog, matching filters, empty results, persisted
  episode pins including unavailable choices, exact focus target and
  zero writes or implicit preview opens. JS syntax and Python compile pass.
- Actual localhost Chromium 158.0.8127.0, software WebGL, actual branch
  modules: **2/2** focused browser cases passed. Desktop 1366×768 used a
  synthetic standard controller with Don episode 1, saved Trace Gloves
  pin (336 detailed / 216 reduced rendered triangles). Portrait 390×844
  used touch emulation with ally episode 4, saved Float Petal pin
  (1,224 / 320 rendered triangles). Matching filters preserved, empty
  filters recovered, exact inspection focus and dismissal restored,
  one model canvas disposed, local loadout unchanged, zero uncaught
  page errors. The accessible name retains the visible action label. Initial connection refused when launching the localhost
  server in a separate command; reran server and browser in the same
  command successfully. These are asset render counts, not whole-game FPS.

- The existing full controller-menu browser regression exposed a stale
  fixture expectation of three Protection concepts after Trace Gloves had
  become playable in an earlier milestone. It was corrected to the two
  actual inspection-only Protection models (Veil Vest and Dune Mask), and
  now verifies their identities as well as their count. Corrected actual
  loopback controller suite **2/2** passed: Don episode 9 / Bridge Guard
  (116 reduced rendered triangles) and touch-sized ally episode 4 /
  Caretaker (120 reduced rendered triangles), synthetic controller only.
  Role/chapter selection, domain jumps, filter behavior, model LOD, neutral
  handshake, disconnect/reconnect, local mission launch and the existing
  X utility action passed, with zero uncaught page errors. This was a
  regression-fixture correction, not a new asset or mission change.

Reproduce in a normal built static fixture:
```sh
node --test --test-concurrency=1 the-don-tests/*.test.mjs
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/arsenal_locate_browser.py
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/arsenal_menu_pad_browser.py
```

## Coordination / remaining gates

Main inspected read-only at `f641e6aa9d100afd4eabcdcdcbb4061e3e95d3e9`
and rechecked at `b920f161d947c986e995c1608774b6be0d33dedb` (all 24
workflow blob identities and THE DON campaign/map identities unchanged);
production-development at `31e042f57a09a113cd9ebe2149b812ed5a609d2e`.
The feature parent is 122 ahead / 41 behind production-development with
common ancestor `1eb618f910fb102f66a0f7b66dd0f7a9237a9ce1`.
Campaign and map identities match across all three inspected trees.
Keep open draft PR #266 targeting production-development; do not overwrite
independent realism, facial, dialogue and narration work. Six feature
workflow definitions and 24 current main definitions inspected: no
production push trigger matches `the-don-arsenal`; dedicated THE DON release
gate targets only `the-don-release`. External deployment automation is not
inferred or invoked.

No combined review branch, complete all-nine browser campaign playthrough,
hardware controller/physical phone, hardware GPU frame-time or whole-
repository release gate was executed. No main/production push, merge,
release dispatch or live site changes. Neither casino/ledger nor payment,
account or unrelated games are touched.

# THE DON — Chapter-compatible utility candidate filter
**2026-12-28 · reserve only. Parent: 3346c4f28689d158e6730a6e7cf294ce947668dd.**

## Player-facing change

The campaign pin editor now offers a chapter-scoped compatible-candidate
filter using the canonical utility allowance rules. It initially shows every
utility; the optional filter retains the actual saved choice and pending
candidate even when either is unavailable. Incompatible candidates remain
inspectable and cannot be newly saved via the editor. As a different candidate
is selected, obsolete pending-only exceptions disappear. Changing the edited
chapter applies the filter to that chapter, not the active briefing. Closing
and reopening the editor returns to all choices.

Filtering never changes the selected item, opens a model, closes the existing
model for the same candidate, uses charges, launches a chapter, or writes
storage. The explicit scoped Pin/Reset actions still own persistence. The native
button uses the existing controller and 44px pin-editor styles. Counts are
computed from the 20 playable utilities (17 compatible in episode nine; 18
in episodes one through eight), not from fabricated weapon statistics. The
button indicates unavailable choices intentionally kept while filtering.

## Test evidence

- Checked all source/test files staged for this work against their Git blob
  identities: 181 unchanged scoped files plus the regional atlas, and the
  shared game-input source. The local build fixture uses pinned Three.js
  0.170.0 (6bc781491ae24ffd29ee22c8f019cdb67c2c61b7), from the offline
  npm tarball and existing build-copy convention.
- Node v24.24.0 parent native suite: 265/265 passed. The new focused test
  failed on the parent because the filter was absent. Candidate native
  suite: 266/266 passed, no skipped or failed tests. It checks all nine
  edited episodes for both roles, canonical compatible option identity/order,
  legacy and pending candidates, same-candidate inspection retention,
  changing candidate/chapter, stale closed button, role-local active selection
  and zero storage writes. Existing native PBR/LOD, mobility, gameplay and
  inventory regressions passed in this scoped suite.
- JS syntax and Python browser-test compilation passed. A loopback browser
  test was added for desktop synthetic standard controller and portrait
  touch, actual WebGL preview, visible/kept option counts, no writes, 44px
  control and overflow. It was **not executed through game startup**:
  Chromium launch failed because the installed wrapper's binary target
  /usr/lib/chromium/chromium was missing. Earlier browser successes belong to
  the parent only; no controller/touch/WebGL results are claimed for this
  change. Rerun the new test plus candidate/pin-editor browser regressions
  when a compatible Chromium binary is available.
- Catalog recount: 58/58 model-inspectable assets across 12 domains,
  33 playable vehicle operations, 20 playable utilities, two standard issue
  items, three inspection-only concepts. No new models, meshes, textures,
  audio, frame loops, network requests or dependencies. Runtime UI growth:
  +1,888 raw bytes, +440 independently gzip-compressed bytes (gzip -n).
  Event-driven option rebuilding, at most 20 entries; no FPS/VRAM claim.

## Reproduction

After staging the shared build assets described above, run:

```sh
node --test --test-concurrency=1 the-don-tests/*.test.mjs
node --check public/the-don/arsenal-ui.js
python -m py_compile the-don-tests/arsenal_pin_filter_browser.py
# Serve public on loopback and set a working Chromium executable.
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/arsenal_pin_filter_browser.py
# Repeat with arsenal_pin_candidate_browser.py and arsenal_campaign_pin_editor_browser.py.
```

## Coordination and release

Read-only inspection: main 992dfea289b87ef71f1d5c8d1f72a3321579e101;
the-don-production 31e042f57a09a113cd9ebe2149b812ed5a609d2e.
Parent arsenal: 126 commits ahead, 41 behind production development.
Existing draft PR #266 is open and not mergeable. Separate integration work
is required; no character, face, dialogue, audio, terrain, campaign, casino,
payment, account or unrelated game source is edited here. Read all six
feature workflows and 24 main workflow definitions; no production push
trigger matches the-don-arsenal. THE DON gate targets the-don-release.
Do not dispatch workflows, merge, or deploy. Full repository build, actual
browser/controller/mobile checks, narration, nine-episode end-to-end
playthrough, production integration, physical device and GPU benchmarks
remain pending. This is a tested incremental reserve change, not a release.

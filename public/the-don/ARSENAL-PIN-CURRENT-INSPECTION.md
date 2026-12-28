# THE DON — compare the saved utility with an uncommitted episode candidate
**2026-12-28 · isolated reserve checkpoint. Parent: ef6cce22b5ffe3e2e9ae6aff56d3b1f8049a02c4.**

## Player-facing improvement
The scoped campaign pin editor now shows the current saved choice's actual
chapter allowance and cooldown, or its explicit compatibility restriction,
alongside the pending candidate's corresponding values. Both use the same
canonical chapter-fit rules (including Caretaker check-ins, not interchangeable
with charges). The current model has a dedicated read-only inspection action
when the candidate differs. Players can inspect the two alternatives in turn
without leaving the editor, changing the active episode or writing storage.
An equal candidate hides the redundant action and allowance. Changing the
chapter/candidate or closing the editor releases either model; filtering the
same candidate keeps its existing inspection. The model button is native,
uses the existing accessible opener/focus lifecycle and the existing 44px
editor control style. No new gear, charges, mechanics or progression.

## Checked evidence
- Reconstructed an isolated source fixture from **237 exact parent Git blobs**
  (all staged game source/docs and native/browser test files, package, shared
  input); all hash checks matched. The offline Three.js build fixture also
  matched the repo's r170 blob 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7.
  The shared game-input blob matches main. This is a scoped test, not a full
  production build. Recorded narration is not installed in this fixture.
- Node v24.24.0 parent **266/266** passed. New focused DOM-contract test
  failed on the parent (missing current-model action), and passes on the
  candidate. Candidate full scoped suite **267/267**, zero failures/skips.
  New test exercises 360 role/chapter/candidate combinations, compatible
  and incompatible legacy pins, Caretaker's differing chapter allowance,
  same-choice hiding, candidate/current preview swaps, stale/hidden action
  rejection, filter retention, and zero storage writes.
- Recovered a functioning previously cached Chromium 158.0.8127.0 with
  SwiftShader. Parent's previously blocked filter browser spec now passes
  **2/2** (desktop Don and portrait touch Companion). Updated version
  passes **2/2** on the candidate: actual PBR saved and pending model
  previews, positive triangles, one canvas during swaps/filters, focus
  restoration on close, exact 1/2/3-use chapter labels, 44px model controls,
  nine episode entries, synthetic desktop controller filter activation,
  touch clicks, no horizontal overflow, no uncaught page errors, no writes.
- Existing candidate-preview regression **2/2**: Float Petal rendered
  1,224/320 triangles in detailed/reduced LOD, rotation, synthetic
  controller/touch dismissal and zero writes. Existing campaign pin editor
  regression **2/2**: nine rows, scoped pin/reset, role isolation, reload and
  launch into the chosen episode with the expected initial utility.
  Combined candidate browser sessions **6/6**, scope-limited.
- Syntax checks passed (JS and modified Python). Catalog still **58/58**
  inspectable assets across 12 domains: 33 playable vehicle operations,
  20 selectable utilities, two standard issue and three inspection-only
  concepts. No new mesh, material, texture, context, animation loop,
  dependency or external asset. Measured JS delta +1,468 raw bytes and
  +229 independently gzip-compressed bytes (gzip -n). Neither triangle
  counts nor software WebGL are a physical-device FPS/VRAM measurement.

## Reproduce
Stage the repo-pinned Three.js and shared game-input in public/casino-floor.
Run:
```sh
node --test --test-concurrency=1 the-don-tests/*.test.mjs
node --check public/the-don/arsenal-ui.js
python -m py_compile the-don-tests/arsenal_pin_filter_browser.py
# Serve public/ on loopback; set CHROMIUM_EXECUTABLE to a working binary.
# Run each using THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html
python the-don-tests/arsenal_pin_filter_browser.py
python the-don-tests/arsenal_pin_candidate_browser.py
python the-don-tests/arsenal_campaign_pin_editor_browser.py
```

## Coordination and release
Read-only main be5f80b91e79af0c9e1211b68d0cf542b79bff58 and production
31e042f57a09a113cd9ebe2149b812ed5a609d2e reviewed. Main's shared input and
articulated vehicle, road dynamics, marine and adaptive-quality interfaces
were reviewed; no unrelated physics or map imports. Arsenal parent was
127 commits ahead and 41 behind the separate production development
branch; draft PR #266 remains open and not mergeable. No character,
facial/dialogue, campaign, terrain, audio, account, payment, ledger,
casino or other game files edited. All six arsenal workflow definitions
and 24 main workflow definitions checked: no production push trigger
matches the-don-arsenal; THE DON release gate targets the-don-release.
No workflow dispatch, main merge, production upload or deployment.
Full repository build, coordinated integration, all-nine end-to-end
playthrough, narration, physical phone/controller, screen reader and
hardware GPU performance remain pending. Next priority is safe integration
planning with the production realism branch and physical-release gates,
not bulk imports or a competing implementation.

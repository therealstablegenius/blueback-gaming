# THE DON — interruption-safe equipment and fleet turntable (reserve only)

December 29, 2026, Kansas City. Parent arsenal
`f74bf0204db06f33a5f5060de46ec5e91ae4207f`; foundation
`1c87fde006311308057cfebc6186f38cb372e8e6`; read-only main
`829736141031806d5b3200eb0d256484767776e1`. Before this change the feature
is 161 commits ahead and 42 behind the foundation. Draft PR #266 is open,
draft and unmergeable. No integration, shared runtime/map changes or release.

## Confirmed preview defect and reserve repair

An OS/browser interruption may end a press before the expected pointerup,
pointercancel or lostpointercapture event reaches the turntable. The exact
parent accepted a stale movement after browser blur: Lumen Pulse drew 3
times instead of the expected 2. It could also retain a press when the
capture state changed without an immediately delivered cancellation event.

The existing title-local equipment/fleet preview now cancels its recorded
press on window blur and document visibility loss, refuses new presses
while hidden, and confirms capture on each matching movement. A failed or
unavailable query cannot rotate the asset or retain the gesture; release is
best-effort for that pointer only. The listeners are installed for the
retained renderer and removed on teardown. Explicit pose controls, both
detail tiers, focus/opener contracts, frame cache and context-recovery
behavior are unchanged. No extra context, animation loop, texture, model,
download, shared engine, character, dialogue, terrain or campaign writes.

## Executed evidence

- Reconstructed and hash-verified 113 exact title source/test files from
  the feature ref, plus existing Three.js r170
  (`6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`) and game-input
  (`4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`); no new asset sources.
- Node v24.24.0, parent **353/353** (38.28s). New regression failed
  against the unchanged parent as described above.
- Candidate **354/354** (35.81s), no skips/failures; both edited files
  passed syntax checks. One new regression group covers all 58 original
  models × 5 interruption cases = 290 cases (blur, hidden document,
  capture reassignment, throwing capture query, missing capture query).
  Each verifies no stale draw/pose change, immediate independent fresh
  gesture, same canvas and teardown of lifecycle listeners. Hidden presses
  do not acquire capture. Existing turntable tests cover cancellation,
  two tiers, focus, model/resource disposal and synthetic context loss.
- The title suite revalidated 928 asset camera projections (618,088
  vertices inspected; min fill 0.604; peak 0.8400000000000011 within
  tolerance), all 594 craft × role × chapter course contexts, and all
  nine campaign episodes. Catalog unchanged: 58 original models across
  12 domains; 33 playable vehicles, 20 utilities, 2 standard issue,
  3 inspection-only concepts. Runtime +967 raw bytes / +315 gzip bytes,
  no additional contexts, meshes, textures or continuous frame work.
- Candidate blobs: runtime `d37370137b6dc0568e9ab3efc7ad064a41e92650`,
  test `607e56cd4192af0eb228e4f540fdbaabcb2dcafe`.
  Reproduce with the pinned built-path Three module:
  `node --test --test-concurrency=1 the-don-tests/*.test.mjs`.
- Real desktop/mobile-emulated browser gate not executed: the installed
  /usr/bin/chromium launcher reports /usr/lib/chromium/chromium missing;
  Playwright's managed browser is absent. Synthetic EventTarget/canvas
  tests exercise real CPU model construction, not a physical GPU, browser
  input, user performance/FPS, phone or hardware controller. The combined
  foundation integration, full build/CI and actual release gates remain
  outstanding.

## Map pause: read-only checks, no acquisition or expansion

Read-only HTTP HEAD requests to KC 3D HTML, KC 3D JS, Truth Ave HTML and
/health returned 200 at 16:06 Central. This establishes endpoint delivery,
not complete playable-map boot, navigation, movement or WebGL recovery.

Latest main `829736141031806d5b3200eb0d256484767776e1`:
[Cloudflare run 52615437232](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52615437232)
failed in Build, test and deploy;
[Azure run 52615437205](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52615437205)
failed Test and skipped deploy. Latest
[monitor 52615657601](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52615657601)
reported success (including its smoke step), but provider deployment
inventory and detailed job log contents were unavailable. The source of
the prior packaging omission remains identical: KC 3D imports
kc-on-the-beat.js (source blob `0a9a7073c0572e6a11e7886e40836d1ea34f988a`);
the build script blob `6f64689196fce3af7e49acde3384037bed045295` still
does not list that module. This is the same independently verified
packaging omission as the previous checkpoint, not a new proved crash.
No map code, assets or packaging were changed.

The independent GitHub Actions
[Map worker](https://github.com/therealstablegenius/blueback-gaming/actions/workflows/map-worker.yml)
was still reported **active** at this inspection. Its current source
includes a scheduled geographic acquisition batch and a maps-only push
to main; that is incompatible with the December 29 pause unless the
schedule is disabled. No acquisition/dispatch/run was initiated here.

All six arsenal workflow definitions and 25 main definitions inspected:
none has a production push trigger matching the-don-arsenal; the explicit
DON release gate is on the-don-release. No queued or in-progress GitHub
Actions runs reported at the precommit check; draft #266 is reserve only.
No map coverage, boundaries, geometry, saves, production/main modifications,
force push, release, rollback or deploy. Next: coordinate the divergent
title integration with the realism worker and perform real browser gates
when available; do not treat scoped Node scores as release approval.

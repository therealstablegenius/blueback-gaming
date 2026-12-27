# THE DON — Equipment locker readiness and domain facets (reserve)

2026-12-27 · Isolated development checkpoint, not a release authorization.

## Player improvement

The equipment locker now shows the number of matching equipment entries in every readiness and domain option. Readiness counts hold the current search and domain fixed; domain counts hold the search and readiness fixed. The selected result count is derived from the same canonical matcher. Readiness groups overlap (for example, playable utilities and 3D previews); counts do not imply real-world capability, utility activation readiness, or new playable access. Chapter-compatible utilities correctly include Float Petal only in eligible rescue/escort chapters. Zero-count options remain selectable so controller, keyboard and touch navigation can move out of an empty view. Clear filters restores the complete catalog without writing the role's loadout. Option nodes remain stable, and labels update only when the count changes.

Existing 58 original inspectable equipment entries, 18 equippable fictional utilities (17 chapter-compatible in non-escort/rescue chapters), 33 fictional arcade vehicles, both protagonist/companion roles, and all nine episodes remain intact. No asset imports, altered geometry/LOD, added graphics contexts, extra frame loops, added dependencies, inventory/balance change, character/facial/dialogue/narration edits, real-world operational details, unrelated game or casino changes.

## Executed evidence

- Parent: 0e499e79596b63a657fa1babfc1a28e97888f011. Retrieved and Git-blob-verified 156 scoped source/test files including package metadata and vendored Three.js r170, plus the existing shared input module. Test-only copies at generated paths: Three.js `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`, game-input.js `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`. Neither fixture is part of this commit.
- Native Node v24.24.0, `node --test --test-concurrency=1 the-don-tests/*.test.mjs`: baseline **208/208**, candidate **210/210**. Syntax checks for both changed modules and Python browser test passed.
- New pure test verifies 405 combinations of chapter, search, domain and readiness against the original matcher, every alternative option count, missing model registry and invalid selections. Real UI handlers with DOM doubles verify both roles in all nine chapters, counts update in place, empty-state recovery and no persistence writes. Existing model, controls, inventory, chapter and lifecycle checks still pass.
- Local Chromium 158.0.8127.0, software WebGL2, actual browser campaign fixture: baseline desktop/touch **2/2**, candidate desktop Don and touch-emulated ally in episode 9 **2/2**. Verified both facet counts, zero-count recovery, stable clear, no filter writes, page-width bound, actual 3D preview cleanup, equipped utility activation and persistence, no page errors.
- Re-ran prior fleet search/facet/reset browser test previously blocked by missing system Chromium: **4/4** desktop/touch, standalone and same-origin cave-only embedded. Actual observed detailed/reduced rendered preview triangles: Puffer 1,404/212; Shieldrunner 632/240. Course draw calls: Puffer 48 desktop/29 touch; Shieldrunner 73 desktop/43 touch. Tested synthetic standard-pad reset, pinned inspection, launch guard and local storage unchanged. These are observed render counts, not hardware frame rates.
- Not executed: physical mobile hardware or gamepad, hardware FPS/frame-time budget, audio verification, integrated realism/arsenal full episode playthroughs, deployed production regression or established release gate.

## Coordination and freeze

Inspected main `f8b3d24fd4b2452a52dd4d591fd7f7dab0a33fdf`, production `3c733e5f91278e55f8f64594b7575380b902d237` and current arsenal parent (above). Main contains earlier separate DON assets; production has newer character/companion/narration work. Parent arsenal is 100 commits ahead / 33 behind production; existing [draft PR #266](https://github.com/therealstablegenius/blueback-gaming/pull/266) was not mergeable at inspection. Preserve both workstreams; do not overwrite, force push, merge, or deploy. Reserve integration required before release gates.

Read all six workflow files on arsenal, verified matching production workflow path/blob set, and read triggers of all 23 main workflows. No configured push trigger matches `the-don-arsenal`; dedicated DON gate is restricted to `the-don-release`. Only the arsenal feature branch is authorized for this change; existing PR stays draft. No main/production push or production deployment.

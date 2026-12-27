# THE DON — Hangar filter recovery and availability counts (reserve)

2026-12-27 · Isolated development checkpoint; not a release authorization.

## Improvement
The 33-craft operations catalog now shows result counts alongside all five course-record choices, scoped by the current category and search before applying the chosen record filter. A real zero-ring attempt remains distinct from a missing score. Ring and support goals can overlap; these are independent bests across roles and chapters, not a claim of a joint perfect run. Counts use available local/session scores and never write a record.

A separate Reset filters button restores discovery (all categories, empty search, all records) without changing sorting, quality, role, episode, pinned comparison or the compatible selected craft. Embedded operations reset to cave karts only. Clear search still affects only search. The reset button hands focus to the default category when it disables itself, and a return from a course with no visible selection focuses the reset control. Zero-result views retain the existing launch guard and reference inspection policy. All interface work reuses existing native mobile/keyboard controls and simulated standard-pad menu events.

No new geometry, texture, extra renderer/context, downloads, dependencies, balance/physics, campaign character, facial, dialogue, narration, real-world weapon functionality, casino/ledger/payment or unrelated game changes. Original 58 equipment entries, 18 playable utilities, 33 playable craft, both roles and nine episodes are retained.

## Executed evidence
Base: d2666d8378aeb4c63c5e41b2e0e8773b586d3250. Retrieved 158 scoped text files and matched every Git blob SHA. Test-only Three.js r170 was retrieved from the repository's vendored in-the-margin copy (6bc781491ae24ffd29ee22c8f019cdb67c2c61b7), verified byte-for-byte and placed under the generated casino-floor import path only locally; fixture not included in this commit.

- Node v24.24.0, `node --test --test-concurrency=1 the-don-tests/*.test.mjs`: baseline **206/206**, candidate **208/208**. Focused suite **14/14**. Both touched JS modules pass syntax validation; updated browser Python compiles.
- Added 100 facet/sort/progress combinations for five scopes, including overlapping records, zero-result and cave-only cases. Real event handlers with DOM/renderer doubles cover counts, standard-controller reset, retained comparison, blocked launch, unchanged local records, selected craft, role/episode and UI controls. Added two embedded role/episode reset cases.
- Existing native checks retain 58 previews at both tiers/eight turns, all 33 PBR fleet geometry budgets, 594 vehicle/role/episode core cases, input/pause/replay, disposable preview resources and cooldowns. No new graphics assets or mesh-budget changes; actual frame times not measured.
- Updated desktop/touch/embedded browser regression for counts and reset. Playwright attempted to launch system Chromium, but /usr/lib/chromium/chromium is missing. No browser page opened. Actual browser/mobile layout, WebGL, physical controller, audio, full episode playthroughs and release gate were not executed here.

## Coordination and freeze
Read-only heads: main f8b3d24fd4b2452a52dd4d591fd7f7dab0a33fdf, the-don-production 3c733e5f91278e55f8f64594b7575380b902d237. Main has an older separate THE DON asset set; production has newer character, narration and companion architecture, not this arsenal work. Parent arsenal is 99 ahead / 33 behind production; existing draft PR #266 is not mergeable. Do not overwrite the realism files, rebase, force push or merge. Coordinate reserve integration before release gates.

Read all six workflows on the feature branch, confirmed their path/blob set matches production, and read trigger definitions of all 23 main workflows. None of their push triggers matches the-don-arsenal; the dedicated Don gate is the-don-release only. Existing draft PR remains draft. No production push, publish, deployment dispatch or direct Worker upload.

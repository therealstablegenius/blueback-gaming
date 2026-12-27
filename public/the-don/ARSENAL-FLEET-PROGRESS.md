# THE DON — Hangar course-record navigation (reserve)

2026-12-27 · Isolated feature checkpoint; not a release authorization.

## Player improvement

The existing 33-craft fleet now exposes the available independent best ring score and (for the 12 support craft) best support score on each card. A first-class Course record selector intersects the existing category, text search, and ordering:

- All records (default, unchanged catalog behavior).
- No available course record (missing score; distinct from a real zero-ring attempt).
- Recorded · rings remaining (a recorded ring score below five).
- Recorded · support remaining (an attempted relief craft with a missing or below-five support best).
- Recorded · all bests maxed (five rings and, only for relief craft, five support).

These are existing per-craft **independent** local best scores across roles and episodes, not a report that both goals were earned in a single operation. The records layer already normalizes scores and merges session bests. If reading/saving local records is unavailable, the filter is explicitly described as using available scores only. It does not reset, repair or write the store. Search clearing preserves the new filter.

The selector uses native keyboard/touch behavior and existing standard-controller D-pad select handling. The existing no-result launch guard, visible selection, pinned comparison, exact IDs, lazy PBR inspection and embedded cave-only policy are retained. No new geometry, texture, GPU context, runtime dependency, real-world vehicle specs, real operational procedures, or changes to game balance/physics, episodes, companion/character/facial/dialogue/narration assets or unrelated games.

## Executed evidence

Parent: bfbf5c0b8e4aeb0ca7d04b99224822c677277df3. Retrieved 105 scoped text files from that exact Git tree and verified every blob SHA. Tests use repository-provided Three.js revision 170 (from the vendored in-the-margin copy, SHA 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7) only as a local test fixture for the generated public/casino-floor import. Nothing from the fixture is written to the branch.

- Node 24.24.0: parent **203/203**, candidate **206/206**. Command: `node --test --test-concurrency=1 the-don-tests/*.test.mjs`. Both changed JavaScript modules pass syntax checks.
- New native assertions cover 528 craft/record combinations (33 × 4 × 4), valid category/search/order intersections, cave constraints, read-only status labels and zero-versus-absent scores. The existing real mobility event loop regression now also exercises the actual filter handler, simulated standard-controller D-pad edges, retained pin, stale callbacks, hidden-launch prevention, bad storage and zero implicit writes. DOM and renderer doubles are used for this event-loop test.
- Existing 594 craft/role/episode context coverage, PBR/LOD and resource lifecycle, movement, cooldowns, comparisons and graphics interruption tests still pass. No new rendered asset or triangle count increase; no live frame-time measurement.
- Browser launch was attempted using Playwright's default Chromium and the system Chromium launcher. Both failed before opening a page (missing binaries). Desktop visual fit, touch-device layout, physical hardware/controller, actual WebGL, audio playback, integrated nine-episode end-to-end and full release gates remain unexecuted this run; no claim of browser or production validation.

## Coordination / release

Read-only heads: main 0051c3d4dadbcaaa234429ff7d740672d396eb73 and the-don-production 3c733e5f91278e55f8f64594b7575380b902d237. Parent arsenal branch was 98 commits ahead and 33 behind the production branch; draft PR #266 is open and not mergeable. Production retains newer character and narration architecture; do not overwrite those files, rebase, force push or merge. Next release-relevant work is coordinated reserve integration and fresh full browser/release gates.

All six workflows on the feature and production trees are identical and were read. Feature pushes do not match the production deployment triggers (main, or Azure's build-only azure-** branch); voice pushes are voices only. Main's 23 workflow trigger definitions were also inspected, including the-don-release-only gate. A final main head check at 1fc34f24b4557ebbcb9073777665b7eb8e98a3cf confirmed the exact same 23 workflow paths and blob SHAs. Existing draft PR remains draft. No production push, publish, direct Worker upload, or deployment dispatch.

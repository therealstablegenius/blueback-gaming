# Reserve evidence — fleet row handler continuity — 2026-12-29

Parent: `85155fc7242f096ec73117491d102f2c2d672ec6` on `the-don-arsenal`. This milestone only modifies THE DON's read-only hangar list module and its scoped tests/evidence. No map or geometry data, shared runtime, vehicle behavior or course records, storage protocol, campaign, character, narration, payment or production changes. No new asset imports. The canonical 33-vehicle fleet and equipment catalog remain unchanged.

## Reproduced and repaired

The old same-order refresh recreated 33 click handlers every time, even if the list and record values were unchanged. Also, if a row's nested record node was replaced independently, the cached label could be detached while the renderer continued updating it. Both defects reproduce with the new regression groups.

The candidate keeps one click handler per mounted row and updates a single current callback reference, so the latest selection callback is used without rewriting all handlers. It validates button identity, craft ID, button type, handler identity, child identities and static text before reuse. An invalid row triggers the existing canonical rebuild instead of leaving the list stale. No changes to the existing filter/sort, selected craft, course score wording or focus rules.

## Native test evidence

Node v24.24.0, exact pinned source retrieved via GitHub; byte-level Git blob checks matched the relevant parent module and existing tests. Native Node test runner executed the same seven suites on both parent and candidate with new tests:

```sh
node --test the-don-tests/arsenal.test.mjs the-don-tests/mobility.test.mjs \
  the-don-tests/mobility-input.test.mjs the-don-tests/mobility-readiness.test.mjs \
  the-don-tests/mobility-progress.test.mjs the-don-tests/mobility-hangar.test.mjs \
  the-don-tests/mobility-comparison.test.mjs
```

Parent 41/43: failed both new regression groups. Over 20 unchanged result-list refreshes, 660 handler identity replacements occurred (33 x 20). It also failed to reconstruct a row whose record label was externally detached. Candidate 43/43: zero handler replacements over the same 20 refreshes, current callback selected the correct craft, detached labels/metadata/static text repaired, existing row and focus-double continuity retained, all existing fleet pairs, 12 catalog domains, both roles and nine campaign episode logic, all 594 craft/role/episode auxiliary readiness combinations, filtering, score records and input checks passed. These are native Node tests with DOM doubles where appropriate, not browser frame timings.

Added `the-don-tests/mobility_hangar_dom_browser.py` (Python syntax compilation passed) for an isolated real-DOM desktop keyboard and mobile touch browser regression; this test is **not executed successfully** here because the Chromium binary and Playwright browser cache are missing. Reproduce after installing Chromium:

```sh
python -m playwright install chromium
python the-don-tests/mobility_hangar_dom_browser.py
```

Browser, WebGL, actual mobile/controller hardware, full CI/build, complete live map boot, movement, navigation, asset load and context recovery are not validated by this work. The feature branch has diverged from the current production foundation, so an exact independently validated integration candidate is required before any release.

## Release protection

Read-only inspection: current main at `ae35d3e95b35d56969e3403bc2101511ec133dbc`, production foundation at `1c87fde006311308057cfebc6186f38cb372e8e6`. GitHub reported no queued or in-progress Actions on inspection. Existing shared worker deployment is main-push/manual only; all six workflows on the arsenal branch were inspected, and none has an automatic push trigger matching `the-don-arsenal`. The main release gate targets `the-don-release`, not this feature branch. External Cloudflare deployment state not independently accessible. No production writes, release workflow dispatch, merge or rollback authorized by this milestone.

Separate operational risk: the main Map worker workflow is active and its scheduled job can still commit map changes directly to main, which in turn can trigger the shared worker deploy. This milestone does not change or invoke that workflow.

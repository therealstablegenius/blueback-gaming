# THE DON — chapter-aware native equipment choices (reserve)

December 28, 2026, Kansas City. Tested against arsenal parent
`e670499c353e09d34bfdfa395e2e6291ff8f34ff`.
**Review only. No deployment or merge.**

## Improvement

The native equipped-utility, comparison, and campaign-pin selectors formerly
listed only utility name and domain. Their actual chapter compatibility and
capacity appeared only after a selection; on keyboard, controller or a phone's
native picker this made browsing an unnecessary trial-and-error exercise.

- All three lists now place concise chapter allowance immediately after the
  existing equipment name, followed by the domain (e.g. `Float Petal · 2
  charges · Rescue` or `Float Petal · Unavailable here · Rescue`).
- Caretaker reflects one or two check-ins, according to the existing canonical
  chapter rule. The pin editor uses the episode being edited, rather than the
  active mission episode. Main and comparison selectors retain active fit.
- No choice is disabled, reordered, or removed (except the existing
  comparison's omission of the equipped item). Incompatible gear can still
  be inspected or saved as a role preference for other chapters; the existing
  chapter-aware new-pin guard still prevents incompatible pins. No additional
  storage accesses, writes, gameplay inventory changes, or automatic equips.
- Labels update on existing briefing events and only rewrite text if needed.
  No new dependencies, assets, textures, shaders, draw calls, network calls,
  or runtime animation loops. Original fictional catalog remains unchanged.

## Evidence and remaining gate

- 109 exact source/HTML/CSS/native-test/selected-document blobs were acquired
  at the named parent and their Git object hashes matched. Three.js 0.170.0
  was recovered from the local package cache and checked against the
  established vendored blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`.
- Parent: **260/260** scoped native checks passed (13.79 seconds).
  New real UI-handler contract test failed on the unchanged parent, then
  passed on the candidate. Candidate: **261/261** (16.38 seconds).
  Command: `node --test --test-concurrency=1 the-don-tests/*.test.mjs`.
- 3,942 option label cases cover both roles, all nine active chapters,
  all available comparison choices, and all nine edited chapter choices.
  Additional repeated checks cover active/editor independence, stable order,
  no writes, continued incompatible choice inspection, and the pin guard.
  UI tests use the native EventTarget/element contract, not a physical browser.
- JS syntax and Python browser test compilation passed. Added explicit
  chapter-picker label assertions to the existing paired desktop/controller
  and portrait-touch browser regression. Launch attempted with both
  Playwright Chromium and the system Chromium wrapper; actual executables
  are missing. No browser page, WebGL render, physical device, hardware
  controller, or screen-reader check completed. Full release gates pending.
- Canonical recount: **58** original inspectable designs in **12** domains:
  33 playable vehicle operations, 20 playable utilities, 2 standard issue
  and 3 inspection-only concepts. No new art or GPU performance claim.
- Separate existing benchmark script cannot currently resolve its
  `arsenal-reference.js` import; this is independent of the picker change.
  No new facet benchmark result claimed here.

Main and production-development references were inspected and workflows
checked: six feature workflows, same six on production-development and 24
current main workflows. No production push trigger matches
`the-don-arsenal`. Dedicated release gate targets `the-don-release`.
The existing draft review #266 is targeted at production-development; keep
it draft. Do not merge or overwrite character, face, dialogue, narration,
campaign, or unrelated files. Controlled integration with the realism branch
and all nine desktop/mobile/controller chapter playthroughs remain necessary.

Pre-commit readback: main `90ce7f65162166b4ef2cfedc5dc175038f6f3964`;
production-development `31e042f57a09a113cd9ebe2149b812ed5a609d2e`
(realism worker's separate palm environment change; workflows unchanged);
arsenal `e670499c353e09d34bfdfa395e2e6291ff8f34ff`.
No overlap with that worker's changed files; production campaign blob
`b1d38e5d38679508a349b490212c0e98b0d7f39b` is unchanged.

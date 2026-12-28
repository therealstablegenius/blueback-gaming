# THE DON — active pin and inherited-default fit (reserve)

December 28, 2026, Kansas City. Parent: `15f3cac43efa403930a9099d58776b3bb5dfc5f4`.
**Review only. Do not merge, publish or deploy.**

## Improvement

The active mission briefing previously let players pin an inherited utility
that is unusable in that very episode, although the comparison's episode-only
Pin and the campaign pin editor both require chapter compatibility for new
pins. Further, the active and campaign-editor reset actions did not say when
the inherited role default would be unusable in the selected chapter.

- The active **Pin to episode** button now disables for an incompatible
  inherited utility, and its handler validates canonical chapter fit again
  before closing a preview or writing. An incompatible shared role default
  remains a valid saved preference for other episodes; no implicit rewrite.
- Both **Use role default** controls now explicitly name the inherited utility
  and report its actual chapter fit, even when the editor is comparing a
  different candidate. A player can still deliberately clear an existing
  pin, including an incompatible legacy pin. If clearing leaves the active
  scope button disabled, focus goes to the existing loadout selector.
- This describes the active briefing snapshot, not a guarantee against
  simultaneous edits from another tab. The existing session storage merge,
  main selector/catalog/explicit comparison Equip behavior, inventory,
  cooldown, mission readiness, role and episode boundaries are unchanged.

Purely fictional game mechanics; no external assets, real sensor access,
operational content, character/facial/dialogue changes, new meshes, shaders,
dependencies, draw loops or network requests. The only runtime edit is
`arsenal-ui.js`, event-driven and using existing canonical chapter rules.

## Executed evidence

- Exact scoped snapshot: 107 source/HTML/CSS/JSON/package/native-test blobs
  and existing browser test blob matched the arsenal parent tree. The
  original Three.js 0.170.0 build was recovered from the local npm cache
  and matched the repository's existing vendored Git blob
  `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`.
- Node 24.24.0: all 65 native test files, parent **258/258** passing. Two
  added actual UI-handler contract tests failed on the unchanged parent
  (missing scope/reset fit information), then passed on the candidate.
  Candidate scoped native suite: **260/260** passing.
- New assertions cover **360** distinct role/chapter/utility scope cases,
  disabled and injected click handling, no write/no preview close when
  a new pin is incompatible, explicit compatible pin/clear round trips,
  preservation of other-role/episode preferences and unrelated storage
  fields, reset forecast for the actual default versus inspected candidate,
  legacy pin removal, and focus when clearing makes the control disabled.
- JavaScript syntax and extended Python browser test compilation passed.
  Browser launch was attempted; neither Playwright's headless Chromium
  executable nor the system Chromium binary is installed. No actual page
  or WebGL render was reached; desktop/touch/controller browser behavior,
  screen-reader, real-device/frame-time, integrated all-nine playthrough and
  whole-repository release gates are still unverified this pass.
- Canonical catalog recount: **58 unique inspectable original designs** in
  12 domains: 33 playable vehicle operations, 20 selectable utilities,
  2 standard-issue items, 3 inspection-only concepts. No increase in
  catalog size or new visual asset claimed. No GPU performance claim.

Reproduce: `node --test --test-concurrency=1 the-don-tests/*.test.mjs`.
With a built loopback fixture and installed Chromium, use
`THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html python the-don-tests/arsenal_campaign_pin_editor_browser.py`.

## Integration and freeze

Main inspected read-only at `3e026d6cf554636a8c4b33b15fa383492a64bdef`;
production-development at `1b27fc0425a3dd01dc2c200fae58af28c51f10a7`.
Both were rechecked before commit. Arsenal parent is 119 ahead and 40 behind
production-development, with unchanged campaign blob on all three refs.
Existing draft PR #266 targets production-development. The realism worker's
character, facial, dialogue and narration paths are untouched; no merge,
rebase or competing implementation. Six feature and 24 current main workflow
definitions were checked: no production push trigger matches
`the-don-arsenal`; dedicated release gate targets `the-don-release`.
Outside-host deployment automation is not inferred. No main/production
push, deploy, publish or dispatch. Keep this reserve milestone separate
from the eventual combined candidate and verify both branches together
before the established release gate.

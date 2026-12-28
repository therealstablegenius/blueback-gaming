# THE DON — fresh-attempt inventory boundary and realism integration handoff
**2026-12-28 · reserve only**

## Verified change
The arsenal now exports `attachUtilityInventory(state,id)`, a one-use,
fresh-attempt boundary. The existing arsenal campaign initializer calls it
instead of assigning inventory inline. It attaches the canonical inventory
only to a mutable, fresh playing attempt with a valid role and an episode.
It refuses an existing inventory (even before the first simulation tick),
paused/terminal/advanced attempts, invalid roles and nonextensible objects.
This prevents a repeated initialization from restoring spent charges or
replacing a utility mid-attempt. It does not read or write storage, clone
the actor, alter movement, consume RNG, change a mission, or touch narration.
The inventory selection, allowance, cooldown, debrief and gameplay effects
remain the existing canonical ones. An unknown selection retains the existing
role-default fallback. No new asset or dependency is needed.

## Read-only coordination snapshot
- Main: `f85922c5a0c1d6efc2952a78633ff5979992b2e5`.
  Main already has an earlier arsenal, mobility, Director Cam and character
  implementation; do not use this branch to overwrite those or other games.
  Its shared input is the same blob (`4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`).
- Realism/production development: `1c87fde006311308057cfebc6186f38cb372e8e6`
  (original cleated cargo, palms, character and recorded narration).
- Arsenal parent: `fa907536b975b4dcf1683cdf972d3409f4f31e8f`;
  actual common ancestor `1eb618f910fb102f66a0f7b66dd0f7a9237a9ce1`.
  Parent was 128 commits ahead / 42 behind production development.
- Comparing changes from that ancestor exposed exactly five shared changed
  paths. Read all three versions of these exact source blobs and dry-ran
  `git merge-file -p` into disposable local files, **not a merge or branch write**.

| Shared file | Conflict blocks | Coordinated integration requirement |
| --- | ---: | --- |
| game-core.js | 1 | Preserve production state and companion recovery/follow rules; call the new inventory adapter once on the fresh attempt. Integrate Bridge Guard's game-only damage modifier with existing recovery semantics. |
| game.js | 3 | Keep production narration, caption priority, character and recovery presentation; connect briefing selection to the actual episode, activation, debrief, menu controller, cave lifecycle and HUD; do not replace the boot loop. |
| index.html | 3 | Combine the loadout/preview, cave and utility controls with the production recovery/spirit/result presentation; unique IDs and correct accessible names. |
| render.js | 5 | Preserve production character rig, recovery ring, palms and crates; add only the arsenal's owned preview/utility rendering, resource disposal and cave features. Do not replace production art with old silhouettes. |
| the-don.css | 1 | Retain both sets of responsive rules with explicit HUD/overlay layout testing. |
| **Total** | **13** | Not safe to merge automatically. |

The candidate still produces one game-core conflict; no conflict markers or
dry-run outputs are shipped. Campaign source hash
`b1d38e5d38679508a349b490212c0e98b0d7f39b` is identical across the
ancestor, production, arsenal and main. Existing draft PR #266 was open
and not mergeable during review. This checkpoint does not resolve all five
shared files or perform a combined build. The adapter is a narrow testable
seam; later coordinated integration must preserve the actual production
core, not copy the arsenal's older core wholesale.

## Test evidence
- Parent scoped Node tests: **267/267**. New test initially failed on the
  unmodified parent (missing adapter). Candidate scoped Node tests:
  **270/270**, no failures or skips. New tests exercise 9 episodes × 2
  roles × 20 utilities (360 cases), preserving state/actor/object/RNG
  references, compatibility and fresh-attempt-only behavior, no charge
  refill, default fallback, no mutation on invalid/terminal state.
- Optional integration test executed with the **actual, unmodified**
  production game-core blob
  `73a6b7e9b2aad3d015aae6e2db53483ce4d4e336`. Six focused tests passed,
  including 360 additional production-core states with the new arsenal
  adapter (720 combinations across both cores). Tested both roles against
  actual production revival progress: an out-of-range MedSling doesn't
  change recovery; successful recovery resets existing reviveProgress,
  consumes one charge and records one recovery without ordinary healing.
  Production-core Bridge Guard damage integration is **not** exercised
  by this contract because production does not yet call that modifier.
- Candidate real loopback Chromium 158.0.8127.0/SwiftShader campaign pin
  editor: **2/2** (desktop Don + portrait touch Companion), 9 rows, no
  implicit storage writes, compatibility review, scoped pin/reset, role
  isolation, reload and launch with the expected initial utility.
- Test fixture: 119 exact parent source/test/workflow blobs checked
  (117 unchanged and 2 original edited files), plus the exact shared
  input blob and Three.js r170 blob
  `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`. No downloaded new art or
  narration; the arsenal fixture has only its existing narration manifest.
- Catalog: **58/58 inspectable original entries**, 12 domains (33 separately
  playable fictional vehicle operations, 20 selectable utilities, two
  standard issue, three inspection-only concepts). No added models,
  textures, shader loads, contexts, frame loops, or dependencies. Two runtime
  files changed, +681 raw bytes / +251 independently gzip-compressed bytes
  (gzip -n); no physical-device FPS/VRAM claim.

## Reproduce
From a staged arsenal checkout, with the existing pinned Three.js and
shared game-input available beneath public/casino-floor:
```sh
node --test --test-concurrency=1 the-don-tests/*.test.mjs
node --check public/the-don/arsenal.js
node --check public/the-don/game-core.js
# Optional: point at a read-only copy of the exact production game-core.js.
THE_DON_PRODUCTION_CORE=/absolute/path/game-core.js node --test the-don-tests/arsenal-integration-contract.test.mjs
# Serve public/ on loopback and set CHROMIUM_EXECUTABLE as needed.
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html python the-don-tests/arsenal_campaign_pin_editor_browser.py
```

## Reserve gate
Main's 24 workflow definitions and arsenal's 6 were reviewed at the
pinned heads; none has a production push trigger matching
`the-don-arsenal`. The dedicated release gate targets `the-don-release`.
Do not dispatch workflows, merge production/main or deploy. Existing draft
PR is review-only. Next: jointly reconcile the five shared entry files in
an authorized reserve integration, run both complete scoped suites and
all-nine paired campaign playthroughs with recorded narration, resource
lifecycle, physical phone/controller and hardware GPU tests, then the
established release gates. Full repository build and combined browser
playthrough remain unexecuted. No character, facial, dialogue, terrain,
narration, casino, payment, account, ledger or other game files were edited.

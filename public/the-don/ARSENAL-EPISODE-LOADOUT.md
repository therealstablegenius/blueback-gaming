# THE DON — episode-specific utility loadouts (reserve)
December 27, 2026 · Parent `c5cea1cb1a707d455a5df10a5081242a45938dbf`.

## Player-facing checkpoint

Both protagonist and companion can now keep a role-wide default utility or
explicitly pin a different choice to any one of the nine campaign episodes.
Select **Pin to episode N**, then select, compare/equip, or equip from the
existing searchable catalog. **Use role default** removes only that episode's
pin. The briefing reports scope and names the role default when pinned. No
extra slot, inventory capacity, cooldown, character ability, or score is
created. Existing chapter-fit warnings remain authoritative, including
Float Petal's survivor-only availability and Caretaker's capacity.

The same local loadout record preserves legacy Don/ally role defaults; an
optional episodeOverrides object holds at most 18 recognized role/chapter
slots. Explicit edits refresh the latest readable record and merge only the
pending pin edits, preserving unrelated slots and metadata. Denied or
malformed reads never overwrite a record; failed persistence leaves the
selection and pending deletion available only in the session until a later
successful write. Reading a briefing does not write preferences. The old
default-only writer also retains episode data. This is local convenience,
not account sync or transactional cross-device synchronization.

The new native button uses the existing keyboard menu, controller navigator,
touch-sized controls and preview close/focus path. The game, roster, facial
rig, dialogue, narration, terrain, campaign, vehicle, physics and renderer
files are unchanged; no additional code executes per simulation frame.

## Exact test evidence

- Scoped source mirror: 108 fetched branch files hash-matched to the
  parent Git blobs, including all existing Node tests. The shared Three.js
  r170 blob 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7 and Blueback input blob
  4b86115c18a3ec456b8ac33fc3445f1d6ce1d881 were staged only as local test
  fixtures. The empty-recording narration manifest also matched its blob.
- Node 24.24.0: parent **224/224**, candidate **230/230**. Command:
  `node --test --test-concurrency=1 the-don-tests/*.test.mjs`. New cases
  test all 324 utility/chapter/role combinations using the actual inventory
  constructor, legacy defaults, cross-tab sequential updates, denied/corrupt
  storage, pending deletion, invalid inputs and reload via a new session.
  The actual briefing event handlers are exercised with lightweight DOM
  doubles for all 18 chapter/role contexts, plus the real controller
  navigator's Down/A actions on the newly generated button. The catalog,
  comparison, pin/unpin, ownership and unchanged default assertions pass.
- All existing 58 catalog/tier, 33-vehicle fleet, nine-episode campaign,
  companion, debrief, PBR/LOD and controller unit checks remain passing.
  Both changed JS sources pass `node --check`; new Playwright test passes
  Python compilation.
- Wrote a loopback real-browser test for desktop keyboard, synthetic standard
  controller and portrait touch, including persistence, catalog, comparison
  and actual fresh mission activation. **Attempted but blocked before page
  launch**: /usr/bin/chromium is a launcher for a missing binary; the
  Playwright cached Chrome path is absent too. Do not claim any live browser,
  WebGL, layout, physical controller, phone or full campaign completion
  evidence for this change. Actual audition of narration and integrated
  release tests remain unexecuted.

## Asset and performance boundary

58 existing original catalog entries across 12 domains (18 playable
utilities, 33 vehicle operations, two standard issue, five inspection-only
prototypes). Reuses the canonical catalog, PBR and two-tier LOD models,
existing preview, arena and input systems, rather than importing or
duplicating assets. No geometry, draw-call, texture, storage service,
external asset or audio addition. Two changed runtime modules: +3,906
raw bytes / +1,030 summed deterministic gzip bytes. Pin and persistence
work occurs only at briefing/edit boundaries. No hardware timing or FPS
gain is claimed.

## Reserve coordination

Main `e521f503136b91015325190365127b22e1858901` and production foundation
`1eff67da19f67403d98907727d71204bb0b73a23` reviewed read-only. Campaign
script and regional map identities match all three branches. The arsenal
parent is 107 ahead / 35 behind the production foundation; existing draft
PR #266 remains nonmergeable. Preserve the realism worker's newer
character and narration architecture; no force-push, foundation merge or
shared gameplay entry rewrite in this checkpoint. Next priority is a
separate coordinated reserve integration review and real browser gates.

Inspected all six feature/foundation workflows and 23 main workflow triggers.
Deployment push triggers target main (Azure also checks azure-**), voice
worker targets voices and release validation targets the-don-release. No
declared production push trigger matches the-don-arsenal. No changes to
workflow definitions, main, production, gallery, Worker or unrelated games.

## December 28 — preserve forward-version role preferences during scoped edits

The previous session writer normalized both root role defaults on every save.
An unknown utility ID or opaque future-format role value was displayed using
the safe fallback, then silently replaced even when the player only pinned a
chapter, removed a pin, or equipped the other role. Keep the existing
recognition/fallback policy for display and gameplay; write a root role value
only when that role has a pending explicit change, or its legacy default
field is absent (preserving initialization compatibility). Unknown existing
values and unrelated episode pins/metadata remain intact; an explicit role
equip can still replace its own stored value. No extra inventory, account
sync, asset, draw call, dependency, frame work, or campaign change.
Runtime source delta: +316 characters, only at the save boundary.

- Exact feature parent `f99759e82b4b5e5d46fc834dbb03ee77aa6a987c`.
  Eight relevant connector-fetched source/test/document blobs matched its
  recursive Git tree identities. All four runtime modules and both scoped
  test files executed in an isolated V8 fixture harness, translating ESM
  imports/exports and using synchronous assertion/test adapters; **not Node
  CI or a real browser**. Parent **16/18**, candidate **18/18** executed
  groups; two added regression groups fail on the parent and pass the
  candidate. One existing vehicle-link test was skipped on both because
  the V8 workbench has no URL/URLSearchParams. Tests include the existing
  360 utility × role × episode launch/pin/unpin cases, six role/opaque-value
  cases, denied-write recovery against newer unrelated roles/pins, and
  existing utility state tests. The loopback desktop/touch browser spec now
  seeds an opaque other-role preference and verifies it through equip,
  role switching and reload. Browser suite, Python compilation, full Node
  test suite, build, physical controller/phone, WebGL and hardware frame
  timing not run (execution workspace unavailable).
- Runtime catalog count verified: 58 items in 12 domains, 33 separate
  vehicle operations, 20 utilities, two standard-issue and three
  inspection-only. This checkpoint did not add or render models.
- Main `aa9c7e71be082f25d4fd9b4d5ada5dd909249f4c`, production
  `1c87fde006311308057cfebc6186f38cb372e8e6` and feature rechecked;
  campaign/map blobs match all three. Feature parent ahead 138 / behind
  42, draft PR #266 remains nonmergeable; independent production render
  and character/core changes must be reconciled in a coordinated reserve
  checkout before release. No such merge attempted. All six feature and
  six foundation workflow definitions and 24 main trigger headers reviewed;
  no production push trigger matches the-don-arsenal. No main or production
  ref, character, campaign, renderer, workflows, other game, account,
  casino, ledger or payment changes. No deployment or release certification.

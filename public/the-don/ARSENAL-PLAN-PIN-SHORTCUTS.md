# THE DON — Direct episode pin editing (reserve only)
**28 December 2026 · arsenal feature milestone**

## Player-facing improvement

The nine-episode plan already showed the effective utility and its model for
each role/chapter. Previously a player reviewing another chapter had to open the
general editor and choose the chapter again. Each row now exposes **Set episode
pin** or **Edit pin** (with an episode-specific accessible name). Its shortcut
opens the existing one-slot editor, preselects that exact chapter and effective
utility, and focuses the utility selector. The existing fit/cooldown/allowance
review and deliberate Save/Reset gates are unchanged. No new pin is saved as
part of navigation, inspection or cancellation.

The editor has a local return button that restores focus to the specific live
row, including after the plan has re-rendered on Save/Reset. The generic editor
still opens the current briefing chapter and returns to its own toggle. Returning
to a row does not launch the chapter or change the active briefing. Closing the
plan clears its row/edit references; obsolete or collapsed row controls cannot
retarget an editor. Opening the row editor closes only a plan-owned inspection.
The existing native button and select contract supports keyboard, touch and
synthetic standard controller input; the controller's global Back mapping has
not changed. The editor keeps its existing scoped persistence, compatibility
validation and session-only error behavior.

## Asset and footprint verification

The canonical catalog recount on this branch is 58/58 model-inspectable
entries across 12 domains: 33 playable vehicle operations, 20 playable utilities,
two standard-issue items and three inspection-only concepts. The catalog,
inventory, game state, original PBR/LOD meshes, animation/vehicle adapters,
campaign, regional atlas, and audio files are unchanged. No new geometry,
textures, external assets, renderer or simulation loop was added. Runtime
change is confined to arcade briefing UI: +1,749 raw JS bytes, +428 gzip bytes
(using gzip -n independently on each source). The additional nine native
buttons are constructed only when the optional plan is opened; all new work is
event-driven. Source size is not an FPS claim.

## Test evidence

Pinned feature parent: 9865c980071e3c8b9a7ea07b9e4926c8cdc7384d.
Scoped checkout via repository file reads; relevant unchanged contents were
matched against Git blob identities (shared Three.js r170
6bc781491ae24ffd29ee22c8f019cdb67c2c61b7 and game-input
4b86115c18a3ec456b8ac33fc3445f1d6ce1d881 reused). This was not a full repository
build.

- Node v24.24.0 parent: 263/263 native tests. Added UI contract failed on the
  parent as expected (no local editor return action). Candidate: 264/264
  native tests, no failures or skips. New test checks 162 role/active
  briefing/chapter row activations, exact effective choice, zero write
  navigation, independent scoped save/reset, active briefing retention, stale
  detached buttons, plan-scoped preview closure, exact live-row return focus
  and generic close. Existing mesh, inventory, mobility and episode regressions
  remain green. JS syntax and Python compile checks passed.
- Actual localhost Chromium 158.0.8127.0 with software SwiftShader. Two
  new cases: Don in active chapter 3 edits chapter 4 (Float Petal) with a
  synthetic standard controller, Companion in active chapter 1 edits chapter
  6 (Sable Kit) with portrait 390x844 emulated touch. Tests verify no write
  on cancel, explicit chapter-only save/reset, unchanged active utility and
  unrelated role/default fields, return focus after DOM replacement, detached
  action guard, nine 44px row controls, no horizontal overflow, zero extra
  preview canvases, zero uncaught page errors. The initial browser attempt
  failed to reach a separately started fixture server; same-command
  loopback server rerun successfully exercised actual app code. Narration
  media were not staged or tested.
- Four pre-existing localhost Chromium cases also passed (total 6/6):
  plan inspection in both role/device modes, confirming Trace Gloves
  336/216, Glyph Key 612/180, Float Petal 1,224/320 and Sable Kit 404/152
  rendered high/low triangles with exact opener focus restoration, plus
  the existing campaign pin editor on desktop and portrait, including
  incompatibility review, reload persistence and role-specific launch.
  Counts are specific model triangle draws, not whole-game frame rates.

Reproduce after staging shared build assets, at a loopback-only URL:

```sh
node --test --test-concurrency=1 the-don-tests/*.test.mjs
node --check public/the-don/arsenal-ui.js
python -m py_compile the-don-tests/arsenal_plan_pin_shortcuts_browser.py
THE_DON_BASE_URL=http://127.0.0.1:8792/the-don/index.html \
  CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/arsenal_plan_pin_shortcuts_browser.py
# Same environment: arsenal_plan_inspection_browser.py and
# arsenal_campaign_pin_editor_browser.py for regressions.
```

## Reserve coordination

Read-only main at 992dfea289b87ef71f1d5c8d1f72a3321579e101 and
production-development 31e042f57a09a113cd9ebe2149b812ed5a609d2e.
All three have exactly the same campaign and regional map blob IDs;
production-development and main have independent character and renderer
revisions. Against the current production-development branch, the feature
parent compared as 124 ahead and 41 behind. Existing draft PR #266 is open
and reported not mergeable. No character, face, dialogue, narration,
terrain, campaign, casino, ledger, payment, account or other game file is
part of this checkpoint. Reconcile and test both workstreams on a separate
authorized integration branch; do not discard either.

Read all six feature and 24 main workflow definitions: no production push
trigger matches the-don-arsenal; THE DON gate exclusively targets
the-don-release. No deployment or release gate dispatch. Only the isolated
arsenal ref may advance with this commit. Remaining gates: full repository
build and production integration, real phones/controllers/assistive
technology, actual GPU frame-time/VRAM benchmarks, complete nine-episode
browser playthrough and narration/audio. Keep in reserve.

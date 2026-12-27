# Campaign utility pin editor — reserve checkpoint, 2026-12-27

**Do not merge or deploy.** The isolated `the-don-arsenal` branch is the only
write target. This is a briefing/loadout improvement, not an integrated release
candidate. Base: `95aad695ae1a8e1aaf0fc8f13d6d6e6717f1cfb4` (existing nine-episode
read-only plan). Main and `the-don-production` were read for coordination.

## Player-facing improvement

- The optional nine-episode review remains read-only until **Edit episode pins**
  is opened. Choose any of the nine fictional episodes and one of the existing
  18 utilities. Review the actual chapter fit, per-attempt capacity, cooldown,
  current choice and whether it is inherited or pinned.
- A distinct **Pin for episode N** action persists just the chosen role/chapter
  slot; **Use role default for episode N** removes just that pin. Neither
  browsing nor closing the editor saves a candidate. No new unlock, charge,
  effect, inventory, renderer, asset, or mission launch is introduced.
- A new incompatible pin is disabled in this editor. Old incompatible pins
  are still faithfully displayed, not silently changed, and can be removed.
  Native selects remain navigable across all options (including incompatible
  choices) so controller left/right does not get trapped.
- Selecting another chapter in the editor does not navigate the campaign.
  When the current chapter's selection changes, the actual briefing selector,
  preview label, comparison and catalog equip markers synchronize. The existing
  storage session preserves separate role/episode edits and merges pending
  scoped changes; failed writes are explicitly marked session-only.
- Native select/button controls reuse the existing keyboard, touch and
  controller menu path. The editor is above the nine-row list, collapses on
  plan/briefing exit, and returns focus to the utility selector after mutation.

## Reuse and performance

Catalog recount using the committed model/canonical fleet adapters: **58/58
inspectable assets**, 33 playable vehicle operations, 18 playable utilities,
2 standard-issue items, 5 inspection-only concepts, across 12 domains. No
equipment or geometry added this pass. Existing Three.js PBR/LOD, preview,
vehicle dynamics and control implementations remain byte-identical. Review
and edits are event-driven, not part of the simulation or animation loop.
The runtime change is only `arsenal-ui.js` (+4,833 bytes) and
`the-don.css` (+526 bytes), 5,359 source bytes combined; no textures, meshes,
GPU contexts or dependencies added. No device-GPU FPS claim.

## Executed checks

Pinned source snapshot: 98 unchanged local source/test blobs matched the
remote parent SHA. Three.js 0.170.0 was staged from the cached npm tarball,
matching the repository's pinned package version and build-copy contract.
This was a scoped test snapshot, not a full-repository release build.

- Parent native suite: 232/232 passed.
- New actual DOM-contract test against unchanged parent: failed as expected
  (editor controls absent). Candidate scoped suite: 234/234 passed;
  catalog/UI suite: 27/27; focused plan/editor contracts: 3/3.
- New coverage verifies 324 distinct role/chapter/utility previews with zero
  writes, canonical fit/allowance/cooldown, explicit scoped save and reset,
  current briefing synchronization, independent opposite role, concurrent-tab
  field preservation, storage-denied session-only mode, editor closure,
  controller A invoking the native save path, and no implicit mutation.
  Existing tests also cover fresh inventory on both roles/all nine episodes,
  canonical vehicle/utility model geometry, LOD and disposal.
- `node --check public/the-don/arsenal-ui.js` passed; new browser script
  parsed with `python -m py_compile`.

### Reproduction

From a full checkout with dependencies installed, copy the build's shared
Three.js into the local test path as established by the release gate
(`public/casino-floor/three.module.js`), then run:

```sh
node --test the-don-tests/*.test.mjs
node --test the-don-tests/arsenal-catalog-search.test.mjs
node --check public/the-don/arsenal-ui.js
python -m py_compile the-don-tests/arsenal_campaign_pin_editor_browser.py
# Serve built assets at loopback only; with Chromium installed:
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  python the-don-tests/arsenal_campaign_pin_editor_browser.py
```

### Unexecuted / blocked

The new desktop synthetic-controller and portrait touch-browser regression
was attempted twice, but Playwright's Chromium headless executable is absent
and the system Chromium wrapper points to a missing binary (exit 127).
No page or WebGL context was launched. Physical mobile/controller, live
rendering, FPS, rendered layout, audio and full nine-episode playthrough
remain unverified in this pass. Full repository release gate not executed.

## Integration and freeze

At checkpoint inspection the arsenal branch was 109 commits ahead and 36
behind `the-don-production`, with a divergent character/narration path.
Production included the realism worker's latest iris/eye change
(`b18c3d7caa3b27059e15eb212aaa05865f8f714d`). Main was
`fbe1f9d9f92b07cab10eed0bd965d95be38c0ea4`. The work here touches no character,
facial, dialogue, narration, campaign, graphics mesh, account, payment, casino
or other game files. The existing draft review is #266; reconcile shared
files on an authorized reserve integration branch before any release.
The six arsenal-branch workflow definitions were inspected: push branches
are main, azure-**, or voices; none matches the-don-arsenal. The current
main release-gate workflow exclusively targets the-don-release. No deploy
workflow or manual dispatch was requested. Do not merge or publish.

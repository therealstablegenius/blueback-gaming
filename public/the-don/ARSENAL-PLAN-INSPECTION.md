# THE DON — nine-episode equipment inspection (reserve)

December 28, 2026, Kansas City. Review only; no deployment.

## Player improvement

The optional nine-episode loadout plan now has one **Inspect 3D model**
action per episode. A player can review the actual assigned utility,
including an episode-specific pin or an incompatible legacy preference,
without changing the active briefing, role, inventory, pin, filters or
mission. Opening uses the existing shared PBR/LOD inspection turntable.
No implicit preview allocation occurs when the plan opens. Explicit
dismissal returns focus to the exact episode's action, while collapsing
the plan disposes its own preview and old row buttons cannot reopen it.
The compact plan buttons have a 44-CSS-pixel minimum height, meaningful
episode-specific accessible names and wrap within their existing cards.

The catalog remains 58 original inspectable items across 12 domains:
33 playable vehicle operations, 20 selectable utilities, 2 standard
issue assets and 3 inspection-only prototypes. No new mesh or texture,
additional rendering context, libraries, animations, external assets,
mission mechanics or production dependencies. The 9 buttons are
created only on opening the optional plan. The runtime JS/CSS change is
1,657 additional uncompressed bytes (+357 gzip bytes when compressed
separately); this is an interface footprint, not an FPS or network gauge.

## Verification

- Pinned feature parent `978732e4813c7817cb3c6c69070c0e7f962af18e`.
  Verified 179 scoped source/map/test files against Git blob identities,
  including unchanged renderer and core logic. Existing Three.js r170
  module `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and shared input
  `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881` were reused for the local
  fixture. No narration audio playback certification in this run.
- Node 24.24.0 parent 262/262 native tests; candidate **263/263** passed,
  0 failures or skips (12.75s). The new test fails on the parent and
  passes on the candidate. The UI contract checks 162 read-only plan
  activations across both roles, nine active briefings, and all nine
  plan rows; exact item identity, accessible labels, zero writes, and
  stale/collapsed opener guards. JS syntax and Python compile pass.
- Actual localhost Chromium 158.0.8127.0 with SwiftShader: **2/2** new
  browser scenarios passed. Desktop synthetic standard controller
  (Don active episode 3) inspected the assigned Trace Gloves in
  episode 1 (336 detailed / 216 reduced rendered triangles) and Glyph
  Key in episode 2 (612 / 180). Portrait 390x844 touch emulation
  (Companion active episode 1) inspected Float Petal in episode 4
  (1,224 / 320) and Sable Kit in episode 6 (404 / 152).
  Both verified single lazy preview canvas, detailed/reduced LOD,
  exact row focus return, collapse disposal, stale detached action
  rejection, 44px touch targets, no horizontal overflow, unchanged
  loadout bytes and zero uncaught page errors. These are specific
  rendered-model triangle counts, not frame time or whole-game FPS.
  Initial browser launch used an unavailable system Chromium wrapper;
  a second attempt lacked the SwiftShader libraries and failed to boot.
  The successful rerun used the existing complete Chromium/SwiftShader
  executable with actual branch assets.
- Existing equipped-locator and campaign-pin-editor loopback suites also
  passed **4/4** additional desktop/controller and portrait/touch cases:
  matching and empty catalog filters, exact inspection focus, incompatible
  preview, explicit scoped pin/reset, role isolation, reload and mission
  launch. No extra previews or implicit loadout writes.

Reproduce with a built static fixture containing the repository's shared
Three.js and game-input:
```sh
node --test --test-concurrency=1 the-don-tests/*.test.mjs
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/arsenal_plan_inspection_browser.py
```

## Coordination and remaining gates

Read-only main inspected at `992dfea289b87ef71f1d5c8d1f72a3321579e101`,
production-development at `31e042f57a09a113cd9ebe2149b812ed5a609d2e`.
The three inspected trees have identical campaign and regional-map blob
IDs; production's independent renderer and character runtime differ.
No character, facial geometry, dialogue, narration, terrain, campaign,
casino, ledger, payment, account or unrelated game files were edited.
The existing draft PR #266 targets production-development; it is not
currently mergeable per GitHub metadata. Do not overwrite production
or resolve integration conflicts by discarding either workstream.

Six feature and all 24 main workflow definitions inspected: none of
their production push triggers match `the-don-arsenal`. THE DON release
gate targets `the-don-release`. No external deployment automation
invoked. No main or production push, merge, deployment or release gate
dispatch. Combined realism/arsenal review, physical phones/controllers,
hardware GPU performance, all-nine browser campaign playthrough,
complete narration playback, accessibility assistive technology and
whole-repository release gates remain unexecuted. Keep reserve only.

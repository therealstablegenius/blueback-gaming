# THE DON — Trace Gloves module inspection (reserve checkpoint, 2026-12-27)

**Reserve only. Do not merge or deploy.** The authorized write target is
`the-don-arsenal` and the existing draft PR is #266 against
`the-don-production`. This is not an integrated release candidate.

## Original equipment promotion

The existing Blueback Trace Gloves protective equipment model becomes a
selectable utility in the three authored collection episodes (3, 5, 8),
for both The Don and companion roles. After securing a fictional module
through normal mission interaction, a player within four arena units can
inspect it once for 45 optional game points. Two charges per attempt,
10 simulation seconds between uses, maximum 90 optional points. The nearest
eligible already-secured object is indicated in the HUD; no real devices,
access, credentials, locations, data or procedures are modeled. It cannot
secure a waiting objective, advance progress, modify actors, revive, restore
shield, alter extraction, bypass an episode, or spend a charge when inactive,
out of reach, depleted, recharging or in an incompatible chapter. The
inventory holds checked object IDs only for the current attempt and the
debrief records completed inspections and exact optional points. New retries
start clean. The existing loadout slot, native role/episode pins, chapter
fit, keyboard V, touch action, standard controller X and utility animation
are reused; no separate input or render loop.

The single original asset ID is retained, so the catalog remains **58
inspectable items in 12 domains: 33 playable vehicle operations, 19 selectable
utilities, two standard-issue displays, four inspection-only concepts.**
The existing PBR glove model and two detail tiers are byte-identical:
336/216 rendered triangles, 22/12 rendered draws (35.7% fewer triangles at
reduced detail). Existing generic activation animation uses the same asset.
Runtime source grows by 3,257 bytes (arsenal.js +3,098; arsenal-ui.js +159).
No meshes, textures, new graphics contexts, dependencies, binary downloads,
or additional model instances added. This is a geometry count, not hardware
FPS, temperature or a simultaneous scene budget.

## Verified checks

- Verified 103 runtime/native test/manifest blobs and 25 scoped browser
  scripts against exact feature-parent Git SHAs. Reused local Three.js
  r170 build copy `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` (pinned package
  version) and shared input `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`.
- Node 24.24.0 native scoped gate: **234/234 parent; 237/237 final**.
  All three new Trace tests failed on exact parent runtime, pass with this
  candidate. Coverage includes all 18 chapter/role contexts, actual core
  collection interaction, inclusive range, nearest uninspected module,
  no spend on rejections, cooldown/pause, no objective/actor/position
  change, exact scoring/receipt, retry, immutable status snapshot, role
  pin persistence, chapter/locker/HUD context, model budgets and the 342
  chapter/role/utility preparation matrix. Prior native fleet, graphics,
  inventory and nine-episode contracts pass. Initial candidate flagged
  three old fixed inventory counts/fit expectations; updated to the new
  actual catalog and reran the full scoped suite. JS and touched Python
  scripts pass syntax checks.
- Actual isolated Chromium 158.0.8127.0 software WebGL browser:
  **3/3 new gameplay checks** (desktop keyboard Don, portrait emulated
  touch ally, desktop synthetic standard controller ally). Each selected
  episode 3, filtered/equipped Trace, opened and closed 336/216 triangle
  previews, rejected pre-collection input, walked to a fictional module,
  secured normally, inspected via its own input, spent exactly one charge,
  preserved objective progress, blocked repeat, froze on pause and retained
  selection on reload. Zero page errors. Native tests verify the exact
  score and second charge rather than relying on simultaneous squad scoring.
- **2/2 actual catalog browser checks** (desktop Don and portrait ally,
  episode 9): 58 inspectable, four concepts, zero unmodeled, 19 utilities,
  17 chapter-compatible in that episode; filters, previews and selection
  persisted as expected. Corrected the stale printed prototype count after
  assertions passed (no runtime changes).
- **2/2 focused actual WebGL model checks** (desktop and portrait):
  336/216 triangles and 22/12 draws in both; 180-degree detail retention,
  one canvas reuse/disposal, real context loss/restoration, keyboard focus,
  and synthetic controller X in existing gameplay; no page errors. An
  older model test expected the next Tab to skip Rotate left; reproduced
  on unchanged parent, confirmed the existing native button order and
  updated only the browser expectation to test left/right/reset/quality.
  First browser launch lacked Playwright's standard executable; the
  existing local Chromium binary enabled the successful runs above.

Reproduce from a full checkout with the project's shared Three.js build
copy at `public/casino-floor/three.module.js` and local static server:

```sh
node --test --test-concurrency=1 the-don-tests/*.test.mjs
node --check public/the-don/arsenal.js
node --check public/the-don/arsenal-ui.js
python -m py_compile the-don-tests/arsenal_trace_gloves_browser.py
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  python the-don-tests/arsenal_trace_gloves_browser.py
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  python the-don-tests/arsenal_catalog_search_browser.py
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html \
  THE_DON_MODEL_ID=trace-gloves python the-don-tests/arsenal_model_browser.py
```

## Integration and limitations

Main inspected at `fbe1f9d9f92b07cab10eed0bd965d95be38c0ea4`,
production at `b18c3d7caa3b27059e15eb212aaa05865f8f714d`,
feature parent `3712243a38f1e2ac17411b38656a55fd9dd58bcf`.
The feature parent was 110 commits ahead and 36 behind production; campaign
blob `b1d38e5d38679508a349b490212c0e98b0d7f39b` matches all three branches.
Production's newer character/facial and recorded narration files remain
independent; no game-core, character/facial/dialogue/narration, campaign,
map, geometry, vehicle physics, controller mapper, shared engine, account,
payment, casino, ledger or other game changes in this checkpoint. The
existing reserve workflow definitions and main's 23 workflows were inspected:
no declared production push trigger matches `the-don-arsenal`; no deploy
or workflow dispatch was requested. No release, merge or main push.

Not executed: full repository build/gates, full simultaneous campaign
playthrough, complete catalog pixel sweep this pass, physical handsets
or controllers, hardware FPS or final production integration. Next:
review how to integrate the diverging production realism/narration
contract on an authorized reserve integration branch; then continue
remaining original equipment interactions and integrated release tests.

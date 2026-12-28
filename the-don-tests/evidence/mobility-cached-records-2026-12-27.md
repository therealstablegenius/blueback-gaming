# THE DON — last-readable fleet bests, reserve checkpoint

## Change
Vehicle Operations previously returned an empty local record snapshot when a previously successful storage read became denied or malformed. That incorrectly made existing zero-ring attempts and recorded fleet bests vanish from search facets and comparison while the user was still in the same hangar session. Keep a normalized in-memory snapshot from the last successful read, merge it with this page's earned course/support bests for presentation only, and mark persistence unavailable. Never write against that snapshot. A successful later read replaces it, including legitimate deletion of a prior record; only new session-earned scores can be merged into the freshly read record on an explicit completion. The existing notice now states what scores are visible during an interruption.

No new models, assets, inventory slots, scoring rules, game mechanics, role or episode changes; no changes to character, facial, dialogue, campaign, living city, payments, shared build or production workflows.

## Executed validation
- Base: `the-don-arsenal` at `af43bc65255ee613e113b75be710ee8c0a1a6991`. Main `507fb0c2a24df4ba570019bcded71be0b0fe339d`; production-development `3ed555fbbce6f86fd0af8f3cc1d69c829b6eab56`, both inspected read-only. Branch has existing draft PR #266; it is not merged.
- Regression before implementation: 4 passed, 2 failed (previously readable course records disappeared on denied and malformed reads).
- Regression after implementation: 6/6 passed. Covers all 33 craft's existing score contract, read denial, quota failure, malformed data, zero-ring attempts, independent support bests, caller mutation isolation, recovery without resurrecting removed scores, and zero writes while unreadable.
- Full branch native source-fixture suite: **249/249 passed**, 65 test files, Node v24.24.0; the real pinned Three.js 0.170.0 module was copied into its generated location. SHA-256 of Three.js module: `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb`. No geometry mock substituted for native Three.js asset tests. Some UI lifecycle tests use their existing mock DOM/WebGL adapters.
- Browser regression: **2/2 passed** in Chromium 158.0.8127.0 headless, localhost isolated source fixture, desktop ally and touch-sized Don (episode 9). Actual hangar UI displayed last-readable zero-ring and completed bests in the corresponding facets during a denied read, displayed the unavailable-save disclosure, recovered from deletion of the stored record, and restored 33-craft browsing without writes or uncaught page errors. Browser regression intentionally tests hangar discovery, not a driven course or GPU benchmarking.
- No new polygons, assets or graphics contexts added; one bounded normalized record snapshot in memory. No physical-device, controller-hardware, audio, graphics FPS, full production-build or integrated production-branch release gate executed.

## Reproduce
From a repository checkout with the generated shared Three module:
```sh
node --test the-don-tests/*.test.mjs
# Serve public/ at an isolated localhost address, then:
THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html python the-don-tests/mobility_cached_records_browser.py
```

## Release guard
Checked all six arsenal workflows plus main's 24 workflow definitions: production push deployment targets main or named Azure branches, not this branch. The DON gate on main targets `the-don-release` only. Existing draft PR targets `the-don-production`; no publish/merge or dispatch performed. Arsenal and production-development histories were 114 commits ahead / 38 behind before this increment; no realism files were edited or merged, so combined release integration remains outstanding.

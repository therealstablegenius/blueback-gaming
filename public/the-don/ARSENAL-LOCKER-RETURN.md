# THE DON — filtered locker comparison return (reserve)

Checkpoint: 2026-12-27. Parent: `5deac23e8ade70fc6ff6244e6d554c71427d0d10` on `the-don-arsenal`. Release freeze: review only; never merge or deploy from this checkpoint.

## What changed

A catalog-originated utility comparison now exposes **Back to catalog item**. It returns focus to that exact comparison shortcut without changing the visible search, domain or readiness filters, comparison candidate, role loadout, or saved inventory. It shares the existing static preview lifecycle and closes any open preview before restoring focus. The return action is removed when its origin is filtered out, the catalog closes, the player selects a different candidate using the standalone comparison select, equips, or changes chapter/role. If a filter still retains the origin, the action remains available. A hidden origin is not restored when it later becomes visible; a new explicit shortcut establishes the next origin.

The single equip slot, explicit equip behavior, original fictional descriptions, 9 chapters, both playable roles, and standard controller/touch UI contracts remain intact. No real-world operational data, graphics imports, extra animation loop, GPU resources, new network traffic, or gameplay systems were added.

## Verification

- Pinned baseline: **211/211** scoped Node tests. Candidate: **212/212**; new actual UI contract exercises 18 role/chapter combinations, including filtering, hide/show invalidation, direct/native comparison, explicit equip and no implicit persistence. It fails on the baseline without the return action.
- Local browser: Chromium 158 (software WebGL) using existing Three.js 0.170.0 from local cache, repository JS/CSS and map, served on loopback. **2/2** paired cases: Don/episode 9, desktop 1366×768 with synthetic standard controller; ally/episode 1, 390×844 portrait touch emulation. Both cases tested exact return focus, filter preservation, removal when hidden, comparison layout, one static model canvas, model identity/LOD, explicit equip, and campaign launch. Zero uncaught page errors. The desktop first load missed the optional shared remap module; a separate desktop controller round-trip with the repository's actual shared game-input module installed then passed with zero HTTP failures (excluding favicon) and zero page errors.
- Actual rendered triangles (detail / reduced): Harbor Lens 332/176; Float Petal 1224/320; Mender Pod 396/108; Caretaker 300/120. These are model inspection metrics, not device FPS or end-to-end latency. All model/render files unchanged; no performance gain claimed.
- Catalog inventory verified from source: **58** entries and 58 inspectable originals across 12 domains: 33 playable vehicle operations, 18 playable utilities, two standard-issue and five inspection-only concepts. No asset count increase. The browser verified four particular models; geometry, mobility, and utility tests also ran in the scoped suite.

To repeat: construct the normal local built static fixture (at least `public/casino-floor/three.module.js` and `game-input.js` from the existing build), run `node --test the-don-tests/*.test.mjs`, serve the public folder on loopback, and run `THE_DON_BASE_URL=http://127.0.0.1:8765/the-don/index.html CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/arsenal_compare_browser.py`.

## Coordination / release blockers

Compared to `the-don-production` at `aecbccbda24260a2f3296b598fa829b47f1b0773`, the reserve parent was 102 commits ahead and 34 behind (merge base `1eb618f910fb102f66a0f7b66dd0f7a9237a9ce1`). Production includes independent character/facial/dialogue/narration work absent in this older reserve base. Main at `127a5cdd6cfeaf7d7ebcdef55ea1b9885a11e1a9` has earlier fleet/arsenal code and shared graphics plus newer aerospace work. Do not merge production/main into this branch or overwrite realism files in this milestone. Coordinate a separate reviewed integration candidate preserving both work streams.

Reviewed all six workflow files on the reserve head, and push triggers in main (23 files). Deployment pushes target main or azure branches; THE DON release gate targets the-don-release; none targets the-don-arsenal. No workflow was dispatched. Remains unexecuted: physical iOS/Android/controller, hardware GPU FPS/memory budgets, full repository/CI release gate, all-nine-episode integrated walkthrough and audio in the combined branch. No external hosting integration verified and no live deployment authorized.

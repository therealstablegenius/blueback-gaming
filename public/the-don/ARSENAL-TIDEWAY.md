# THE DON — Tideway Shoreline Carrier

Verified arsenal feature milestone · 2026-12-26

## Player deliverable

Promotes the existing Blueback-original teal-and-amber Tideway inspection prototype to one playable fictional maritime support craft. It retains the sealed hull silhouette, gains a forward-facing glass cabin, side relief bands, rear cargo deck and animated shoreline beacon, and uses the exact same model-builder in the equipment locker and mobility hangar/operation. The catalog classifies it under Sea because its implemented course is **surface water only**. Its amphibious-inspired shape does not imply implemented land/water transitions.

The six other prototype-only assets remain labeled inspection-only. The catalog still has 58 inspectable entries: 33 playable vehicles (12 support craft), 17 equippable utilities, six prototypes and two standard items. No new catalog identity, duplicate vehicle mesh, imported assets, textures, dependencies, renderer context, account system or persistence key. The existing role/chapter handoff, two-craft embedded cave restriction, keyboard, touch, controller, search/order, pinned comparison and local best-record contracts remain in effect. Existing nine chapters and their story/character content are unchanged.

In a standalone surface course, marking a checkpoint with the fictional shoreline beacon and clearing the ring awards an optional relief relay. The established shared cooldown, reserve, pause, scoring and debrief rules apply without new code paths. No true navigation, real amphibious engineering, military specifications or operational procedures are modeled.

## Evidence

- Inspected main `a4211711b8121dba8484ff7468dea0013f137a59` (root, existing DON, graphics, and engines directories), production `3c733e5f91278e55f8f64594b7575380b902d237` and arsenal parent `070f59dd0747fbce52e8d24d9f414aba295fb12e`. Feature 84 commits ahead and 33 behind production at inspection; all three refs unchanged at recheck. No integration with divergent production, release, or deployment performed here. Realism worker's character/facial/dialogue, narration and shared campaign runtime files not edited.
- Scoped fixture source verified against directory blob SHAs (96 source/test/docs files, 53 browser scripts, and existing Three.js r170 blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`; generated import path only in the local test fixture). Node 24.24.0.
- Existing baseline: 180/180 native Node test groups. Candidate: 184/184 native groups, including four new Tideway tests. All 594 craft/role/chapter combinations and all 216 support-craft/role/chapter combinations exercised by the scoped suite. Both native Three.js geometry tiers, real renderer methods with CPU scene/draw sink, station/chase, matching animation, exact resource disposal, 18 Tideway role/chapter completions, local best and replay, catalog comparison, and restricted embedded handoff covered.
- **Geometry budgets (CPU counts, not GPU timings):** detailed 356 triangles / 25 meshes, reduced 106 triangles / 11 meshes (70.2% fewer triangles and 56% fewer meshes). The reduced shell has fewer perimeter vertices; decorative side bands and deck are simplified. PBR materials and original palette retained. Both tiers retain the same beacon clock and bow orientation. No FPS or physical device performance claim.
- Python AST parsed all 53 browser scripts, including expanded `fleet_catalog_browser.py` desktop and touch Tideway paths expanded relief support touch and virtual-controller paths, and updated readiness/support counts. Attempted `THE_DON_CATALOG_CASE=tideway CHROMIUM_EXECUTABLE=/usr/bin/chromium python the-don-tests/fleet_catalog_browser.py`; Chromium wrapper could not execute `/usr/lib/chromium/chromium` because the binary is absent. No browser/WebGL or physical controller/phone test executed.
- Re-run native: `node --test the-don-tests/*.test.mjs`. Browser: serve the isolated built public directory with existing generated Three.js and game-input assets, then set `THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html`, `THE_DON_CATALOG_CASE=tideway` and a working `CHROMIUM_EXECUTABLE` before running the script above.

## Next release-gated priorities

Execute actual desktop/touch/browser and physical controller validation on working hardware, and profile real render frame time. Review the production/arsenal divergence with the realism worker before any integration. Promote remaining original equipment concepts where their fictional gameplay can be validated without importing assets or disturbing the nine-episode campaign. No merge or deployment without express authorization and established release gates.

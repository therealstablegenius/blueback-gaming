# THE DON — searchable vehicle hangar

Verified incremental milestone · 2026-12-26

## Scope and provenance

- Starting feature head `00381d11a3ad372d00d3dd091fbf13e905c038d5`: 58 inspectable original models, 32 playable fleet courses (including 11 relief/support craft), 17 equippable utilities, two role modes and nine episodes. No art, campaign, character, facial, dialogue, narration, maps or balance changes in this milestone.
- Inspected the `main` repository layout (including its existing DON, graphics and engine directories), production head `3c733e5f91278e55f8f64594b7575380b902d237` and arsenal feature head above; the feature and production were diverged (82 feature commits ahead, 33 behind at inspection). No branch reconciliation or release is authorized by this update.
- Uses the existing `FLEET`, relief metadata, course records, role/episode handoff, and PBR/LOD preview. No imported model, dependency, texture, audio, additional animation frame loop, physics change, data service, or storage write.

## Player behavior

Search by fictional craft name, broad land/air/sea domain, station, or supported course role. All words must match, case-insensitively; the results intersect the current category and existing ordering. A cave embed stays cave-only, even for a query matching a surface or air vehicle. Search and sort are view-only.

The existing selection and open inspection remain intact while the selected craft matches. If the craft no longer matches, the old preview is disposed and the first visible result becomes the selection. Zero results display a clear message, close any preview, hide the selected-craft details, disable inspection and Start, and guard the action handlers against stale activation. Clearing restores the last selection if present. A fresh controller edge restores focus without activating a stale target. Text search uses the keyboard/touch native search field; controller users can still navigate categories/results and clear an active search using A. No physical gamepad text-entry support is added.

## Evidence

- Exact fetched source file hashes matched the feature tree; test fixture reused the existing repository Three.js r170 blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` at its deployed import path.
- Parent: 176/176 native Node groups passed. Candidate: 177/177 native Node groups passed (including new search/category/ordering test and actual UI-handler guard test).
- Actual Chromium 158 software-WebGL local browser tests: four cases (desktop Don, touch-emulated ally, standalone and isolated same-origin embedded). Each verified search, sorting where applicable, context-preserving preview, reduced/detailed LOD, no-result rejection, clear via synthetic standard gamepad or touch, chapter/role/craft handoff, live draw, renderer disposal and unchanged local storage. Puffer preview: 1,404 detailed / 212 reduced rendered triangles. Shieldrunner preview: 632 / 240. Course draw calls observed: Puffer 48 desktop / 29 touch; Shieldrunner 73 desktop / 43 touch. Geometry was not changed by search, and these are observed draw counts, not measured hardware FPS.
- Run native: `node --test the-don-tests/*.test.mjs`. Browser: serve `public` with the existing generated Three.js import path, then `THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/mobility_fleet_search_browser.py`.
- Not executed: physical phone/controller, GPU frame-time benchmark, deployed production regression or branch integration with the latest realism work. No main/production merge or live deployment.

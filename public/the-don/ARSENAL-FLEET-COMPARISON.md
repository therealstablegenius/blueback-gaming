# THE DON — fleet comparison reference

Verified incremental development milestone · 2026-12-26

## What changed

The hangar now lets the player pin one fictional craft as a reference and compare the currently selected craft against it. The seven aligned attributes are domain, station, arcade pace, arcade steering, course activity, best rings and best support. Values come from the same 32-craft catalog and bounded Garden course records as the existing hangar. Zero-ring and zero-support records are distinct from an unplayed course; non-support craft explicitly show "Not applicable." No real specifications or instructional operating procedures are introduced.

The reference survives search, category/order changes, inspection, and returning from a course within this page session. Changing the candidate never replaces that reference without an explicit action. A zero-result filter hides the candidate and prevents stale selection/start/inspect/pin actions; the reference can still be cleared, returning focus to the search field. Embedded cave operations can compare only their two existing karts. The selected craft, never the reference, is launched with the chosen role and episode.

The table uses native column/row headers, a concise status announcement, responsive width rules and ordinary buttons in the existing controller navigation. It has no second 3D preview, additional render loop, network dependency, persistence write, asset import, or new physics/AI/character dependency. The existing original PBR/LOD model inventory is untouched. The catalog still exposes 58 inspectable entries (32 playable vehicles, 17 equippable utilities, 7 inspection concepts, 2 standard items), including 11 support craft. Both roles and nine episodes remain present.

## Source and QA

- Main inspected at `d434c06cdcdd13ce69d5c6b589d072829bfd98d7` (engine, engines, graphics and DON directories); production at `3c733e5f91278e55f8f64594b7575380b902d237`; feature parent `66b2f4034594fde397c1ef40a54c40b00e0f48d0`. The feature was 83 commits ahead of and 33 behind production at inspection. Main rechecked immediately before commit at `e1307e145e1ef040dd1bf2ddab6a4890e3d99ff8`; the two intervening commits changed only `monitor-report.md`. Feature and production heads remained unchanged. No reconciliation or release attempted.
- Exact Git blob verification on the fetched scoped source/test fixture (95 files including existing Three.js r170 blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`, copied only locally to the established runtime import path).
- Native baseline: 177/177 groups. Candidate: 180/180 native groups. New coverage includes 1,024 possible ordered craft pairs, embedded restriction across all pairs, unknown IDs, zero records and native table markup. Extended actual mobility.js event-loop regression with DOM/renderer doubles verifies gamepad pin activation, stale removed result rejection, guarded empty state, clearing/focus, pin retention, selected-craft launch, no additional preview/live renderer allocations from comparison and no storage writes. Existing native suites continue exercising the 576 craft/role/episode combinations, all 32 PBR geometry tiers and campaign continuity.
- New real browser regression script: `the-don-tests/mobility_comparison_browser.py` (desktop/touch-emulated role paths, standalone/embedded, single renderer, records, empty state, focus, current selection launch). Python syntax checked. Attempted Chromium launch; the environment's wrapper exists but the browser executable `/usr/lib/chromium/chromium` is missing. Browser test did not execute. No measured device frame rate, physical controller/phone validation, or production integration is claimed.
- Re-run: `node --test the-don-tests/*.test.mjs`. Browser test requires a functioning Chromium binary, existing generated Three.js path and local public server: `THE_DON_BASE_URL=http://127.0.0.1:8784/the-don/index.html CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/mobility_comparison_browser.py`.

## Next release-gated priorities

Run the added browser regression on a working Chromium and physical mobile/controller checks, then review integration against the realism/production branch without changing its character, dialogue or audio files. Continue adapting original existing models in the vehicle/utility scopes rather than importing unrelated bulk assets. No main merge or deployment.

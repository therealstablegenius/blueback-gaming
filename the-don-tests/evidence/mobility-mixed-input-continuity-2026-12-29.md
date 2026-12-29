# THE DON — mixed-input hangar controller continuity (reserve)
Date: 2026-12-29 (Kansas City)

## Verified scope
- Main inspected at `a5f7d533f463c7d5369b0a731778f9340c81fb5c`, production at `1c87fde006311308057cfebc6186f38cb372e8e6`, arsenal parent at `7aeaee906ad1c59cac831a8441e3d4f06daed840`.
- Existing canonical source inspected and evaluated: 58 distinct original fictional catalog IDs, 33 vehicle entries, 20 playable utility entries, 2 standard issue and 3 concepts across 12 domains. Fleet: 7 aircraft, 10 personal flyers, 7 surface craft, 6 ground relief, 2 cave karts and 1 submarine. Nine cave sectors. No new models or asset downloads in this change; these are source-level counts, not a re-verification of every 3D model.
- The feature is 151 commits ahead and 42 behind the independently developed production foundation before this change. Draft PR #266 remains the integration location. No campaign, character, facial rig, dialogue, audio, map, physics, inventory, unrelated game or shared deployment configuration changes.

## Improvement
The vehicle hangar had a mixed-input inconsistency: after a pointer/keyboard/touch search focused a non-action input, both up and down controller edges jumped to the first configuration field. The same occurred for reverse entry from a 3D preview heading. Adopt the equivalent existing equipment-locker navigation rule: when the focus anchor is inside the active menu, move to the nearest available button/select in the requested direction, wrapping only within that scope. Continue to skip disabled/hidden controls, handle A-only entry without activation, ignore opposing chords, retain Back priority, and recover outside focus at the first control. No additional event listeners, frame work, assets or graphics contexts.

## Executed regression
- Local executor unavailable. Ran the exact fetched production modules (mobility event loop, mobility core/input/hangar/records/graphics and Garden profile) in the V8 isolate, using the existing event-loop test file with the added regression and a document-order-capable DOM double. ES-module imports were bound to the fetched modules; small substitutes covered Node test/assert, URL, URLSearchParams, Event and file reads. No browser, hardware controller or renderer was executed.
- Parent with expanded test: 20/21 groups passed; new test failed on first down edge from empty fleet search (role select rather than fleet order).
- Candidate with identical expanded test: 21/21 groups passed. New regression covers both roles × all nine episodes × standalone/embedded = 36 contexts, empty and nonempty search, disabled Clear, left/right/up/down and direction+A, conflicting directions, preview heading wrap, outside focus recovery, Back priority and unchanged selection, context and no course launch. Previous 20 groups include 594-craft/role/episode HUD and pause matrices, controller ownership, replay/debrief, storage recovery and relief control behavior.
- DOM fixture traverses actual test markup approximation and provides containment and document-position flags; it is not a browser DOM, physical controller or GPU/FPS benchmark.

## Reserve gate
- Reviewed six arsenal/production workflow definitions and 25 current main workflow definitions: production deployment push triggers match main or distinct release/azure branches, not the-don-arsenal. Existing draft PR #266 targets the-don-production. No workflow manually dispatched.
- Next: physical/controller and actual browser smoke on portrait and wide layouts: type a matching fleet term; D-pad up/down from search; inspect a craft; reverse-wrap from the title; verify rotate and LOD; return to existing context. Reconcile the 42 independent production commits without overwriting realism files. Native Node, real desktop/mobile WebGL, GPU timing, all-nine end-to-end release gates and deployment remain unexecuted.

# Tugboat: steady held controls across render cadences (reserve, Dec 29 2026 17:57 CST)
Exact parent #506 `857a0c619efa999a745fff7355490a33c95fab25`, school head `194eb8022aa24a0db9316f13481be3345e9e14d1`, main `19f041ec242dbd4e5087467e7bcc2085ce7c3ba4`. Reserve stacked on #506, not main or school release. No geographic additions, shared game entry, asset replacements, production activation or deploy.

## Defect, bounded implementation and evidence
Independent specialist reproduced the original source scheduler (>85 ms, drops remainder) against exact original createRun/moveObject. Same 1-second forward/turn inputs in the same clear harbor start, no contacts:
| synthetic render rate | baseline increments | candidate | baseline travel (model units) | candidate | baseline turn rad | candidate |
|---|---:|---:|---:|---:|---:|---:|
|15|7|10|2.45|3.50|1.12|1.60|
|30|10|10|3.50|3.50|1.60|1.60|
|60|10|10|3.50|3.50|1.60|1.60|
|90|11|10|3.85|3.50|1.76|1.60|
|120|10|10|3.50|3.50|1.60|1.60|
|144|11|10|3.85|3.50|1.76|1.60|

Previously physical aliases A/Left or D/Right shared one Set entry; release of either deleted it. Candidate tracks physical key/pointer source, deduplicates directions per increment, preserves instantaneous tap (0.54 units) and turn (0.16 rad), and stops after last source release. Original nominal 60 Hz held control behavior is preserved (0.35 model units per 100 ms, turn 0.16 rad). Cap 2 increments per rendered frame, drop accumulated excess beyond 200 ms; no claim of real-time equivalence below 5 Hz or during dropped time. Rebase on direction-set changes; clear on reset, goal action, object selection change, blur, hidden, WebGL loss; repeated keydown ignored after cancellation until physical re-press. Existing full loss response is disable and reload, not automatic restore. Same core moveObject contacts, berth tolerances, authored mesh, lighting, checkpoint geometry, UI and actual route. Legacy non-tug frame/controls unchanged; native broad test covers other room workflows but not their browser interaction.

Verification (Node 24.24.0, Three 0.170.0 package pinned by exact parent; local vendored hash 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7 matches local npm package build):
- exact parent 65/65; candidate 76/76 (11 new including 6 cadence pairs, aliases, pointer identity, stall bound, lifecycle cancellation, direction change), native original tug geometry, clearance, berth, visible bollards and immersive other-room tests;
- `node --test school-simulators/tug-hold-clock.test.mjs school-simulators/tug-clearance.test.mjs school-simulators/tug-berth.test.mjs school-simulators/tug-bollard.test.mjs school-simulators/immersive.test.mjs` (temporary ESM marker and local package symlink as in existing #506 workflow);
- browser executable absent from this local environment. Dedicated read-only PR-scoped CI runs exact parent/candidate isolated school builds, desktop 1280×800 DPR1, mobile-emulated 390×844 DPR2 reduced motion, screenshots, independent alias/touch hold, reset and blur stop, no external requests/errors, WebGL loss disable/reload. **Pending at authoring**, not candidate-render evidence. Real handheld GPU/audio/assistive technology, sustained frame timing, memory, actual input latency, whole platform build, map movement, WebGL restoration and ordinary game integration unverified.
- Previous #506 browser/geometry evidence: https://github.com/therealstablegenius/blueback-gaming/actions/runs/52477797084, Graphics failed https://github.com/therealstablegenius/blueback-gaming/actions/runs/52477801036. Prior run is not current candidate verification.

## Dated benchmark/scorecard
VSTEP NAUTIS Home (PC released; https://vstepsimulation.com/nautis-home/ and https://vstepsimulation.com/knowledge-base/professional-ship-simulator-for-pc/): documented hydrodynamics, vessel/weather selection, navigation and manoeuvring training, progress. No purchase, playback or same-hardware performance comparison. ITTC 7.5-02-06-03 rev 05 effective 2024 https://ittc.info/media/11868/75-02-06-03.pdf describes model, benchmark, full-scale and pilot validation; research only, no calibrated model, adoption, license/redistribution or certified conformance. W3C Pointer Events 3 Recommendation 2026-06-30 https://www.w3.org/TR/pointerevents3/ and UI Events https://www.w3.org/TR/uievents/ physical code and pointer lifecycle concepts; no compliance testing or copied spec source. Native test scope does not imply hardware FPS.

Scoring: 0 no capability, 1 minimal prototype, 2 functional limited, 3 tested feature with documented evidence, 4 independently compared on equivalent method, 5 demonstrably surpasses comparable leader, U unverified. Feature-scope (not equivalent quantitative comparison):
|Metric|Blueback before → after|comparison vs NAUTIS Home|
|---|---|---|
|Original hull geometry/materials, light/reflect/atmosphere, animation|2 → 2 (unchanged authored primitives, planar water/camera; previous browser only)|below on documented feature breadth, numerical/visual comparison U|
|Core gameplay/depth and collision|2 → 2 (prior 3 checkpoints, planar capsule and physical mesh matching)|below documented vessel/hydrodynamic/scenario depth; no real maneuvering validation|
|Held control consistency|1 → 3 (synthetic exact cadence sweep, alias, bounded stall)|U vs released product; verified internal improvement only|
|Frame/load/memory/input latency, graphics scale|U → U (no candidate browser yet)|U|
|Desktop/mobile controls, reduced motion and accessibility|2 → 2 (source, earlier evidence; candidate native input tests, browser pending)|U|
|Navigation/onboarding, presentation, local feedback/export|2 → 2 (unchanged)|U|
|Audio (actual listening), save/reconnect/multiplayer|U → U; local export exists, no network in this room|U|
|Reliability/recovery|2 → 2 (native cancellation, context loss disables; live loss recovery and device unknown)|U|
No outperforming/comparable claim. No georeferenced change, technical or revenue claim. Next research: calibrated fictional inertia/stop model only once evidence and room scope permit; full-device controls, actual listening and physical comparison.

## Shared protection
#347 independent 17:43–44 CST read-only checks: 10 ordinary GETs normal, /health 200, manifest 99c7c2ab; last verified Worker 765bff8a… (not proven restore ready), Don Saga 404. Earlier 17:07 actual desktop KC initial render only; complete map movement, navigation, recovery and mobile gate unverified. This worker's public web read could not access health/KC. Current main Worker 52634064840 failed missing kc-on-the-beat.js in assembled artifacts, Azure 52634064731 failed; scheduled monitor auto-triggered 52634384957 failed same assembly — not initiated here. Existing #309 report-only reserve. Prior yard #619 Graphics run 52632205287 failed step Run npm run test:engine. No release eligible. All prior assets/missions/saves preserved (no map writes whatsoever). Keep expansion paused.

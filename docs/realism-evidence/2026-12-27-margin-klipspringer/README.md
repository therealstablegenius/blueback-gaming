# IN THE MARGIN — original low-poly wildlife and terrain contact (2026-12-27 CST)

**RESERVE ONLY.** Parent main `fbe1f9d9f92b07cab10eed0bd965d95be38c0ea4`; branch `realism/margin-klipspringer-contact-20261227`. A standalone expedition game, found in public/index.html and in-the-margin/game/index.html; three currently open mount sectors, nine mission board entries. No claim that all nine play or that the live site is healthy. Only its wildlife module and new scoped tests/evidence change.

## Observed defect and scope

Each "klipspringer" was one unarticulated 0.45 × 0.65 × 1.05 m box, bottom at +0.225 m above terrain even at rest. This made the herd visibly hover and read as blocks rather than living animals. Retain the 36 existing animals, their exact identities, locations, player-triggered flee radius/nerve, velocity, yaw, hop phase and existing simulated memory integration. Retain 24 crowned eagles unchanged. New original PBR shape: body, neck, muzzle/nose, ears, eye and scent-gland indications and tail; four two-segment legs and hoof tips. Per-foot sample uses the same baked triangle surface as the player terrain; the torso is fitted to the four-support plane and segment endpoints connect visually. Existing hop offset remains on all feet in flight. No mission, controls, saves, music, narration, environmental physics, connections or economy changes.

General physical reference (accessed Dec 27): [San Diego Zoo animal profile](https://animals.sandiegozoo.org/animals/klipspringer), shoulder approx. 0.50 m, short tail and small rock-gripping hooves; [Wildlife Explorers](https://sdzwildlifeexplorers.org/animals/klipspringer) for hoof tip and facial gland landmarks. Text facts only. All geometry/material colors are newly authored procedural approximations, no photograph/image, scan, code, texture or asset copied. Hornless juvenile/female-like silhouette; sex not simulated. Stylized, not photoreal or anatomically validated. Eyes/fur lack fine detail; no exact real animal/real mountain mapping. Soil/hoof contact is at the model sole center, not a full pressure/contact solver; no gait/foot planting dynamics or collision for fauna; hop remains authored, not biomechanical.

## Measurements (real source module, original vendored Three)

| Metric | Baseline | Candidate |
|---|---:|---:|
| Herd (preserved) | 36 | 36 |
| Static box top / authored body shoulder | 0.875 m | ~0.504 m shoulder |
| Visible hoof soles | 0 | 144 |
| Resting vertical clearance, flat | 0.225 m floating box | 0 m at each sampled hoof center |
| Actual baked terrain, 144 hoof-center error | not defined | max 0.00003882 m |
| Segment lengths on baked terrain | none | 0.13857–0.25469 m |
| Herd mesh batches | 1 | 4 |
| Herd triangles submitted, maximum | 432 | 43,776 |
| Instance transform buffers | 2,304 B | 29,952 B |

First exploratory candidate (untilted body) showed up to 0.58638 m segment stretching on baked terrain. Four-support torso alignment reduced that to 0.25469 m (56.6% reduction in worst segment length versus first candidate). Final tests cover the actual seeded terrain (2026), plus flat and analytic sloped fixtures. Existing world lacks AXIOM quality tiers; use its pinned Three 0.170.0, no external asset/texture download or runtime dependency. Same bounded 4-batch, <=44k-triangle herd budget for desktop and touch. All four moving instance batches are drawn; mobile-specific LOD, visibility/chunk culling, and dense hardware benchmarks are outstanding. PBR vertex colors only, roughness .85/.88/.76, metalness 0, no normal/displacement/texture maps. No asset library import claimed. AXIOM pipeline docs and existing renderer inspected; no cross-game adoption attempted.

## Executed tests

Node 24.24.0: prior three inherited test files passed, candidate new contracts baseline 1/5 (the motion behavior test passed), final candidate 5/5, combined **8/8 test groups** passed. Existing tests include multiple internal assertions. See raw logs and exact new test file. Geometry budget and all 144 hoof centers on the actual baked field; no physical zoological measurement or real terrain survey. All source files used in the fixtures from the pinned main; only range-wildlife.js changed.

Browser: Chromium 158.0.8127.0, software WebGL (SwiftShader), fresh loopback contexts; network outside loopback blocked, audio muted. Actual first expedition opens from menu and accepts native keyboard hold/release or CDP-emulated touch joystick. 60 fixed simulation ticks at 1/30s, draw and inspect player progress, all 36 memory-linked animals, no summit change, then successful quit/dispose. No synthetic key injection into application state. All 4 actual playable cases passed, zero page errors and external requests. No full three-summit traverse, missions beyond first, physical devices or audible playback tested. No frame timing/FPS measured.

| Actual playable profile | Before → after movement | Before → after draw calls | Before → after submitted triangles |
|---|---:|---:|---:|
| Desktop 960×600 | 13.299→13.304 m | 808→811 | 820,874→864,218 |
| Touch 390×844 | 9.150→9.151 m | 533→536 | 737,826→781,170 |

Additional fixed same-camera pairs (neutral terrain rig, desktop and touch, 38°/58° vertical FOV respectively): 3→6 calls and 578→43,922 scene triangles. These pairs feature the actual wildlife module with a flat plane and fixed lights/camera; other animals are outside the visible region but are submitted in the same batches. The final mobile photos were rerun with the viewport meta and wider per-profile camera, so the complete animal fits. The separate actual game screenshots are input evidence, not close-up animal photos. Baseline and candidate play both have a busy overlapping desktop HUD at this small height; unchanged, not represented as repaired. Full-game simulation differs by tiny movement fluctuations due to elapsed start time. See browser.json, rig-only.json and images. No full graphics pipeline qualification or hardware FPS claimed.

Reproduce: from pinned parent and candidate, copy each full `in-the-margin/game` directory to sibling `before/` and `after/` folders adjacent to a copy of paired.py. Copy pair.html into each game folder. Install Python Playwright with Chromium available; run `CHROMIUM_EXECUTABLE=/path/to/chromium python paired.py` (optional `RIG_ONLY=1` to only repeat fixed-camera pairs); output is in an existing `evidence/` directory. Tests: `node --test in-the-margin/tests/*.test.mjs`; copy the new test file onto the parent to reproduce baseline contract failures.

## Release / coordination

All 23 main workflow definitions and all 6 dedicated Don definitions inspected. Deploy casino and In the Margin use main pushes; Azure has main/azure-*; no matching reserve push or PR deployment trigger for the files here. Scheduled/main workflow behavior not invoked or altered. Main #335 is an independent blocker: aerospace-core placeholder repair, only 5 of 6 scoped restore tests passed; #329 engine repair remains separate. No main, production, publish, financial or release changes. No PR claiming release readiness.

Portfolio: all 59 universe door records rechecked; prior statuses retained, independent In the Margin non-door title advanced queue→candidate. Orbital #331 already independent reserve; #131 solitaire input PR overlaps its title and is deferred. Dedicated Don b18c3d7caa3b27059e15eb212aaa05865f8f714d latest independent iris pass reported 107/107 Node tests and 29/29 waveforms, 2/2 media clocks; 29/230 recordings remain, 201 outstanding; not rerun or touched. See [Don iris evidence](https://github.com/therealstablegenius/blueback-gaming/tree/b18c3d7caa3b27059e15eb212aaa05865f8f714d/docs/realism-evidence/2026-12-27-don-iris).

Aerospace: #322 original NASA LRO-derived asset candidate and #292 MIT-pinned coordinate adapter remain separate; no addition to them. NASA Web WorldWind 0.11.0 is a **candidate only**, [official SDK/repository](https://github.com/NASAWorldWind/WebWorldWind) and [official NASA docs](https://worldwind.arc.nasa.gov/autodocs/WebWorldWind/) identify Apache-2.0 with MIT and SGI Free Software License B third-party components, and a separate WebGL globe renderer and old Node 12 documented build. Potential globe/terrain inspection utility, not a direct AXIOM renderer drop-in. Exact commit/dependency/security/NOTICE, third-party imagery/terrain rights and platform benchmarks not qualified, so no import or redistribution. No SpaceX model/code acquired. Appropriate next aerospace milestone: isolated globe data/coordinate adapter evaluation once #335 and #329 repair gates are separate; no spending or unauthorized imagery.

Next portfolio: independent unverified title environmental defect (Operating Room only after scope coordination; else Oracle City component or another casino **visual-only** mode not under a competing PR). Next dedicated Don: approved narration reconciliation first, otherwise original facial surface refinement. No releases authorized.

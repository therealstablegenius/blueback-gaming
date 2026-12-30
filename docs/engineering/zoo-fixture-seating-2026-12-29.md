# Zoo & biosecurity — existing fixture seating (2026-12-29 CST)
**Reserve only.** Map Expansion Pause, Stability Stop, and Release Freeze apply. No map or ordinary-game changes, new coverage, asset acquisition, new training scenario, player/student PII, credentials, funds, deploy, rollback or main merge. Exact isolated parent [#532](https://github.com/therealstablegenius/blueback-gaming/pull/532) e4711d55aeebbe38179158dbc0e97d7887f4012d (school-only stack), verified prior QA [52505334990](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52505334990) success. Current school release 194eb8022aa24a0db9316f13481be3345e9e14d1 unchanged; its school QA failed 52068503543 and its separate deploy 52068503539 succeeded historically. Prior construction #633 exact 6a6dfc3c890e1fdec388ef5148933c9e794a6d81 isolated QA 52667124760 succeeded.

## Production availability (read-only)
Main advanced to 5e082b741d4a0e2f3735e3a602bd6059647fd22f (only monitor-report.md since 83e91f298e34b46bf66fc766ebf29ec47a37cd3d). The monitor-only push nevertheless triggered both Worker and Azure builds; both failed. Worker [52669600647](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52669600647) logs repeat the six missing KC 3D/municipal imports from #600/#629; Azure [52669600657](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52669600657) test gate reports 6 failures, deploy skipped. Existing #309 monitor and #615 scheduled map worker remain outside this work; coordinate via stability owner. Live build manifest 99c7c2ab761716e2eb500532ba01c4ca1746db77, 19:54:40Z fingerprint 810ed54b1e6b02b0fd1cc080708ec390f32be0f33b944ea831507dc6dfd9b2de. Fresh read-only desktop 18th & Vine browser initial render completed, visible buildings, streets, controls; no movement, navigation, saves, mobile or WebGL recovery exercised, no claim of full availability. One browser-extension metadata error, no app console error observed during initial load. No production action.

## Requirement and independent baseline
ZOO-SEAT-1: preserve original existing crate, bucket and test barrier geometry, scales, materials, yaw and horizontal envelopes; fixture bottom vertices must meet highest actually overlapping support, not a nominal origin. Independent specialist reproduced exact #532 geometry on Three r170: crate +12.50 model mm above platform, bucket +37.25 mm above platform, barrier -30.00 mm below aisle. The barrier also partly overlaps the existing 1 mm higher refuge mat; against that support it penetrates 31.00 mm. Existing model is a fictional miniature; no claim about environmental or real enclosure standards. Use precise world AABB with current transforms once during construction, choose highest overlapping support (refuge vs aisle), then translate only model Y. No per-frame new operations or meshes/triangles, no changed geometry or support surfaces. AABB is not a force/contact/collision solver. Crest of existing refuge supports the barrier; 1 mm residual gap over adjacent lower aisle is inherent to its original step. Original procedural assets already in Blueback; no third-party copied game asset, new dependency or geographic data.

| Signed support gap (model mm) | Exact parent | Candidate |
|---|---:|---:|
| Left crate/platform | +12.500 | ~0 |
| Right bucket/platform | +37.250 | ~0 |
| Test barrier/refuge highest support | -31.000 | ~0 |
| Barrier/adjacent lower aisle | -30.000 | +1.000 |
| Whole scene mesh count | 57 | 57 |
| Whole scene triangles incl. instanced/invisible | 5596 | 5596 |

Native Node 24.24.0, existing Three.js 0.170.0: 21/21 inherited parent tests; 23/23 candidate twice, exact production constructor helper and original native Three model branches. Zero horizontal envelope changes; original crate 7, bucket 3 and barrier 4 meshes unchanged. 1e-12 model m layer tolerance; residual <5e-17 m, numerical only (Float32 geometry/IEEE-754 transforms). Missing support rejects, repeated seating idempotent; original zoo-core.js bytes unchanged, locomotion/observation/fault logic and rig unchanged. Actual browser production-scene probes agree with native results. No animal force simulation, anatomy or biological validation.

## Reproduction and measured browser checks
Run `node --test school-simulators/zoo-room.test.mjs school-simulators/zoo-leg-geometry.test.mjs school-simulators/zoo-fixture-seating.test.mjs`. Existing native model source is pinned, actual geometry test uses Three and the original primitive constructor source; unused vehicle imports are not executed. Exact #532 parent baseline tested separately. Native witness: [native-results.json](evidence/zoo-fixture-seating-20261229/native-results.json). Dedicated PR-only read-only QA: all School/Institute tests and isolated school preview build, copy paired preview and restore exact parent room module, Chromium loopback catalogue route, no production build, credentials or deploy. Local direct-route receiver (no full catalogue) verified using exact source dependencies and actual browser WebGL scene; instrumentation appended only to disposable preview copies and not to committed room code. Real headless Chromium 158.0.8127.0, AMD EPYC 9V74 virtual CPU, ANGLE Vulkan SwiftShader software, DPR 1. Desktop viewport 1280x800, canvas 760x480; touch mobile emulation 390x844, canvas 364x315, reduced motion. Both parent and candidate exercised physical fixture buttons, interlock, scripted left/right observation, synthetic blur freeze, record/export, refuge, no horizontal overflow, WebGL loss disabling start/export and no-WebGL fallback. Paired record JSON exact match. No page errors or remote requests. First local test exposed lagged DOM timestamp after blur in baseline; improved test checks actual model clock, not 100 ms UI display. No actual native focus/physical touch/listening or context restoration tested.

| RAF 60 intervals ms p50 / p95 / p99 | Parent | Candidate |
|---|---|---|
| Desktop idle | 16.7 / 16.8 / 33.3 | 16.7 / 16.7 / 16.8 |
| Desktop moving | 16.7 / 150 / 433.3 | 33.2 / 200 / 400 |
| Touch reduced-motion idle | 16.7 / 16.7 / 33.3 | 16.7 / 16.7 / 16.8 |
| Touch reduced-motion moving | 16.7 / 16.8 / 16.8 | 16.7 / 16.7 / 16.8 |

Sequential short noisy software RAF sampling, different ordering/poses, not GPU render cost, input latency, real hardware, load/memory or sustained FPS. Desktop active median and p95 worsened; no performance gain claimed; desktop stalls still a deficit. Nine screenshots captured, three inspected and retained: [desktop prior](evidence/zoo-fixture-seating-20261229/desktop-baseline-obstructed.jpg), [desktop candidate](evidence/zoo-fixture-seating-20261229/desktop-candidate-obstructed.jpg), [touch candidate](evidence/zoo-fixture-seating-20261229/mobile-reduced-motion-candidate-obstructed.jpg). Visual change subtle at overview; original flat, miniature assets and limited lighting/material detail remain. Mobile controls scroll below canvas. [Paired measured evidence](evidence/zoo-fixture-seating-20261229/browser-results.json); full isolated CI, actual device/AT/audio, instructor, shared release and full map boot/motion/asset/recovery gates outstanding.

## Dated industry scorecard
Benchmark: Frontier's released PC [Planet Zoo](https://store.steampowered.com/app/703080/Planet_Zoo/) and official PS5 [console edition](https://www.playstation.com/en-us/games/planet-zoo/). Publisher documents detailed habitats, animal management, campaigns/sandbox, controller support and community sharing. Blueback is a bounded fictional classroom, not a zoo-management game. No purchase, copied content, commercial install or matched device benchmark; comparison classification B below documented scope, U unmatched metric, C/O comparative claims require matched evidence. Local score 0 absent, 1 schematic, 2 functional, 3 tested scoped component, 4 commercial comparable, 5 verified outperform. U unavailable.

| Rubric | Parent -> candidate | Industry comparison |
|---|---|---|
| Photorealism/material | 1 -> 1 schematic primitives | U; detailed asset breadth below documented title |
| Geometry/scale/detail | 2 -> 3 scoped fixture support | U matched accuracy, below breadth |
| Lighting/reflection/shadow/atmosphere | 1 -> 1 unchanged basic scene | U |
| Anatomy/rig/movement | 2 -> 2 existing fixed-length toy rig, no biological validation | U |
| Camera/effects/staging | 2 -> 2 existing overview/detail | U |
| Game-feel and depth | 2 -> 2 unchanged physical layout/interlock | B management scope |
| Controls/navigation/onboarding | 2 -> 2 paired keyboard/touch direct room | U; console controller not tested |
| UI/legibility/accessibility | 2 -> 2 paired reduced-motion, mobile scroll | U AT/actual devices |
| Timing/input latency/load/memory | U; software timing only as above | U |
| Audio/narration | U | U |
| Save/recovery | 2 -> 2 identical local JSON and fail closed | U durable save/context restore |
| Network/multiplayer | 0 -> 0 standalone | B community/share scope, U network metrics |
| Reliability/regression | 2 -> 3 scoped native and paired local render | U full gates |
| Georeference/casino demo receipt | N/A non-geographic indoor lab | N/A |

Standards: installed Three 0.170.0 MIT notice and r170 implementation used; [Box3 documentation](https://threejs.org/docs/pages/Box3.html), precise transformed AABB only. [NASA-STD-7009B Change 1 active, 2024-03-05](https://standards.nasa.gov/standard/nasa/nasa-std-7009) conceptual credibility/requirements/verification guidance, no formal compliance or NASA approval. No adoption of named physics solver, OpenUSD, glTF interchange, distributed standard, agents/navigation or atmosphere standards. All eight domains and 27 tracks carried in matrix; four restricted tracks remain held. No changes to ordinary-game integration or shared runtime; new branch exact prior zoo reserve, no production workflow selected by branch/PR filters. Prior audit of main/base school workflows still applicable (main diff monitor-report only; zoo parent added just one narrowly scoped QA workflow); new workflow PR-only exact reserve target/head, read permission and loopback only. Hold on release.

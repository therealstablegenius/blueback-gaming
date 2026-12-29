# Tugboat harbor — swept quay bollard collision · 2026-12-29
**Reserve only.** Stacked on #369 at 61d21d8f06fbaffc615e0b45cf3da8341ed72d05; current main 958da5fbdb6e71c58cf9a2c241d584d047e04043 and school 194eb8022aa24a0db9316f13481be3345e9e14d1 untouched. Earlier #301/#369 waterline and final berth remain. Independent specialist reproduced three parent bugs without writes.

## Physical model and traceability
Existing original harbor has six 0.17-radius vertical bollard cylinders, x=10.5, z=-11,-7,-3,1,5,9, height .6 and center y=.3. The waterline hull is a 3.0×1.6 model-unit ellipsoid, approximated by radius .8 capsule with .7 half-axis. The cylinders overlap the hull vertical band. Parent contact oracle ignores them, although they protrude into the fictional water. The candidate shares immutable geometry with original mesh constructor, no new assets or mesh changes; checks each cylinder's planar disk against the same conservative swept capsule and returns explicit East quay bollard hold. Contact action log is existing, whole pose/distance/task remains unchanged, retreat allowed. Earlier quay and buoy constraints, original controls, model and three-step practice preserved. Other rooms do not opt in.

Existing interval spacing .12 model units; midpoint inflated radius adds (translation+halfAxis*absoluteHeadingChange)/(2*intervals)+1e-9. This bounds motion of any point of the local axis over a subinterval, not a hydrodynamic force/impulse. New six circle checks per interval, bounded by existing action envelope (translation <=36 units, turn <=2π radians, maximum intervals 300 for legal horizontal move, 37 for rotation); no continuous real-time integration, friction, inertia, water effects, deck/entire hull collision or physical calibration. Conservative false holds near tangency are possible; no real unit/operating advice or certified compliance.

| Parent input (fictional model units) | Parent | Candidate |
|---|---|---|
| x9.45,z1,h0; right .15 | accept x9.6, zero contact, overlap .07 at end | hold original pose, 1 contact |
| x9.6,z−1,h0; south 4 | accepts both clear end poses, crosses bollard | hold sweep |
| x8.9,z1,h0; leftTurn π | accepts despite middle bow contact | hold sweep |
| ordinary controls right×32, north×14, leftTurn×3 | accepts h=.48 at x9.28,z=.44 | holds third turn at h=.32 |
| x9.45,z3,h0; right .15 | accepts clear gap | accepts |
| original three checkpoints | completes | completes, zero contacts, deterministic |

## Verification
- Exact parent and candidate synchronous V8 test callbacks: 25/25 pass in candidate (17 inherited, 8 new); parent failed 6 new test bodies (including the new geometry contract); 2 actual Three mesh tests skipped. Six deliberate faults detected: omit fixtures, shrink radius, endpoint-only, no rotational sweep, lose record, turn rollback defect. Constructor-stub exercise of actual harbor source matched parent/candidate serialized outputs with all six cylinders. This is **not** native Node, actual Three or rendered geometry evidence.
- Reproduce native: `node --preserve-symlinks --test school-simulators/tug-clearance.test.mjs school-simulators/tug-berth.test.mjs school-simulators/tug-bollard.test.mjs school-simulators/immersive.test.mjs` (local executor unavailable). Existing npm Three used; local checkout symlink if absent. PR-only QA builds isolated school preview, copies baseline asset tree and replaces the two changed runtime modules with exact parent source. All other runtime files match. Browser harness: 1280×800 desktop keyboard, 390×844 emulated touch reduced-motion, DPR1, Chromium SwiftShader, offline local only; same false-turn route, atomic hold, retreat/reset and canonical success, paired screenshots, short rAF p50/p95/p99. Prepared, not yet executed at commit. No actual hardware, narrator listening, memory/GC, load/input-to-photon, navigation or full game regression claims. Full shared graphics gate still blocked.
- Source geometry/test evidence: [results](evidence/tug-bollard-20261229/results.json). Independent #493 maritime duo recovery gate 52464965576, and #503 forklift bay gate 52473576871 succeeded (Node, isolated preview, actual Chromium per logs), not merged or combined and not proof of this room.
- Workflow audit: all 25 main and 25 exact parent workflow definitions read; reserve branch has no deploy push trigger, monitor chained only from production deployment and not this QA name. New PR-only exact base/head/path scoped workflow uses read-only checkout and local build/browser, no secret/deploy/manual trigger. Existing shared Graphics PR gate is read-only. No spend or production mutations.

## Standards research and benchmark 2026-12-29
[ITTC 7.5-02-06-03 rev05 (2024)](https://ittc.info/media/11868/75-02-06-03.pdf) calls for model assumptions and comparison to physical maneuvering data; consulted, not adopted or validated. [Box2D 3.2.0 distance/cast docs](https://box2d.org/documentation/group__distance.html), [upstream MIT license](https://github.com/erincatto/box2d/blob/main/LICENSE), research comparator only; no code or library import, hardware applicability untested. Original analytic method. NASA-STD-7009 credibility evidence partial; no formal certification.
Official released PC developer listing [Ship Handling Simulator](https://store.steampowered.com/app/1501490/Ship_Handling_Simulator/) describes independent propulsion and thrusters, ships, mooring and weather. Blueback remains below breadth; no purchase or direct matched test. Scores 0 absent, 1 basic, 2 limited functioning, 3 broad demonstrated, 4 physically calibrated; U unverified, B below documented scope. O (outperforming) and C (comparable) require matched metrics — none established.

| Metric | Prior → candidate | Industry | Evidence |
|---|---|---|---|
| Photorealism/material | 1→1 | U | same stylized original model |
| Geometry/scale | 2→2 | U | matched actual source dimensions; no real scale |
| Lighting/water/reflections | 1→1 | U | unchanged fictional static water |
| Character/animation | U→U | U | no characters; kinematic movement |
| Camera/effects | 2→2 | U | guide and existing camera retained |
| Gameplay depth/feel | 2→2 | B | fixed obstacle fidelity; no propulsion dynamics, weather or career breadth |
| Input responsiveness | 2→U | U | actual current device/latency not measured |
| UI/navigation/onboarding | 2→2 | U | existing text contact feedback preserved, no usability test |
| Desktop/mobile/reduced motion | 2→U | U | parent software browser, candidate pending |
| Frame timing/load/memory | U→U | U | current browser gate prepared, not measured |
| Audio | U→U | U | no listening |
| Save/recovery/reliability | 2→2 | U | deterministic local event only, no persistent save |
| Network/multiplayer | U→U | U | offline local school room |
| Map fidelity | U→U | U | fictional harbor, no survey |
| Regression safety | 2→2 | U | exact source focused tests, full gates unpassed |

Portfolio: 139 source/alias records, 27 specialists; main navigation source unchanged, add opt-in tug route, not live count. Gulf Fleet/River Run integration remains future opt-in, no ordinary-game behavior changes. Current main Cloudflare workflow 52467014520 succeeded, Azure 52467014592 failed. School isolated QA 52068503543 failed, older school deployment 52068503539 succeeded. Direct homepage/tug retrieval failed in this environment; prior monitor count is historical. Prior shared Graphics gate #496 failed before visual checks. Do not deploy. Next eligible wind-turbine (separate maritime recovery #493 now tested).

## Verified CI follow-up · 02:01 CST
Exact candidate commit `d80e9e7c4dcd5c2b8ef3d557ea769369a40bf505`. First isolated QA failed before tests because browser .js modules were classified CommonJS in native checkout; CI-only temporary module scope fixed, no runtime change. [Isolated QA](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52477337545) succeeded: 65/65 Node checks (27 targeted including actual Three geometry, 38 additional room checks), 63-file school preview, both locally rendered profiles passed parent .48 rad false turn vs candidate held .32, return/retreat and canonical three-goal run with 0 final contacts, no external requests or page errors. [Six paired/complete JPEG screenshots, artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52477337545#artifacts) uploaded; artifact contents not visually inspected in this environment. This is a scoped test, not deployment.

Chromium 161.0.8219.4 on Ubuntu 24.04 hosted runner, ANGLE Vulkan SwiftShader software WebGL, DPR1, hardware CPU/GPU identification unavailable beyond virtual/software renderer. Desktop 1280×800 backing 882×432; emulated touch/reduced motion 390×844 backing 364×396. 60 sequential idle intervals after 12 warm-up per variant, p50/p95/p99 milliseconds: desktop 16.7/16.8/16.8 → 16.7/16.7/16.8; mobile 16.7/16.8/16.8 → 16.7/16.8/16.8. Short capped software-browser samples, no statistically established improvement, sustained FPS, real-device, input lag, memory or load claim. Candidate desktop/mobile control and frame-pacing evidence verified within measured envelope; matched industry metrics remain U.

[Shared Graphics gate](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52477337468) failed at engine build, visual step skipped. Duplicate wx in aerospace-core.js (571:10), missing courtroom court-cases.js/court-people.js and KC3D kmkc-scenarios.js in assembled build; all outside this scoped delta. No production deployment, main/school change or real operating qualification. Full gate remains closed.

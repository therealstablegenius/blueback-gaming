# Broker physical paper-desk support — 2026-12-29 07:50 CST

## Scope and source pedigree
Reserve only, layered on the physical paper desk pointer-guard #400, exact parent `1645fb6516de5ce2b67c5e1384d9c76e1d47f9c4`. Original Blueback console is `axiom0-casino/floor/practice3d-models.js`; original deck, key labels, chart, all controls, fictional ledger, pointer guard, narration, local export and routing remain unchanged. Independent specialist reviewed exact source, geometry and #530 (separate legacy QA whose exact native/browser evidence is not evidence of this physical room). No assets/services purchased; no market feeds, real trading, financial recommendations, PII or live changes.

## Bounded mechanical/visual defect
Original tabletop top Y=1.22 and front Z=-0.60; keyboard deck 2.1×0.72, Z=[−1.14,−0.42], bottom Y=1.196: only 0.18 of 0.72 depth physically over the original top. Entire second/third rows lack tabletop footprint support. Add 2.1×0.54×0.14 aligned extension sharing original material with two matching steel-section legs, each 0.13×1.08×0.13 grounded at Y=0 and ending at slab underside Y=1.08. Original deck intentionally overlaps slab 0.024 model m; no implied actual material mechanics or safety certification. Existing exercise uses stationary 3D equipment; no questionnaire or new simulation economics.

| Requirement | Parent analytic | Candidate analytic | verification |
|---|---:|---:|---|
| Deck footprint coverage | .378/1.512 model m² (25%) | 1.512/1.512 (100%) | independent source calculation; native Three precise Box3 test pending |
| Front overhang of deck beyond top | 0.54 model m | 0 | same test |
| Key rows fully over tabletop | 0/3 | 3/3 | 12 actual key-size AABBs test pending |
| Slab seam, leg-floor/underside gap | absent | 0 model m by construction | native geometry tolerance 1e-6 model units pending |
| Paper flow / input guard | 28 prior V8 tests | unchanged core | native exact tests and paired real canvas input plus JSON comparison pending |

Actual models are original procedural meshes, not calibrated dimensional or structural engineering. Uses existing Three r170 (MIT, pinned package.json). [Official Box3 documentation](https://threejs.org/docs/pages/Box3.html) explains transformed bounds and precise mode; source reference [r170](https://github.com/mrdoob/three.js/tree/r170), no new libraries. [NASA-STD-7009B Change 1](https://standards.nasa.gov/node/263), active public revision dated 2024-03-05, informs requirement traceability and verification only; no compliance, physical validation, aerospace certification or NASA approval.

## Per-game benchmark / rubric
Reference: [CME Group released Trading Simulator documentation](https://www.cmegroup.com/education/courses/using-the-trading-simulator/welcome-to-the-trading-simulator) and [official platform](https://www.cmegroup.com/trading_tools/simulator). Publicly documented browser platform has charting, simulated order tickets, market depth, configurable workspaces and trade log. Blueback deliberately has only fictional deterministic replay with simplified controls and error reconciliation; **below benchmark in trading functionality/depth**, not a goal to mimic the interface or activate actual market data. Both document interactive fictional trade execution and logs, **comparable only as a feature presence**, not realism/usability or performance. Outperforming: none verified. Physical original workstation is distinct; no comparator hardware/account/run, no numerical competitor comparison. No real transactions or account usage. Scores: 0 missing, 1 basic/incomplete, 2 functioning prototype, 3 polished with repeatable measurement, 4 comparable to leader with equivalent measured evidence, 5 measured leader-exceeding; U unverified. Source assessment, not live rating:

| Rubric | Parent→candidate | Comparative status/uncertainty |
|---|---|---|
| Materials / photorealism | 1→1 | basic procedural PBR, no HDR/calibration; U |
| Geometry/scale/details | 1→2 | grounded support geometry (analytic); comparator 3D not equivalent; U |
| Lighting/reflections/atmosphere | 1→1 | hemisphere + directional; no GI/HDR provenance; U |
| Character anatomy/rig | N/A | no character in stationary room |
| Camera / staging | 2→2 | fixed original view; U |
| Gameplay depth / game-feel | 2→2 | simplified three-tick paper exercise, below documented platform depth |
| UI / legibility / navigation / onboarding | 2→2 | DOM controls and 3D labels; U pending desktop/mobile/AT |
| Pacing/load/memory/device/input | U→U | proposed software-only paired measurements, no GPU target or true input-to-photon |
| Polish/regression/reliability | U→U | pending new actual CI |
| Audio, save/recovery, multiplayer | U→U | same local speech/JSON; no multiplayer; actual listening and physical devices unverified |

## Reproduce
In the isolated reserve checkout (Node 24, existing deps), `node school-simulators/build.mjs`; `node --test school-simulators/broker-room.test.mjs school-simulators/broker-desk.test.mjs`; `node --test school-simulators/*.test.mjs institute/test/*.test.mjs`. PR-only read-permission workflow uses candidate package and exact parent file override (remove candidate-only module), local loopback Playwright Chromium/SwiftShader 1280×800 keyboard and 390×844 touch/reduced motion at DPR 1. Real canvas Q+ location, orphan rejected, actual DOM keyboard/touch replay, error rejection, receipt report equality, no outbound calls or page errors, screenshot pairs, context loss and missing-WebGL fail closed. Idle rAF p50/p95/p99 60 samples and harness action roundtrip p50/p95/p99 (includes driver transport, not input-to-photon) recorded, no actual GPU/device or audio listening. Hardware environment, screenshots and CI result pending. No full game build/deploy trigger.

## Release/coordination
Main `671f3ad936f26e951d2f271687ea4f8ba22481da` only map additions since previous audit, no workflow/nav delta. Exact school `194eb8022aa24a0db9316f13481be3345e9e14d1` prior QA #52068503543 failed; school release #52068503539 previously succeeded. Inspected 27 unique workflow blobs across exact main/school/parent: production Cloudflare main only/manual, Azure main/azure-* only/manual, school exact release branch only/manual, no production triggers on reserve. PR-only workflow with no secrets or deploy. Direct read-only homepage and /simulation-lab/broker-room.html not retrievable in available web tool; no outage assertion, no live score. 27 specialist × eight-domain matrix updated separately; next public blockchain, coordinate #521. Release freeze retained; no merges, pushes to main, credentials, purchases or deployment. Unrelated crank mount, printer feed, render quality, accessibility AT and normal-game integration remain open.

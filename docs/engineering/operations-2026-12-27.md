# Operational reasoning workshop — 2026-12-27, 15:55 CST (reserve)
 
## Scope and pedigree
Roster specialist metacognition_ops, selected as last unworked eligible public room. Independent ops reviewer examined the baseline and proposed finite resource, dependency and fault interaction. Exact school parent 194eb8022aa24a0db9316f13481be3345e9e14d1; inspected main 1d21468545d12fcb3b9231fe7f8ddccc6b2050c9. 63 preview dependencies reproduced byte-for-byte from school blobs; prior 38 tests passed. Original table, cube and environment reused via practice3d-models.js; original procedural pallet rails, keys, cartridges, bays, state panels, trays and PBR metal parameters. Existing classroom access preserved at practice3d.html?lab=metacognition_ops; only operational reasoning directory entry changes. No other games, physics, wallets, business rules, data feeds, global HUD, audio or workflows changed.

Primary references checked: [GAO Schedule Assessment Guide GAO-16-89G, 2015](https://www.gao.gov/products/gao-16-89g) (logical dependencies and resource constraints); [NASA-STD-7009B Change 1, 2024](https://standards.nasa.gov/standard/nasa/nasa-std-7009) (assumptions and credibility). Public documentation principles only; no source material or standard implementation imported, no conformance, licensing or qualification claim. Three.js 0.170.0 existing approved MIT dependency; no new dependencies, paid assets or services.

## Requirements, model, verification
Previous physical room had three generic cube placement tasks, no resource/clock/precedence/fault. Now three pallets A/B/C, two processing bays, one mutually exclusive transfer, C unlocks only when A and B actually delivered, 45-tick transit, work 120/160/100 ticks, deterministic injected B fault after 45 productive ticks, 60-tick replacement with one reserve cartridge (two originals + spare invariant total three), quarantined failed tool, 64-event bounded trace, export only upon completion. 60-Hz integer logical ticks; busy-time clock stops on pause and idle. Fixed model-unit path lift 0.95 then traverse then lower; model units and timings are authored educational assumptions, not SI-calibrated equipment physics. The shared carriage is a logical/resource abstraction with visible load transfer, not a detailed mechanical lift or collision-solved assembly. No instructor validation, capacity/cost forecasting, schedule optimality or real industrial planning certification.

| Requirement | Verification |
|---|---|
| Precedence, no duplicate ownership, mutual exclusion, tool conservation | core tests every simulated tick |
| Determinism, failure, repaired remaining work, alternate bay, fault-free run | scripted ideal recovery 545 ticks, exact replay; 9 new tests |
| Real action, fault visibility, touch, keyboard, pause, export | browser-test.py actual local WebGL, desktop and mobile emulation; raycast keys + DOM controls |
| No WebGL / context loss, no false finish | browser forced failure: controls/export disabled |
| Provenance, no external calls, privacy | local synthetic export only; browser external request/page error arrays empty |

## Selected game scorecard
Criterion 0 absent, 1 basic/limited, 2 functioning bounded proof, 3 measured industry-comparable, U unverified. Scores are source/render evidence for this specific educational room, not comparative product ratings.
| Dimension | Baseline → candidate | Benchmark verdict |
|---|---|---|
| Materials, geometry & environmental detail | 1 → 2 (original procedural equipment, scale not validated) | Below photorealism target |
| Lighting/reflections/shadows/atmosphere | 1 → 1 (direct, hemisphere, PCF; no GI/HDRI) | Below target |
| Character anatomy/animation | N/A (no characters) | N/A |
| Camera/effects/cinematic presentation | 1 → 1 (fixed camera, useful composition; small mobile 3D labels) | Unverified vs title |
| Gameplay depth/feel | 1 → 2 (precedence, two bays, failure and recovery) | Below [Factorio](https://www.factorio.com/game/content) documented production/logistics scope; no UI/assets copied, different platform/genre depth |
| Input/mobility | 1 → 2 (raycast and equivalent controls, mouse/touch/keyboard) | Input latency not instrumented, no matched comparison |
| UI/accessibility/onboarding | 1 → 2 (status, labeled controls, reduced motion, mobile) | Screen reader/audio listening unverified |
| Frame timing & stability | U → 2 (software WebGL trial, context failure guarded) | Unverified matched industry/hardware; not 60 FPS claim |
| Load/memory, audio | U → U (local narration trigger; audio actual listening, peak RAM and load not measured) | Unverified |
| Save/recovery and network/multiplayer | 0 → 2 local JSON and fault recovery only; no persistence/multiplayer | Unverified; network disabled intentionally |
| Map fidelity, demo/receipt | N/A | N/A |
| Regression safety | 1 → 2 (47 local tests, isolated preview) | Full shared gate not passed |

Reproduction from candidate root: node school-simulators/build.mjs; node --test school-simulators/immersive.test.mjs school-simulators/operations/workshop.test.mjs; BASELINE_PREVIEW=... CHROMIUM_EXECUTABLE=... python docs/engineering/evidence/operations-20261227/browser-test.py . Baseline is exact school parent built separately using same Node/dependencies; Chromium 158.0.8127.0, AMD EPYC 9V74 VM, ANGLE SwiftShader software WebGL2, DPR 1, viewport 1280×800 and 390×844 mobile-touch/reduced-motion emulation (not physical mobile). 60 requestAnimationFrame intervals per sample after 12 warmups; active sample can include idle waiting for recovery. Variability single run; not GPU frame time or benchmark hardware. See JSON and before/after/fault screenshots. All 47 tests passed (38 inherited + 9 new), build passed. Actual narrator sound, screen reader, real device thermal/latency, animation collision geometry, physical measurements, integration into ordinary games, all-main full build and graphics remain unverified.
 
## Portfolio & deployment
Read-only HTTP 200 on lobby, simulation directory, original operational room, KC 3D, Truth Ave, I-70, casino floor, London, Riverboat, Sky Run route (redirect to paramotor; alias not validated). HTTP response is not render or interaction evidence. Previous 105 candidate navigation entries retained in coverage matrix. Current main Cloudflare run 52175008568 success (external work, not this release); Azure 52175008546 failed; school QA 52068503543 failed; prior school-only deployment 52068503539 success. Prior workflow files checked on both parents, no main workflow file changes in latest comparison; reserve branch outside production deployment scopes. No merge, production Worker update, main push, spending or deployment. Next: aircraft fixed-wing (oldest eligible checkpoint, 2026-12-26 date-only; prioritize previously unintegrated cockpit behavior). Four nonpublic/restricted queued rows remain excluded until appropriate safe scopes authorized; no claim of delivered upgrades for those rows.

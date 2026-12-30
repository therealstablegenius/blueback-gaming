# 2026-12-30 06:47 CST — Broker paper market workstation, crank mount (reserve)
**Tested isolated school candidate, not live or merged.** Exact #555 (67e42b977c4818afd743e803f86742eb9fac0c8a), a stack over the previous pointer guard, not main or the production school branch. Live catalog inspection shows Paper trading still points to /simulation-lab/practice3d.html?lab=broker; do not replace or redirect the existing route. Lowest eligible roster entry from the prior matrix; next blockchain (#521 coordination). No map acquisition, expansion, geometry, saves, missions, feeds, game/backend, purchases, real trades, student data or production writes.

## Requirement and design
BROKER-CRANK-CONTACT-01: original replay wheel/spoke/knob turns around an axle attached to existing desk without intersecting the original horizontal surface, supports or control deck. Preserve all four existing replay angles and seat both fixed contacts to 1e-6 authored model units; these are fictional model coordinates, not measured physical dimensions. Existing wheel center (1.18,1.17,-.26) penetrates the desk slab. Move only the pivot to original table edge + .29 = 1.34; add two static meshes using existing aluminum/dark original materials: side arm x=1.05..1.40, y=1.13..1.21, z=-.12..-.02 and coaxial shaft radius .04 from z=-.24..-.12. Existing original torus, spoke and knob dimensions and replay angle signs/timing preserved. No per-frame allocation, solver, new dependency, pointer mapping, market core, input, narration, routing or ledger change. One independent specialist separately sampled actual r170 buffers through 721 poses and reproduced clearances and support contacts.

| Evidence | Exact parent | Candidate |
|---|---:|---:|
| Actual crank vertices within tabletop, ticks 0/1/2/3 | 37/25/58/25 | 0/0/0/0 |
| Minimum signed desk edge clearance through 721 poses (model units) | negative at tick poses (-.086999945) | .073000043895 |
| Minimum rotating crank to fixed arm clearance | N/A | .024999997467 |
| Independent max sampled shaft-to-spoke axial absolute residual | N/A | 1.78814e-9 |
| Independent arm to tabletop/contact and shaft to arm residual | N/A | 5.07e-8 / 5.96e-10 |
| Scoped native, existing and new | 80/80 | 83/83 |
| Isolated preview files | 76 | 76; only broker-room.js and broker-desk-support.js differ |
| Browser scene draw calls | 49 | 51 |

New three tests include negative controls and sweep; native measurements from precise world boxes plus actual mesh vertices (not a force, bearing, friction or deformable collision simulation). Sampling does not establish continuous collision or real engineering qualification. Original crank now has side support and clear separation; mobile screenshot puts wheel close to left canvas edge. No evidence of clipped controls or page horizontal overflow; future mobile framing should improve margin.

## Real local WebGL browser and benchmark
Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader software rasterizer, virtual Linux host, Node 24.24.0, Three 0.170.0 (existing MIT, exact code blob 6bc781491ae24ffd29ee22c8f019cdb67c2c61b7). Desktop 1280x800 DPR1 mouse/keyboard and 390x844 DPR1 emulated touch/reduced-motion (not real phone). A/B both profiles: actual canvas Q+ hit and orphan rejection, keyboard/touch input, preview, submission, three replay ticks, close, injected bad receipt rejected, clear, print, verified export, reset; exact report identical (virtual account 2500000 cents, 2 fictional trades, zero remaining position). Zero JS page errors or non-loopback requests. All four real tick transforms read through test-local probe, not shipped. WebGL context loss and no-WebGL startup disable controls/export; auto context restoration not established (reload required); no actual audio/AT testing. Evidence folder includes raw results, logs and four original full-page screenshots.

| Profile | Idle rAF p50/p95/p99 parent -> candidate, ms | Playwright action round-trip p50/p95/p99 parent -> candidate, ms |
|---|---|---|
| Desktop | 16.7/16.7/16.8 -> 16.7/16.7/16.8 | 56.2/136.2/136.2 -> 43.5/99.8/99.8 |
| Mobile emulated | 16.7/16.7/16.7 -> 16.7/16.8/66.7 | 118.5/315.5/315.5 -> 77.3/287.5/287.5 |

60 rAF intervals and 17 action samples per profile/build; sequential single runs; rAF scheduling is not GPU frame timing, UI idle may not redraw; action timing includes automation overhead, not physical input-to-photon. Mobile p99 worsened; no performance win or stable 60 FPS claim. Real hardware, load and memory/GC unmeasured.

Industry comparator: browser [CME Group Trading Simulator documented features](https://www.cmegroup.com/education/courses/using-the-trading-simulator/welcome-to-the-trading-simulator). Charting indicators, depth of market ladder, order tickets and trade records are documented, richer than Blueback's deliberately synthetic 3-tick local scenario. Different task and visual format; no live account, no market feed, no real trading, no purchase or copies. No comparable benchmark settings/hardware/screenshot; visual and quantitative comparison U. No industry outperforming/comparable assertion. Only within-Blueback improvement verified.

Score criteria: 0 absent; 1 simplified; 2 functional incomplete; 3 demonstrated comprehensive for test scope; 4 independent comparable industry evidence; U unverified. Qualitative selected room-only scores:
| Component | Parent -> candidate | Benchmark gap |
|---|---|---|
| Material fidelity | 1 -> 1 | Flat original colors; high-fidelity real material/photo references U |
| Geometry/scale/detail | 1 -> 2 | Actual original crank support corrected; real dimensional calibration U |
| Lighting/GI/reflection/shadow/atmosphere | 1 -> 1 | Basic lights, no measured GI; U |
| Character anatomy/animation | 0 -> 0 | No character; not applicable to stationary workstation |
| Camera/effects/staging | 2 -> 2 | Crank near mobile edge, commercial comparable U |
| Depth/game feel/responsiveness | 2 -> 2 | Replay, controls, fault/receipt demonstrated; documented market feature depth below CME; latency U |
| UI/onboarding/navigation | 2 -> 2 | Keyboard/touch and no overflow; no AT/comparator |
| Frame/load/memory | 1 -> 1 | Software measurements with mobile outlier; real device and load/memory U |
| Audio, saves, recovery and multiplayer | U -> U | Narration unchanged; verified local export; enduring save/recovery/audio U; network N/A |
| Polish/regression | 2 -> 2 | Actual paired browser geometry and controls; entire platform unverified |

Primary references inspected 2026-12-30: [Three Box3 precise world bounds](https://threejs.org/docs/pages/Box3.html), pinned prior r170 implementation, not new library; [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009), active public reference since 2024-03-05. Requirement traceability, negative controls, independent reproduction, versioned evidence and limitations only; no certification, actual equipment validation, standards adoption or OSI/ANARI/EMVA.

## Reproduce and scope
From exact #555 parent and candidate separately, install existing dependencies via repo lockfile and run node school-simulators/build.mjs; node --test school-simulators/*.test.mjs institute/test/*.test.mjs. For paired browser, set BROKER_BASELINE to absolute parent/dist-school-preview; optionally CHROMIUM_EXECUTABLE to compatible Chromium binary, then python school-simulators/broker-crank-browser.py from candidate. Requires Python Playwright. Server is local-only; read probe appended solely in served test module. Exact parent 115 source/workflow identities checked; all 76 preview files compared and only two intended JS differ. Evidence artifacts are under docs, not published in school build.

## Read-only operational audit and remaining gates
Main and served manifest fefa5cf867fc1cba7c933ef12eba965977b8c9f6, build marker 12:18:11Z. #615 reports earlier scheduled map worker push 52748026328 added eight map datasets despite pause; current workflow state read-only confirmed disabled_manually; no rollback/deletion or workflow changes by this pass. Existing monitor #347 latest 06:42 health/map document HTTP 200, prior runner 22/36 HTTP and 0/5 browser; actual complete boot, movement, controls, navigation, assets, context recovery and active deployment provenance for this exact build unproven. Prior HTTP response or other-build screenshot does not prove current playability; do not deploy a speculative repair. Exact school branch 194eb8022aa24a0db9316f13481be3345e9e14d1; school QA 52068503543 failed, independent wrapper 52068503539 success, not release proof. Full shared build/graphics/game regression, device/AT/audio and map safety gates not closed.
All 26 exact parent workflows checked. Push-trigger deployment branches only main, azure-**, exact school release, the-don-release or voices. Existing paired #555 workflow only PR to reserve/broker-pointer-guard-20261228, not this base; no new workflow or dispatch. Branch reserve/simkit-broker-crank-mount-20261230-0647 and draft targeting exact #555 reserve only; not deployment. Separate worker retains production map stability responsibility. No activation, new data or production write, no merges; release remains blocked.

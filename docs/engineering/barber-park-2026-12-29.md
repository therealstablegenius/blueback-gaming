# Barber workshop: seated parked tool and original handle rest — 2026-12-29 15:49 CST
**RESERVE ONLY / DO NOT MERGE OR DEPLOY.** Stacked on exact [#457](https://github.com/therealstablegenius/blueback-gaming/pull/457) 087fb49f2ef6ae7cf0a1c59e9f1af68de31ac423, itself on #356. School release 194eb8022aa24a0db9316f13481be3345e9e14d1, main 829736141031806d5b3200eb0d256484767776e1, CDL roster ed32a26704756eaf04a8c0181f5171a1bb3039cf. Prior #606 matrix reconciled against both roster/code branches. Barber least recently upgraded eligible public specialist after independent preflight/ATC QA; four restricted rooms remain held. [27×8 evidence checkpoint](simulation-standards-coverage-20261229-1549-barber.json); next dump. No new geographic coverage, acquisitions, map data, routes, assets or map packages; no change to ordinary games, casino, auth, wallet, payout, RNG, saves, narration, missions, existing controls, school release or live map. Dec 29 expansion pause supersedes earlier offline expansion; preserve reserves.

## Reproduction and bounded physical correction
Independent read-only barber specialist reproduced both LODs of the exact source using native Node and actual authored Three r170 mesh vertices. Original tray is a .66×.10×.58 box centered at (1.55,1.13,.43) with top 1.18. Parked clip origin (1.55,1.22,.43), rotation Z=π/2. Visible steel head lowest y=1.110000000596; its bottom penetrates tray by .070000000149 authored units; handle overhangs one side by .00999999. This is a visible schematic geometry fault, not real equipment geometry.

Retain original tray/tool and engaged pose. At construction, compute visible tool's rotated envelope (exclude hidden engagement ring), center its x/z footprint in the tray and place its lower bound exactly at the tray top. Cache position/quaternion. Add one original leather-material handle support: .12 wide × actual vertical gap (approximately .04) × .19 deep, centered beneath the handle; its base meets tray, top meets handle. No grade/physics/state/control change, no new source data/model/asset. Exact state and controller files byte-identical. No per-frame AABB, allocation or additional logic beyond copying cached transforms on parking. No real gravity, contact-force solver, equilibrium, human hair or professional practice validation. The authors chose symmetric tray margins and a two-contact schematic rather than merely shifting a floating tool by constants.

| Actual transformed CPU vertices, both LODs | Exact parent | Candidate |
|---|---:|---:|
| Tray top | 1.180000000745 | same |
| Lowest visible tool vertex | 1.110000000596 | 1.180000000000 |
| Penetration residual (absolute) | .070000000149 | 7.45e-10 |
| X margins (each) | left −.0100 | .1425000124 |
| Z margins (each) | uneven | .1764999908 |
| Separate handle rest | absent | tray and handle contact; no other visible part intersects pad AABB |
| Native scope | 16/16 inherited | 21/21 (16 inherited + 5 new), repeated in CST |
| Parked transitions (grade, indexed/lift/crown/band/power, both LODs) | fails new contact check | 150/150 |
| Engaged poses and patch state | previous | all sampled 30 pose checks unchanged |

Independent vertex oracle traverses actual Float32 mesh position attributes and matrixWorld transforms, with 1e-7 abstract-unit tolerance, not the same candidate Box3 envelope algorithm. Old pose and displaced pad are negative controls; new test file against exact parent yields 1/5 passing, 4 failing, while inherited 16/16 pass. Candidate actual geometry also verifies previous guard clearance across 720 poses and instanced hair tips. No rendered screenshot this pass; scoped geometric corrections only. Foot plate support is a separate potential defect, not repaired here.

## Reproduction and release evidence
Native Node 24.24.0 Linux x86_64, CPU-only partial exact source tree; prior verified existing Three.js revision 170 module (SHA256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb), local test package shim exposes that existing module, no new dependency. Tests used original native node:test, actual Three vertices and world transforms; no software renderer or hardware GPU measurements on this pass. Exact file changes verified by cmp. Browser executable wrapper present but /usr/lib/chromium/chromium absent. No full repository build, current school package, current screenshots, audio listening, actual device, screen reader or real browser evidence locally.

Reproduce from full checkouts with existing locked package:
```sh
node --input-type=module --check < school-simulators/barber-workshop/barber-chair-model.js
node --test school-simulators/barber-workshop/barber-*.test.mjs
TZ=America/Chicago node --test school-simulators/barber-workshop/barber-*.test.mjs
node school-simulators/build.mjs
BASELINE_PREVIEW=parent/dist-school-preview CANDIDATE_PREVIEW=candidate/dist-school-preview BARBER_PARK_OUT=barber-evidence python candidate/docs/engineering/evidence/barber-park-20261229/paired-browser.py
```
Stacked draft read-only CI uses exact parent and candidate, school-only build, native tests, unchanged state/controller bytes, local offline Chromium (desktop 1280×800 DPR1, touch 390×844 DPR2 emulated reduced-motion), paired parked/engaged pictures, context loss/recovery, local fictional export, no external requests, idle draw count and no-WebGL fallback. Python harness compiled but not executed locally. Manual review and real device, full game/Graphics/accessibility release checks remain mandatory: no automatic release.

Previous independent reserve #606 CDL airbench exact commit e2e0d1be subsequent [CI 52611905160](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52611905160) succeeded including exact isolated school build, native scoped tests, byte-equivalent 36,000 ticks and actual desktop/touch Chromium, [paired artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52611905160/artifacts/18183941494). Not current barber or hardware evidence. Guard parent #457 had no workflow runs returned before this run.

## Standards, benchmark, portfolio compatibility
[Three Box3](https://threejs.org/docs/pages/Box3.html), pinned existing Three 0.170.0 MIT (r170); current docs describe world-transformed precise bounds; actual algorithm verified against local r170 module. [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) active public standard, conceptual intended-use/verification traceability only. No formal standards compliance, library adoption, scientific physical validation or proprietary assets. No geospatial, atmospheric, distributed, autonomous agent or sensor standard adopted for this stationary indoor workshop. See matrix for other requirements.

[Hairdresser Simulator](https://store.steampowered.com/app/1330560/Hairdresser_Simulator/) developer GameFormatic, publisher Frozen Way, released March 6 2024, describes broader styling, dyeing, customer/service and salon-management play; documented genre comparator, not an AAA leader or comparable hardware/play benchmark. No purchase, private login, asset reproduction or collection of hair/face/portrait data. Historical #356 desktop and mobile emulated SwiftShader: 1280×800/390×844, actual buffers 722×528/364×285, load 282.1/414.6 ms, JS handler-return p50/p95/p99 1.7/2.8/3.3 ms and 2.1/6.4/7.2 ms; not current candidate, actual GPU or input-to-display latency. No competitive performance claim. Rubric 0 absent, 1 schematic, 2 source-functional, 3 reproducibly demonstrated scoped geometry/action, 4 comparable real measurement, 5 independently above matched benchmark, U unverified, N/A not applicable.
| Criterion | Parent → candidate | Comparator |
|---|---|---|
| Geometry/scale and original material detail | 2→3 scoped static contact only | matched visual U |
| Lighting/GI/shadows/reflections/atmosphere/materials | 1→1 existing stylized PBR | U |
| Anatomy/motion/camera/effects | 2→2 original mannequin and existing pose | U |
| Game-feel and depth | 2→2 existing grade/contact, unchanged | below documented broader title scope, no matched input measure |
| UI, instructions, navigation, mobile/AT | 2→2 source preserved | U |
| Memory, load, frame pace, latency/scalability | U→U; one static mesh, no per-frame bounds | U |
| Audio, save/recovery, reliability | U current; local export and speech source unchanged | U |
| Network/multiplayer, map fidelity, casino demo/receipts | N/A in offline school room | N/A |
| Outperforming/comparable measurements | none | none |
Historical portfolio 139 source/alias entries carried unchanged, not distinct games or live-playable count; no new titles or map coverage. Truth Ave/Howard Mall candidate integration blocked/unverified, no ordinary mode changes. The newer map expansion pause holds all map-side expansion even offline.

## Production and incident safety
Main 82973614 Worker [52615437232](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52615437232) and Azure [52615437205](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52615437205) failed; prior main delta only aerospace-core and monitor-report, no workflows. Exact school-to-#457 delta only prior barber workshop, school builder and evidence; no workflows. Previous 26 distinct workflow definitions reviewed, Cloudflare main-only, Azure main/azure-**, school exact release branch; this stacked reserve only has a read-only conditional PR gate. No push deployment trigger for these refs or paths. School QA 52068503543 failed; historical school-only deploy 52068503539 succeeded, not this candidate. [Incident #347 15:37–39 CST](https://github.com/therealstablegenius/blueback-gaming/issues/347#issuecomment-8200730867): independent health intermittent HTTP403 then 200; home and KC HTML timed out; 22/36 service, 0/5 browser latest monitoring, missing sampled paths. Last verified manifest 99c7c2ab Worker 765bff8a-702b-41a1-86e3-acb87446286c. #610 validation-only paired map packaging and mobile clearance actual desktop/mobile pass, full regression still 635 pass/8 fail/3 skip; #612 separate shader recovery candidate municipal red. Production recovery and restore readiness unverified; no duplicate edits to affected runtime. Direct read-only site retrieval unavailable in this run (not independent outage evidence). No production write, rollback, workflow dispatch, deployment, overwrites, purchase or map expansion.

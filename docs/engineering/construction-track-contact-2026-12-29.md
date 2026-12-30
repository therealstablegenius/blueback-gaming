# Construction safety: miniature trolley track contact (2026-12-29 CST)
**Reserve only.** No production, map/runtime, feed, ordinary-game, payment, auth, student record or shared deployment changes. Map Expansion Pause and Stability Stop take precedence. Source: exact #522 head `9575411e3d764c80a89860ff350e3d53624ad6f5`, prior successful run 52494792110. Main observed `83e91f298e34b46bf66fc766ebf29ec47a37cd3d`; independently isolated school release `194eb8022aa24a0db9316f13481be3345e9e14d1`. Both current main Worker/Azure pipelines failed; public health returned DEMO_ONLY, public manifest `99c7c2ab761716e2eb500532ba01c4ca1746db77`, fingerprint `810ed54b1e6b02b0fd1cc080708ec390f32be0f33b944ea831507dc6dfd9b2de`. A public health endpoint is not full map-play proof. No map expansion, no writes/rollback. #615 scheduled map worker and #309 restore-capable monitor remain tracked; this branch triggers neither production deployment nor that deploy-completion monitor. Reviewed parent and main workflow triggers; reserve PR only, read access, loopback tests, no credentials persisted.
 
## Defect and change
Independent construction specialist reproduced on original Three r170 geometry: all 36 sleepers float 7.5 model mm above deck and penetrate the rails by 12.5 model mm. Shared production track helper seats both interfaces by changing only sleeper height .035 -> .030 and center y .025 -> .015; rail top remains .09 model m. Existing painted bay marker is an overlay, unchanged. Four existing tread cylinders only: 20 -> 64 radial segments; hub and axle unchanged. 704 extra static triangles, same mesh count; no frame-loop changes or additional frame allocations. Same original meshes, materials, tread radius .14, axle y .23, trolley silhouette longitudinal envelope, rotor pose and core dynamics; no new asset or library. This is a local educational geometric improvement, not wheel-rail force/contact simulation, real millimeter accuracy or field qualification.

| Metric | Exact parent | Candidate |
|---|---:|---:|
| Sleepers | 36 | 36 |
| Deck/tie signed gap | +0.007500001 m | +0.000000001 m |
| Tie/rail signed gap | -0.012499999 m | +0.000000001 m |
| Rail top | 0.089999999 m | 0.089999999 m |
| Worst tread/rail open gap | 0.001723635 m | 0.000168636 m |
| Track/deck/trolley subset triangles | 1412 | 2116 |
| Subset mesh count | 61 | 61 |

Measured using native Three.js 0.170.0, exact original literals and candidate production helper, precise transformed vertex AABBs, 721 full-circle samples + analytic midpoint of the polygon side (722 total), all four wheels. Expected maximum gap (r[1-cos(pi/N)]); measured reduction 90.2%, within 1e-7 model m tolerance. Float32 mesh vertices / IEEE-754 double transforms, no measured manufacturing tolerance. No exact force/traction/load/torque/contact model. No inference that more triangles improves FPS. Core bytes identical; 25/25 baseline and 27/27 candidate scoped tests locally under Node 24.24.0. Negative baseline from independent specialist and native transformed measurement. Data: evidence/construction-track-contact-native-20261229.json. Tests include seating all 36 ties, rail ends, full rotations, unchanged physical solid model envelope, braking, dropout, virtual barrier, replay and record gates.

## Reproduction and gates
- Checkout exact parent separately; `npm install --no-audit --no-fund` using existing pinned Three.
- Run `node --test school-simulators/construction-rig.test.mjs school-simulators/construction-room.test.mjs` at parent and candidate. Candidate tests use actual production helper and native mesh geometry. No map data fixture or expansion.
- PR-only QA runs `node --test school-simulators/*.test.mjs institute/test/*.test.mjs` and isolated school build; copies output to paired loopback parent preview, restores both exact parent geometry modules and confirms unchanged core. No production build or write. Python script verifies actual parent/candidate rendered track and rolling geometry, immutable rail height and same meshes, no early credit, keyboard/touch reduced motion, stop/record/export, stale sensor at rest/moving, barrier, synthetic blur/focus, WebGL context loss fail-closed and no-WebGL fallback. Captures screenshots, JS errors, request origin and 60 RAF intervals per phase. No audio listening or assistive technology test. Exact CI and actual hardware evidence pending; focused direct-route paired local browser completed below.

## Standards applicability
Three r170 pinned, MIT (existing dependency); source [r170 cylinder geometry](https://github.com/mrdoob/three.js/blob/r170/src/geometries/CylinderGeometry.js), [Box3](https://threejs.org/docs/pages/Box3.html), [license](https://github.com/mrdoob/three.js/blob/r170/LICENSE). No new dependency. Native CPU vertex and analytic polygon gap, original local geometry. ASAM OSI 3.8.0 previous research only; original sensor model unchanged. OpenUSD, glTF interchange, HLA/DIS/DDS, agent, atmosphere, fluid solvers not adopted. NASA-STD-7009B guidance only; intended use is fictional local geometric training, no real physical validation, performance certification, NASA approval, or conformity. No georeference or new map. Model uncertainty and independent review documented; next milestone actual paired CI and real device testing.

## Dated comparable benchmark scorecard
References: publisher [Construction Simulator (PC/console)](https://www.construction-simulator.com/en/news.php?news=2) and [Construction Simulator 4 (Switch/mobile)](https://www.construction-simulator.com/en/cs4.php). Publisher describes extensive licensed machinery and multiplayer campaigns, mobile 80+ machines/attachments and 2-player co-op; no assets copied, no purchases, no same-device commercial execution or measurements. Blueback's aim is a different bounded educational room, below commercial breadth; nowhere claimed above industry leaders. Score 0 absent/blocked, 1 rudimentary, 2 functional prototype, 3 tested polished component, 4 comparable commercial evidence, 5 verified exceeds on matched tests; U unverified. Provisional scoped source/native rating only, not visual industry parity.
| Metric | Parent -> candidate | Benchmark classification |
|---|---|---|
| Material/photorealism | 1 -> 1, existing simple authored PBR | unverified visually against matched settings; below commercial breadth |
| Geometry/environment | 2 -> 3 scoped native contact, not real terrain | below breadth; no comparable metric |
| Lighting/indirect/reflection/shadow | 1 -> 1 unchanged | unverified |
| Animation/rig, scale | 2 -> 3 contact witness; no articulated machinery force model | below breadth, other accuracy unverified |
| Camera/effects/staging | 2 -> 2 unchanged | unverified |
| Game feel/depth | 2 -> 2 two directions, brake, faults, record | below documented campaign/vehicle variety |
| Desktop/mobile controls/onboarding/navigation | 2 -> 2 existing controls, prior actual parent checks | paired local direct route passed; commercial comparison unverified |
| UI/accessibility/reduced motion | 2 -> 2 | paired keyboard/touch reduced-motion passed; no AT |
| Frame pacing/load/memory/latency | U | scoped software pairing below; commercial/hardware values unverified |
| Audio/narration | U | listening unverified |
| Save/recovery | 2 -> 2 local JSON, context-loss fail closed | paired local export and fail-closed browser passed; no persistent save claim |
| Network/multiplayer | 0 -> 0 standalone by design | below documented co-op; no network claims |
| Reliability/regression safety | 2 -> 3 scoped native tests, no deploy | paired local browser passed; full build and shared gates pending |
Real-world map fidelity N/A indoor fictional classroom; casino demo/receipt unchanged and outside this pass. Reviewed desktop parent/candidate barrier and mobile candidate screenshot; primitive flat materials and little environmental detail remain. Mobile controls require scrolling. Actual hardware, full release gates and instructor validation outstanding. No production release requested or initiated.

## Actual local browser evidence (20:54–20:55 CST)
Real headless Chromium 158.0.8127.0, AMD EPYC 9V74 virtual host reported, ANGLE Vulkan SwiftShader CPU software rasterization, DPR 1, desktop viewport 1280×800 canvas 760×480, touch mobile-emulated viewport 390×844 canvas 364×315 with prefers-reduced-motion. Exact verified parent HTML, CSS, shared models and dependencies, r170 module; focused direct-room loopback only (not full catalogue/pack). Actual page-scene track measurements, 139 meshes both, 2852 -> 3556 triangles (all meshes including invisible props). Both profiles exercised keyboard/touch, valid park/record/download, virtual barrier minimum solid gap 0.211190471579 model m unchanged, stale dropout at rest and in motion, simulated blur/focus, WebGL context loss fail-closed, no-WebGL fallback, no page JS errors or external requests. Eleven screenshots captured, three inspected as above. Retained JSON: evidence/construction-track-contact-browser-20261229.json; PR CI will produce separate screenshot artifact. 
| RAF active (ms), 60 sequential intervals | Parent p50/p95/p99 | Candidate p50/p95/p99 |
|---|---|---|
| Desktop software | 33.3 / 83.4 / 133.3 | 33.4 / 66.7 / 116.7 |
| Touch/reduced-motion software | 16.7 / 49.9 / 416.6 | 16.7 / 16.7 / 16.8 |
Idle desktop 16.7/16.8/450 -> 16.7/16.7/33.3; idle touch 16.7/33.3/316.7 -> 16.7/16.7/16.8. Scheduling/noise and different order/pose; short sequential software sampling, not render GPU timing, input latency, load/memory, real mobile or proof of sustainable performance gain. Desktop active median remains about 33 ms; performance gap unresolved. In desktop rolling snapshot at same angle -15.892857 rad, gap .001168043 -> .000009187 m; touch samples at different angles not directly comparable. 722 angle native comparison is the robust metric, not these snapshots. Context loss disables interaction, does not prove actual context recovery (reload not tested); no live map test.

# Triple-bottom clearance lab — 2026-12-27 CST
**Status:** reserve only; this is an isolated, fictional classroom scene, not a real vehicle model validation, licensed-driving qualification, OEM scan, or production deployment. Owner: Simulation Standards & Graphics / yard specialist. No new cost or remote service. Existing school/game assets and gameplay are untouched. The room has a direct candidate URL but no portal/menu link; no shared edits or release integration.

## Baseline, scope and coordination
School HEAD 194eb8022aa24a0db9316f13481be3345e9e14d1; main f7c52fef278751d007eed6de5abd5264c886ea96 (checked again before branch creation). Roster and SIMKIT.md reviewed at school/cdl-route-hazard-lab-20261226; roster blob 6aeb80aff3bccb3024238a086678c96bbd93196f. Prior rotorcraft #288; #281 includes shared articulated geometry and solver work. Neither shared source nor existing vehicle-practice host is modified. Coordinate future opt-in integration rather than duplicate or merge those changes. Independent yard and release review identified overlap and deployment triggers. School deployment run 52068503539 successful (existing production); school QA run 52068503543 failed inherited Azure duplicate wx; main 52066986802 and Azure 52066986803 failed (missing imports/assets). No changes to any workflow. Production endpoints read-only: health, simulation-lab, vehicle-practice, truck-driving-school, diesel, i70 returned final HTTP 200; live shared vehicle-practice JS/core matched baseline blobs. An HTTP result is not gameplay verification.

Previous school room uses broad inflated boundaries around a cone center; no exact rotated rectangle-circle bound for each rig piece. Existing scene baseline had general driving and inspection. New action-only exercise tests each tractor/trailer/dolly independently, with original six-part render groups and inherited yard dynamics. Drive with keyboard, pointer, touch or focused buttons, stop on obstruction or after all six footprints clear a marked gate. Two fictional deterministic scenarios, visible closest-part highlight, sampled clearance, stop reason, tick, optional narration, local-only export. PBR-style StandardMaterial lighting, instanced lane marks and static sheds, no copied third-party assets. Existing school Three.js and original fleet asset wiring reused; no new libraries, assets or licenses. Bounds/geometry and camera chosen here, not calibrated to a real vehicle.

## Model / verification
- Local X/Z teaching plane, metres, yaw radians. Tractor/trailer rectangular teaching half-width 1.30 m, dolly 1.20 m; longitudinal extents inherited. Cone circle radius 0.61 m conservatively circumscribes rendered 0.85 m square base. Gate Z=17 m, cone rows at Z=12 and 16 m, side centers ±3.2 m; obstruction at center. These are fictional exercise dimensions.
- Inverse yaw transform and clamp to the rectangle yields closest point; nonpositive signed separation (tolerance 1e-9 m) triggers contact. Negative margin is not a penetration-depth measure. 1/120 s fixed step, 12 substeps max per frame; excess elapsed wall time discarded to bound work. No swept collision, suspension, tire/road data, vehicle mass/load validation, reverse, or certified dynamics. Known inherited initial drawbar snap (~0.25 m in school) remains; shared fix is separately reserved. Gate requires min transformed rear vertex Z > 17 for every part. Fault injection center cone; freeze on contact.
- Baseline school immersive tests 38/38 pass. Candidate 45/45 (7 new tests; 90 rotated analytic cases, tangency, group count, dolly/trailer hit, frame grouping deterministic, invalid/stalled input, steering/braking, clearing, contact freeze). Straight full-throttle deterministic test: CLEAR 880 ticks (7.333 s virtual), minimum margin 1.29 m, distance ~44.264 m. Obstructed: CONTACT 214 ticks (1.783 s virtual), tractor, distance ~3.365 m, margin -0.004789 m. Browser touch may differ by input timing; not deterministic comparison across variable user timing. No real-world validation, uncertainty distributions, convergence study, tire force or swept contact reference.
- Existing Node suite + candidate: `node --test school-simulators/yard-clearance.test.mjs school-simulators/immersive.test.mjs`. Browser fixture: baseline and candidate checkouts in sibling folders with `axiom0-casino/floor` files/dependencies. Copy `school-simulators/test-yard-clearance-browser.py` into parent and run `CHROMIUM_EXECUTABLE=/path/to/chromium python test-yard-clearance-browser.py` with Python Playwright installed. Starts localhost HTTP only; no public data, no account. Baseline path vehicle-practice.html?vehicle=triples; candidate yard-clearance.html. Evidence: `yard-clearance-evidence/report.json` and actual screenshots.

## Browser evidence and frame pacing
2026-12-27 CST; Chromium 158.0.8127.0, virtual AMD EPYC 9V74 host, ANGLE Vulkan SwiftShader Subzero (CPU/software rendering, not a physical GPU). Desktop 1280×800 DPR1; mobile emulation 390×844 DPR1, touch and prefers-reduced-motion. Short 1.8 s requestAnimationFrame interval sample after movement; p50/p95/p99 in ms. Different cameras/workloads and very small samples; not a matched performance claim or actual input latency. No load time, GPU memory, actual listening or physical mobile measurement.

| Setting | Baseline p50/p95/p99 (samples) | Reserve p50/p95/p99 (samples) | Evidence |
|---|---:|---:|---|
| Desktop | 33.4/66.7/100 (45) | 33.4/100.1/116.6 (37) | tail worse; 60 FPS not demonstrated |
| Mobile reduced motion | 33.3/83.3/83.4 (55) | 16.7/16.8/66.6 (99) | better short sample, not stable 60 FPS or physical mobile evidence |

Candidate contact scene 198 render calls / 21,348 triangles in both profiles; early prototype contact desktop 221 calls, mobile 226, before instancing. Culling differs; same view not guaranteed; no isolated timing win asserted. Actual keyboard movement, touch movement, pause freeze, contact stop, local export, no horizontal overflow passed both. Focused-button keyboard movement and WebGL loss/restore paused passed desktop. Mobile status visible near canvas; fixed wide reduced-motion view. No-WebGL fallback disables start and retains written instructions. No page errors in these narrow fixtures. Narration button code exists but voice/audio playback not listened to; no screen reader, real device, long-session, memory, actual input lag, full build, normal game gameplay or network regression claimed.

## Benchmark scorecard
Primary competitor *American Truck Simulator* (SCS Software; released trailer ownership and triple configuration documented): https://blog.scssoft.com/2018/08/update-132-appetizer-trailer-ownership.html ; released 1.32: https://blog.scssoft.com/2018/09/ats-and-ets2-update-132.html ; official title https://americantrucksimulator.com/. Publicly documented breadth includes owned/customizable trailers and hauling routes; our two-scene exercise is below that breadth, not a measured head-to-head. No purchase or commercial game installation. Score 0 absent in inspected scope, 1 basic prototype, 2 working limited, 3 broad and substantiated, 4 high fidelity with measured validation, U unverified; independent of competitor comparison (O outperforming, C comparable, B below documented scope, U unverified). Only observed candidate capabilities scored, not whole game.
| Metric | Candidate score | Industry comparison |
|---|---|---|
| Visual/material fidelity, lighting/shadow/GI/reflections/atmosphere | 1 | U: static simple sheds, no calibrated PBR or GI |
| Geometry/scale/detail and articulated animation | 2 | U: six original parts and bounds verified; physical fidelity not calibrated |
| Game depth & feel | 2 | B: two educational gate scenarios vs documented full hauling/customization |
| Camera and effects | 2 | U: orthographic follow/wide camera, no cinematic validation |
| Controls and UI legibility | 2 | U: actual keyboard/touch and status, no comparable competitor test |
| Input latency and frame times | U | U: short software-only frame intervals; no input measurement |
| Load and memory | U | U |
| Onboarding/navigation | 2 | U: instructions and action loop; no entrance from portal |
| Accessibility/reduced motion | 2 | U: focus, text states, reduced motion and fallback; AT test missing |
| Audio | U | U: optional narration not audibly verified |
| Save/recovery | 2 | U: local result export/context loss; not persistent game save |
| Network/multiplayer | 0 | U: deliberately local, no live data |
| Reliability and regression | 2 | U: narrow actual browser/Node evidence; full gates pending |
| Real-world map fidelity | U | U: intentionally fictional local yard |
| Casino demo/receipt | U | U: separate existing casino unchanged |
No outperforming or comparable claims, no aggregate score due unknowns.

## Standards applicability
ASAM OpenDRIVE 1.9.0 (2026-05-19) and OpenSCENARIO XML 1.4.0 (2026-05-08) official documentation: https://www.asam.net/standards/detail/opendrive/ and https://www.asam.net/standards/detail/openscenario-xml/. Research only; schema compliance, distributed exchange, exact license for adoption and compatibility not established. No standard document, schema or code redistributed. NASA-STD-7009B Change 1 (2024-03-05) https://standards.nasa.gov/standard/nasa/nasa-std-7009 credibility framework consulted; no NASA approval, no formal certification. See full 27 × eight-domain dated JSON matrix. IEEE, other ASAM, ITTC, ISO, OGC, Khronos standards or library adoptions not claimed. No sensitive or real-time tracking.

## Opt-in compatibility and gates
| World | Existing boundary | Verified this pass | Next |
|---|---|---|---|
| School triple-bottom | New standalone reserve room; existing room untouched | Node + desktop/touch software render/contact | Add optional entrance only after approved isolated school release; full gates, actual device/audio |
| I-70 / Start Yo Diesel | Fleet geometry reused, no normal-mode physics edits | HTTP 200, shared asset construction; gameplay U | Separate query-only entrance after overlap/regression review |
| KC 3D / Truth Ave | No changes | Existing route HTTP checks only where available | Verify map/traffic/scene lifecycle and normal input before opt-in integration |
| Airport, rail, vessel, other specialty rooms | No changes | U | Continue rotation; no live flight or rail activation |
| Casino / Oracle / hallway / arena / other portfolio | No changes | U in this pass; portfolio baseline #272 | Rotate coverage, verify graphics, controls, gameplay, accessibility and benchmarks |
Remain in reserve: school QA and main builds red, full production regression unverified, no actual hardware test. No main, production worker, school release branch, deploy, credential or spend change authorized for this work.

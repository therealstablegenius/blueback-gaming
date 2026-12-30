# Forklift lift-carriage support — 2026-12-30 02:47 CST
Reserve only. Exact #496 parent `7be77ddfe73895fea2e49f4839e5aa6fffdee00c` (stacked #368); #570 independent alternate QA and #503 are not integrated. Latest main `d4c045bf766241eda33f7eeb719efb189fb69fcb` and school `194eb8022aa24a0db9316f13481be3345e9e14d1`. Source hashes checked, school build only. No merge, production write, map work, new data, provider contacts, or spend.

## Problem and bounded repair
The existing lift-only carriage plate extends vertically from .195 to .485 at pickup floor. Each fixed rail starts at .675, leaving a .190 model-unit void in the guide contact even though x/z intersect. Existing carriage travels .94 vertically. Extend both original lift-only rail bottoms to .4 while preserving their top at 2.425, width, depth, x/z and material. Legacy forklift uses unchanged height 1.75 and center 1.55; no load dynamics, collision algorithm, input, asset count, map or normal game behavior changed. User's original box meshes/materials retained; this is authored educational geometry, not an OEM model or load-bearing engineering calculation.

Independent specialist reproduced on exact parent using native Three r170 Box3 geometry (unused rig imports stubbed to throw). 101 evenly spaced lift offsets and 2 rail contacts each: 42/202 disconnected -> 0/202; minimum y overlap -.1900000042 -> +.0850000435, x .09 and z .03; max overall bounds delta 4.8e-8 model units and exact legacy mesh snapshot equality. Actual full local school modules: new regression fails parent, both pass candidate; 71/71 native tests baseline -> 73/73 candidate, zero skips; both school builds 65 files, 23 rooms + 5 bonus. Initial stale local three-file overlay was corrected to exact #496 SHA before any reported baseline (no remote defect). Repo-wide build not run.

## Reproduce
From exact parent checkout and candidate checkout with approved dependencies: node --test school-simulators/*.test.mjs; node school-simulators/build.mjs. For paired browser test have parent/ and candidate/ with dist-school-preview outputs; from their common parent run CHROMIUM_EXECUTABLE=/path/to/chromium python candidate/school-simulators/forklift-mast-browser.py. No production requests. Native regression explicitly samples model geometry at all 101 heights including floor and ceiling; AABBs valid for these axis-aligned model meshes, not arbitrary contact or stress. Before/after screenshots, complete results, source hashes and trigger audit in evidence/forklift-mast-20261230/.

## Browser and industry benchmark
Chromium 158.0.8127.0 ANGLE SwiftShader on virtual AMD EPYC 9V74, DPR 1. Desktop 1280x800 canvas 882x432 and mobile emulation 390x844 canvas 364x396, touch + reduced motion. Both completed pickup/lift/carry/deposit/park via actual keyboard-button or touch controls, held pose for collision and preserved pickup/deposit position. Export parsed, no horizontal overflow, page errors or external requests. Desktop WebGL context loss disables action; reload recovered scene and resets exercise (not save recovery). 45 idle/start-up RAF intervals each, nearest-rank p50/p95/p99 ms: desktop before 16.7/33.4/1716.6, after 16.7/100/1533.3; mobile before 16.7/66.6/2583.2, after 16.7/83.3/1183.4. High jitter/software renderer; no measured improvement claim, hardware FPS, latency, memory, or device-wide extrapolation. Default screenshots show mostly rear/overhead and do not isolate rail geometry; native geometric test is authoritative.

Public comparator: Bandsoft/Aerosoft Forklift Simulator (2024), https://store.steampowered.com/app/2717850/Forklift_Simulator/ developer listing documents multiple vehicles, a career, missions, controller support and localized full audio. No purchase, direct title run, other hardware measurements or asset copying. Scope breadth below documented comparator; no directly comparable metric or leader win. Three.js Box3 docs https://threejs.org/docs/pages/Box3.html (world transforms/AABB), NASA-STD-7009B active 2024 https://standards.nasa.gov/node/263 (VV&A-inspired acceptance criteria only; no formal conformance). Existing Three r170 MIT, no new libraries or external assets; official docs consulted, standards roadmap unchanged.

### Selected-room quality rubric
0 absent; 1 prototype; 2 functional authored scene; 3 measured robust production-grade; 4 independently comparable leader; U unverified. Scores are engineering judgment, not industry measurement.
| Area | Baseline -> reserve | Comparative status/limits |
| --- | --- | --- |
| Material fidelity / photorealism | 1 -> 1 | Below desired AAA target; simple procedural materials |
| Geometry, scale, detail | 1 -> 2 | Verified original mesh continuity, model-scale only; industry unverified |
| Lighting, GI, shadows, atmosphere | 1 -> 1 | No calibrated light or reflection measurement |
| Animation/articulation | 1 -> 2 | Actual controlled lift and guide overlap; no structural validation |
| Camera/effects | 1 -> 1 | Overhead view/limited staging |
| Input/game-feel/depth | 2 -> 2 | Full route, below comparator's stated career breadth; latency unverified |
| UI/onboarding/accessibility | 2 -> 2 | Keyboard and emulated touch, legible instructions, reduced motion; screen-reader/AT unverified |
| Frame pacing/load/memory/scaling | U -> U | Software RAF only and p95 > 16.7 ms; no real-device/load-memory benchmark |
| Audio/save/network/multiplayer | U -> U | Actual listening, persistence, multi-user not verified; local single learner |
| Polish/regression | 1 -> 2 | Specific repair and local tests; complete production gates blocked |

No new geography; ordinary game integration remains held. Active live manifest matched main, existing KC public safety SIM session survived, no reload or mutation of playable map. Monitor 52706322699 reports 22/34 HTTP, 0/5 browser routes, 90-second 3D walk timeout; historical #600 reports partial recovery and precinct asset 404/script error. No fresh map boot, controls, mobile or context-recovery all-clear. School QA/graphics, full build, instructor and real hardware/audio accessibility remain unmet. **No production release.** Next eligible public specialist metacognition (last 12/29 05:38 CST), then swim; four restricted tracks still held.

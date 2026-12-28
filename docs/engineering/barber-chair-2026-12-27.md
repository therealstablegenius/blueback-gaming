# Barber specialist — indexed mannequin chair workshop (2026-12-27 20:53 CST)

**Reserve only.** Exact school parent `194eb8022aa24a0db9316f13481be3345e9e14d1`; main read `9e386cb87c7c1258fbe5769546581cd405aae843`. Both refs verified unchanged at this pass. Main Cloudflare run 52201934791 succeeded, Azure 52201934787 failed; school QA 52068503543 failed, isolated school run 52068503539 succeeded (earlier runs, not this candidate). Prior workflow audit at 507fb0c2 and exact school parent restricted deploy jobs to main or exact school release ref; no changes to workflows since previous pass. No merge, release, Worker change, new cost, credentials, or ordinary game modifications. Other independent school PRs #345/#348/#351/#354 and #281 touch shared navigation; reconcile manually with school/QA owner, never automatically bundle.

## Baseline, design and provenance
Independent barber specialist reviewed code and scope. Exact school primary route is generic placement room: baseline test reproduces credit for the entire grooming operation simply by selecting chair and calling completion (no scalp contact). Previous standalone reserve `315d8244957eb87b34572c7c5d38b14c0b472b8d` had 60 patches, fixed chair, all hair instance transforms refreshed on change, no school menu route. Reused its own Blueback procedural model (blob `701af3f1ec3fa82362be6862a93cf360529904af`) and CSS (`5a833e3c4f2aed5220ea66506913751a6c1bdf2f`) as basis; new indexed chair, hydraulics illustration, local view/guard, and four-band scalp grid. Three.js 0.170.0 existing MIT dependency, no downloads of commercial assets, no copied interface, no purchased asset. This is an abstract mannequin, not an OEM scan or real barber procedure. No Q&A, no external service, no student identity or persistent record. Existing classroom service and classic routes retained by explicit links (live classic redirect observed). Normal-world Truth Ave / Howard Mall are future opt-in candidates only.

## Requirements and verification
| Requirement | Evidence and result |
|---|---|
| R1 physical manipulation rather than whole-task credit | 5 zones × 4 bands × 12 patches = 240 independent virtual contacts; each contact shortens only the selected patch, is irreversible until reset; grade, cape latch, park, explicit reposition and power gate; jump >12% rejected. Tested partition invariance over four legal sweep increments and both fictional presets. |
| R2 original articulated scene | Four side index angles, overhead crown view, five 0–0.48 lift detents in **abstract scene units**, visually fixed base and continuous ram overlap tested. 240 finite surface anchors and normalized tool poses; guard offset 0.11 units within 1e-12 numerical tolerance, world transform within 1e-10. This is geometric positioning, not cutting-force, swept collision, skin safety or true mechanical calibration. |
| R3 bounded rendering | 960 high / 480 low hair instances; on one patch update 4 high matrices rather than 960 in prior full update (CPU write count, not GPU transfer/computation decrease); chair movement requires zero hair matrix writes. Event-driven renderer: 0 additional draws in separate 500ms idle checks on both viewports. No automatic idle motion. |
| R4 accessible interaction and recovery | Software WebGL desktop keyboard and emulated mobile touch, reduced-motion setting, actual indexed/crown views, local export, no overflow, context loss + restoration (tool parks, progress retained), no-WebGL text controls verified. Screen-reader/real touch hardware, audio listening and external instructor review not performed. Optional local narration with text fallback is source-wired only; no autoplay. |
| R5 regressions and gates | 38 inherited school tests + 10 specialist tests pass; school build generated 63 files, 23 specialist rooms and 5 bonus configurations, no restricted track assets. Full repository CI, normal games graphics and interactions, hardware performance and school QA unresolved. No changes to maps, gambling, backend, audio global state, multiplayer, aircraft/rail or assessment curriculum. |

Official engineering references: [Khronos glTF 2.0 metallic-roughness specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) as material terminology; procedural authored MeshStandardMaterial uses roughness/metalness, no glTF file or extension import/export, no normative conformance or redistribution. [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) active, document date March 5 2024, evidence-based verification/limits only; no NASA endorsement, certification or claimed physical validation. Existing eight-domain matrix carries forward historical source checks; 26 other rows not rescored. No unsupported claim for targeted physical scales.

## Reproduce and actual renderer evidence
Use exact school parent (source baseline build) and candidate checkout, existing dependencies Three 0.170.0 and acorn. Build baseline separately then set path. Node v24.24.0. Browser Chromium 158.0.8127.0 Linux x64 virtual AMD EPYC 9V74, ANGLE Vulkan SwiftShader CPU renderer; no actual mobile/GPU device, single sample navigation with differing URLs, DPR 1. Offline Playwright script intercepts requests; zero page errors and external requests. Before/after photographs are screenshots, not photographs of real hardware.
```
node school-simulators/build.mjs
node --test school-simulators/immersive.test.mjs school-simulators/barber-workshop/barber-chair.test.mjs
BASELINE_PREVIEW=/path/to/unmodified/dist-school-preview CHROMIUM_EXECUTABLE=/path/to/chromium python docs/engineering/evidence/barber-chair-20261227/browser-test.py
```

| Measure | Desktop 1280×800 | Mobile emulation 390×844, reduced motion |
|---|---:|---:|
| Baseline actual render buffer | 882×432 | 364×396 |
| Candidate actual render buffer | 722×528 | 364×285 |
| Baseline navigation-to-ready (1 sample) | 264.5 ms | 161.1 ms |
| Candidate menu-click-to-ready (1 sample) | 282.1 ms | 414.6 ms |
| Baseline rAF spacing p50/p95/p99, 59 samples (ms) | 16.7 / 16.8 / 66.7 | 16.7 / 16.7 / 16.8 |
| Candidate synchronous handler-return p50/p95/p99, 24 samples (ms) | 1.7 / 2.8 / 3.3 | 2.1 / 6.4 / 7.2 |
| Rendered triangles (renderer counter) | 16,016 | 11,216 |
| Hair instances | 960 | 480 |
| New draws over 500ms idle | 0 | 0 |

Different timing definitions and render buffers: no direct comparisons for frame time, input-to-photon or loading; candidate mobile ready sample slower; measure repeatable same-path loads before release. No GPU timing, draw-call count (missing in this capture), memory/GC or physical-device FPS asserted. Screenshot visual review confirms mannequin, chair/tool, turn/crown and grid rendered; mobile requires vertical scrolling, needs real-device reach/legibility review. Art remains visibly stylized. Full notes and screenshots in `docs/engineering/evidence/barber-chair-20261227/`.

## Dated industry scorecard
Released direct genre PC reference: GameFormatic/Frozen Way [Hairdresser Simulator](https://store.steampowered.com/app/1330560/Hairdresser_Simulator/) (March 6 2024) documents customer cuts, coloring, styling, salon progression and business customization. No purchase or commercial gameplay/hardware test. Feature coverage only, not a claim this title leads all render quality. Criteria: **0** absent, **1** rudimentary, **2** bounded capability demonstrated, **3** measured comparable leading implementation, **U** unverified; outperforming/comparable only if same-method evidence supports it. Baseline is exact school generic room, candidate isolated preview.

| Area | Baseline → candidate | Industry relationship |
|---|---|---|
| Photorealism, materials, geometry/detail | 1→2; localized scalp, chair, tool, roughness, small room; stylized primitive surfaces | Quantitative U; no photorealism claim |
| Lighting, reflections, shadows, atmosphere, camera | 1→2; direct lighting and explicit indexed viewpoints; no HDR/GI/calibrated light | U; no leading-quality claim |
| Character/anatomy, rigging, movement | 1→2; mannequin turn/lift only; no human hair simulation or person rig | Below documented customer styling scope |
| Game-feel and depth | 1→2; real discrete local contacts, parking/interlocks, two goals | Below documented salon scope (no coloring, diverse clients or career) |
| UI/navigation/legibility and onboarding | 1→2; one school link, legacy routes, status/controls; mobile scrolling | U |
| Desktop/mobile controls and accessibility | 1→2; software WebGL scripted keyboard/touch + reduce + fallback | U; actual hardware and assistive technology outstanding |
| Input latency, frame pacing, load, memory | U→U; actual software measurements above, no compatible commercial data | U |
| Audio | U→U; source-wired narration, not listened to | U |
| Save/recovery/reliability | 1→2; in-memory context restore, explicit JSON export; no persistent progress | Below documented cloud save scope; numerical reliability U |
| Network/multiplayer | 0→0 intentionally offline | N/A for single-player school objective |
| Real-world map fidelity and casino demo/receipts | N/A school room | N/A |

No comparable/outperforming commercial result or aerospace certification established. Priorities: improve localized scalp seam/guard contact geometry, materials, mobile grip/accessibility, independent educator review and hardware performance; then opt-in integration, lifecycle and normal game regression.

## Portfolio and rotation
Re-read both 27-entry roster and SimKit docs. 18 read-only HTTP results, all status 200, including public lobby, school and barber, KC, Truth Ave, highway, rail, London, river, sky, hallway/walk shells, cabinet, arena, Estates and alternate Truth Ave. Fragments not exercised; no wagers, account, full production browser graphics/audio or player locations used. Manifest returns `87025462d75604ddaa5ab0a333855157bc9e61e0` (built 01:31:54Z), not current main; report version mismatch without diagnosing outage from shell. Navigation inventory contains links, not unique games. All other portfolio quality scores unverified this pass; historical baseline #272 and matrices retained. Next oldest eligible specialist helicopter; re-check eligibility and newest drafts next pass. Scope is one tested bounded school upgrade, not publication.

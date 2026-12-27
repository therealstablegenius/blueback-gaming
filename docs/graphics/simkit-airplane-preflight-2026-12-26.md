# SimKit aircraft observation study — graphics/interaction reserve
**26 December 2026, America/Chicago.** No main merge or publication. Selected least-recently worked airplane-preflight specialist after aircraft and engine (#277); two independent reviews checked existing school assets and release overlap. Next rotating eligible specialist: ATC (fictional decisions only). Read school SIMKIT.md and the 27-entry roster at `5653f869097be2e72c50605dae300e43dc44a756`. See the adjacent checkpoint for all 27 entries; queued is not integrated or delivered.

## Evidence and scope
Source baseline main `c54cb4338a5fbcc3d0813129f242d8aa22d1b2a6`; live build `2b697dfa8c852c0348f28db04cdda2b4470ab0fb`. Read-only smoke ~20:45–46 local: homepage, health (DEMO_ONLY), KC3D, Truth Ave, I-70, Sky Run and build metadata responded HTTP 200; school flight/specialty pages 404. No wagering, audio listening, account flows or writes. HTTP availability isn't a scene or end-to-end pass.
- Existing general school lab already has a generic high-wing and 10 flight stations. Specialty school has written decision exercises; this standalone visual study neither replaces that school nor supplies real preflight instruction.
- New page directly addressable in an isolated fixture; no new forward game-menu links. Return link to KC3D is present (destination not exercised by fixture). New files only; no existing host, school, maps, inputs, aircraft physics, NPC, audio, aircraft feeds, multiplayer or casino logic changed. No overlap with aircraft-ground-kit #272, engine #277 or MCI #274 host work. No student records, analytics, tracking, clearance, certification or operating procedures.
- Provenance: original Blueback generic high-wing from main `axiom0-casino/floor/motor-pool.js` blob `1ccf52151d3c2ad0f9b59886e985e42b3989e116`, using existing Three r170. The plate/dot exhibit, synthetic linear HDR reflection field, scene lighting, camera and UI are original procedural work, no external game assets. Generic low-poly model, not measured OEM aircraft or photorealistic cockpit; teaching tags do NOT represent aircraft conditions.
- New camera views for wing, tail, wheel and nose; reference/sample comparison with distinct missing evidence, optional local-only observation unlocked after both views (not a grade), optional browser speech invoked by explicit user action. Static scene, bounded 220 ms camera ease and reduced-motion snap; event-driven drawing, explicit GPU cleanup and written fallback on unavailable/interrupted graphics. Low profile reduces DPR, disables shadow map and reduces tag tessellation, retains original airframe. No true global illumination, photogrammetry or ray tracing.

## Reproducible local tests
From repo root after a successful full casino build:
`node --test deploy/test-simkit-preflight-study.mjs`
`CHROMIUM_EXECUTABLE=/path/to/chromium python deploy/test-simkit-preflight-study-browser.py`.
Requires Python Playwright and Chromium. For this pass the isolated fixture contained only the new files and the original main motor-pool and its imported fleet/Three dependencies, with `SIMKIT_FIXTURE=axiom0-casino/floor` and `SIMKIT_EVIDENCE=evidence`. Local loopback HTTP, no live data. [Node log](preflight-evidence/node-test.txt), [browser JSON](preflight-evidence/browser-report.json).
- Node 4/4: original plane actual finite geometry (1,144 triangles both profiles, minimum ground y 0.00476 world units), unchanged transforms, all four region comparisons/missing evidence, camera bounds/aspect easing, disposal once and no shared-material disposal.
- Chromium 158.0.8127.0 headless, AMD EPYC 9V74 reported host CPU (allocation unknown), ANGLE Vulkan SwiftShader software GPU; local loopback, DPR 1. One initial load each, not repeated statistical benchmark. Three renderer info draw/triangle counts are its reported frame counts, not measured GPU time or total shadow-pass cost.

| Metric | Desktop viewport 1280×800 | Emulated mobile 390×844 touch/reduced motion |
|---|---:|---:|
| Canvas framebuffer | 775×520 | 356×289 |
| Navigation to ready (one run) | 506 ms | 484 ms |
| Overview draws/triangles | 3 / 1146 | 3 / 1146 |
| Wing reference draws/triangles | 8 / 1374 | 8 / 1278 |
| Idle draws observed in 450 ms | 0 | 0 |
| Camera easing started | yes | no |
| Context loss/recovery retained region and sample | PASS | PASS |
| Keyboard (desktop)/touch (mobile) and no horizontal overflow | PASS | PASS |

Written-only no-WebGL test passed. All comparisons, session record/reset, no unexpected JS/shader errors passed on both profiles; no actual input-to-photon latency measured. Context loss was induced using WEBGL_lose_context; not a device-crash claim. Visual evidence (re-encoded from real local screenshots): [overview](preflight-evidence/desktop-overview.webp), [reference](preflight-evidence/desktop-wing-reference.webp), [sample](preflight-evidence/desktop-wing-sample.webp), [mobile reference](preflight-evidence/mobile-wing-reference.webp), [mobile sample](preflight-evidence/mobile-wing-sample.webp), [written fallback](preflight-evidence/written-fallback.webp). These are new prototype screenshots; no matching production before screenshot, not a before/after live claim.

## Dated quality and industry scorecard
Rubric: 0 absent, 1 early/placeholder, 2 functional limited, 3 polished with representative hardware proof, 4 comparable industry evidence; U unverified, N/A not applicable. Scope: stationary fictional exhibit. Baseline is written specialty exercise (general flight lab already has separate 3D). Scores are engineering assessments, not player ratings.
Primary comparators (released desktop commercial sims, documentary only, not equivalent platforms or actual measured sessions): [MSFS 2024 model optimization and LOD guidance](https://docs.flightsimulator.com/msfs2024/retail/models-and-textures/modeling/modeling-technical-information/), [MSFS 2024 simulator checklists](https://docs.flightsimulator.com/msfs2024/retail/content-configuration/modular-simobjects/aircraft/checklists/checklists/), [X-Plane 12 desktop manual](https://x-plane.com/manuals/desktop/12/), [Three WebGL renderer instrumentation](https://threejs.org/docs/pages/WebGLRenderer). Checked 26 Dec. MSFS documents richer modeling and actual checklist validation; X-Plane covers joystick/yoke, aircraft handling and rendering options. No proprietary content copied, no purchases or comparative game runs. Browser/mobile benchmark parity cannot be inferred from PC docs.
| Dimension | Specialty written baseline | Prototype | Industry |
|---|---:|---:|---|
| Photorealism/PBR material | 0 | 2 | Below documented realism target |
| Geometry/scale/exterior detail | 0 | 2 | Below documented high-detail modeling target; no aircraft-specific survey |
| Lighting/shadows/reflections | 0 | 2 | Below aspirational cinematic rendering; comparable GI/shadow measurements U |
| Character/animation | N/A | N/A | U |
| Camera/cinematic motion | 0 | 2 | U |
| Interaction/game feel/depth | 2 written | 2 limited | Below documented full aircraft checklist/flight capabilities, intentionally nonoperational |
| UI, onboarding & navigation | U | 2 | U |
| Mobile/keyboard/reduced motion/accessibility | U | 2 | U; no physical mobile or screen reader |
| Frame times/FPS/input latency/memory | U | U | U |
| Load performance | U | U (single sample above) | U |
| Audio | U | U; code for local optional voice, not heard | U |
| Save/recovery | U | 2 session/context state only | U |
| Network/multiplayer | N/A | N/A standalone | U for host |
| Real-world airport/map fidelity | U | N/A standalone | U |
| Polish and regression safety | U | 2 local tested | U full release gates |

Outperforming: none evidenced. Comparable: none evidenced. Below: documented capability gap above, not measured performance. Unverified: all actual cross-title performance/visual comparisons, commercial device settings, save, multiplayer, sound, map fidelity. This is not AAA-quality.

## Portfolio coverage and integration matrix
This pass extends the earlier [portfolio matrix, #272](https://github.com/therealstablegenius/blueback-gaming/pull/272) and [engine pass #277](https://github.com/therealstablegenius/blueback-gaming/pull/277); prior observations are not new verified measurements. Score U unless explicitly scoped to the prototype above.
| Game/scene | Compatibility and next action |
|---|---|
| KC3D / Wheeler | HTTP only, standalone return link; opt-in host entrance after testing / coordinate airport owners |
| MCI / airport | No host edits; check #274 and source geometry before separate entrance |
| Sky Run | HTTP only, paramotor not same fixed-wing; don't replace gameplay |
| Flight School / SimKit Institute | Reserve source reviewed; written specialist and existing high-wing lab unchanged; live URLs 404; integrate only after instructor and school review |
| Truth Ave | HTTP only; municipal/service occupations planned, not integrated |
| I-70 / Start Yo Diesel | I-70 HTTP only; CDL/yard/dump/forklift optional, real host regression pending |
| Gulf Fleet / River Run / rail | Fabrication-free fictional maritime/rail class or permitted feeds only; no integration |
| Courtroom / Prison Sim / Howard Mall / Prospect / Universe / The Long Swim | Proposed role or teaching adapters as roster, not integrated |
| Casino (777, cards, dominoes, doors, decor), Oracle, hallway, arena, highway others, London, other original worlds | No changes, frame-time/UX/audio/save/multiplayer/demo and receipt flow/regression coverage outstanding; rotate by previous checkpoint |
| Other discovered portfolio entries | See #272 matrix / latest source inventory; no new claims |

## Release checkpoint and prioritized gaps
No direct production uploads or new costs. Exact main tree and 23 workflow trigger baseline reviewed by independent release specialist; main-only/manual deployment patterns and prior similarly named reserve/draft branches had no observed workflow runs. Recheck main before branch creation. Reserve draft only; no main merge, release or deploy even if draft checks pass. Existing duplicate `const wx` syntax blocker in aerospace-core.js:571 (#260; [Graphics CI](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52036601690)), independently reproduced. Full repository build/Graphics/visual and normal game regression not completed. Priority: 1) stability owner resolves parser and runs full gates, 2) instructor content validation and coordinated opt-in entrance, 3) real device/screen-reader/audio and hardware latency/frame-time/memory captures, 4) original detailed exterior/interior assets and close-up scale/material reference, 5) review next rotating ATC fictional specialist. Existing release freeze supersedes all earlier deployment authority.

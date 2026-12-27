# Sunken Town contact realism — 2026-12-26 17:54 CST

**RESERVE ONLY.** Howard's release freeze applies. No merge, production deployment, main write, public wagering, or new costs. No external assets or dependencies added to the game. The only production source change is the 3D scene JS; the rest are test/evidence files.

## Baseline and change

- Public route: https://bluebackgaming.com/casino-floor/sunken-town.html (read-only HTTP inspection). Main inspected: `933ebdfae554bdfdb3c16215f8d565af8a7132b2`; public build manifest: `2b697dfa8c852c0348f28db04cdda2b4470ab0fb`, 23:12:49 UTC. Live 3D JS blob `37d6346b5bce7a5f3c2c47315618864e81a7d142`, CSS `4db5bdb7d8990bbced47cba311c208fc28a9aced`, story JS `58197be0891e3b8d5196d81c6110e77595166631` matched current main. HTML contains production-injected narrator/radio; baseline test used those public assets locally.
- The existing stylized stone/wood buildings lacked sediment contact darkening. Added one fog-aware transparent instanced mesh with seventeen soft rounded footprint decals at existing building foundations, church and four tower legs. Alpha texture is original procedural math (64×64 RGBA, 16 KiB base texels; additional mip overhead, not measured GPU allocation). Depth writes off; existing scene cleanup covers geometry, material and texture. Contact layer is geometric local approximation, not physically based GI, actual cast shadows, ray tracing or volumetric optics. Low/high use identical bounded layer.
- Existing static instance transforms (all counted batches except new contact mesh) matched exactly in all three profiles. No intentional change to movement, collision, eight ciphers, story, audio, NPCs, casino/wallet/auth/backend, or world coordinates. Full long-dive gameplay not tested.

## Paired local evidence
Fixture isolated from production using downloaded public HTML/CSS/modules and the exact candidate module. AMD EPYC 9V74 virtual CPU, Chromium 158.0.8127.0, WebGL ANGLE SwiftShader (software), DPR 1, reduce motion, deterministic random seed, artificial 120 ms callback delay for stability (NOT timing benchmark). External requests/media blocked, no actual listening. Mobile emulates touch, not physical device. Fixed test camera after genuine entry and sinking checks, not a claimed player-traversed route.

| Profile (viewport; actual render buffer) | Bank draw calls / triangles | Street draw calls / triangles | Checks |
|---|---|---|---|
| Desktop low 1024×640; 665×416 | 58→59 / 13144→13178 | 80→81 / 22606→22640 | 8/8 each |
| Mobile touch low 390×844; 253×548 | 41→42 / 7599→7633 | 62→63 / 18183→18217 | 8/8 each |
| Desktop high 800×480; 680×408 | 58→59 / 26097→26131 | 80→81 / 48086→48120 | 8/8 each |

Six runs, 48/48 assertions, no uncaught page errors; stage inert in 3D; four controls at center hit targets; keyboard F/touch sink moves and stops on release; return removes canvas and restores entry focus. Surface draw/triangle totals identical; close views each incur exactly +1 draw/+34 submitted triangles, +1 texture and geometry. Existing low 81 instanced batches/856 instances/hash 3023682524; high 82/984/hash 4283985396. Six paired screenshots captured; local bank inspection shows subtle strengthening of the foundation/sediment junction without altering scene silhouettes. Paired visual artifacts will be uploaded by PR-only CI. Raw evidence in evidence.json. Dynamic pixels (including creatures) may differ; no whole-image similarity requirement asserted.

Reproduce with `npm run build:casino`, Python Playwright with Chromium, `git fetch --depth=1 origin 933ebdfae554bdfdb3c16215f8d565af8a7132b2`, then `python deploy/test-sunken-town-contact.py`. Runner uses exact baseline module and built candidate, deterministic hooks added only in local HTTP responses, captures 12 PNGs, emits report.json and asserts interaction/resource deltas. Full build and regression runs deferred to isolated PR CI; no release gate inferred from local tests.

## Dated per-game scorecard and industry context
Ordinal rubric: 0 broken/unusable; 1 primitive; 2 coherent stylized; 3 convincing production-grade; 4 demonstrably leading on comparable evidence. U unverified (not zero); scores are engineering judgments based on selected tested scene, not whole-game claims. No score rounded upward merely because a small defect improved.

| Area | Baseline → candidate | Evidence / outstanding |
|---|---|---|
| Photorealism/material | 2→2 | Procedural stone and sand still stylized; original microdetail and PBR calibration pending. |
| Geometry/scale/environment | 2→2 | Recognizable structures, untouched transforms; underwater scale/collision and distant landmarks not fully measured. |
| Illumination/reflections/shadows/atmosphere | 1→2 | Local contact shading visible; no true GI, reflection validation, caustics, participating-medium scattering or cast-shadow validation. |
| Character anatomy/rigging/movement | 1→1 | Visible simplified creatures; underwater locomotion/rig anatomy further work. |
| Camera/staging | 2→2 | Tested fixed close-view framing; not full cinematic sequence. |
| Feel/input | 2→2 | Sink hold/release, hit targets, return tested. Input-to-photon U. |
| UI/accessibility | 2→2 | Focus and controls in chosen profiles; screen reader, complete keyboard path, normal/reduced contrast U. |
| Frame pacing/load/memory/device | U→U | Renderer submission delta measured; imposed delay means FPS/latency not benchmarkable. Actual GPU/device memory and real load U. |
| Polish/regression | 2→2 | Narrow paired smoke passed. Full build, graphics and six regression suites pending. |

Released genre reference: [Unknown Worlds game catalog / Subnautica](https://www.unknownworlds.com/en/games); [Subnautica official site](https://unknownworlds.com/subnautica/). Its documented much broader survival/crafting/exploration systems exceed this selected single fictional town dive's documented story/cipher scope (below benchmark **in breadth only**, not a render measurement). The other title was not installed or played; no matching resolution/settings, hardware or scene. Public technical standards: [Three.js renderer metrics](https://threejs.org/docs/pages/WebGLRenderer), [Epic instanced static meshes](https://dev.epicgames.com/documentation/en-us/unreal-engine/instanced-static-mesh-component-in-unreal-engine), [Epic decal materials](https://dev.epicgames.com/documentation/en-us/unreal-engine/decal-materials-in-unreal-engine). These inform the original geometry/decal approach, not a copy of any game assets.

| Comparative metric | Classification |
|---|---|
| Visual fidelity, creature animation, gameplay scope | Visual/animation U; documented feature breadth below reference |
| Input latency, frame times, memory, loading | U — no comparable physical device |
| Desktop/mobile controls, onboarding, navigation, accessibility | U vs reference; narrow Blueback smoke verified |
| Audio/listening, save/recovery, network/multiplayer, reliability | U; media blocked, no accounts or network evaluation |
| Geographic fidelity; casino demo/receipt | Not applicable to this fictional noncasino scene |
| Verified outperforming or comparable industry results | None |

Priority backlog: P0 actual mobile/GPU/AT, normal-motion long-dive interactions and context recovery, full CI; P1 physically motivated underwater attenuation/visibility, creature rigging and swimming, procedural stone erosion, credible shadowing; P2 detailed navigation and accessibility path. Portfolio matrix inherited, not complete runtime coverage. No deployment requested or performed.

Exact checked-in harness also reran locally against the isolated public-asset fixture plus candidate; all 48 assertions passed again. Evidence JSON is that repeat run. GitHub CI uses pinned Playwright 1.62.0 (matching the local client; Chromium build may differ).

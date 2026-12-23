# Infinite Queen — city surfaces and distant architecture
Audit started December 22, 2026 CST. Exact source/live parent `64d9a5786649a6fd1d211fb41881bad63b930cbb`. Production build stamp and queen-kit.js, queen-rig.js, queen.js and queen.css matched the built parent bytes. 52 known public URLs/aliases returned HTTP 200 (see [route list](live-route-http.txt)); that is reachability only, not proof of gameplay. The live user's menu and first drop were visibly rendered in the cloud browser with a readable objective and subtitle, a segmented human model, plain dark buildings with LED-like repeated squares and bright grid lines in place of streets. The remaining stages were discovered from source; not individually played on production.

## Scoped change
- Original code-authored atlas: 8 columns × 16 storeys, 3 m bays / 3.2 m floor height. Recessed glazing, lintels, sills, mullions, frame shadow and stone/mortar variation. Dark and warm/cool lit panes share one mipmapped texture with independently packed surface class in alpha (not transparency). Three.js standard metallic/roughness shading distinguishes glass and masonry; illuminated panes emit light in the shader, but do **not** emit real scene light or implement GI. Opaque material alpha is restored.
- 256×512 RGBA default vs 128×256 low tier; estimated uncompressed base image 512 KiB / 128 KiB, approximately 683 / 171 KiB with full mip chains; not measured GPU allocation. One texture sampler replaces one old emissive sampler in the skyline material. Metric UV on instance and regular tower meshes, roof samples a matte texel. Original seeded placement and window-state RNG sequence retained exactly. Distant visual-only streets 7.5 m wide, subdued unlit road color for cost; no new collision, map claims or scene lights. These are procedural architectural proxies, not photographed or reconstructed KC buildings.
- Initial full-PBR-road prototype [raw data](rejected-pbr-roads.json) was rejected after adverse software timings. Replaced the road shading with the inexpensive distant-color approximation. No new downloaded assets, costs, rules, combat/health, betting, audio, wallet, authentication, multiplayer, backend, or shared character-rig modifications. Original code/atlas by Blueback; no third-party proprietary assets.
- Industry reference: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), [Epic physically based materials](https://dev.epicgames.com/documentation/en-us/unreal-engine/physically-based-materials-in-unreal-engine). This uses roughness variation and texture-driven base/emissive color, **not** high-fidelity photogrammetry, real-world measured coefficients, dynamic GI/reflections, or equivalent UE rendering.

## Matched playable screenshots
Full game screenshots from the exact parent and final runtime candidate; converted to JPEG at original pixel dimensions only. No compositing/retouching.
| View | Before | Candidate |
|---|---|---|
| Desktop entry | [Before](desktop-menu-base.jpg) | [Candidate](desktop-menu-new.jpg) |
| Desktop Power & Light Drop | [Before](desktop-drop-base.jpg) | [Candidate](desktop-drop-new.jpg) |
| Desktop 18th & Vine rooftops | [Before](desktop-roofs-base.jpg) | [Candidate](desktop-roofs-new.jpg) |
| Portrait entry | [Before](portrait-menu-base.jpg) | [Candidate](portrait-menu-new.jpg) |
| Portrait drop | [Before](portrait-drop-base.jpg) | [Candidate](portrait-drop-new.jpg) |
| Portrait rooftop | [Before](portrait-roofs-base.jpg) | [Candidate](portrait-roofs-new.jpg) |

## Measured software proxy (not sustained FPS)
AMD EPYC 9V74 shared Linux VM; no DRI device, Headless Chromium 158.0.8127.0 / ANGLE Vulkan SwiftShader (software). DPR 1, actual drawing buffers 960×640 default (postprocessing active for screenshots), 390×844 emulated touch/low + prefers-reduced-motion (postprocessing off). Each timing: actual game scene and fixed camera, direct renderer.render + gl.finish + one-pixel readback after two warmups. This isolates a blocking draw, excludes composer, input/event loop, sustained frame pacing, physical GPU/mobile, actual load time and GPU VRAM. Six samples per separate-page pose. The measurements were very noisy and the first full final paired run shows mixed/adverse medians. Do not equate reciprocal of these times to game FPS.

| Pose | Parent median ms | Candidate median ms | Parent/candidate submitted triangles | Draws |
|---|---:|---:|---:|---:|
| Desktop menu | 440.2 | 504.1 | 74,540 / 74,540 | 89 |
| Desktop drop | 464.4 | 662.9 | 76,916 / 76,916 | 95 |
| Desktop rooftops | 545.8 | 771.6 | 83,759 / 83,759 | 145 |
| Portrait menu | 274.8 | 136.0 | 38,630 / 38,630 | 85 |
| Portrait drop | 145.9 | 140.6 | 39,474 / 39,474 | 95 |
| Portrait rooftops | 151.3 | 309.6 | 55,984 / 55,984 | 244 |

[Raw matched data](paired-final.json), 12 views, all identical city instance-matrix arrays, triangle/call counts, game states and buffers per pair, no shader/GL/page/network errors, no horizontal overflow, actual keyboard W and CDP virtual-stick touch movement passed in both builds. Original trial of inline crossover contaminated the subsequent separate-page roof fixture and failed its geometry equality check; see [raw invalid paired trial and its same-scene samples](crossover-desktop-prototype.json). Corrected test runs independently. Neither the rejected candidate nor that contaminated comparison is treated as a passing release gate.

## Controlled same-scene repeat
Crossover swaps only the parent/candidate skyline materials, street matrices, and ground/road materials on the same live game state, camera, renderer, lighting and buffer, with warm-up renders on each change. Four alternating ABBA/BAAB blocks of four synchronized samples; 8 samples of each per pose/repeat. Raw [drop](crossover-drop.json), [rooftops](crossover-roofs.json), [reversed portrait roof](crossover-roofs-repeat.json), [portrait menu](crossover-menu.json), and earlier [desktop crossover blocks](crossover-desktop-prototype.json). Only within-scene crossover blocks of the earlier trial are included; its unmatched separate-page geometry is excluded. Repeated portrait roof originally increased 154.7→175.8 ms, reverse order improved 205.3→149.3 ms. Pooled medians, below, are favorable on every pose, including pooled portrait roof 163.2→157.1. Desktop roof maximum did increase; the sample maximum is not a robust percentile. These are controlled software draw proxies, not physical-device/frame-pacing verification. New candidate varied considerably by process/time in the initial paired runs.

| Pose | n per version | Parent median ms | Candidate median ms | Parent / candidate maximum ms |
|---|---:|---:|---:|---:|
| desktop menu | 8 / 8 | 551.6 | 349.3 | 798.7 / 788.6 |
| desktop drop | 16 / 16 | 550.0 | 447.6 | 996.4 / 768.9 |
| desktop roofs | 16 / 16 | 844.7 | 675.1 | 1062.9 / 1235.6 |
| portrait menu | 8 / 8 | 142.4 | 124.0 | 207.4 / 225.4 |
| portrait drop | 8 / 8 | 112.4 | 71.8 | 206.1 / 79.9 |
| portrait roofs | 16 / 16 | 163.2 | 157.1 | 615.4 / 391.5 |

## Quality rubric (0–4/U)
0 broken/unavailable; 1 primitive prototype; 2 coherent stylized/preproduction; 3 convincing production quality; 4 demonstrably photoreal / industry-leading with comparable evidence. U = unmeasured. Opening/first rooftop M/G/L/A/C/I/UI/P/R baseline 1/1/1/1/2/2/2/U/U; candidate **2/1/1/1/2/2/2/U/2** only for observed opening/roof component, regression safety provisional. New facade is still a repetitive box block, not accurate KC architecture. Character anatomy, facial detail, cloth/limb joints, realistic rig/animation, rooftop props, actual city/landmark geometry, physically plausible sky/indirect light/reflections, physical device timing, accessibility across other stages and full-world fidelity remain P1. No AAA/60 FPS claim. Remaining unobserved challenge components stay U rather than inferred from concept art or first stage.

## Rotation backlog from actual local low-tier challenge renders
- **2/3/5/8:** rooftop, vaults, limestone descent, seal and catacombs: stretched rock UVs, uniform square tiling, planar puddles and hard edge transitions. Prioritize metre-scale limestone strata, structured recesses, actual surface transitions, natural rock meshes and lighting/contact. Do not change traversable solids or doors.
- **4/6:** Riverfront and I-70 still use the separate lane backdrop and block-like vehicles/trees. Prioritize original hull/vehicle details, correct seated pose, credible wet-surface/water reflections and wake/road material scale; preserve current driving/boating input.
- **7:** Homestead mounted fixture retains the parent seated rider, inherited horse pose and motion. Farm buildings, tree foliage and grass are geometric proxies. Prioritize original farm geometry, vegetation and continuous equine/character models, not another unrelated gameplay change.
- **9:** new skyline also appears behind the final tower but its climbable masonry volumes and props still read as blocks. Priority: real-scale structural detailing excluding climb/landing collision changes.

## Final local release gates
- `npm run build:casino`, JS module syntax and diff whitespace checks passed; `npm run verify:saas` (213 + 51 + 140 + 5 = **409 Node tests** plus 22 mock-only Peer Pay checks, no actual transfers) passed on the final runtime.
- `LOW=1 CHROME_PATH=/tmp/chromium node deploy/test-queen-visual.mjs`: **20 scripted views** across all nine challenges plus menu, completion, phone menu and phone challenge, 24 screenshots total. [Actual browser log](full-visual.log). Progression, pause/quit, persistence, keyboard, voice playback counter and sound context passed (running, 53 step events, one recorded voice played and zero failed). Browser muted at OS output; sound hardware/listening quality not verified. This is deterministic local smoke coverage, not complete playthrough or physical device testing.
- Default and low/reduced-motion paired tests passed all six poses × two versions, actual keyboard and virtual-stick touch; identical transform, submitted tri/draw counts and buffers. Controlled same-scene pooled medians are favorable across the six poses; separately loaded page samples and tails were mixed, especially desktop and mobile rooftop. No sustained FPS claim. The controlled data and functional regression tests support a **scoped rendering-only release**, conditional on exact-parent main lease and authorized Cloudflare deployment/live verification. Do not generalize to full-platform performance or industry parity.

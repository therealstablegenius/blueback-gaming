# Oracle Sanctum — scene, accessibility and texture update audit
**2026-12-24 19:50 CST** · production remains unchanged · candidate held pending exact-head checks and real-device tests.

## Live evidence and scope
Public https://bluebackgaming.com/casino-floor/#/walk loaded in remote cloud Chrome, sound visually off, no account or wagers. Build footer `df0bbc65302b`, matching inspected main `df0bbc65302b8fb6574663e98142bc46b3648965`. Sanctum jump and the question “What is the city?” returned a visible Ezmerelda reading; no actual listening. Viewport 1363×936 CSS, DPR 1, drawing buffer 954×655. Single in-game HUD sample **0.9 FPS · LOW**, host/GPU unknown, remote browser, no external frame tracing; this is not the player's physical device, not a sustained 60 FPS test, and not attributable to the candidate. Shell anonymous GET timed out before HTTP; web lookup inaccessible, but interactive live browser succeeded. [Independent service monitor #84](https://github.com/therealstablegenius/blueback-gaming/issues/84#issuecomment-8052460153) 70/70 service, 5/5 browsers; deployment 414 success, live release manifest matched main. This audit did not deploy or modify shared radio, betting, backend, campaign, auth, wallet, RNG, multiplayer or map assets.

Live view: compelling original AfroTron Art Deco motifs, but intense glowing steps, dais and nearby lights wash out Howard's silhouette and fabric/wood/brass detail; fine floating text is distant and tiny. Treat visual identity as intentional; target balanced physically grounded material definition and a readable focal character, not generic desaturation. Current city grid is simplified, not a verified real-world street/house model.

## Change
Only runtime file: `axiom0-casino/floor/sanctum.js`. At new readings, draw fresh header rather than briefly show prior canvas. Respect current OS reduced-motion setting even after launch: show complete new text immediately, stable hologram scale/beam and platter/idle record visual motion. Preserve record drop, callback, spinning state, pose choreography and audio/voice path; regular mode keeps typewriter, spinning and lighting response. Dismissed panels no longer redraw their canvas, and hidden panels skip orientation calculation. The DOM reading remains the existing full-text path; no content or rules changed. No new textures/external assets or cost. Existing procedural geometry/materials and canvas work in source are retained.

## Reproduce, environment and methods
Source test checkout `8d00b930d96e8d864369d3aefcc1af2a287704c8` (11 main commits behind at audit; audited Sanctum exact current-main blob `d0c2e8de4550b4f1c3cdb9954ca3d6d1f4c85d3c`; compare showed no changes to walk/KC-world/casino-hall/Oracle/UI files used here; newer campaign pack/media, civic, shared engine quality and room changes not in local build). Full-source release tests were on this local checkout with the candidate, not a clean exact-main build. Build `npm run build:casino`; save baseline built sanctum.js before applying; run:

```sh
npm run build:casino
BASELINE_SANCTUM=/absolute/path/to/baseline.js CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node deploy/test-sanctum-reading-motion.mjs
npm run test:engine
npm run test:release
npm run test:saas
```

Chromium 158.0.8127.0 headless, Linux AMD EPYC 9V74, 9 available logical CPUs, 9.7 GiB RAM, ANGLE Vulkan SwiftShader software renderer; no hardware GPU. Actual built route with identical scene files, baseline module swapped only, external requests blocked and audio muted. One deterministic script per profile and version; fixed 16 ms **simulated** steps, manually rendered real composer at fixed pose, not frame pacing. Input: regular WASD, emulated touch forward pointer; ray-test all 16 hall portal meshes (not real navigation/transactions). Ask UI entered a harmless question. Texture.version deltas count requests to update canvas textures, **not the number of actual GPU transfers**; one actual texture onUpdate observed at captured render for each run. 156-character fixture, 300 deterministic steps (~4.8 simulation seconds); no player location collected. Screenshot at matched time after drop, normal text partially revealed as intended. Low profile explicitly uses `?quality=low`.

| Profile (CSS and buffer, DPR 1) | Full reading texture requests before → after | First-frame opacity | Dismissed pending requests | Preference switch requests (next 121 steps) | Callback count / input |
|---|---:|---:|---:|---:|---|
| Desktop 960×640, normal | 156 → 157 | .048 → .048 | 16 → 0 | 81 → 1 | 1/1; 11.7715m both |
| Mobile portrait 390×844, reduce (emulated) | 156 → 1 | .048 → 1 | 16 → 0 | 81 → 1 | 1/1; 11.7715m both |
| Mobile landscape 568×320, reduce, low (emulated) | 156 → 1 | .048 → 1 | 16 → 0 | 81 → 1 | 1/1; 11.7715m both |

Reduced-motion requests down **99.36%**; normal +1 intentional fresh header. After runtime preference change, hologram scale restored to 1, full opacity immediate, 1 update. Reduced-motion platter remains logically spinning, visual angle delta 7.6613 rad → 0; normal stays 7.6613 rad. All six cases: 16/16 portal ray hits and exact name/href/position parity, reading shown, same mute state, no observed JS or WebGL shader errors. No movement, door or audio source change. Actual audio listening, navigation into each portal, multi-user behavior and assistive technology physical-device tests remain unverified.

Desktop matched screenshot JPEG hashes identical `92007de1c60e1bf742c906d953b6de25be7b8d3f0503ac485ec6ee0676748aa2`. [Before desktop](before-desktop-reading.jpg) / [After desktop](after-desktop-reading.jpg); [before mobile](before-mobile-reading.jpg) / [after mobile](after-mobile-reading.jpg); [before low landscape](before-low-reading.jpg) / [after low landscape](after-low-reading.jpg). [Raw data](results.json). Final paired actual composer submit + gl.finish one-frame observations: desktop 1401.3→2094.6 ms; mobile 1419.8→1137.6 ms; low 1354→1627.1 ms; previous pair desktop 1471.7→1460.9 ms, mobile 1321.7→1451.0 ms. These cold/software samples are noisy/mixed and do not show an overall rendering speed improvement. Build-to-hook time likewise mixed, cache-sensitive and not equivalent to live loading. No GPU memory, input-to-photon, stable FPS, physical mobile or competitor performance claims. Hold for reproducible sustained real-hardware p50/p95/p99 frame times and no observed performance regression. 

Local build passed; engine 2/2, release 172/172, SaaS 5/5. **Evidence gate still incomplete**: tests on older local checkout with exact target module, not full latest-main CI; single software frame observations mixed; physical device/GPU and actual listening untested. No merge/deploy.

## Dated rubric (0 broken, 1 rudimentary/prototype, 2 coherent playable stylized, 3 polished production verified across settings/devices, 4 demonstrably category-leading in matched tests, U unverified; not a percentage or commercial ranking)
| Dimension | Baseline → candidate | Evidence / remaining gap |
|---|---|---|
| Photorealism/material fidelity | 1→1 | procedural PBR-ish shapes, material washout; textured microgeometry, authored roughness/normal and controlled exposure needed |
| Geometry, scale/environment | 2→2 | cohesive stylized city/dais; simple volumes; not metric-certified building or street alignment |
| Lighting, GI, reflections, shadows, atmosphere | 1→1 | ACES, emissive fog, generated environment, limited lights; excessive glare, no demonstrated dynamic GI, calibrated reflections/shadow detail lacking |
| Anatomy, animation & rig | 1→1 | procedural character, 2-bone arm IK, record drop preserved; face, cloth, silhouette and locomotion fidelity insufficient |
| Camera, cinematic effects | 2→2 | scene transitions and composer functioning, motion preference improvement local; tiny reading, flare focal hierarchy and smooth actual cadence still weak |
| Game-feel, controls, depth | 2→2 | local movement and reading/record action preserved; actual latency, chess, hunt completion, deeper interaction U |
| UI legibility/accessibility/onboarding | 1→2 candidate | new reading reset/full reduced-motion text plus touch; basic path verified; screen reader, font/contrast at distance, complete keyboard navigation U |
| Frame pacing, load, memory, scalability | 1→1 | remote sample very low; texture requests reduced in branch, total render performance unresolved |
| Polish, reliability, regression | 2→2 candidate | isolated local results, active doors ray tested, no exact main CI/physical device/release yet |
| Audio, save/recovery, network/multiplayer, demo/receipts | U | no listening, multi-user or receipt testing in this pass; practice only; prior cabinet scorecards separate |
| Georeferenced map fidelity | U | simplified world, no GIS survey; do not conflate with separate KC civic/Truth maps |

## Released industry references and comparison status
Genre-adjacent exploration/puzzle PC releases: [Croteam, The Talos Principle 2](https://www.croteam.com/the-talos-principle-2/) and [Cyan, Myst (2021)](https://cyan.com/games/myst/). Primary developer [Croteam UE5 interview](https://www.unrealengine.com/developer-interviews/inside-croteam-s-transition-from-in-house-tech-to-ue5-for-the-talos-principle-2?lang=en-US) describes Nanite, Lumen and world partition for large detailed environments. These are aspirational capability/quality references, not copied art, levels, interfaces or gameplay; PC engines vs web software rendering are not matched. [Three.js canvas texture guidance](https://threejs.org/manual/pages/canvas-textures.html) and [Texture API](https://threejs.org/docs/pages/Texture.html) explain invalidation; [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) supports honoring OS preferences. No purchased games or assets. No comparable commercial field measurements:
- **Outperforming**: none verified vs commercial reference.
- **Comparable**: none verified vs commercial reference.
- **Below benchmark**: clear qualitative technical capability gaps in scene light transport/detail and authored character fidelity versus documented high-end methods; no measured comparative result. Blueback remote cadence well below aspirational 60 FPS; physical capability unknown.
- **Unverified**: comparative visual/animation quality, gameplay depth, latency, frame-time distribution, load/memory, desktop/mobile controls, onboarding/navigation, accessibility, audio, save/recovery, multiplayer/reliability, geographic fidelity and demo/receipt behavior. Do not characterize any as above industry leaders.

## Prioritized rotation backlog
1. P0 whole scene: get real-hardware traces, fixed matched resolution (1080p and actual lower-end/mobile), 60 seconds warm and repeated walk/focus, frame-time percentiles, dropped frames, freeze/context recovery, GPU memory where exposed; isolate bloom/emission budgets and opening bottleneck. Establish glare and color reference frames before touching lights; preserve portals and intentional AfroTron look.
2. P1 next fair rotation: table and domino interaction/legibility in demo-only; then weakest/unverified title from [portfolio](portfolio.md). Return to Oracle for physically plausible light/material definition, non-glare key/fill and normal-map/source provenance, quality fallback and transparent screen readability. 
3. P1 character: original metric body and face, authored meshes, eyes/hair/clothing, skeletal pose and close-view IK without changing player/record actions. 
4. P2 coverage: same protocol on all scenes, live navigation, physical assistive tech, audio opt-in and actual listening, reconnect, save, onboarding and public map-coordinate verification. Other workers own civic map expansion, shared radio and reliability; coordinate, do not modify their work in this branch.

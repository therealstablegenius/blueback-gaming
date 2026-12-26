# Cathedral Cave / Cave World — mineral dripstone, Dec 25 2026 CST

## Live baseline and scope

At ~04:51 CST, public [Cave World](https://bluebackgaming.com/cave-world) redirected to `/casino-floor/cave-world.html`. Cloud Chrome screenshot 1363×936 pixels showed entry tunnel, highly repeated rocky mottling, smooth light-colored conical stalactites/stalagmites and a flat dark teal stream ribbon. Clear entry/passage, walking/flying status, six named chamber shortcuts, control help, radio and narrator off, exit link visible. Two attempts to activate Enter timed out at browser input/runtime protocol; no confirmed movement or chamber traversal. This is an environment-dependent observation, not proof of a player-side bug or measured latency; no second uncontrolled retry. Screenshot observed and retained tab, not exported as a file. No actual listening, private accounts, purchases, wagers or physical location collection.

Current main [5d52ccdaf0602b0d2cc7740bc127a0d9d0b62345](https://github.com/therealstablegenius/blueback-gaming/commit/5d52ccdaf0602b0d2cc7740bc127a0d9d0b62345). Compared six commits since last pass; GIS, reserve story/voice and shared engine/test work observed, no selected direct scene or route-map changes in that comparison. The local older checkout (8d00b930) matches the four direct source blobs on main: cave-world.js `cc23cdc3ea948422b71248a014cc92d191fa29de`, page JS `732c70a8bfcb53a3e5ea0985e5e3cbc7eea1570a`, CSS `8584fe09dcc1be50b029db70d04642f4c260d43f`, HTML `40e1df8373cc4680095568a1dca357aafa4a5673`. Live asset SHA not shown by this page; no claim live build exact. Whole local checkout not current main, including site-assets.ts. No updates to Underground, THE DON, shared engine, routes or gameplay rules, terrain/path, controls, audio, betting/account systems or backend.

## Candidate (original procedural mineral geometry/material)

Change only `axiom0-casino/floor/cave-world.js`: retain seven contour rows and their scaled/seeded placements; varied taper and fluting, vertex mineral deposition colors, UVs, corrected seam normals and cap exposed end. High quality reuses existing original cave linear bump/roughness data; low omits these two additional per-fragment reads, still has bands and capped geometry. No external assets, purchases or new texture allocations. Material remains metallic-roughness PBR, not photoreal/true GI, no new shadows or postprocessing. Physical texture scale varies by instance as UVs use normalized height. Three.js [documented PBR material](https://threejs.org/docs/pages/MeshStandardMaterial.html). Risks: added high-tier shading work and a small triangle/attribute increase; no visual benefit claim until paired screenshots. Root deliberately open/buried, tip capped. The first fixture caught a concave high-detail tip fan; made tip circular and reran all tests.

## Exact-source CPU result, selected direct scene

Seed 7, full default 700 rings, 72 sides (not reduced geometry for fixture), high/low settings. Before module from exact matching original blob, after built module. No GPU. All 520 instance matrices and tint arrays byte-equivalent; all 25 spire instance groups and scene child count unchanged (68 high/67 low); non-spire geometry positions/indices identical. On eight spawn/teleport points, same coordinates, constrain return, floor, water and chosen light properties. No additional mesh groups or textural assets.

|Metric|Before|After|
|---|---:|---:|
|High triangles per spire|132|141 (+9, +4680 across world)|
|Low triangles per spire|84|89 (+5, +2600 across world)|
|High vertices / shared spire geometry|84|84|
|Low vertices / shared spire geometry|56|56|
|Shared spire UV/color bytes (high / low)|0|1680 / 1120|
|High/low spire groups|25/25|25/25|
|New textures|0|0|

Two cap/geometry fixtures verify normalized seam normals, UV wrap, vertex variation, positive tip winding and appropriate tier materials. Two exact baseline parity fixtures verify unchanged external scene/physics proxies, and reduced-motion fixture verifies time frozen for water shader. 5/5 CPU passes. Source syntax passed. Replay: `npm run build:casino`; `git show 5d52ccdaf0602b0d2cc7740bc127a0d9d0b62345:axiom0-casino/floor/cave-world.js > dist-casino/casino-floor/cave-world-baseline.mjs`; `CAVE_BASELINE=1 node --test deploy/test-cave-dripstone.mjs`; remove temporary baseline. For current candidate only omit env var (3 tests).

## Dated scorecard / benchmark

Scale 0 broken; 1 primitive/major deficiency; 2 coherent functional stylized/preproduction; 3 convincing production; 4 demonstrated industry-leading comparable evidence (requires equivalent metrics); U insufficient verification; N/A not applicable. Baseline qualitative/source M/G/L/A/C/I/UI/P/R = **2/2/2/N/A/2/U/2/U/1**. Candidate rendered scores U, not averaged.

|Metric|Blueback baseline and evidence|Comparison|
|---|---|---|
|Material and geometry|2 / 2: mottled rock and procedural continuous passage, primitive smooth spikes and uniform stream; source confirms default size/chamber variation|Below stated photoreal target; equal settings competitor U|
|Direct/indirect light, shadows/reflections/atmosphere|2: readable camera lamp and fog; source water shader uses approximate specular/Fresnel, not real scene reflection; no evidenced GI|Below visual target; equivalent settings U|
|Character anatomy/movement|N/A first-person exploration at entry, visible body absent|N/A|
|Camera/cinematic staging|2 static entry framing and original continuous winding route; navigation U|U|
|Gameplay depth/feel/input latency|U: flight/walk/portal controls disclosed, entry attempts timed out in cloud; no gameplay timing measured|U|
|HUD/onboarding/navigation|2 visible labels and six shortcuts; live radio overlays on upper right, no accessibility/mobile interaction measured|U|
|Frametimes, load, memory/scaling|U: screenshot resolution not equivalent to device GPU; CPU geometry counts only|U|
|Polish/reliability|1: simple spires, unresolved cloud input; other chambers and collision gameplay U|U|
|Audio, save/recovery, network/multiplayer|U; radio and narrator visibly off, actual listening and network tests not performed|U|
|Real-world map / casino receipts|N/A fictional procedural cave route, no casino wagers|N/A|

Feature references, not equivalent runtime measurements:
* [Deep Rock Galactic](https://store.steampowered.com/app/548430/Deep_Rock_Galactic/) (released May 2020): procedural cave exploration, distinctive formations/biomes, light-as-navigation, cooperative depth. Stylized rather than photoreal; do not copy caves or mechanics.
* [Sons of the Forest](https://store.steampowered.com/app/1326470/Sons_Of_The_Forest/) (released Feb 2024): first-person atmospheric exploration/survival and solo/co-op as genre-quality reference. Do not reproduce game levels, mechanics assets or art.

**Outperforming:** none verified. **Comparable:** none verified. **Below:** observed cave mineral fidelity and water optics below Blueback photoreal target; commercial like-for-like comparison U. **Unverified:** comparative GPU/latency/load/memory/controls/audio/network. No game purchases or competitor execution.

## Local checks

Linux x86_64 container, AMD EPYC 9V74, Node 24.24.0, 9.7 GiB visible RAM; not a physical gaming device. Isolated local build (unrelated tracked drafts saved/restored) passed; CPU 5/5 with original parity; engine 2/2, release 172/172, SaaS 5/5 = 184 total. Whole checkout not exact current main; exact-head CI is separate. Local visual runner failed before render: missing pixelmatch, local Chromium wrapper lacks its executable. No candidate screenshots, GPU timings or actual latency claims. Previous Sky Run #165 exact-head general graphics gate [51766717117](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51766717117) passed; candidate-specific A/B still unverified.

A standalone actual-built-page paired diagnostic (deploy/cave-dripstone-pair.mjs) is syntax-checked, not executed locally. It intercepts only the exact original cave module, freezes frame time, blocks API/media/external traffic, compares entry/deep-lake screenshots, tests entry/chamber/walk toggle across high desktop and low/mobile reduced-motion, records pixel diffs and renderer metadata. This provides software visual evidence only, not physical GPU/latency. A temporary branch-only step in the **existing** graphics-live workflow runs the paired diagnostic and uploads the result, after the standard gate, with no new job or deploy. It fetches and hashes the original blob. This draft-specific wiring must be removed or explicitly reviewed before merge; exact candidate CI results are pending. No new service, purchases, or paid assets authorized.

## Release gates and reproducible visual QA

No merge/deploy until exact-head CI plus matched actual scene screenshot/interaction checks and physical-device frame pacing. Use isolated built actual page at 1280×720 desktop software Chromium DPR1 and 390×844 mobile touch emulation DPR1, same seed, camera at entry and chambers 2/4/6, both normal and reduced motion; capture before/after full HUD and canvas. Check input: Enter, six teleport buttons and 1–6 keys, WASD/arrows, Walk/Fly toggle (G), touch pad pointer cancellation, keyboard focus, drag and pointer lock exit, low/high quality, radio/narrator state and exit path. Record actual renderer/GPU, CPU, memory, resolution/DPR and method; collect 60s frame p50/p95/p99 plus interaction input-to-present method on physical desktop 1920×1080 and actual phone. Geometry budget numbers are not FPS. A/B check root placement (formations do not invent collisions), banding, tip silhouette and seams, specular and potential high-tier cost. Compare audio only via actual authorized listening, save/recovery if supported, network behavior without private accounts. No real-world geo mapping or receipt flow in this fictional non-casino scene.

P0: paired actual WebGL screenshots and controls, determine whether cloud timeout reproduces on physical devices, mobile/reduced-motion, GPU cost. P1: true rock/water surface detail using original high-res PBR authored material, scene-correct reflection/indirect lighting and atmospheric staging, greater formation variation/LOD, realistic movement and input responsiveness. Rotate Underground or Cave Kit next. Full [portfolio inventory](portfolio.md). No new costs.

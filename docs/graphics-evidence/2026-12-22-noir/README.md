# Black Salt trilogy / Badly Broken — original motorhome and scenery pass

Date: 22 December 2026 CST. Exact controlled parent: `eb856f5d52360d2344a29ae89879778da7b36128` (I-70 town-building update). Production `/build.json` matched that parent at audit start. Fourteen served source/build assets byte-matched; all 48 published routes/aliases returned HTTP 200. HTTP reachability does not certify that 48 scenes render or their interactions work.

## Scope and design decisions

* Live Black Salt part 1: intro opened and first field/dialogue rendered (camera was not enabled). The beige motorhome, flat windows, tires and sparse night field were prototype-quality.
* Original motorhome shape has chamfered coach and cut-out wheel wells, dielectric painted body/glass, separate metal/rubber, aligned sloping windshield and wipers, trim, service panels, period stripes, mirrors, ventilation, fictitious registration, ladder, lens geometry and independently rolling wheels. Shared by all Black Salt parts and Badly Broken. The ladder, body and accessories are an original generic vehicle, not a copied manufacturer asset. The existing headlamp contract and wheel roll function remain; one wheel revolution still uses the same radius.
* 256×256 seeded enamel color and linear roughness channels on desktop, plus 256×128 original fictional registration artwork. Coarse/low quality keeps the new geometry and registration but omits both enamel textures, uses a single bevel segment, reduced wheel segments and no hub lugs/torus. Roughness is deliberately conservative. No real environmental reflections, ray tracing, HDR probe, GI, realistic glass transmission or photogrammetry supplied. Existing cabin, human models, audio and story rules are unchanged.
* Batch static trim and equal-radius rod/cylinder parts per local group. Split only the initial field and second-chapter turnaround scenery into bounded GPU instance cells. Original matrices, counts, placement and random draws are preserved, with conservative fog-distance culling in the drive stage and frustum culling in both. Fog threshold is a visual approximation (FogExp2 transmittance below about 0.0005%, with full bounding radius and camera margin).
* Fix Black Salt narrow-view HUD to keep objective and sound/privacy controls in different lanes. Existing reduced-motion behavior retained. No changes to garage, story rules/core, world collision, camera opt-in, auth, wallets, betting, RNG logic, multiplayer, backend or audio/voice logic.
* No assets purchased, new external services or costs.

## Benchmarks and acceptance

Three.js [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) supplies a metallic/roughness PBR model; [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) supports reducing repeated draw submission and bounding-sphere/frustum culling. The engineering direction is individually calibrated material response, not applying extra effects. For later real-quality work, use image-based lighting/probe calibration and real-scale art, measured against the [Lumen performance-guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine) principle of quality tiers and frame-time budgets; no Lumen implementation is claimed.

## Reproduction

From the repository root with pinned dependencies and Chromium/Playwright available, build with `npm run build:casino`. Save the parent's built `noir-models.js`, `black-salt.js`, `badly-broken.js`, and both stylesheets to the fixture directory. Then run:

```sh
BASELINE_ASSET_DIR=/path/to/parent-files \
PLAYWRIGHT_MODULE=playwright CHROMIUM_EXECUTABLE_PATH=/path/to/chromium \
PROFILES=desktop,mobile,compact,landscape,low PACING=1 \
EVIDENCE_DIR=/path/to/evidence node deploy/test-noir-rv-visual.mjs
EVIDENCE_DIR=/path/to/story-smoke node deploy/test-noir-story-smoke.mjs
npm run verify:saas
```

Local server, separate browser contexts, external requests blocked, production state unreachable. Pointer lock is stubbed so keyboard/click paths can be exercised headlessly; mobile touch uses CDP dispatch. First three dialogue picks, real movement, pickup from a fixture-positioned player, privacy panel without activation, sound toggle state (not audible playback), wheel/lamp contract; for Badly Broken second chapter, set saved chapter locally, use actual dialogue and crank controls, fixed chase camera and perform keyboard/touch drive input. Other openings smoke tested separately; this is not a full-story playthrough.

The benchmark is THREE renderer calls, submitted triangles, texture/geometry counts and three synchronized render + gl.finish + one pixel readback durations after a warm-up, in Chromium 158.0.8127.0, ANGLE SwiftShader CPU rendering on AMD EPYC 9V74 virtual host, same actual buffer per matching profile. Twelve browser callback intervals after warm-up are short noisy samples, not physical display latency or sustained FPS. Textures are allocated objects, not VRAM bytes. Desktop default and explicit low quality, mobile/coarse profiles; no physical device/GPU, no real camera, no measured audio, no sustained thermal/memory/60 FPS claim.

## Iteration and evidence gate

The first detailed candidate rendered the RV more convincingly but the field's repeated synchronized timings were higher on mobile/explicit low. This version was not approved. The low path was simplified (see above) before retesting. The initial exact candidate data are retained separately as [initial pair](measurements-initial-candidate.json) and [initial alternating field timing](field-repeated-initial-candidate.json). A preliminary smoke script also had the wrong expected label for Part 3 (actual chapter is “The loop mile”); corrected the fixture, not the game. A direct Node syntax check on browser ESM failed because of Node's package mode; the actual browser import/build and release suite are the relevant checks.

## Exact final candidate: controlled results

Five baseline scenarios from the original matched run plus five final retests after the low-tier simplification. Each passed asserted movement, local pickup, camera consent, sound toggle, layout (candidate), wheel/lamp and applicable drive checks without page/shader errors or failed local assets. Before and after were run sequentially, not simultaneously, on the same virtual renderer.

| Profile / scene | Actual buffer | Submitted triangles (parent → candidate) | Draw calls | Sync render ms median | Callback median ms |
|---|---|---:|---:|---:|---:|
| desktop / field | 960×640 | 139,600 → 101,906 | 72 → 75 | 210.9 → 343.1 | 200.0 → 249.9 |
| desktop / chase | 960×640 | 199,890 → 113,404 | 195 → 192 | 416.4 → 354.2 | 341.7 → 291.6 |
| mobile / field | 487×1055 | 47,084 → 34,560 | 69 → 52 | 51.7 → 73.9 | 91.7 → 100.0 |
| mobile / chase | 487×1055 | 72,090 → 50,100 | 195 → 178 | 149.0 → 138.7 | 83.4 → 125.0 |
| compact / field | 320×568 | 47,084 → 34,562 | 69 → 53 | 64.6 → 71.8 | 16.7 → 16.7 |
| landscape / field | 568×320 | 47,140 → 36,874 | 72 → 61 | 45.8 → 70.3 | 16.7 → 16.7 |
| low / field | 960×640 | 47,140 → 36,634 | 72 → 60 | 83.9 → 120.5 | 108.3 → 75.0 |
| low / chase | 960×640 | 72,090 → 50,100 | 195 → 178 | 179.4 → 155.0 | 125.0 → 16.7 |

The field triangle reductions are real (desktop 27%, portrait 27%); chase reductions (desktop 43%, portrait 31%). Desktop field and several lower-tier field short medians are slower; three-sample timing pairs alone are not safe speedup evidence. Landscape/compact callback medians were virtually unchanged and the desktop/portrait drive probes improved. See the longer ABBA repeat below.

Candidate removes HUD/tool overlap in portrait, compact and landscape where observed. The remaining dialogue overlay can occupy much of a narrow view.

### Alternating field repeat (12 samples per context, ABBA, five warm-ups)

| Profile / candidate | Parent medians (ms) | Candidate medians (ms) |
|---|---:|---:|
| desktop / initial rejected | 256.2, 321.2 | 235.0, 202.4 |
| mobile / initial rejected | 75.8, 76.6 | 108.8, 112.9 |
| low / initial rejected | 92.6, 100.1 | 126.5, 109.6 |
| mobile / final lean | 76.2, 73.2 | 81.1, 81.6 |
| low / final lean | 85.2, 83.9 | 90.3, 90.9 |

On portrait and explicit low, the simplified path removes the pronounced slowdown of the initial detailed candidate, with remaining repeated median costs of roughly 7–9% in this CPU-only probe; sample ranges overlap substantially. That is not evidence of faster whole-game pacing.

### Paired images (actual isolated build)

- desktop-front: [before](before-desktop-front.jpg) → [after](after-desktop-front.jpg)
- desktop-rear: [before](before-desktop-rear.jpg) → [after](after-desktop-rear.jpg)
- desktop-field: [before](before-desktop-field.jpg) → [after](after-desktop-field.jpg)
- desktop-badly-chase: [before](before-desktop-badly-chase.jpg) → [after](after-desktop-badly-chase.jpg)
- mobile-field: [before](before-mobile-field.jpg) → [after](after-mobile-field.jpg)
- mobile-badly-chase: [before](before-mobile-badly-chase.jpg) → [after](after-mobile-badly-chase.jpg)
- compact-field: [before](before-compact-field.jpg) → [after](after-compact-field.jpg)
- landscape-field: [before](before-landscape-field.jpg) → [after](after-landscape-field.jpg)
- low-field: [before](before-low-field.jpg) → [after](after-low-field.jpg)
- low-front: [before](before-low-front.jpg) → [after](after-low-front.jpg)
- low-badly-chase: [before](before-low-badly-chase.jpg) → [after](after-low-badly-chase.jpg)

[Initial pair and parent raw data](measurements-initial-candidate.json), [final candidate raw data](measurements-final-candidate.json), [initial repeat](field-repeated-initial-candidate.json), [final lean repeat](field-repeated-mobile-low.json).

### Other story launch regression

All six desktop/portrait openings reached initial dialogue, rendered shared preview and accepted first dialogue click, with no camera requests, console shader errors, page errors or asset request failures. [Raw launch results](story-smoke.json). See [part 2 desktop](desktop-salt2.jpg), [part 3 desktop](desktop-salt3.jpg), [Badly chapter 1](desktop-badly1.jpg), [part 2 portrait](portrait-salt2.jpg), [part 3 portrait](portrait-salt3.jpg), [Badly portrait](portrait-badly1.jpg). This does not exercise later story branches, actual camera responses, or audible narration.


### Exact final remaining field repeats

| Profile | Parent context medians (ms) | Final candidate context medians (ms) |
|---|---:|---:|
| Desktop | 223.8, 240.5 | 242.8, 277.1 |
| Compact | 45.8, 48.3 | 55.5, 40.6 |
| Landscape | 42.3, 65.8 | 66.8, 68.6 |

[Raw remaining repeat](field-repeated-desktop-compact-landscape.json). Desktop timing direction differed between two independent runs; landscape timing spread was very wide (parent 29.9–210.3 ms, candidate 32.6–123.5 ms), but the repeated median suggests a possible regression even though the short callback interval median was unchanged. The lean path's portrait and explicit-low repeated medians were only modestly higher than parent. Actual physical GPU, sustained device thermal behavior and memory size are unknown.

**Release decision: HOLD on isolated branch.** Full build succeeded; 379 Node tests (191 + 51 + 132 + 5) and 22 mock-only adapter checks passed, 5 matched before scenarios + 5 exact final candidate scenarios and 6 additional story openings passed. The graphical improvement and triangle savings are real; performance regression safety is not sufficiently established. Do not fast-forward main or deploy this candidate. Revisit landscape/desktop field costs using a fixed, longer actual-device movement trace, investigate the paint/forward shading cost vs culling, and verify a leaner quality tier if warranted. Keep this branch's evidence distinct from production. No production financial interactions, camera activation, hardware FPS claim or new costs.


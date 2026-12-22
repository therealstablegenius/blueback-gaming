# Ales Circle — arrival / panel truck engineering pass (2026-12-22 CST)

Base `f68149dc19f85f74a68d45afd642f4d73d6fb9d1`. The public live /build.json reported this SHA and the live Ales model, chapter, CSS, core and shared walker/story files byte-matched the base source. In the actual cloud browser (1363 × 936 CSS screenshot), I selected **Drive in** and saw the rain, flat rear of the original truck, striped road, sparse forest, visible movement hints, Sound and Leave buttons. The resulting live view was preserved for review. The render lab below compares the source-built pre-change and candidate files, not idealized concept art. Actual live audio sound pressure and physical device performance were not measured.

## Original assets and constraints

- Painted and hand-constructed raised rear cargo doors, hinges, handles, recessed lamp housings, red and amber lenses, underbody, side mirrors, an original fictional plate and soft contact decal. Existing van chassis outline, wheel groups and rolling function, spotlight, camera, collision and inputs remain; the finale gains the body detailing but not the night-specific synthetic environment.
- One deterministic 8 m × 14 m road surface: fine aggregate, separate wet tracks, worn lane markings in the original coordinates, linear roughness data, no metallic asphalt, and a high-tier-only small-scale bump map (512 × 896). Low/coarse-pointer uses 256 × 448 albedo and roughness. Default desktop keeps 512 × 896 albedo and roughness; identifiable hardware renderer or explicit desktop quality=high enables bump and probe. Known software or unidentifiable renderer defaults to the cheaper material. The renderer string stays local; no fingerprinting telemetry. No gameplay PRNG dependency; no downloads or paid assets. Textures generated with Canvas2D from original code.
- High-detail desktop uses a small original **synthetic, non-HDR** equirectangular environment approximation on the arrival road and paint only. This is not a local reflection capture, real-world photometry, ray tracing or GI. The dark horror palette and existing lamps are retained. Flat distant ground and branch-tree geometry remain evident.
- Arrival woods and grasses partition existing instance transforms into 60 m cells, actual bounding spheres plus visibility beyond a conservative 260 m cell margin (fog density .015). All positions/counts preserved, no loading or network change. At 240 m the exponential-squared fog is already >99.999% opaque. No new frustum behavior in other games or chapters.
- Short touch landscape: dialog card fits below the HUD and scrolls to the existing choice button. Reduced motion disables arrival rain motion/stray stationary streak and veil transition. No changes to shared story, audio, narrative, movement, RNG, wallet, auth, backend or game rules.

## Industry technique benchmarks (not parity claims)

- [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html): metallic/roughness workflow, per-fragment lighting and environment textures. Correct channel/color-space treatment and surface scale are more important than brightness alone.
- [Three.js instancing / bounding volumes](https://threejs.org/manual/pages/how-to-update-things.html): correct per-batch bounds enable frustum culling.
- [Epic Unreal Engine Lumen GI and reflections](https://dev.epicgames.com/documentation/unreal-engine/lumen-global-illumination-and-reflections-in-unreal-engine): contemporary high-end dynamic diffuse bounce and indirect specular benchmark. Ales still needs scene-specific physically plausible reflected/indirect light; the small synthetic probe is not comparable to Lumen and no proprietary game assets, layouts or art were copied.

## Test method and actual results

The actual Chromium build was `158.0.8127.0` on `AMD EPYC 9V74 80-Core Processor` (virtual lab, ANGLE Vulkan SwiftShader software renderer, *not* a physical GPU). All paired camera positions/quaternions, viewport, render buffer and quality settings were matched; mobile portrait CSS 390×844 at DPR 2, compact 320×568 DPR 1, landscape 568×320 DPR 1, desktop 960×640 DPR 1. Reduced motion enabled for mobile, compact, landscape and explicit low. Default software desktop correctly selected the cheaper material; explicit high verified the advanced material/shader path. Actual three draw timings after one warmup each use renderer.render + gl.finish + one pixel readback; twelve normal rAF callback intervals after five warmup callbacks are separate, not display-frame timings. Script-ready is navigation to Ales renderer availability, not time-to-interactive or an end-to-end cold load measurement. Texture objects are Three.js counters, not GPU memory bytes.

| Browser profile | Actual buffer | Synchronized scene draw, median ms | rAF callback interval, median ms | Draw calls | Triangles | Texture objects | Script-ready ms |
|---|---|---:|---:|---:|---:|---:|---:|
| desktop | 960×640 | 480.5 → 307.4 | 366.7 → 150.0 | 77 → 97 | 200770 → 125310 | 1 → 5 | 783 → 1161 |
| mobile | 487×1055 | 147.1 → 117.1 | 83.3 → 50.0 | 77 → 95 | 61870 → 40614 | 1 → 4 | 1259 → 989 |
| compact | 320×568 | 84 → 64.6 | 16.7 → 16.7 | 77 → 95 | 61870 → 40614 | 1 → 4 | 664 → 1090 |
| landscape | 568×320 | 48.7 → 41 | 16.7 → 16.7 | 77 → 95 | 61870 → 40614 | 1 → 5 | 591 → 790 |
| low | 960×640 | 103.7 → 102.9 | 16.7 → 108.4 | 77 → 95 | 61870 → 40614 | 1 → 5 | 565 → 814 |
| high | 960×640 | 784.2 → 433.3 | 483.3 → 16.7 | 77 → 97 | 200770 → 125310 | 1 → 9 | 930 → 1731 |

The snapshot measures 37.6% fewer desktop rendered triangles (and 34.4% fewer low/mobile triangles); the source retained all 2,350 desktop or 845 low instances, 27 cells with 12 visible from the initial view. More draw calls and textures are the tradeoff. The full software desktop pair was repeated during engineering: higher shader detail had inconsistent callback pacing, so default known-software and unknown-GPU paths now skip the bump/probe; explicit high remains opt-in on those systems. Median callback intervals are variable (explicit low's worsened despite essentially equal synchronous cost) and this software lab has severe scheduling noise and long stalls; these numbers are not FPS or a guarantee of stable pacing. 60 FPS on physical capable devices remains unproven; test a real desktop GPU, Android and iOS at native render buffers over longer routes. Script-ready times are also mixed/variable; authoring new textures adds startup work. No claim of lower total GPU memory.

Every final candidate profile passed real browser keyboard events and CDP-emulated touch driving while rendering was paused for independent input verification (forward movement ≥1 m, key release/touch cancel clears input); the first voice-memo text dialogue reached from movement; existing Go on button advanced the dialogue; Sound toggle updated aria-pressed. No uncaught page errors, shader warnings, failed assets or external requests. All candidate HUD/tools/dialogue bounding rectangles inside their respective viewports. Baseline short landscape dialogue was clipped offscreen and obscured Sound, confirmed in paired memo captures; candidate shows the actual complete copy and button without clipping. Test harness uses deterministic pose for paired snapshots and blocks network; no production account, wager or payment used.

**Screenshots:** [desktop before](before-desktop-arrival.jpg), [desktop after](after-desktop-arrival.jpg); [mobile before](before-mobile-arrival.jpg), [mobile after](after-mobile-arrival.jpg); [landscape dialogue before](before-landscape-memo.jpg), [after](after-landscape-memo.jpg). Additional matched compact, landscape, explicit low and explicit high arrival images are in this directory. Rain positions/time vary; the paired geometry and camera are controlled. Each profile has raw measurements JSON. The actual live initial user-visible browser was inspected independently.

Extra paired low-tier desktop run: both base and candidate completed the actual arrival conversation, took the bicycle using the existing choice, drove to the Act II goal (chapter 1; starting truck's last z -431.76 m vs -431.78 m), with no story/core edits. The preliminary extended check used an incorrect assertion about the retained truck state after advancing; corrected the lab predicate to the actual chapter and next goal and repeated both. Then in a separate local resumed finale with a test-only saved chapter, all five vehicle selectors worked and selected the truck. [Finale before](before-low-convoy-truck.jpg), [finale after](after-low-convoy-truck.jpg); camera easing differs, so these are smoke evidence, not matched performance samples. Full finale puzzle/ending, all intermediate chapters and actual audio remain unverified. No live state modified by the local tests.

Exact final source `npm run build:casino`, `npm run verify:saas` (191 + 51 + 132 + 5 = 379 Node tests) and `node --test test-ales.mjs` (7 additional original story-rule tests): **386 passing, 0 failures**, plus 22 mock-only peer-payment adapter checks, existing demo/self-tests. No real transfers. The seven Ales core tests cover road movement, intentionally supernatural horse, ferry, highway, helicopter, convoy and narrative/saves. Build and route/casino voice controls verified in existing release tests. Runtime changes limited to the three scoped Ales files; byte comparison confirmed story core, shared walker/story kit unchanged. Final SHA-256 (source and staged production asset bytes):

```
1863066efd8676bdfbc265ed497baf2423cb9d1c2f2c07a540c724d1e5cf0b6d  ales-models.js
aa43044117d5c422376db4d86738ca859142708e042223a221c7ad5b7d47e679  ales-circle.js
5d5ecc253a8b7f3553c8349dba076ba5d19c59de3e9f9a284875b6ee8f5fd4ab  ales-circle.css
```


Reproduce via `npm run build:casino`, then `PLAYWRIGHT_MODULE=playwright CHROMIUM_EXECUTABLE_PATH=/path/to/chrome BASELINE_ASSET_DIR=/path/to/base-floor PROFILES=desktop,mobile,compact,landscape,low,high PACING=1 node deploy/test-ales-arrival-visual.mjs` (baseline directory needs unchanged Ales chapter/models/CSS/story kit from the base). For memory-constrained software environments use separate process/profile; a preliminary multi-context run timed out before Ales initialization on a reused browser context (cause unconfirmed) and a baseline landscape click was blocked by the pre-existing defect. The final independent profile runs avoid those harness issues. `EXTENDED=1 PROFILES=low` performs extra local story/convoy smoke.


## Inventory / prioritized remaining work

All 48 checked published game/presentation routes (including aliases and the chess document fragment) returned HTTP 200 at base (route matrix attached; router health only, not functioning 3D or room gameplay). Newly discovered Badly Broken and Black Salt remain due for their own interactive reviews. Rotate back to the casino table rooms, Oracle, hallway, Truth Ave cities and the weakest character/vehicle scenes after covering those new experiences.

Rubric M/G/L/A/C/I/UI/P/R = material/photo fidelity, geometry/scale, lighting, character/rig, camera/effects, game feel/input, UI, real device performance, polish/regression. 0 broken, 1 primitive, 2 coherent stylized/preproduction, 3 convincing production, 4 demonstrably photoreal/industry-leading with matched evidence; U unmeasured; never average unknowns.

| Scope | Before → candidate | Next work |
|---|---|---|
| Arrival road + panel truck | 1/1/1/U/2/2/1/U/U → 2/2/1/U/2/2/2/U/2 | P1 continuous sculpted coachwork, believable wet-reflection/indirect lighting, surface detail/vegetation and physically tested frame pacing. Still reads as stylized 3D. |
| Bicycle, wearer and stones (Act II) | U in all dimensions; transition smoke only if recorded | P1 original human anatomy, saddle/contact/leg cycling, weathered monoliths and environmental material/lighting. |
| Five-joint horse | U | P1 continuous sculpted creature, weight transfer & deliberate supernatural articulation; the five joints per leg are an intentional narrative feature, not the Estates normal-horse defect. Preserve that design. |
| June's ferry | U | P1 original hull/deck, physically plausible materials, water lighting/reflections and movement. |
| Toby's garage/highway | U | P1 authentic layout/workshop props, believable lighting/vehicles and motion while preserving loop rules. |
| Helicopter | U | P1 detailed airframe/rotor and pilot rig, weather and camera/readability. |
| Stone play/crowd | U | P1 skinned people, geological geometry, credible night lighting, staging and performance. |
| Finale convoy | U; original modes and model smoke if recorded | P1 verify player input through full puzzle/ending and coordinated vehicle motion; cinematic staging; all surviving modes on real devices. |

Do not infer AAA parity, global illumination, true HDR, physical-device FPS or full-story completion from a partial pass. Remaining priorities: physically based original materials, mesh fidelity, rigging, believable shadows/indirect lighting, scalable textures/geometry, frame pacing on capable physical desktop/mobile and real audio. No costs incurred. Full test and release gate required before merge.

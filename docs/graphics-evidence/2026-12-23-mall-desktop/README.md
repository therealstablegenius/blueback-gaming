# Howard Mall — desktop grounding, exact coarse/low fallback

December 23, 2026 CST. Current production/source baseline `53d03ea0cebc37988c5e3406f182148a0fd92071`: live build JSON matched main and the two affected live JS assets matched the exact previous built parent (Mall SHA-256 f0c6c1ac57ba9ab7378dd33d96d93db5dfe0a9901d8a884d5915b530fe4f8e24, people SHA-256 6954e7111a24c6b0b31638706140ef57b5a5f94336f08a8046c55f61ec83ffa7). All 73 known public world/room/alias URLs returned HTTP 200 (not render or playthrough certification). The Mall live scene previously directly inspected against the same asset hashes, still stylized; before captures here taken from exact source. Full per-game inventory, weakest areas and rubric are in the platform graphics baseline; this is resolution of the specific held Mall performance gate, not a regrade of all worlds.

## Scope and asset provenance

Previous [isolated V4 candidate and evidence](https://github.com/therealstablegenius/blueback-gaming/tree/graphics/mall-20261223-0747/docs/graphics-evidence/2026-12-23-mall-grounding) held for repeated coarse/low and landscape rendering regression signals. Reuse only that original self-authored mesh/canvas work on normal desktop: shelf backing & base cabinet, nearby metal profile detail in existing batches, 16-triangle cross-section floor diffuse approximation, one 64px soft contact atlas and instanced shadow footprints, conservative body culling and distance-hysteresis LOD. Original full body remains 1,898 triangles and hash 2090951816; original far tessellation 726 triangles; all non-Mall Crowd consumers retain original default. These are not a new high-fidelity rig, HDR, real cast shadow, GI, true reflections, AO ray tracing or independent AAA parity.

Crucial difference: existing coarse pointer or ?quality=low now constructs **none** of the extra meshes, map, material shader branch, instance buffers or floor/shelf tessellation. Existing full body, low batch draw and depth test, static geometry, controls and population are preserved. No change to shared walker, game rules, story, music, financial/RNG/Auth/backend services. All four floors, shop/stock positions, receipt choices, endings and player movement unchanged. No new asset purchases/licenses. Shared people class default body remains exact. Published technique references: [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html), and [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). Instancing/distance geometry tiering and budgeted local grounding are supported browser techniques, not the physically simulated light transport required for a high-end production scene.

## Controlled test method

AMD EPYC 9V74 virtual host / Chromium using ANGLE Vulkan SwiftShader CPU software rasterization, normal desktop CSS/backing buffer 960x640 at DPR 1; reduced-motion portrait 390x844 CSS DPR 2 (actual 487x1055), compact 320x568, landscape 568x320, explicit low 960x640. Browser fixture uses actual built pages, intercepts only the prior two JS/unchanged Mall HTML for parent and blocks external traffic; no live accounts, camera, real transactions or audible verification. Render proxy: warm draws followed by synchronous render + gl.finish() + read 1 pixel, not display FPS, real GPU frames or end-to-end latency. Initial separate-page order parent then candidate, reversed complete pair candidate then parent. Host scheduling is highly variable (even exactly equal work shows large timing shifts). Raw short rAF cadence, initialization wall time and render resource handle counts are evidence, not actual hardware FPS, bytes or cold-load benchmarks.

Deterministic parity test uses manual 16ms animation callback steps, fixed wall clock and seeded random, inactive campaign fixture on both pages (campaign source/asset unchanged, excluded only to prevent asynchronous unrelated content). Actual WebGL full framebuffer channel byte comparison and body transform/gait/palette buffer fingerprints, five fixed poses per low profile; no hash-only reliance. All 20 low matched frames have **zero changed RGBA channels** and identical body instance data, triangle/draw counts and resident/texture/geometry handle counts. The normal gameplay paired test also fingerprints static geometry/materials/transforms/mesh population excluding asynchronous campaign textures. Initial harness flagged a single asynchronous campaign texture handle difference despite identical static fingerprint; corrected the test scope and retained first raw data. First low deterministic hash probe also differed in three crowd views; repeat with explicit per-channel and body bytes established exact parity on all four profiles. Do not treat first noisy timers as performance gain in unchanged low path.

V5 desktop actual two-context alternating benchmark: both exact pages in one Chromium process with same manual clock and no background frame loops. Three warmups each, ABBA/BAAB/ABBA sequence (6 synchronized samples each per pose, 5 fixed poses); both renders physically draw via software. Initial independent result pooled 156.2→229.7 ms (adverse), while exact alternating pooled 106.3→102.9ms, sample p90 (interpolated) 178.0→176.7, 30 samples each, matched per-view medians:

| View | Parent → candidate median (ms) | Parent → candidate submitted triangles |
| --- | ---: | ---: |
| Concourse | 152.2 → 151.2 | 108,336 → 78,492 |
| Storefront | 71.7 → 57.3 | 130,818 → 10,706 |
| Store (clerk visible) | 45.4 → 45.2 | 10,050 → 11,408 |
| Far end | 124.8 → 125.4 | 102,936 → 74,550 |
| Oblique up | 106.3 → 105.7 | 198,510 → 87,254 |

The small per-view changes are within plausible noise. Store triangle increase is intentional joinery; storefront and oblique large reduction is from render-only culling. The fixed-clock probe controls for actor movement and clerk visibility. Further reverse order whole-game and repeat desktop tests required before release. No stable 60 FPS, real GPU/device performance, VRAM, thermals, real audio, or independent photoreal benchmark established.

## Quality level and next priorities

0–4/U (broken, primitive, coherent stylized/preproduction, production quality, demonstrated industry-leading photoreal quality, unmeasured). Whole sampled Mall remains **M/G/L/A/C/I/UI/P/R 2/2/1/1/2/2/2/U/2**; local shelf/grounding desktop candidate 1→2. Low grade unchanged. Next work: original continuous skinned human anatomy, natural planted gait/contact, differentiated merchandise, architectural module geometry and realistic material channels, calibrated illumination; measure on actual capable desktop/mobile GPUs. This follow-up specifically addresses the previously rejected coarse tier, not an all-game upgrade. Rotate next to weak Oracle and casino rooms/table components, Truth Ave and London/Estates humans/horse rigs; continue across all worlds and new scenes.

### V5 gate and reason for another refinement
V5 reverse separate-page pooled desktop 161.8→122.2ms; after the first adverse order, controlled repeat actual pages 141.0→140.6ms, but far-end view 166.3→234.8ms and p90 269.2→361.3ms. Same-document diagnostic 142.4→115.0ms pooled; far end 181.1→185.8. Exact low render parity established, but desktop tail signal remained ambiguous, so do not treat V5 as the final release. V6 additionally limits detailed shelf backing and cabinet assembly to near cells, plus smoothly tapers original soft shadows to zero from 20 to 28 m to reduce subpixel overdraw. It leaves the original low tier unchanged. V5 evidence retained.

## Final V6 evidence and release decision

The final narrower desktop enhancement passes the previously held low/landscape gate by preserving the exact existing draw tier (not by claiming a faster mobile game). All **20 matched V6 framebuffer poses** across portrait, compact, landscape and explicit-low: **zero changed RGBA channels**, same body buffers, draw counts, geometry and texture handles. In the full independently timed gameplay pair, low static fingerprint 885419947, 242 meshes, 7,104 static instances, 31 local scene texture resources, one crowd batch on all four profiles (asynchronous campaign content excluded only in these fingerprint counts). One full V6 landscape timing reading regressed 39.4→65.9ms despite exactly identical scheduled WebGL work and pixels; explicit low 143.7→69.6ms and mobile 73.0→44.5ms. This is strong evidence of shared software timing drift, not claimed physical performance improvement or loss.

| Desktop proxy, 960×640 | Parent median → final median | Tail / note |
| --- | ---: | --- |
| Separate fresh pages, four views | 200.4 → 112.7 ms | No camera-view median regressed in this run |
| Exact alternating pages, five views, 30 samples each | 180.5 → 136.5 ms | p90 525.0 → 404.9 |
| Repeat exact alternating pages, five views | 131.4 → 128.6 ms | p90 194.1 → 198.0 |
| Same-document diagnostic, four views | 138.9 → 85.5 ms | Approximate parent path, corroborative only |

Final repeat actual fixed-clock per-view parent→candidate median: concourse 163.5→177.4 ms (8.5% slower, first alternating -6.6%, swap -23%); storefront 87.4→81.5, shop 46.9→47.0 (first alternating +16.3%, same-doc +2.8%), far end 159.9→159.6 (first alternating +3.3%, same-doc -21.1%), angled-up 136.3→111.3. Final pooled results consistently favor candidate, former far-end and low-tier recurring concerns not reproduced in the final controlled work. The test does not establish all-view speedup or actual GPU safety/performance at 60 FPS. No claims about VRAM bytes or physical-device frametimes. Desktop resource cost is an additional compact far body batch and 64x64 opacity texture, two draws in a populated scene; the actual low path adds neither.

Final first-alternating fixed-clock triangle totals: concourse 108,336→76,896 (-29.0%), storefront 130,818→10,706 (-91.8%), angled-up 198,510→84,556 (-57.4%), far end 102,936→73,336 (-28.8%); shop with visible clerk 10,050→11,408 (intentional close joinery). Distant body triangulation 1,898→726 (-61.7%). Distance-limited contact shadows: far-end seven of 38 drawn residents have footprints, all seven positions match under 4e-10 scene units and within the 28m gate. 25 camera-frustum witnesses, 235 required visible body-spheres and zero missing. Four floors' 3,600 stock transforms/colors preserve exact hashes 3718921201, 3034778136, 1393521158, 3031485235. 10 paired actual-browser profiles, 4 full nine-receipt completions, actual movement, touch cancel, receipt/elevator and sound-state checks passed; no sampled uncaught page, shader or asset errors. Shared Crowd default geometry and body attribute hash verified in Causeway, Drag and offline KC3D fixture, not all multiplayer behavior. Full Node and mock gates in gates.txt. Screenshots in this folder are final V6. No actual account, payment or external transaction.

Reproduce after exact parent build:
```sh
npm run build:casino
BASELINE_ASSET_DIR=/path/to/parent/dist-casino/casino-floor CONTACT_TEST=1 EXTENDED=1 EXTENDED_PROFILES=desktop,mobile node deploy/test-mall-visual.mjs
BASELINE_ASSET_DIR=/path/to/parent/dist-casino/casino-floor node deploy/test-mall-low-parity.mjs
node deploy/test-mall-swap.mjs
node deploy/test-mall-shared-smoke.mjs
npm run verify:saas
```
Use CHROMIUM_EXECUTABLE_PATH and PLAYWRIGHT_MODULE as needed; EVIDENCE_DIR selects output. The updated candidate is scoped to the normal desktop tier, passes measured software render/interaction gates with the limits above, and preserves an exact observed existing low render tier. Suitable for conditional release via current-main compare-and-swap and the existing Cloudflare workflow, followed by live hash and smoke checks. Actual physical GPU/mobile validation remains a high-priority backlog item.

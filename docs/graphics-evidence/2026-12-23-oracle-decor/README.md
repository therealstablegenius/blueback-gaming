# Oracle City casino hall — original desktop decor and entry/pacing correction

## Audited production and source

December 23, 2026 CST. Started at production and main `935c4ae31195cf5161374391a5b5a5cad2ec0695`; synchronized to main and live `d13797cd4da3716c7e24ced82fb104209c9f9c25` (concurrent Killa City update). Both live Oracle asset hashes were verified unchanged: hall `da536541943cdf162f199529bdee7e168ce44cafee5ebd449eeb8e58bc7c9e2e`, walk `ded0023dd0f544eee2b1560ed29e8a8f989ba0f7918eefa780bac4d427de49c0`. Final rebuilt candidate: hall `4498263a48b1ba0806fd2afaa8f05bc4b937f5f2c7c83ada407fb692f285d431`, walk `ad28d6e0ad48e553aac531b1622cc98aa68c2c51d57da635ebe6edc9b90b8960`. Live Oracle inspected in cloud browser, 1363x936; stylized, repeated shapes, flat road/building surfaces and heavy neon. Hall jump pointed away from its doorway. 73 known public routes HTTP 200, reachability only (list attached); full game inventory and prior scores in [baseline](../../graphics-quality-baseline.md).

## Improvements and boundaries

- Six existing desktop fixtures: opaque opal approximations, faceted drops, ceiling mount, tapered brass canopy/cage and support rods, shared/batched geometry. No new lighting sources, ray tracing, real glass transmission, global illumination, or lighting-system replacement. Existing ceiling lights and emissive blooms remain.
- 78 existing desktop bottles: original shoulder/neck profiles, closed caps, muted tint, color-varied paper label atlas. Grouped by shelf, no new portal, collision, card, domino, betting, wallet, auth, RNG, backend, audio, movement-speed or multiplayer logic.
- Desktop-only decor; coarse touch and explicit low retain legacy visual path exactly. First more complex revision rejected after timing regression, second lighter revision also showed mixed mobile timings, so mobile decor not released. This is an intentional quality-tier difference, not a mobile realism improvement.
- Fixed hallway jump heading from -pi/2 to +pi/2: actual W movement from x=-34 toward x=-45.77 and through gold entrance, instead of away toward x=-22.23. No collision changes.
- Frame quality adaptation now sees actual foreground RAF elapsed time, not clamped simulation step, and skips first resume frame; controlled 6x500ms simulated callbacks produced 2 FPS and PR 1 to .75; parent stayed at PR 1 and displayed dash. 9-second simulated hidden/resume interval excluded. This is a synthetic telemetry test, not measured real FPS.

## Objective evidence

Screenshots from actual full app, matched camera and deterministic simulation, no concept plates composited in. Offline fixture intentionally blocks service/network access; visual asset parity between tested and rebased build verified by hash. Desktop 960x640 DPR1, Chromium/ANGLE Vulkan SwiftShader software on AMD EPYC 9V74 host. Six forced composer render + gl.finish + 1-pixel readbacks per pose (30 per build); this is blocking render time, NOT frame interval or GPU benchmark. Independent contexts:

| Pose | Draw calls before → after | Triangles before → after |
|---|---:|---:|
| Foyer | 661 → 425 | 58,008 → 55,664 |
| Main floor | 465 → 318 | 44,258 → 43,226 |
| Pit | 292 → 207 | 20,888 → 22,656 |
| Bar | 155 → 101 | 9,718 → 10,030 |
| Outside | 713 → 473 | 62,934 → 60,558 |

Fixture meshes 204 → 18, triangles 11,952 → 9,264, unique geometry 204 → 3; bottle meshes 78 → 24, triangles 3,120 → 3,432, unique geometry 78 → 2. Desktop pooled median 871.95 → 827.15 ms; p90 1180.86 → 1200.25 ms. Mixed per-pose timing and very noisy software; do not infer GPU gain. Rejected V1 pooled median 791.7 → 820.6 and p90 1176 → 1327 ms. Raw results attached. Final exact low fallback: portrait 390x844, landscape 568x320, explicit desktop-low 960x640, two matched poses per tier; **zero changed RGBA channels, exact draws, triangles and fixture/geometry counts**. No asserted timing delta from byte parity. Physical 60 FPS, VRAM, cold boot, input latency and audio output not established.

Click/jump, keyboard/touch movement and pointer cancel, 16 existing hall portal ray witnesses, unchanged hrefs/locations/collision samples, unchanged bottle positions, HELP, orbit, data-hunt reset, visible Oracle response and sound toggle state passed in the fixture (not physical listening, not true multiplayer or a real wager). No page/shader errors. Known offline 404s for casino/open, casino/me, stage queue and sovereign wasm; existing JS fallback. Reduced-motion layouts checked with touch profiles.

## Rubric and backlog

Hall M/G/L/A/C/I/UI/P/R before **1/2/1/1/2/1/2/U/1** → desktop candidate **2/2/1/1/2/2/2/U/2**. Low materials stay 1; entry/pacing correction applies across tiers. 0 broken, 1 primitive, 2 coherent stylized, 3 convincing production quality, 4 demonstrated photoreal industry-leading, U unmeasured. These are local qualitative engineering scores; not industry benchmarking or whole-world reassessment. City remains stylized. Nearby ceiling bloom clips fixture details; a physically plausible sky/indirect lighting and reflection pipeline, spatially coherent shadows, modeling individual stools and cabinetry, authentic material maps and natural characters remain necessary. P1 physical-device profiling, real animation and anatomy (London, Estates, Truth Ave), remaining card/domino standalone scenes; rotate with all newer worlds and keep scope distinct from stability and GPS workers.

Original procedural meshes and labels authored in casino-hall.js. No downloads/purchases, proprietary assets or external asset copying. Applicable public technical references: [Three.js InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh), [Three.js standard PBR material](https://threejs.org/docs/#api/en/materials/MeshStandardMaterial), [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). These are techniques, not evidence of achieved AAA quality.


### Alternating same-context diagnostic

Swapped only the decor groups inside the same actual full-scene composer and camera, 6 blocking samples per variant per pose, balanced order. Pooled median 654.05 → 628.30 ms; nearest-rank p90 838.80 → 763.50 ms. Foyer 785.75 → 617.50, floor 690.55 → 695.20, pit 406.50 → 568.30, bar 611.85 → 654.45, outside 603.75 → 595.45 ms. Pit/bar adverse here, and independent-context timing results differ, so no per-view performance guarantee; all five draw counts lower and overall medians favorable in two methods. The candidate deliberately retains exact previous decor on mobile and explicit-low. Physical GPU measurements remain priority. See swap-desktop.json.

### Rebased integrated test gates

At d13797c plus patch, casino build succeeded with both exact candidate hashes above; npm run verify:saas passed 226 root tests, 51 casino-core tests, 147 release/scene tests, 5 SaaS tests = 429 Node tests, plus 22 mock-only peer-pay adapter checks and casino demo. No real transfers. Browser evidence before rebase is equivalent for the affected Oracle asset bytes; concurrent arena source unaffected by this patch.

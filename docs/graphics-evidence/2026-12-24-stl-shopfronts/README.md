# Show Me the Dark — Sixth Street storefront candidate
**Pass: 2026-12-24 CST | Status: HOLD / draft only**

## Selection and provenance
Rotating from Oracle to a previously under-reviewed georeferenced first-person horror world.
Parent main `0135aae999e331e64c9dda499515d82b9ccaef39`. Public entry https://bluebackgaming.com/stl-nights.
The live kit downloaded at the start of this pass and the parent file matched byte-for-byte:
SHA-256 `983a3fa1a2f2f8f9bc48aec7466091e60a53ca8198eb55b75f3846ac5e6e2312`.
Candidate built kit SHA-256 `e2a49d8a6fdfac1f8d6b38cecc06c30df810a9595a6e06af61a94f86090200e5`.
No new images, downloaded assets, outside art, music, paid assets or dependencies. All new geometry, dimensioned framing, colors and materials are original procedural additions to existing Blueback geometry. Not a claim of exact surveyed shopfronts. No game logic, movement, story, encounters, audio, wallet, auth, betting, RNG, multiplayer, other zone or server modifications.

## Verified local component
The previous exterior blank panels are now dark glazed storefronts with mullions, transoms, sill and frame, kick plate or segmented weathered plywood and battens. Explicit coarse-pointer/low-quality mode retains the literal old mesh path. Desktop near detail is grouped in two material batches per section (at most three panels, 18 m); LOD at 28 m with 12% hysteresis retains exact parent panel transforms and colors farther away. Maximum facade projection tested at 0.221 m; no changes to street width, routes, collision definitions, doors or objective locations. This is local decorative geometry only: glass is opaque dark dielectric appearance, **not transmission/reflection simulation**; no new GI, lighting or character animation. Road snow shapes and flat facade texture remain obvious limitations.

### Matched visual evidence
- [Near baseline](desktop-near-before.jpg) / [near candidate](desktop-near-after.jpg)
- [Street baseline](desktop-street-before.jpg) / [street candidate](desktop-street-after.jpg)
- [Far baseline](desktop-far-before.jpg) / [far candidate](desktop-far-after.jpg)
- [Mobile baseline](mobile-near-before.jpg) / [mobile candidate](mobile-near-after.jpg)
- [Explicit low baseline](low-near-before.jpg) / [explicit low candidate](low-near-after.jpg)

**Not screenshots of a complete playable session or production after deployment.** Controlled production-factory subset: roads, sidewalks, snow drifts, facades, storefronts, barricades. Test-only early return excludes the Railway Exchange interiors and characters, narrative, shadows/composer and rest of the scene. Same scene/camera, same seeded generation, existing light settings, nearest lamp allocation and identical test settings for both. Chromium 158, virtual AMD EPYC 9V74, ANGLE Vulkan SwiftShader CPU software rendering. Desktop 640×480 DPR 1; mobile emulation 390×520 DPR 1/coarse pointer; desktop low 640×480 DPR 1; reduced motion on, browser muted. No physical GPU or real phone. Six warmed render+forced GL finish/readback samples per variant/pose, alternating order. No direct FPS or input latency claim; readback includes synchronization overhead and CPU scheduling noise. [Raw per-profile samples](desktop.json), [mobile](mobile.json), [low](low.json), [summary](summary.json).

| Desktop pose | Draw calls base → candidate | Triangles base → candidate | Median render + readback ms base → candidate |
|---|---:|---:|---:|
| Near | 37 → 32 (-13.5%) | 15,542 → 15,974 | 112.20 → 129.40 |
| Street | 149 → 120 (-19.5%) | 16,376 → 17,720 | 151.10 → 144.60 |
| Far | 48 → 35 (-27.1%) | 15,564 → 16,572 | 116.25 → 104.70 |

Draw calls improved in three sampled component views; triangles increase, near render/readback worsens 15.3% while street/far medians improve. Far camera still sees some near sections. No robust GPU-speed inference; samples small and noisy. All three mobile and all three low screenshot pairs byte-identical; geometry counts equal and no GL errors in any profile. This demonstrates fallback parity in this fixture, not mobile gameplay performance.

## Scorecard and industry reference
Scoring: 0 broken; 1 prototype/simple; 2 coherent stylized; 3 convincing shipped production realism; 4 demonstrated industry-leading quality with comparable evidence; U unverified, N/A not applicable. A score describes the observed component, not a whole game or weighted average. M/G = visual observation at matched pose with provisional human judgment. No comparable industry performance measurements.
Reference: Remedy's [How Northlight makes Alan Wake 2 shine (Nov 2023)](https://www.remedygames.com/article/how-northlight-makes-alan-wake-2-shine) (released PC/console horror, directional quality reference, not equal platform). Published Northlight features include full ray-traced direct lighting, path-traced indirect lighting, dynamic wetness, volumetric lighting, data-driven scattering, voxel-based character controller and motion matching; compare methods rather than borrowing assets or levels. No purchase/demo execution, no competitor settings or same device samples. A PC-native engine is not a browser performance comparator.

| Metric | Night 1 parent → candidate | Industry classification |
|---|---|---|
| Photorealism/materials | 1 → 2 storefront only; dark blank backing vs separated framing; still visibly procedural | Below documented material richness and dynamic wetness |
| Geometry/environment | 1 → 2 storefront only, more plausible joinery; simple city block and snow | Below documented environmental detail/scattering |
| Lighting/indirect/reflections/shadows/atmosphere | 1 → 1 fixture, hemi/direct lighting and fog; no new supported indirect or real glass | Below documented GI/volumetric technique |
| Anatomy, rig and movement | U → U | U: not rendered in fixture |
| Camera, cinematic staging, effects | U → U | U: fixed camera poses, not gameplay |
| Gameplay depth, control, latency | U → U | U |
| UI, onboarding, navigation, legibility | U → U | U |
| Accessibility, desktop/mobile controls | U → U (reduced-motion emulated in component only) | U |
| Audio | U → U (muted; recording existence covered by source test, not heard) | U |
| Frame pacing, load, memory, scalability | U → U for gameplay; fixture results above | U: no comparable measurements |
| Save, recovery, networking/multiplayer, reliability | U → U | U |
| Real-world map fidelity | Stored TIGER/Line stations preserved, local station/inventory tests pass; independently surveyed appearance U | U |
| Polish/regression | U → U; component tests pass; whole app unavailable | U |

Industry comparative wins: **none proven**. Comparable metrics: **none proven**. Below reference: specifically documented rendering techniques above, not an equal-device ranking. Remaining unverified: all other rows and all other nights' current visual and interaction quality. Casino demo/receipt clarity, Ezmerelda, tables, dominoes and multiplayer not exercised; not touched. [Full portfolio coverage](portfolio.md). Historical findings remain separate from current measurements.

## Validation & release gate
Production build and source/build hash match. Tests: St. Louis nights 22/22, release 171/171, SaaS 5/5, engine 2/2 (200 test cases total; source tests not real gameplay). Documented asset recordings check is not listening. Full-game browser baseline failed twice: target crashed at Night 1 start; 480×320 skip-menu retry context closed. No inference that live game is broken: software renderer/container limitation and exact root cause unestablished. No full-game candidate interaction, movement, accessibility, audio or recovery smoke test, physical GPU or phone test; close view software readback slower. **Do not merge or deploy.** Draft is evidence only until complete browser and actual-device tests, near-view pacing, visual review and latest-main revalidation. No traffic stress testing.

Reproduce on parent-synced branch (existing deps + Chromium/Playwright; no cost):
```bash
git show 0135aae999e331e64c9dda499515d82b9ccaef39:axiom0-casino/floor/stl-kit.js > /tmp/stl-parent.js
npm run build:casino
BASELINE_ASSET=/tmp/stl-parent.js EVIDENCE_DIR=/tmp/stl-results \
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROME_PATH=/path/to/chromium \
node deploy/test-stl-shopfront-component.mjs
BASELINE_ASSET=/tmp/stl-parent.js EVIDENCE_DIR=/tmp/stl-full \
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROME_PATH=/path/to/chromium \
node deploy/test-stl-street-pair.mjs
node --test --test-concurrency=1 test-stl-nights.mjs
npm run test:release
npm run test:saas
npm run test:engine
```
Fixture uses local network only; full-game test checks movement/resize/visibility and complete render only where it can initialize. Errors in [baseline](baseline.log) and [retry](baseline-retry.log). No private logins, wagers or location collection.

## Prioritized backlog
P0: reproduce whole-game start and context recovery with real GPU/real phone; coordinate runtime bottleneck with stability worker instead of modifying shared engine. Validate movement/route/collision and narrative/audio, mobile touch, reduced motion, keyboard focus, load, memory and p50/p95/p99 frame time. P1: fix near readback regression, profile LOD transitions/snap and visible seams; evaluate baked light probes/rough glass, wet and roughness variation, high-fidelity original sidewalk/snow and facade assets with compressed mipmapped textures. P1: verify all other nights and geospatial station accuracy (no physical player locations), scene-by-scene. Rotate next to an untested route or weakest portfolio component, keep previous draft holds until evidence clears. The 16.67 ms target on capable actual hardware remains aspirational.

## Live checks (read-only)
[Route evidence](live-routes.tsv): 17 public HTML GETs and build/health endpoints all returned HTTP 200 after redirects. No live gameplay session or traffic capacity test was performed. Request timings are end-to-end curl from this container, not browser load or player latency. Candidate was not deployed; the production asset remained the parent at initial capture. Stability worker can review software-renderer launch failure separately.

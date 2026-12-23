# Howard Mall — architectural and rendering rotation

Date: 2026-12-22 CST. Exact parent: `eb856f5d52360d2344a29ae89879778da7b36128`. Production stamp matched main when inspected; eight local baseline artifacts (Mall HTML/JS/core, HowardShift, walker JS/CSS, KC crowd and Truth Ave humans) matched the served bytes. All 48 known routes/aliases returned HTTP 200 (route reachability only). Live `/mall` opened, Go in accepted, the first-person scene showed both corridors, stock signs, walking shoppers and objective HUD. Baseline deficiencies: coarse repetitive floor flecks at a four-metre period, plain storefronts and brown ceiling, rudimentary segmented crowd, flat fake lighting; mobile objective and controls overlap in portrait/compact emulation.

## What changed

* Original seed-generated 1024² terrazzo albedo (512² on existing low/coarse path), angular mineral fragments, subtle tile tones, ~0.8-m joints, mipmaps and real-scale repeat rather than exaggerated old flecks. Dielectric stone floor, dark stone inlaid border and narrow brass expansion strips. No new external assets or service. No reproduced proprietary design.
* Added original plinths, raised jamb strips, upper cornice, counter toe-kick, ceiling beam and lamp housings; differentiated existing material roughness/metal response. Original floorplan, shop apertures/collision, all 400 units across four levels, one-clerk logic, signs, receipts, paths, story fog and lighting progression unchanged. New lighting hardware is visual geometry; true photometric fixtures, HDR environment, indirect illumination, shadow realism, mirror reflections and continuous skinned actors remain open.
* Spatially chunk existing stock and architecture into 32 m cells; keep shared unit-box geometry, correct bounding spheres, automatic frustum culling and conservative eye-space fog-depth culling. Depth uses current camera direction/pitch (not world Z distance); reject only entire cells beyond the linear fog end with margin. Preserve every original instance transform, material tint and index mapping.
* Crowd render-only compaction: every original shopper still updates its seed, direction, position, turn behavior, gait and story state. Only bodies fully behind the camera or fully fogged are left out of the submitted instanced draw; 3 m conservative body/depth margin. Rebind seed-determined clothing and animation attributes when an instance slot changes, including the existing late-stage uniform. Original NPC interaction still uses the full list. Shared crowd/rig/Walker modules untouched.
* Local CSS separates the top objective and control lanes on narrow windows, maintains 44px controls, and gives dialogue more space in short touch landscape. Existing reduced-motion walker (no head bob) and Howard animation behavior retained; no new shake, flash or motion effects.

Engineering references: [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) metallic-roughness PBR, [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) shared transforms and computed bounding sphere, [Epic Games Lumen Performance Guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine) quality/FPS budgeting. These establish techniques and tradeoffs, not a claim that the Mall implements Lumen or exceeds AAA quality.

## Verification method

Actual local full static build, exact parent Mall HTML/JS intercepted for baseline; all requests restricted to local fixture, no payments or external actions. Chromium 158.0.8127.0 on AMD EPYC 9V74 virtual host, ANGLE SwiftShader CPU rendering, same actual buffers within each profile. Five synchronized render + gl.finish + 1 px readback after three warmups, median and short eight requestAnimationFrame callbacks; callbacks include browser work but are not displayed FPS. Scenes: arrival, side-facing storefront, counter, rear-end elevator approach. Crowd continued its own motion when screenshots were taken; matching camera coordinates and direction, not identical frame time. Local fixture positions only (not simulated journey); keyboard/touch movement uses real input, actual UI for receipts/elevator/sound, pointer-lock stub. No live camera, auth, multiplayer, financial or audible playback tests. Physical-device graphics memory, long-session thermal behavior and stable 60 FPS remain unmeasured.

Reproduce: from repository root, `npm run build:casino`; save the parent's built howard-mall.js and howard-mall.html into baseline dir; set Playwright module and Chromium path, then run:

```sh
BASELINE_ASSET_DIR=/path/to/parent-files \
PLAYWRIGHT_MODULE=playwright CHROMIUM_EXECUTABLE_PATH=/path/to/chromium \
PROFILES=desktop,mobile,compact,landscape,low EVIDENCE_DIR=/tmp/mall-evidence \
node deploy/test-mall-visual.mjs
VERSIONS=after PROFILES=desktop EXTENDED=1 EVIDENCE_DIR=/tmp/mall-extended \
node deploy/test-mall-visual.mjs
npm run verify:saas
```

## Paired result — exact built candidate

Five same-size profile pairs, all successful. Synchronized software-render medians in milliseconds, lower is better. These are *not* hardware FPS or a sustained run.

| Layout / buffer | Entry | Side | Shop interior | Far-end | Entry submitted triangles | Entry draw calls |
|---|---:|---:|---:|---:|---:|---:|
| desktop 960×640 | 310.6 → 191.7 | 292.8 → 87.4 | 168.9 → 55.3 | 148.0 → 162.4 | 319,514 → 108,336 | 67 → 122 |
| mobile 487×1055 | 121.2 → 73.0 | 65.6 → 55.0 | 58.9 → 26.6 | 92.5 → 96.1 | 160,026 → 60,830 | 39 → 94 |
| compact 320×568 | 94.0 → 81.2 | 55.0 → 19.3 | 56.3 → 16.2 | 120.9 → 43.2 | 160,026 → 60,830 | 39 → 94 |
| landscape 568×320 | 103.6 → 85.1 | 63.0 → 19.8 | 71.9 → 11.7 | 69.4 → 53.2 | 160,034 → 60,838 | 43 → 98 |
| low 960×640 | 110.5 → 83.6 | 93.2 → 77.0 | 73.3 → 24.2 | 149.6 → 98.2 | 160,034 → 60,838 | 43 → 98 |

All 20 matched views submit fewer triangles; desktop shop interior 319,400 → 6,888. Desktop entry 130 simulated shoppers, 39 drawn; mobile 46 simulated, 14 drawn. Architectural batches increase draw calls and extra texel count in desktop, so less geometry does not automatically guarantee a faster GPU. Parent portrait and compact HUD overlap repaired. 18/20 initial synchronized medians improved; desktop/mobile rear-end samples slightly slower, hence independent reverse-order repeat. Raw [paired measurement data](paired-measurements.json) records five individual samples, camera, draw statistics, texture/object counts (not VRAM), readiness and short rAF measurements for each view.

All four floors preserve 3,600 stock instance transforms/colors each: sorted fingerprints 3718921201, 3034778136, 1393521158, 3031485235 match across all ten scenarios. Each scenario passed local entry, actual movement >0.8 m, touch cancellation or key release, actual first receipt, all four levels, sound toggle state and no page/shader/local-request errors or camera requests. Extended desktop scenario completed nine distinct receipts and actual end-counter interaction, using fixture coordinates for travel; [full visit raw result](full-visit-measurements.json). Build and 379 Node tests + 22 mock-only payment adapter checks passed; no real financial operations. [Public route reachability](live-route-reachability.txt) is not a visual test.

## Matched imagery

| Desktop arrival before | After |
|---|---|
| ![before](before-desktop-concourse.jpg) | ![after](after-desktop-concourse.jpg) |

| Side-facing storefront before | After |
|---|---|
| ![before](before-desktop-storefront.jpg) | ![after](after-desktop-storefront.jpg) |

| Shop counter before | After |
|---|---|
| ![before](before-desktop-store.jpg) | ![after](after-desktop-store.jpg) |

| Rear corridor before | After |
|---|---|
| ![before](before-desktop-far-end.jpg) | ![after](after-desktop-far-end.jpg) |

| Portrait HUD before | After |
|---|---|
| ![before](before-mobile-concourse.jpg) | ![after](after-mobile-concourse.jpg) |

| Compact HUD before | After |
|---|---|
| ![before](before-compact-concourse.jpg) | ![after](after-compact-concourse.jpg) |

| Touch landscape before | After |
|---|---|
| ![before](before-landscape-concourse.jpg) | ![after](after-landscape-concourse.jpg) |

The new floor and architectural detailing are visible in the actual playable scene. Remaining defects are severe: faceted segmented characters, no contact shadows, sparse shelf items and repetitious storefront modules; illumination is still flat. Original models, physically credible light and indirect/reflection workflow are still required.

## Repeat performance gate

An independent timing-only ABBA run (before, after, after, before) was conducted after the regression suite finished; no concurrent build. The following four initial-scene probes use fresh browser contexts, five synchronized samples per camera, then the median across the ten samples for each version. No rAF or screenshot in this run. Lower is better.

| Profile | Entry | Side | Counter | Far end |
|---|---:|---:|---:|---:|
| desktop | 263.1 → 127.8 | 173.7 → 92.3 | 133.2 → 30.0 | 226.6 → 187.4 |
| mobile | 165.1 → 86.3 | 111.9 → 42.5 | 105.8 → 19.8 | 135.9 → 71.9 |

The repeat did not reproduce the previous far-end slowdown. It supports a bounded software-rendering improvement, not guaranteed real-GPU equivalence. All eight repeat scenarios passed layout/culling and no-error checks. [Raw samples](repeat-measurements.json). Recommended next step: actual desktop GPU/phone, 60–120 second continuous movement, context recovery and VRAM profiling.

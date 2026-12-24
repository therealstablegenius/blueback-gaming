# Standalone 777 cabinet audit — December 22, 2026 (CST)

**Base:** `25268f8d9e788dc2804aad33536c241993af0543`. Live Classic 777 displayed that build and the idle demo preview (10×7, 7, bell); no production wagers, transfers or account operations. Live blueback3d.js and stage.css matched the base exact bytes; stage.js/app.js matched after removing only the first generated build-stamp line. [Base hashes](baseline-assets.sha256) / [candidate hashes](candidate-assets.sha256), same normalization. These are standalone machines, not the Oracle walk-up cabinet props, orbital experience or floor tables.

## Visual work and provenance

Before: flat/unlit printed art, shading baked onto individual symbols instead of continuous cylinders, basic surround. After: three-dimensional recessed window, bevelled brass, steel rail, powder-coated housing and gasket, real curved reel segments with continuous analytic normals across rows, neutral paper ink and deterministic authored artwork for all seven existing symbol IDs. No external/purchased artwork or copied game components. The source in graphics/cabinet-reels.js is the provenance; no image synthesis/stock source. Only the existing outcome's exact matching cells receive a restrained underline; no guessed matches or preview wins, no reveal or settlement changes. The existing accessible textual result, 2D fallback, proof, voice/audio, controls, paytable and four machine types remain. Motion still changes discrete printed stops via the original animation, not a continuous physical roll; character anatomy is not applicable in the standalone reel window. The high tier uses metal/roughness PBR with existing synthetic RoomEnvironment reflection probe, calibrated exposure and 512px ink; low uses 256px ink, simpler diffuse, shared static meshes and fewer segments. This is not real captured HDRI, physical glass transmission, light transport/GI, scene-correct reflections or photorealism.

Sources for rendering benchmark: [Three.js PBR MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) and [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices). The latter motivates fewer draw calls and reduced back-buffer size; the former describes metallic/roughness and environment lighting. AAA target remains richer original physical assemblies, measured material reference, actual calibrated environment and smooth, faithful motion, not merely using these API features.

## Actual paired screenshots

Left = baseline, right = candidate; each at its captured browser resolution, JPEG composite; all local practice or idle screenshots, no actual money.

- [Desktop Classic](desktop-classic-pair.jpg), [desktop Five Line](desktop-five-pair.jpg)
- [Mobile Classic](mobile-classic-pair.jpg), [mobile Five Line](mobile-five-pair.jpg)
- [Compact DPR2 Five Line](compact-five-pair.jpg), [landscape Five Line](landscape-five-pair.jpg)
- [Explicit high desktop](high-desktop-classic.jpg)
- [Synthetic projected-match rendering](synthetic-markers.jpg) — render-only fixture, not a wager/outcome.

## Performance evidence

Local headless Chromium WebGL2, ANGLE Vulkan SwiftShader (CPU emulation) on AMD EPYC 9V74 host; not a physical gaming GPU/phone. Median of 5 synchronous staged Classic renders after 2 warmup runs; each measured stageFrame + GL finish + one-pixel readback. This includes CPU, driver sync and readback; it is **not gameplay FPS** or GPU timer. Reduced motion paired; high normal motion separate. Actual buffers vary due to lower tier. Cold/warm shader and process effects confound ready times. Single paired sessions per profile.

| CSS viewport, DPR | Actual buffer before → after | Staged median ms before → after |
|---|---|---:|
| 1348×928, 1 | 982×334 → 834×283 | 64.3 → 61.8 |
| 390×844, 1 | 323×146 → 274×124 | 19.7 → 13.3 |
| 320×568, 2 | 526×238 → 223×101 | 36.3 → 10.7 |
| 568×320, 1 | 332×99 → 282×84 | 16.7 → 10.1 |
| High 1348×928, 1 | 982×334 (baseline same size) | 64.3 → 133.7 |

Classic low: 9→8 draw calls and 3720→1346 triangles; high 8 draws/3698 triangles. Desktop auto is essentially flat/noisy; lower render buffers contribute strongly to mobile-emulation improvements. High materially slower on this software renderer and auto does not select it when software is detected or coarse pointer present. The DPR2 compact low view sacrifices some print sharpness; machine selector truncates its display label, but the separate machine heading remains visible. Physical 60 FPS, sustained pacing/latency, device thermals, memory and asset load outside this local context remain unmeasured. No new cost.

## Regression evidence

Full build + `npm run verify:saas`: 141 root, 51 casino, 126 release, 5 SaaS = 323 Node tests; 22 additional mock-only Peer Pay checks and five-settlement/tamper demo pass. Two extra marker unit tests pass. [Full output](regression.txt), [marker tests](marker-tests.txt). All 8 paired browser runs and 1 explicit high/normal-motion candidate passed: four machine modes, actual local demo keyboard/touch spin with exact result grid compared against accessible labels, cost and returned credits, existing focus/theme/limits, 44px targets and no horizontal overflow, desktop WebGL context loss with 2D fallback remaining visible on resize and recovery with same symbols. No recorded shader/page/missing-static errors. [Raw browser evidence](browser-results.json). Browser checks block external requests. Existing room regression: desktop/mobile blackjack local practice pause/resume/stand with hands visible, mobile dominoes unchanged layout (no tile played), [raw comparison](table-regressions.json). No actual physical audio/voice playback, live multiplayer session, physical input latency, or full screen-reader test; gambling/financial/auth/game logic/backend unchanged. No live bets.

Reproduce after `npm run build:casino`, provide BASELINE_ASSET_DIR built from exact base, optional PLAYWRIGHT_MODULE/CHROMIUM_EXECUTABLE_PATH, and run **one profile per process** (avoids rate limit in local disposable server):

```sh
node --test deploy/test-cabinet-reels.mjs
for p in desktop mobile compact landscape; do
  PROFILES=$p EVIDENCE_DIR=./cabinet-evidence/$p node deploy/test-cabinet-visual.mjs
done
PROFILES=desktop VERSIONS=after QUALITY=high MOTION=normal EVIDENCE_DIR=./cabinet-evidence/high node deploy/test-cabinet-visual.mjs
for p in desktop mobile dominoes-mobile; do
  VISUAL_CASE=$p EVIDENCE_DIR=./cabinet-evidence/table-$p node deploy/test-blackjack-visual.mjs
done
```

Release only with exact-parent main check and existing main-triggered Cloudflare workflow; verify build and asset hashes against candidate (build-stamp line normalized for app/stage/audio JS), unchanged audio assets and live preview with no transaction.

## Synchronization before release

Main advanced to `2df4edc57fa439bbe55007648dfb0502cb3b220c` (Drag Howard live opponent and mobile lanes). Applied this patch unchanged over that parent. All five candidate artifact hashes match the previous browser-tested build with only generated build-comment normalization. Full build and additional six Drag unit tests included: 147 + 51 + 126 + 5 = 329 Node tests, 22 mock adapter checks, plus prior two marker tests. [Full synced log](synced-regression.txt). Desktop and mobile local cabinet interactions were rerun successfully with zero captured errors, desktop context recovery passed, exact receipt and labels. [Synced browser smoke](synced-browser-smoke.json). Timing varied (101.5/20.7ms desktop/mobile, with concurrent release checks on desktop); not a controlled repeat of the paired timing table. The new Drag code/backend comes from main and is preserved unchanged by this patch. No additional new features or experimental adjustments to the verified cabinet files.

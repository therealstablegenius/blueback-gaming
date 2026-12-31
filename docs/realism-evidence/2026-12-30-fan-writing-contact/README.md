# Number One Fan — grounded existing work-tray prop

**Reserve only; do not merge or deploy.** December 30, 2026. Main pinned at `4463352c3e40e83aa17b904b54e0873f810b58bf` (tree `04ed594bc69cfbdc2d8b6db379800925a382f8fd`). Original game blob `be63e03c31c2a140118d8a20029a031fe8ba5921`; candidate `b93f4ccd2bb23301501863a74797333a99a41049`. Title is a registered nine-level playable game in the current Misfits Theatre gallery; its live HTML returned HTTP 200. This is a model-only change to the existing narrative furniture, not a verified depiction of any real address.

## Defect and correction

The existing writing tray was a single 1.5 × 1.0 × 0.08 authored-metre wooden box whose underside was 0.91 m above the original floor. It had no legs. The existing typewriter base bottom sat 20 mm above the tabletop. The candidate retains the original top, typewriter, paper, their transforms and materials, and extends only the model using four 75 × 75 × 910 mm original wooden legs and two 65 × 20 × 440 mm dark support runners. Both shared box geometries reuse the existing material objects. Supports sit within the existing furniture footprint; no collision or interaction state changes. No asset license ingestion, geographic additions, room layout changes, audio changes, payments or shared runtime edits.

| Witness | Before | After |
|---|---:|---:|
| Ground-to-tray support paths | 0 | 4 |
| Typewriter-to-tray contact paths | 0 | 2 |
| Positive axial gaps along support paths | unsupported 910 mm / 20 mm | 0 within 1 µm |
| New geometry objects / meshes | 0 / 0 | 2 / 6 |
| Exact isolated fixture software renderer (both screen sizes) | 4 calls / 38 triangles | 10 calls / 110 triangles |
| Scope-native geometry tests | 3/10 | 10/10 |

Existing materials: wood 0x6e4f2a roughness .85 and black 0x0d0d0f roughness .6 (Three defaults metalness 0). The stylized procedural title has no per-asset LOD and these small supports are the same at both tested sizes; no new textures or texture memory. Existing three r160 renderer already supports this model; separate AXIOM pipeline was inspected, not integrated.

## Evidence and limits

- All three staged source files verified by Git blob hash. Exact existing Three.js r160 CDN dependency was downloaded, pinned by SHA-256 in source-manifest.json, and used locally for both candidates; no new dependency in production.
- Actual native Three transformed boxes verified original mesh signatures, collision arrays, dynamics count, contact, footprint and budget in ordinary, night and underworld house variants. Baseline failed precisely the seven new support/budget checks; candidate passed all 10. Syntax check passed. This is not a full native repository suite.
- Actual local Chromium 141.0.7390.0 software-WebGL desktop 1000×700 and mobile-emulated touch 390×844: **4/4 paired sessions**. Seeded unlocked-level-3 checkpoint (test only), real menu selection, real E input (keyboard or CDP touch), writing progression and movement, original saved state and key/touch release verified. No page or HTTP errors. No physical device/whole campaign, CI, actual frame rate, audible playback, or production-release qualification. External YouTube intro intentionally blocked; used the game's existing Start Game Now action, muted browser. No music fetched or added.
- Four matched-camera fixture images: same actual game meshes cloned for a fixed diagnostic render, same camera position/projection per viewport. Eight PNGs inspected; legs are visible on both screens. Mobile fixed view crops outer table edges and player screenshots reveal the same pre-existing severe close-camera/roof occlusion and top HUD crowding in both baseline and candidate. Desktop camera also occluded; this prevents claiming full visual playability despite successful writing/movement. The fixed diagnostic view is not the player camera; preserve this as a separate blocker, not fixed by the model patch.
- Initial installed Chromium wrapper had no linked binary (failure log retained); re-run used available Chromium 141 with software renderer and passed. The fixture uses no gameplay code substitution; QA-only appending of read-only state/screenshot probes and local Three delivery. The checkpoint seed, mocked external media and test instrumentation are not in the released game source.
- Workflows from exact parent: all 25 inspected; deploy Worker matches main, Azure matches main/azure branches and main condition, other publishing triggers main/release-specific/scheduled/manual. Proposed realism branch does not match push production triggers. No workflow dispatch, account write, map-affecting write, rollback, or production change.

## Reproduction

From separate scratch directory containing exact original and candidate source staged as baseline/ and candidate/, place existing CDN Three UMD bytes at three-r160.cjs. Verify manifest source and dependency hashes. Then:

```bash
node --check candidate/public/misfits/number-one-fan/game.js
node evidence/geometry.cjs baseline # expected 3/10, seven failures
node evidence/geometry.cjs candidate # expected 10/10
CHROMIUM_BIN=/path/to/chromium python evidence/browser-pair.py
```

The source manifest and raw logs permit repeatable scoped testing. Full release gate remains HOLD. Prior separate #616 wheelchair and #589 route reserves remain untouched; combined source must be tested separately.

# Kansas City in 3D — controlled graphics and input evidence (2026-12-22 CST)

## Provenance and scope

- Live baseline commit `4c20d588f0eb5a3cd9593e03963919da70278696`: `kc-3d.js/css/html`, `kc-live.js`, `kc-grid.js` each byte-matched the live assets. Real live street labels and photographs were observed in the cloud browser near 27th & Prospect, map and walk modes. The cloud browser's GPU and physical display characteristics were not available.
- Paired screenshots here are **local browser renders**, not photographs of the city and not live screenshots. The fixture `deploy/kc-fixture.mjs` includes actual federal records around 27th & Prospect collected on 2026-12-22 plus a fabricated surrounding test street/house grid. Tests replace DEM and aerial imagery with deterministic synthetic flat elevation and green tile imagery; no external provider or authenticated service is exercised. The uniform synthetic yards deliberately expose generated geometry and UV differences. Moving residents/vehicles and frame timing vary across captures even under seeded random initialization. No geographic accuracy beyond the recorded real fixture is claimed.
- Material code `kc-map-materials.js` and irregular crown/light-arm geometry are original procedural Blueback study assets. No asset sale, externally licensed commercial artwork, cost or proprietary scene recreation. Existing federal street/building/address records and USGS aerial/terrain providers remain attributed in the live UI. Material maps are linear scalar multipliers; packed red height/green roughness are data, not sRGB photographs. The 128/256 px repeat textures are placeholders for location-specific higher fidelity, not actual photographed walls or asphalt.
- Low quality uses five 128² mipmapped maps, high uses eight 256² base multiplier maps and seven packed bump/roughness data maps plus lazily created gradient sky textures. The base-level map data is approximately 0.31 MiB / 3.75 MiB before mipmaps and renderer overhead, not measured VRAM. Distance-based tile LOD uses shared plain material variants for distant objects; detail is applied to tiles near the camera, including while zooming or walking. No per-building textures, no new downloadable art binaries. Flat road and wall positions and all hitboxes remain unchanged. The map-only opt-in does not affect Truth Ave's default materials/geometry.
- Independent benchmark: Three.js metallic-roughness PBR and mip/anisotropy documentation; Epic's contemporary Lumen GI/reflections and Nanite geometry streaming docs are quality references only. This pass does not implement dynamic GI, calibrated HDR lighting, ray tracing, photogrammetry or realistic skinned humans.

## Method

Built with `npm run build:casino`. Browser: Chromium 158.0.8127.0, ANGLE Vulkan SwiftShader software renderer on AMD EPYC 9V74 host, 9 visible logical CPUs, approximately 9.7 GiB visible RAM; allocation/contending load varies (observed system load ~14–18). Headless desktop 960×640 DPR1 low, touch 390×844 DPR2 low (render buffer 487×1055), compact 320×568 DPR1 and landscape 568×320 DPR1 low, high desktop 960×640 DPR1. Mobile profiles are emulated, not physical iOS/Android. Reduced-motion enabled; render buffer DPR chosen by existing app caps; high includes existing 2048 shadow map. Software timing probes wait for `gl.finish()` and a one-pixel readback after a single render, three measured repetitions after one warm-up; they are neither presented frame times nor sustained FPS, and are highly sensitive to VM contention and dynamic scene visibility. Jitter and differing resident/vehicle draws make small percentage comparisons misleading. No claim of 60 FPS or physical GPU memory measurements.

Use `deploy/test-kc3d-material-visual.mjs` with Playwright, local build and the baseline asset directory. Original source simulation and input handling are exercised; the harness sets the existing diagnostic `hold` flag true when sampling to avoid a continuous software render loop; screenshots enable real rendering momentarily. The actual before/after map and walk camera poses use the same origin, scene route and camera. Night probes return the camera to that matched walking pose after testing movement. One early candidate high walk sample used the map camera during a slow transition; the harness now waits for the walking camera coordinates and that run is excluded from the paired table. The final known-software auto and explicit high profiles exercise the final capability-probe change. No physical device was available; normal-motion rather than reduced-motion browser traversal was not repeated in this cycle. No camera permission, NPC vision opt-in, wallet, live wagering or novel backend calls are exercised.

## Evidence

### Paired captures (fixed fixture, not the live city)

| Scenario | Before | After |
|---|---|---|
| 960×640 low map | [map](before-desktop-map.jpg) | [map](after-desktop-map.jpg) |
| 960×640 low walking | [day](before-desktop-walk.jpg) · [night](before-desktop-night.jpg) | [day](after-desktop-walk.jpg) · [night](after-desktop-night.jpg) |
| 390×844 touch (DPR 2) | [walk](before-mobile-walk.jpg) | [walk](after-mobile-walk.jpg) |
| 320×568 touch compact | [walk](before-compact-walk.jpg) | [walk](after-compact-walk.jpg) |
| 568×320 touch landscape | [walk](before-landscape-walk.jpg) | [walk](after-landscape-walk.jpg) |
| 960×640 high detail, same buffer | [day](before-high-walk.jpg) · [night](before-high-night.jpg) | [day](after-high-walk.jpg) · [night](after-high-night.jpg) |

No new external service calls or paid assets. Existing original high tier remains explicitly available, but the disposable WebGL capability probe now chooses the same low tier as touch devices if the browser identifies a known software rasterizer. The high material study is a bounded quality tradeoff rather than a performance claim. The low-tier walk samples add five uploaded shared maps; near high-detail samples add more material/sky textures. GPU memory and long-session tile loading were not measured exhaustively.

### Same-buffer draw/finish/readback median (ms; lower is faster)

| Profile | Render buffer | Map before → after | Day walk before → after | Night walk before → after |
|---|---|---:|---:|---:|
| desktop | 960×640 | 430.2 → 231.5 | 202.8 → 253.9 | 310.4 → 268.9 |
| mobile | 487×1055 | 148.5 → 91.8 | 134.2 → 140.1 | 177.8 → 177.1 |
| compact | 320×568 | 84.7 → 192.5 | 69.5 → 79.7 | 141.6 → 107.8 |
| landscape | 568×320 | 218.2 → 151.8 | 217.4 → 229.1 | 161.9 → 166.7 |
| high | 960×640 | 925.9 → 1715.7 | 909.6 → 944.5 | 888.4 → 1356.1 |
| auto software (was high; now low; **not equal quality**) | 960×640 | 925.9 → 167.0 | 909.6 → 142.4 | 888.4 → 144.5 |

Raw camera poses, draw calls, submitted triangles, texture and geometry counts, three timing samples, readiness and assertions: [measurements.json](measurements.json). The four explicit low profiles are paired with the actual exact baseline and were completed before the final capability-probe-only change; final auto and high profiles were rerun after that change. In the software auto scenario the old default used 49 tiles/AA/shadows and the new selection uses 25/no AA/no shadows; this trades scope and quality for cost, not a like-for-like performance gain. See [auto walk](after-auto-walk.jpg). The paired equal-quality results are mixed, including a slower compact map and slower high-detail street measurements. Given uncontrolled contention and three probes, they do not establish sustained performance. View-dependent LOD is verified structurally: **0/25 low or 0/49 high** tiles use surface textures in overview; **1/25 low or 3/49 high** at street level in this fixture. Ready times (not cold load) and renderer object counts are in the raw data. No overall memory/scalability certification.

### Regression gate

- Full build, Node verification (176 root + 51 casino + 132 release + 5 SaaS = 364), and 22 mock-only Peer Pay adapter checks passed on the synchronized parent `5da8fe0`. No real transfers. After main added Black Salt and corrected the I-70 asset manifest, the patch was reapplied to `e56a9ade1ddb968229f3c14a690be7ac20c73d0e`. All six built KC assets were SHA-256 identical; the new pinned MediaPipe dependency 0.10.21 was fetched for the isolated build without enabling camera or pose capture. A fresh full verification on the synchronized parent passed 191 root + 51 casino + 132 release + 5 SaaS = 379 Node checks plus the 22 mock-only adapter checks. Source guard asserts map-only geometry preserves all building, road and collision coordinates.
- Five paired fixed profiles (desktop low, portrait, compact, landscape, high), plus auto-known-software final candidate profile; each candidate verifies movement, focus, jump and camera switching, nonoverlapping HUD, low/high surface budget, matched camera, photo disposal, scroll reachability and no JS/shader/missing-asset errors. Three emulated mobile profiles check real CDP multipointer hold and cancellation. Drive and fly **mode selection**, not all driving/flying gameplay, verified. Reduced-motion preference active in all profiles.
- Existing Truth Ave browser fixture: 6 checks passed (OSM unavailable fallback with federal outlines, address labels, ride to 2701 Prospect, house/task gate, collider unload, no JS errors). No changes to betting, card/domino mechanics, wallet, auth, RNG, speech, or backend. Tests cover the existing application code and source fixtures, not a production peer-to-peer settlement or a physical mobile device.
- Tested asset SHA-256 hashes:

```text
e74fb6a18fee0a9aee40599ddcdba4e1fc1171e54e96b1c31178d90dc97a4c06  dist-casino/casino-floor/kc-3d.js
a14775d3347bb9af18c06d08f12d1d4ec16c42510d11b728477335534908d223  dist-casino/casino-floor/kc-3d.css
2e25c00a4e1d1b93e22cd7c091833f937271824ff81d8af96b3ec642588e16ce  dist-casino/casino-floor/kc-3d.html
619af71df4c0a221f5f0dd4be065b4fc1ad358a176d1499398cd2bfaf6a5bc05  dist-casino/casino-floor/kc-grid.js
afd6f43b1ac8f778513dd9e30a9de371c6aa93f2013f4d85a385c4fd5e602821  dist-casino/casino-floor/kc-live.js
ae6aa45e8133d38be35be323c29c9a7b9f983f2f04a72ea3ca25ea99eb76a179  dist-casino/casino-floor/kc-map-materials.js
```

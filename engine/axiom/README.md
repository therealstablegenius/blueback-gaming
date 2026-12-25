# AXIOM graphics pipeline

Shared graphics foundation for the Blueback games: compressed assets, adaptive quality, world streaming, foot IK, sound placement and a screenshot gate. It is its own package. The casino build ships its modules to `casino-floor/`, but nothing changes in a game until that game imports them. Milestone status: [docs/engine-pipeline.md](../../docs/engine-pipeline.md).

| Part | Where | State |
|---|---|---|
| WebGPU with WebGL2 fallback | `src/renderer.js` | Both backends draw and match in software Chromium. Not seen on a real GPU |
| Blender models and rigs | `tools/build_rig.py` | One calibration human: 1.78 m, 21 bones, walk and idle. A test figure, not final character art |
| GLB delivery | `tools/build-assets.mjs`, `assets.config.json` | 7 assets, 3 tiers each, named by checksum |
| KTX2 textures | same | Colour: ETC1S (low, medium), UASTC (high). Normal and ORM maps: always UASTC |
| Meshopt geometry | same | Compression on every tier, simplification on low and medium |
| Inverse kinematics | `src/ik.js` | Two-bone legs, pelvis drop, foot tilt |
| Spatial audio | `src/audio.js` | Places sounds a game already has. Never creates or replaces audio |
| Adaptive rendering | `src/quality.js` | Drops resolution first, then the tier. Recovers slowly |
| Asset streaming | `src/streaming.js`, `src/grid-streaming.js` | Loads by distance, looks ahead at speed, frees GPU memory. Grid variant swaps LODs |
| Casino build | `src/casino.js`, `../../deploy/build-engine.mjs` | Ships WebGL and WebGPU bundles and a CSP-safe KTX2 worker |
| Visual regression | `tools/visual.mjs`, `baselines/` | 9 lab views and 2 deliberate faults that must be caught |
| Live game regression | `tools/visual-live.mjs`, `baselines-live/` | 4 game pages, WebGL and WebGPU loader scenes and a backend parity check, desktop and phone |

## Run it

Linux x86-64, Node 20 or newer.

```
npm ci && npm run setup              # packages and the pinned KTX encoder
npm run assets && npm run build      # several minutes first time, then cached
npm test && npm run visual           # needs: npx playwright install chromium
npm run visual:update                # accept a new look, then review baselines/ in the PR
npm run rig                          # regenerate the calibration human (downloads pinned Blender)
```

Serve `dist/` with any static server to open the lab. It is a synthetic test strip, not a real location.

## Use it in a game

The games pin three 0.170 as `three.module.js`. The casino build puts `axiom.webgl.js` beside it, so there is only one copy of three, along with the KTX2 worker and transcoder the loader needs under the casino CSP. Copy the `dist/assets` files you need next to the page. Details: [docs/engine-pipeline.md](../../docs/engine-pipeline.md).

```js
import { AssetLibrary, QualityGovernor, TIERS, pickTier, readDevice, applyResolution, assetTierFor } from './axiom.webgl.js';
let tier = pickTier(readDevice(renderer));
const library = await new AssetLibrary({ renderer, base: './assets/', tier: assetTierFor(tier) }).init();
const sign = await library.acquire('i70-sign'); scene.add(sign.scene);   // later: scene.remove(...); sign.release()
const governor = new QualityGovernor({ tier, onScale: (s) => applyResolution(renderer, TIERS[tier], s, innerWidth, innerHeight), onTier: (t) => { tier = t; /* reload assets at assetTierFor(t) */ } });
// each frame: governor.sample(msSinceLastFrame)
```

- Keep the game's current look as the low-tier fallback, and add its own screenshot views before switching it over.
- Call `FootPlanter.update` after the animation mixer. Characters need the bone names in `build_rig.py`, metres, feet at the origin and facing +Z.
- Give `SpatialAudio` the game's own context and muted output, so its sound switch stays in charge.
- `createRenderer` needs three's WebGPU build and different shader hooks. Custom `ShaderMaterial` and `onBeforeCompile` code must be ported to TSL first.

## Measured

GPU texture memory is calculated from encoded size (1 byte per pixel plus mipmaps), not read from a GPU.

| Asset | Source texture memory | Low | Medium | High | Download low / medium / high |
|---|---|---|---|---|---|
| i70-road | 32.0 MB | 1.0 MB | 4.0 MB | 8.0 MB | 1.02 MB source: 0.27 / 0.93 / 3.70 |
| i70-guardrail | 20.0 MB | 1.0 MB | 3.0 MB | 5.0 MB | 0.40 MB source: 0.28 / 0.90 / 2.84 |
| i70-sign | 57.8 MB | 1.2 MB | 3.9 MB | 14.4 MB | 0.42 MB source: 0.26 / 0.85 / 3.30 |
| midwest-grass | 64.0 MB | 0.5 MB | 2.0 MB | 4.0 MB | 6.43 MB source: 0.21 / 0.81 / 3.62 |
| gem-theatre | 16.0 MB | 2.0 MB | 4.0 MB | 4.0 MB | 1.23 MB source: 0.61 / 1.24 / 1.79 |
| arthur-bryants | 16.0 MB | 2.0 MB | 4.0 MB | 4.0 MB | 1.02 MB source: 0.55 / 1.19 / 1.75 |
| calibration-human | 0.0 MB | 0.0 MB | 0.0 MB | 0.0 MB | 0.59 MB source: 0.08 / 0.11 / 0.14 |

## Known limits

- **KTX2 saves GPU memory, not always download.** High-tier files can be several times larger than the WebP sources. Medium is the sensible default for most players.
- No frame rate has been measured on a real GPU or phone. The test machine renders in software.
- The live gate covers I-70, Killa City, Ozark Deep and She Devil (WebGL canvas only). Neither gate blocks deploys.
- Baselines come from Chromium's software renderer. They catch changes in the look, not driver-specific faults.
- **WebGPU has not been seen on a real GPU.** The live gate draws it on SwiftShader. That needs Vulkan for the compositor too (`--enable-features=Vulkan --use-vulkan=swiftshader`); without it the device is destroyed on the first canvas frame. The lab gate still runs without those flags and restarts on WebGL2. Games should pass `onLost` to `createRenderer` and do the same.
- three 0.170 cannot upload BC7 under WebGPU, so desktop WebGPU gets BC1/BC3 instead.
- three 0.170: do not toggle `castShadow` on one light under `WebGPURenderer`. Make a new light, as the lab does.

# AXIOM Hyper-Engine pipeline status

Shared foundation for [graphics-north-star.md](graphics-north-star.md) section 4. Everything is opt-in:
no existing game imports these modules yet, so game visuals and behaviour are unchanged.

| # | Milestone | Status | Where | Verified by |
|---|---|---|---|---|
| 1 | GLB build: meshopt, LODs, KTX2; shared loader | Done | `tools/assets/`, `axiom-loader.js` | unit test; real-browser KTX2 + meshopt load under the floor CSP |
| 2 | Quality tiers + dynamic resolution | Done (not tuned on hardware) | `axiom-quality.js` | unit tests |
| 3 | Renderer factory (WebGPU flag, WebGL2 fallback) | Partial | `axiom-renderer.js` | fallback path only; **WebGPU path never run on a real GPU** |
| 4 | Inverse kinematics | Done (helper); no game rig wired | `axiom-ik.js` | unit tests on synthetic bones |
| 5 | Spatial audio placement | Done (helper); not heard in a game | `axiom-audio-space.js` | unit test with a mock context |
| 6 | World streaming / chunking | Done (module); no world wired | `axiom-streaming.js` | unit tests |
| 7 | Blender headless tooling | Done | `tools/blender/` | run with the `bpy` 4.5 wheel on a generated test rig |
| 8 | Visual regression | Done; not a deploy gate | `tests/visual/`, `.github/workflows/graphics-visual.yml` | local runs; see PR checks for CI |

All runtime modules are built into `casino-floor/`, so pages import them as `./name.js`. They share
`./three.module.js` (three pinned at 0.170.0).

## Adopting a module

### Assets and loader

```sh
npm run build:assets                                   # assets/photoreal/models -> dist-assets/
npm run build:assets -- --in path/model.glb --out out  # --no-lod, --no-ktx2
```

Output is `name_lodN.glb` plus `manifest.json`; `dist-assets/` is ignored by git. Copy the files a game
needs next to its page and add them to the build (the local server only serves top-level
`casino-floor/` files and its listed subfolders).

```js
import { createAssetLoader } from './axiom-loader.js';
const assets = createAssetLoader({ renderer });           // omit renderer to skip KTX2
const { scene: model } = await assets.load('./car_lod0.glb');
const lod = await assets.loadLOD([{ url: './car_lod0.glb', distance: 0 }, { url: './car_lod1.glb', distance: 40 }]);
```

- KTX2 needs [KTX-Software](https://github.com/KhronosGroup/KTX-Software) 4.3+ (`ktx` on PATH); without it
  the build says so and keeps the authored textures.
- **KTX2 saves GPU memory, not always download.** Measured on the I-70 kit (WebP sources, KTX-Software
  4.4.2): 2.7 MB of sources became about 19 MB of GLBs including KTX2 LODs. Use `--no-ktx2` when
  download size matters more, and measure per asset.
- Meshopt quantizes geometry (node scale/offset may change). Code that reads raw vertex data must check.
- CSP: the floor policy blocks `blob:` workers and `unsafe-eval`, both of which stock `KTX2Loader` needs.
  The build writes `axiom-ktx2-worker.js` with the two eval-based transcoder helpers replaced
  (`deploy/basis-csp.mjs`), and `src/site-assets.ts` gives that one file the same WASM-only worker policy
  Stockfish uses. A three upgrade that changes the transcoder fails the build instead of shipping broken.
  The Oracle floor page (`index.html`) also has a `<meta>` CSP that lacks `blob:` in `connect-src`;
  embedded GLB textures will not load there until that is added.

### Quality tiers

```js
import { resolveTier, applyQuality, createDynamicResolution } from './axiom-quality.js';
const { tier, settings } = resolveTier({ gl: renderer.getContext() });   // ?quality=high overrides
applyQuality(renderer, tier);                                            // 'low' changes nothing
const drs = settings.dynamicResolution && createDynamicResolution({
  onChange: (s) => { renderer.setPixelRatio(Math.min(devicePixelRatio, settings.pixelRatioCap) * s); composer?.setPixelRatio(renderer.getPixelRatio()); },
});
// each frame: drs && drs.sample(deltaMs)
```

The feature flags (`bloom`, `ambientOcclusion`, `screenSpaceReflections`, `volumetricFog`,
`hdrEnvironment`) only say what a tier may afford; the game implements the effect. Software renderers and
most phones resolve to `low`. Detection thresholds are first estimates, not benchmarked.

### Renderer factory

```js
import { createRenderer } from './axiom-renderer.js';
const { renderer, THREE, backend } = await createRenderer({ parameters: { canvas } }); // ?renderer=webgpu
```

In three 0.170 `three.webgpu.js` is a separate build with its own classes. A game on WebGPU must create
every object from the returned `THREE`; `ShaderMaterial`, `onBeforeCompile`, `EffectComposer` and the
current CSS3D/post-FX bundles do not carry over. KTX2 with the WebGPU renderer is untested (the loader
bundle shares the WebGL build's classes). No version bump was needed.

### Inverse kinematics

```js
import { solveTwoBoneIK, plantFoot, CCDIKSolver } from './axiom-ik.js';
mixer.update(dt);
plantFoot({ hip, knee, foot }, (x, z) => terrainHeight(x, z), { forward: facing }); // per leg
solveTwoBoneIK(shoulder, elbow, wrist, handleWorldPosition, { pole: elbowHint });
```

### Spatial audio (placement only)

```js
import { createSpatialAudio } from './axiom-audio-space.js';
const space = createSpatialAudio(audioContext, { destination: existingMixerNode });
const engine = space.emitter(car.position);
existingEngineGain.disconnect(); existingEngineGain.connect(engine.input);
// each frame: engine.setPosition(car.position); space.updateListener(camera);
```

Route through the game's existing mixer so mute and volume keep working. Distance attenuation changes how
loud a sound is, so check by ear. Do not spatialise voice/narration without a design reason.

### Streaming

```js
import { createWorldStreamer } from './axiom-streaming.js';
const world = createWorldStreamer({
  cellSize: 64, loadRadius: settings.streamRadius,
  load: async (cell, lod, signal) => { const g = await buildCell(cell, lod); scene.add(g); return g; },
  unload: (g) => { scene.remove(g); disposeGroup(g); },
});
// on movement: world.update(player.x, player.z)
```

Stream visuals only; keep collision and gameplay data resident. If `load` returns shared geometry or
materials, `unload` must not dispose them.

### Blender

See [tools/blender/README.md](../tools/blender/README.md).

## Visual regression

```sh
npx playwright install chromium     # once
npm run test:visual                 # compare
npm run test:visual:update          # accept an intended visual change, then review the PNGs
```

Covers I-70, Killa City, Ozark Deep, She Devil and an engine smoke scene at 1280x720 and 390x844
(`VISUAL_CASE=i70` runs a subset). SwiftShader, seeded `Math.random`, fixed clock, virtual frames; only
WebGL canvases are compared (the DOM HUD is hidden, so HUD regressions are **not** covered). A case fails
when more than 1% of pixels differ. It does not gate `deploy-casino.yml`; adding that is a follow-up once
it has proven stable in CI. A PR that intentionally changes these scenes must update the baselines.

## Test fixtures and third-party code

`tests/engine/fixture.glb` and `fixture-ktx2.glb` are original procedural geometry
(`tools/assets/make-fixture.mjs`). The build ships three.js (MIT) and the Basis Universal transcoder
(Apache-2.0, notice in `BASIS-LICENSE.txt`).

## Not done

- No game uses the modules yet (integration belongs to the engine pipeline engineer).
- WebGPU on real hardware; frame-time and memory measurements on real devices.
- Baked lighting, SSGI/SSR, HDRI and other effects behind the tier flags.
- `axiom0-casino/floor/london3d/` is not served by `local.mjs` (existing behaviour, not changed here).

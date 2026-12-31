# AXIOM graphics pipeline status

Shared foundation for [graphics-north-star.md](graphics-north-star.md) section 4. The package and its API
are described in [engine/axiom/README.md](../engine/axiom/README.md). Everything is opt-in. She Devil
uses the frame-time governor (`axiom-quality.js`, through `bb-pace.js`); no game on main uses the other modules.

## Milestones

| # | Milestone | Status | Where (under `engine/axiom/`) | Verified by |
|---|---|---|---|---|
| 1 | GLB build: meshopt, LODs, KTX2; shared loader | Done | `tools/build-assets.mjs`, `src/assets.js` | unit tests; real-browser KTX2 + meshopt load under the floor CSP |
| 2 | Quality tiers + dynamic resolution | Done, not tuned on hardware | `src/quality.js` | unit tests, lab |
| 3 | WebGPU with WebGL2 fallback, behind `?renderer=webgpu` | Partial | `src/renderer.js` | fallback path only; WebGPU has never been seen drawing a frame |
| 4 | Inverse kinematics | Done; no game rig wired | `src/ik.js` | unit tests, lab figure |
| 5 | Spatial audio placement | Done; not heard in a game | `src/audio.js` | unit test with a mock context |
| 6 | Streaming | Done; no world wired | `src/streaming.js` (listed cells), `src/grid-streaming.js` (generated grid with LOD swap) | unit tests |
| 7 | Blender headless tooling | Done | `tools/build_rig.py`, `../../tools/blender/` | calibration human; export script run on a generated test rig |
| 8 | Visual regression | Done; not a deploy gate | lab: `tools/visual.mjs`; live games: `tools/visual-live.mjs` | `graphics-gate.yml`, `graphics-live.yml` |
| 9 | Casino build wiring | Done; modules only | `../../deploy/build-engine.mjs` | `tests/engine/`, live gate |

## What the casino build ships

`npm run build:casino` adds these to `casino-floor/`. It needs only the root install: no KTX encoder and
no `engine/axiom/node_modules`.

- `axiom.webgl.js`: the package API, sharing the games' `./three.module.js` (three pinned at 0.170.0).
- `axiom.webgpu.js` + `three.webgpu.js`: the same API on three's WebGPU build.
- `axiom-quality.js`: a plain copy of `src/quality.js`, 6 KB with no three import, for pages that need only the
  governor. The full `axiom.webgl.js` is about 150 KB.
- `axiom-ktx2-worker.js`, `basis_transcoder.js`, `basis_transcoder.wasm`, `BASIS-LICENSE.txt`.

It does **not** ship compressed assets. `npm run build:assets` writes them to `engine/axiom/dist/assets`;
a game that adopts one copies the files it needs next to its page and adds that to the build (the local
server only serves top-level `casino-floor/` files and listed subfolders).

## Adopting in a game

```js
import { AssetLibrary, pickTier, readDevice, requestedTier, assetTierFor } from './axiom.webgl.js';
const chosen = requestedTier();                          // ?quality= or the stored 'bb-quality'
const tier = pickTier({ ...readDevice(renderer), override: chosen });
const library = await new AssetLibrary({ renderer, base: './assets/', tier: assetTierFor(tier, !!chosen) }).init();
```

`assetTierFor` keeps downloads at medium unless the player chose high or ultra: high-tier KTX2 files are
several times larger than the WebP sources (sizes are in the package README). `createAssetLoader` loads a
single GLB without a manifest. Keep the game's current look as the low-tier fallback and add its page to
the live gate first.

Resolution only: `bb-pace.js` (in `axiom0-casino/floor/`) wraps the governor for a game that sets its own pixel ratio.
See the top of `she-devil.js`: make it with `createPace({ QualityGovernor, full, apply })`, call `frame(ms, playing)`
just before the draw, and skip it when `requestedTier()` is high or ultra. It acts below about 28 frames a second, never
goes under 75% of the page's resolution, waits out menus and loading, and gives up if fewer pixels do not help. Check a
new page with `deploy/test-she-devil-pace-visual.mjs` as the pattern.

WebGPU: `if (webgpuRequested()) { const api = await import('./axiom.webgpu.js'); ... }`, then create every
object from `api.THREE` and pass `onLost` to `api.createRenderer`. `ShaderMaterial`, `onBeforeCompile` and
`EffectComposer` code does not carry over.

## Content Security Policy

The floor policy blocks `blob:` workers and `unsafe-eval`, and stock `KTX2Loader` needs both. The casino
bundles start a static `axiom-ktx2-worker.js` instead, with the two eval-based transcoder helpers replaced
at build (`deploy/basis-csp.mjs`; a three upgrade that changes them fails the build). `src/site-assets.ts`
gives that one file the same WASM-only worker policy Stockfish uses. The Oracle floor page (`index.html`)
also has a `<meta>` CSP without `blob:` in `connect-src`; embedded GLB textures will not load there until
that is added.

The lab bundle (`engine/axiom/dist/axiom.webgl.js`) uses the stock loader and is not for casino pages.

## Visual regression

```sh
npm ci --prefix engine/axiom && (cd engine/axiom && npx playwright install chromium)   # once
npm run test:visual                 # live games, compare (Node 24)
npm run test:visual:update          # accept an intended change, then review the PNGs
```

The live gate covers I-70, Killa City, Ozark Deep, She Devil and an engine smoke scene at 1280x720 and
390x844 (`VISUAL_CASE=i70` runs a subset). SwiftShader, seeded `Math.random`, fixed clock, virtual frames.
Only WebGL canvases are compared (the DOM HUD is hidden, so HUD regressions are not covered). A case fails
when more than 1% of pixels differ. A PR that intentionally changes these scenes must update
`engine/axiom/baselines-live/`. The gate runs on pull requests only, so commits pushed straight to main can
leave these baselines stale; before refreshing them, build main and the branch and compare the two outputs.
The lab gate is described in the package README. Neither blocks
`deploy-casino.yml`.

## Not done

- Only She Devil uses a module on main, and only the governor. Its limits have not been tuned on real devices.
- WebGPU on real hardware; frame-time and memory measurements on real devices.
- KTX2 under the WebGPU renderer.
- Baked lighting, SSGI/SSR and other effects.

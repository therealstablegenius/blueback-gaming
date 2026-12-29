# Civilian spaceflight model qualification — 27 December 2026

**RESERVE ONLY / NOT ACTIVATED.** Branch `realism/lunar-satellite-asset-20261227-0847`, exact main parent `127a5cdd6cfeaf7d7ebcdef55ea1b9885a11e1a9`. This is a static educational asset milestone, not a new live game, flight simulator or aerospace SDK release.

## Defect and verified acquisition

The [NASA official model](https://science.nasa.gov/3d-resources/lunar-reconnaissance-orbiter-a/) credits NASA / Christopher R. Meaney. Downloaded the exact model from its [official linked repository, pinned blob](https://github.com/nasa/NASA-3D-Resources/blob/11ebb4ee043715aefbba6aeec8a61746fad67fa7/3D%20Models/Lunar%20Reconnaissance%20Orbiter%20%28A%29/Lunar%20Reconnaissance%20Orbiter%20%28A%29.glb): 654,500 bytes, Git blob 1f39b1d63fcaa1dbd9a2098ff4eb1d927558dca2, SHA256 in provenance.json. The upstream README describes free, copyright-free assets subject to NASA media usage guidelines; individual model page attribution and exact source match. No embedded or external images, no identifiable persons or visible insignia in both inspected illuminated views. NASA model credit is provided without endorsement. Scope limited to educational/informational offline engineering and reserve redistribution as a source asset. Commercial-facing usage, advertising, merchandising, casino/wagering and NFT/crypto associations remain excluded. NASA LRO (B) official description incorrectly refers to IBEX; not acquired. No SpaceX materials acquired or copied. No spend.

The original requires `KHR_draco_mesh_compression`; current `engine/axiom/src/assets.js` supports Meshopt, not Draco. The **actual baseline GLTFLoader rejected the original on both desktop and touch**. The explicitly Draco-enabled reference viewer rendered the source, then the exact same engine AssetLibrary code loaded the derived GLBs. No changes to engine, source game, gallery, build config, public route, payments or student records. Raw source is outside public, and existing global builder is not changed. Only the reserve asset manifest can load these models when explicitly served in the isolated qualification fixture.

## Geometry and calibration

NASA's [2006 deployed dimensional layout, p.25](https://science.nasa.gov/wp-content/uploads/2024/01/tooley-scobjectives-51906.pdf#page=25) reports 4.2 m and 2.8 m solar array dimensions. Uniform scaling 4.2/32.25800323486328 source units yields long axis 4.200 m and width 2.9433 m (about 5.1% wider than drawing). High and medium measured model bounds 4.333 × 3.423 × 4.200 m; low 4.326 × 3.395 × 4.200 m. Compared to uniformly scaled decoded source, maximum bounds change 0.10 mm high/medium, 28.7 mm low. Calibration is approximate: no flight-grade accuracy, original static pose not guaranteed actual deployed state, no pivots/animation, mass/inertia, collision/propagation or live telemetry. The patterned solar surfaces and small features are protected from simplification; small low-tier detail loss visible. Source color factors, metallic/roughness and sidedness are retained subject to import/export and quantization; no texture resolution beyond zero image textures, no manufactured reflectance measurements. Deduplicated material parameters (source 34; derived 28 after exact dedup). No new proprietary likenesses or sound.

| Quality | Triangles | File bytes | Draws (paired single view) |
|---|---:|---:|---:|
| Original (explicit Draco decoder reference) | 76,349 | 654,500 | 55 |
| High | 76,349 | 874,472 | 51 |
| Medium | 37,502 | 439,444 | 51 |
| Low/mobile | 21,460 | 278,260 | 51 |

High adds 33.6% bytes compared with the incompatible source but preserves geometry; medium and low cut triangles by 50.9% and 71.9%. The raw standard GLB baking intermediate was 5,992,728 / 2,961,576 / 1,708,860 B; existing Meshopt pipeline steps cut these to 874,472 / 439,444 / 278,260 B (85.4% / 85.2% / 83.7%). No image texture VRAM. These are isolated asset budgets, not overall game memory. The paired JPEG foreground-mask comparison of identical cameras and lighting gives medium/high mask intersection-over-union 0.9981–0.9992, low 0.9772–0.9787; method threshold RGB distance >32 from background, excluding top 85 px. Not geometric validation or proof of exact source physics.

## Actual checks and limitations

- Five native Node tests: source digest, Draco incompatibility declaration, three tier digest/geometry/size/PBR checks, monotonic tier/educational hold. All passed. Source decode adapter and offline Blender bake, then existing pinned Meshopt quantization/compression successfully executed.
- Five actual local Chromium software WebGL paired cases: original+high+medium desktop (1060×720), original+low emulated touch (390×844). All passed. Actual AXIOM AssetLibrary fetch, parse, tier selection, two handles / refcount and final release; keyboard-free pointer drag and CDP touch orbit change camera; 0 uncaught page errors. Baseline explicitly requires Draco. Source/derived fixed front and illuminated reverse views inspected; mobile reframed to fit, matched by profile. Screenshots and browser-results.json included.
- Dense five-copy renderer fixture: desktop original 381,745 rendered triangles / 275 draws; medium 187,510 / 255; mobile source 299,076 / 205 versus low 90,549 / 192 (frustum culling makes absolute scene counts profile-dependent). Counts are renderer observations, not hardware FPS or timing benchmarks. Individual loadMs in raw fixture record includes decode/load and is an unreplicated loopback observation, not throughput or performance guarantee.
- No full assembled game, real-device GPU, frame-pacing benchmark, actual flight simulation, engine-wide integration, full CI result, commercial clearance or deployment tested. No exact geospatial or flight accuracy asserted.
- Existing runtime Three 0.170.0 (MIT); its bundled Draco decoder is used only in offline conversion/reference and is not vendored. Existing AXIOM build tool versions used: @gltf-transform/core, extensions, functions 4.5.1 (MIT); meshoptimizer 1.3.0 (MIT); Blender 4.3.2 offline. No new runtime dependencies or imported aerospace SDK code. Prior SDK #292 remains separate.
- Current 23 root workflows reviewed. Reserve branch matches no push deploy triggers (main, azure-**, voices, the-don-release only); draft PR can trigger read-only graphics gate; no production action. Existing scheduled workflow freeze risks tracked in other PRs. A release gate is not satisfied.

## Reproduce locally (never deploy)

From repo root, using approved local Three 0.170.0, Blender 4.3.2 and existing engine/axiom npm dependencies:

```sh
D=assets/photoreal/models/lro-science
node tools/aerospace-assets/decode-lro.cjs "$D/original.glb" /tmp/lro-decoded.glb /path/to/three/examples/jsm/libs/draco/gltf/draco_decoder.js
blender -b --factory-startup --python tools/aerospace-assets/bake-lro.py -- /tmp/lro-decoded.glb "$D"
node tools/aerospace-assets/compress-lro.mjs "$D" engine/axiom
python tools/aerospace-assets/manifest-lro.py "$D"
node --test tests/realism/lro-asset.test.mjs
python tools/aerospace-assets/check-lro-browser.py --three /path/to/three --chromium /path/to/chromium --out /tmp/lro-evidence
```

The manifest is intentionally separate from engine/axiom/assets.config.json and public URLs. Do not copy the assets into live gameplay. Review provenance.json, isolated renderer evidence and coverage.md. Next: oldest independent portfolio environment in queue (Long Swim if no stroke-branch overlap), otherwise a distinct game; another lawfully reusable aerospace asset in a later pass. Dedicated THE DON head unchanged; approved narration availability remains 29/230.

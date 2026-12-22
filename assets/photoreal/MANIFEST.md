# Blueback photoreal asset manifest

Staged assets do not change any game until the upgrade worker integrates them. Paths are relative to this folder. `assets/` is outside `public/`, so nothing here is deployed to Cloudflare static assets until it is copied into a game. Sizes are bytes on disk. Triangle counts are exact index counts / 3. GLBs use `EXT_meshopt_compression` + `KHR_mesh_quantization` + `EXT_texture_webp` (Three.js: `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)`). KTX2 not produced: `toktx` isn't in the toolchain yet, so WebP is the fallback. Map key: BC base colour (sRGB), N normal (OpenGL +Y), ORM = occlusion R / roughness G / metalness B (linear). Generators live in `tools/photoreal/` (see its README). Previews: `_previews/` (offline three.js r170 renders, SwiftShader software GPU, not gameplay).

| Name | Target game(s) and use | Size | Tris | Maps | Source URL | License | Credit line | Status |
|---|---|---:|---:|---|---|---|---|---|
| materials/i70-asphalt-worn | I-70 main lanes/shoulders (also Truck It Up, Show-Me Bullet road crossings): 3.658 m tile = one 12 ft lane; aggregate, wheel-path polish, tar-snake crack seal, oil line | 6,855,790 (3 files) | — | BC, N, ORM @2048 WebP | created: tools/photoreal/gen_i70_road.py | Original (Howard Rice Media) | Original procedural asset, Blueback Gaming | Used in I-70 2026-12-22 only through the copy inside the road segment GLB; these full-size files are not shipped |
| materials/i70-lane-markings | I-70 MUTCD 6 in markings atlas: worn white dash, white edge, yellow edge, milled rumble-strip mask; thermoplastic bead roughness | 125,556 (3 files) | — | BC+alpha, N, ORM @1024 WebP | created: tools/photoreal/gen_i70_road.py | Original | Original procedural asset, Blueback Gaming | Used in I-70 2026-12-22 only through the copy inside the road segment GLB; these full-size files are not shipped |
| models/i70-road-segment-40ft | I-70 tileable 40 ft (12.192 m) eastbound roadway: 4 ft inside shoulder, 2×12 ft lanes, 10 ft outside shoulder, 2%/4% cross slope, 10/30 ft broken line, rumble strips, 2.5 mm raised paint; uses the two materials above at 1K | 1,070,636 | 78 | BC, N, ORM ×2 materials (1K embedded) | created: tools/photoreal/gen_i70_road.py | Original | Original procedural asset, Blueback Gaming | INTEGRATED in I-70 2026-12-22 (materials and cross-section swept along the game curve) |
| models/i70-guardrail-mgs | I-70 shoulder/median barrier (reusable in Truck It Up, River Run bridges): MGS W-beam 12 ft 6 in panel, 2 W6x8.5 posts @ 6 ft 3 in, 12 in blockouts, 31 in rail top, splice + post bolts; tiles on +X | LOD0 424,400 · LOD1 415,824 | 744 · 96 | galvanized BC/N/ORM 1K, blockout BC/N/ORM 512 | created: tools/photoreal/gen_i70_guardrail.py | Original | Original procedural asset, Blueback Gaming | INTEGRATED in I-70 2026-12-22 (LOD0 near; derived geometry-only LOD1 far) |
| materials/galvanized-steel-weathered | Shared metal: guardrail, sign posts, light poles, truck trailer hardware; spangle cells, zinc patina, white rust, grime run-down, rust spots, 1 m tile | 883,570 (3 files) | — | BC, N, ORM @1024 WebP | created: tools/photoreal/gen_i70_guardrail.py | Original | Original procedural asset, Blueback Gaming | Used in I-70 2026-12-22 only through the copy inside the guardrail GLB; these full-size files are not shipped |
| models/i70-guide-sign-kansas-city | I-70 advance guide sign "[I-70] EAST / Kansas City / 1 MILE": 18×11 ft panel 7 ft above grade, MUTCD green/white, 36 in original Interstate shield, Overpass Bold legend at 20/15 in, road-spray weathering, aluminium back + stiffeners, two W8x18 breakaway posts | LOD0 443,968 · LOD1 404,944 | 158 · 38 | face BC+mask/N/ORM 2048×1252 (LOD1 1024), aluminium + galvanized BC/N/ORM | created: tools/photoreal/gen_i70_sign.py | Original artwork; Overpass font SIL OFL 1.1 (rasterised) | Original procedural asset, Blueback Gaming; legend set in Overpass (Delve Withrington, Red Hat, OFL) | INTEGRATED in I-70 2026-12-22 (LOD0) |
| materials/midwest-roadside-grass | I-70 right-of-way, medians, Estates pasture, Sky Run fields: mown tall fescue/brome with straw thatch, clover, soil; 2 m tile (`--season winter` variant available) | 6,737,620 (3 files) | — | BC, N, ORM @2048 WebP | created: tools/photoreal/gen_midwest_grass.py | Original | Original procedural asset, Blueback Gaming | INTEGRATED in I-70 2026-12-22 via derived/i70 |
| hdri/moonless-golf-night | I-70 night sky / IBL (also River Run, Sky Run, Estates night): clear moonless sky, Milky Way, faint light-polluted horizon. Horizon has savanna tree silhouettes, so mask the lowest few degrees behind game terrain/treeline or use for env lighting only | 2K 6,688,317 · 1K 1,672,754 | — | Radiance .hdr equirect 2048×1024 and 1024×512 | https://polyhaven.com/a/moonless_golf | CC0 1.0 | "Moonless Golf" HDRI by Greg Zaal, Poly Haven (CC0) | INTEGRATED in I-70 2026-12-22 via derived/i70, lighting only, never drawn |

## Derived files shipped with I-70

`tools/photoreal/derive_i70_game.py` makes these from the assets above. `deploy/build-casino.mjs` (`i70Kit`) copies only what the game loads.

| File | From | Size |
|---|---|---:|
| derived/i70/grass-base.webp | materials/midwest-roadside-grass | 248,250 |
| derived/i70/grass-normal.webp | materials/midwest-roadside-grass | 361,418 |
| derived/i70/guardrail-lod1.glb | models/i70-guardrail-mgs LOD1, geometry only | 5,432 |
| derived/i70/night-env.webp | hdri/moonless-golf-night, 256×128, log2-encoded | 30,310 |

## Needs Howard's OK (paid / not taken)

None this run. All created assets are original; the one sourced item is CC0.

## Run log

- 2026-12-21: I-70 roadway kit (asphalt, markings, 40 ft segment, MGS guardrail, galvanized steel, guide sign, roadside grass) created; night HDRI sourced. Next gaps for I-70: tractor-trailer and passenger cars, Midwest tree cards (bur oak, cottonwood, red cedar), overhead sign bridge, mile markers, concrete median barrier, light poles. Then Killa City / Truth Ave (both lowest verified scores).
- 2026-12-22: road kit wired into I-70 (high tier on capable desktops). Vehicles, tree cards and buildings remain the biggest gaps.

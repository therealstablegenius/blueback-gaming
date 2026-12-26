# Photoreal asset generators

Deterministic, original asset generators for Blueback's Three.js games. Output is staged to `assets/photoreal/` and listed in `assets/photoreal/MANIFEST.md`; licenses go in `docs/graphics-asset-licenses.md`. Nothing here is wired into a game. That's the upgrade worker's job.

Requirements: Python 3 with NumPy, SciPy, Pillow; Node 24 (for `npx @gltf-transform/cli@4`).

```
cd tools/photoreal
python3 gen_i70_road.py          # asphalt + markings materials, 40 ft roadway GLB (~45 s)
python3 gen_i70_guardrail.py     # galvanized steel + MGS W-beam GLB LOD0/LOD1
python3 gen_i70_sign.py          # Kansas City guide sign GLB LOD0/LOD1 (fetches OFL Overpass font to fonts/)
python3 gen_i70_median_barrier.py # weathered concrete + New Jersey median barrier LOD0/LOD1
python3 gen_i70_light_pole.py    # 40 ft LED light pole LOD0/LOD1
python3 gen_i70_mile_marker.py   # D10-2 mile marker (--mile N)
python3 gen_semi_trailer.py      # 53 ft Blueback Freight dry van LOD0/LOD1 (~25 s)
python3 gen_midwest_grass.py     # roadside grass (add --season winter for dormant turf)
python3 gen_kc_street_kit.py     # She Devil street kit maps, 1K and phone sizes (needs the Lato and Linux Libertine fonts installed)
python3 optimize.py              # raw GLB -> meshopt + WebP GLB; material PNG -> WebP; removes intermediates
```

`derive_i70_game.py` makes the smaller files the live I-70 game ships (`assets/photoreal/derived/i70/`).

`optimize.py` uses `GLTF_TRANSFORM` if set (path to a local gltf-transform binary), otherwise `npx`.

Preview: serve the repo root (`python3 -m http.server 8765`) after `npm install`, then open `/tools/photoreal/preview/?mode=day|night&shot=road|rail|sign|asphalt|median|mile|trailer|trailerclose|trailer3q`. It loads the repo's pinned three. Units are metres, glTF +Y up. Every generator's docstring lists the reference dimensions it uses (MUTCD, MoDOT EPG, AASHTO M180, MwRSF MGS).

Integration notes:
- Road segment: tile along -Z every 12.192 m. Its markings material is alpha BLEND, raised 2.5 mm, so no polygonOffset is needed at normal near planes.
- Guardrail: tile along +X every 3.810 m; the traffic face is +Z. Rotate -90° about Y to face -X.
- Sign: the face is +Z. Retroreflection isn't in glTF, so at night drive `emissiveMap = map` and `emissiveIntensity` from the headlight angle.
- HDRI: load with `RGBELoader` and set `scene.environment`. Its horizon has non-Missouri tree silhouettes, so hide the lowest degrees behind terrain.

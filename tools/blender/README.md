# AXIOM Blender tooling (headless)

Generic export for any hand-authored `.blend`. The scripted calibration figure is separate
(`engine/axiom/tools/build_rig.py`, `npm run rig` in `engine/axiom`, pinned Blender 4.5). Use Blender 4.2 LTS
or newer. Nothing here runs in the game or in CI.

```sh
python3 tools/blender/naming.py                       # convention self-check, no Blender needed
blender -b -P tools/blender/make_test_rig.py -- --out /tmp/rig.blend
blender -b /tmp/rig.blend -P tools/blender/export_rigged_glb.py -- --strict --out /tmp/rig.glb
# then add the GLB to engine/axiom/assets.config.json and run: npm run build:assets
```

Without a Blender install, the official `bpy` wheel works too (its Python version must match the
wheel, e.g. 3.11 for bpy 4.2): `python tools/blender/export_rigged_glb.py --blend x.blend --out x.glb`.

## Conventions (enforced by `--strict`, warnings otherwise)

| Thing | Pattern | Example |
|---|---|---|
| Mesh | `CHR_` / `PRP_` / `ENV_` / `VEH_` + snake_case, optional `_lodN` | `CHR_howard_lod0` |
| Armature | `RIG_name` | `RIG_werewolf` |
| Bone | `build_rig.py` names; `.L` / `.R` allowed | `lowerLegL` |
| Action | `clip` or `asset\|clip` | `walk`, `werewolf\|run` |
| Material | `MAT_name` | `MAT_wolf_fur` |

- 1 unit = 1 metre; character faces -Y in Blender (exports as +Z in glTF); origin at the feet.
- Every vertex of a skinned mesh needs a bone weight.
- Three.js strips dots from node names on load (`shin.L` becomes `shinL`, so prefer the suffix without a dot); look bones up that way.
- Record every third-party source (for example CMU mocap) in `docs/graphics-asset-licenses.md`.

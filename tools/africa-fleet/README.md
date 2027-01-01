# Africa fleet models

The jeep, bush plane, helicopter and seated ranger are modelled in code here and saved to `public/africa/js/fleet/`.
The game loads the finished files; nothing in this folder ships.

    npm i --no-save three@0.170.0 three-mesh-bvh@0.7.8 three-bvh-csg@0.0.16 @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
    node tools/africa-fleet/build.mjs          # all, or add: jeep | plane | heli | crew

- Keep the files under `public/africa/js`. local.mjs (Azure) serves `.glb` and `.png` there, and nothing from `public/africa/assets`.
- Forward is +z, so the pilot's left is **+x**: red light on +x, green on -x.
- `MAT` in kit.mjs and `SURFACE` in fleet-models.js must stay in the same order.
- Hinge points are in plane.mjs and in `HINGE` in fleet-models.js.

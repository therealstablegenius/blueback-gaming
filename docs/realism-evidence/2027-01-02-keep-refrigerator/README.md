# The Things We Keep — original grounded domestic refrigerator (reserve only)

January 2, 2027, Central. Exact parent `0b5ebb5871780ee3cea7781ba5f4b7a6bef4da5d` (draft #695 dining furniture). Main inspected at `dc866dadc24a79d6e860d8bfb02998275d483d9a`; main fridge remained a single block. The original title uses Three 0.170.0 and its own metric side-on scene, with the existing Blueback human module. AXIOM engine README/asset manifest and build inclusion were reviewed; an additional asset loader, new mesh format, or shared engine adaptation is not justified for one small prop. Existing branch #190 Case Files and #695 dining table changes are preserved, not merged. This pass affects only the decorative Tale 1 refrigerator switch case in `axiom0-casino/floor/keep-view.js` (not a geographic layer, collision geometry, or authored room change).

The previous refrigerator was a single blank rectangular block. Original closed two-door design: baked-enamel look, darker continuous seal, two distinct metal grips with attached mounts, four feet in contact with the original floor. It retains the original center, all three envelope extents and rear clearance, using the existing shared BoxGeometry and cached MeshStandardMaterial. No logo, vendor mesh, image, texture, audio or software acquired; no external runtime request. This is a fictional household appliance, not a brand reproduction, exact product specification, functioning refrigeration simulation, or a walkable object.

| Native metric | Parent | Candidate |
|---|---:|---:|
| Bounding envelope W × H × D | 0.8 × 1.8 × 0.7 m | identical |
| Rear clearance from existing wall | 50 mm | 50 mm |
| Separate visible doors | 0 | 2 |
| Horizontal door joint | none | 12 mm |
| Mounted grips | 0 | 2 |
| Grounded feet attached to cabinet | 0 | 4 |
| Meshes | 1 | 14 |
| Indexed triangles | 12 | 168 |
| External texture bytes | 0 | 0 |

Original fictional dimensions were retained. Dimensional reference only: Whirlpool public specifications for a 30-inch top-freezer refrigerator (30 in × 66.1875 in × 32.25 in; ~0.762 × 1.681 × 0.819 m), accessed January 2, 2027: https://www.whirlpool.com/kitchen/refrigeration/refrigerators/top-freezer/p.whirlpool-29.5-inch-wide-top-freezer-refrigerator-with-total-coverage-cooling-19.3-cu.-ft.wrtx3119sw.html . Illustrates contemporary domestic-scale height/width; actual fictional appliance is deliberately not a matching brand unit. No image or product design is copied.

Quality budget: +13 mesh instances and +156 indexed triangles for the sole refrigerator across all 13 levels; 0 new geometry types/texture allocations/dependencies. Existing desktop mesh shadow policy and mobile no-shadow policy verified with CPU device-policy fixtures. No added animation, LOD file, streaming region or runtime fetch. PBR scalar roughness cabinet .5, enamel .32, dark seal .9, handle .42; metalness .02, .02, 0, .6 respectively. No normal, displacement, reflection probe, licensed texture or dynamic door functionality; these are candidate limitations.

## Executed evidence

- Exact parent renderer and candidate compared through native Three.js 170 transformed geometry (not mocks). Both original and candidate envelope and floor span, feet/cabinet, seal/door, pads/door and grip attachment checked. Baseline confirmed one primitive and lacks all component contact; candidate meets target. 46 non-target authored decorative prop instances exact per device policy (92 paired comparisons). Native test does not execute GPU rendering.
- Exact parent 5/5 and candidate 5/5 scoped title regression suite `node --test test-keep.mjs`, including all 26 story tapes, authored text and ending rules. ESM syntax passed. Gameplay core, locations, title source narrative, saves and input unchanged. Full build and unrelated game suite NOT run in this scratch checkout.
- Matched-camera Blender 4.3.2 CPU diagnostic renders reproduced measured transforms, linearized material colors and scalar PBR parameters, using the same lighting/floor/wall and camera. Both previews reviewed; the candidate has visible seams, grips and base shadow. They are diagnostic (not in-game captures). No GPU FPS or actual frame-time claim.
- Local Chromium launch failed before navigation because the installed wrapper references an absent executable (/usr/lib/chromium/chromium, exit 127); no local playable WebGL or touchscreen run claimed. Exact-child PR-only, read-only CI recipe requests four real Chromium software-WebGL sessions (parent/candidate × desktop/emulated mobile), actual game movement/release/pause/resume, exact dimensions, and fixed-camera in-game captures. Audio intentionally muted; physical GPU/phone, full release gate and audible playback remain unverified. HOLD.
- Six read-only live route GETs 200, reachability only. No live map boot, controls, recovery, map write or deployment. Current map worker manually disabled. #807's independent scoped DON exact-head CI completed successfully; dedicated narration directory remains 32/32 identical, including 29 MP3s, prior 201 outstanding original cues. No new original voice acquisition or replacement.

Reproduction from exact parent branch checkout:
```sh
git show 0b5ebb5871780ee3cea7781ba5f4b7a6bef4da5d:axiom0-casino/floor/keep-view.js >/tmp/keep-parent.js
# Install pinned Three 0.170.0 in an isolated scratch dependency folder, not the production package.
E=docs/realism-evidence/2027-01-02-keep-refrigerator
node "$E/geometry.mjs" . /tmp/keep-parent.js axiom0-casino/floor/keep-view.js /path/to/three.module.js /tmp/geometry.json
KEEP_TOUCH=1 node "$E/geometry.mjs" . /tmp/keep-parent.js axiom0-casino/floor/keep-view.js /path/to/three.module.js /tmp/geometry-touch.json
node --test test-keep.mjs
blender -b -t 4 -P "$E/preview.py" -- /tmp/geometry.json /tmp/diagnostics
# With build-pinned three.module.js copied into floor and a working isolated Chromium:
CHROMIUM=/path/to/chromium python "$E/browser-pair.py" . /tmp/keep-parent.js axiom0-casino/floor/keep-view.js /tmp/keep-browser
```

No production publish, map expansion, shared runtime, routes, financial system, inventory, collision or mission state write. No new spending. Review this narrow child on its own; do not combine other reserves or merge/deploy without specific approval and successful full release gates.

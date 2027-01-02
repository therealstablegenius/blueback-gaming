# HEAVELL — original opening-room settee (reserve only)

Jan 1, 2027. Exact child of [#749, the original table reserve](https://github.com/therealstablegenius/blueback-gaming/pull/749), parent `72921d64a6fc266d6a1a256da3fa64dae1efb06f`. Fictional interior only: no exterior, geographic dataset, shared-map runtime, save, sound, controls, mission or production changes. Independent chair and street work remains untouched.

## Verified defect and improvement
The old settee was an opaque collision cuboid and two intersecting rectangular upholstery meshes. It had no discernible feet, distinct seat pads or back cushions. Hide only the exact matching singleton home 'bar' render batch, not its collision. Use 5 floor-contacting timber feet, upholstered seating deck, back frame, three separate seat and three back cushions, and two upholstered armrests. The original purple material direction and 2.6 m by 1.1 m collider envelope are preserved; seat surface is 0.73 m and back maximum is 1.25 m, matching the original visible upper extents. Original conservative collision remains 0.75 m tall; it is not a seating interaction or fully remodeled collision volume. Future collider mismatch falls back to both original meshes and proxy.
 
The 3/5-segment analytic rounding algorithm is local to the home fixture. MeshStandardMaterial uses dielectric wood/fabric roughness .68/.94/.97, metalness zero, and no texture downloads or imported assets. Seat-deck and foot-deck faces make contact; padded back overlap is intentional. 20 mm longitudinal cushion seams. General construction reference (consulted Jan 1): [Stickley upholstery construction](https://www.stickley.com/pages/upholstery-construction), separate supported cushions and upholstered frame. No images, CAD, copied design, textures, music, or external code imported. Dimensions derive from the original game's authored collider, not a marketed product. No claim of measured real-world furniture, material scans, or photorealism.

| Geometry witness | Parent | Candidate |
|---|---:|---:|
| Visible meshes / submissions in isolated model | 3 | 15 |
| Render triangles, normal | 36 | 3,060 |
| Render triangles, low | 36 | 1,140 |
| Distinct foot/floor contacts | 0 | 5 |
| Foot/deck contacts | 0 | 5 |
| Seat/deck contacts | 0 | 3 |
| Back cushion/frame attachments | 0 | 3 |
| Arm/deck contacts | 0 | 2 |
| Collision size | 1.1 × 0.75 × 2.6 m | unchanged |

Delta is +3,024 normal or +1,104 low triangles and up to 12 visible submissions. Low geometry 62.7% smaller than normal; no added lights, textures or animation. GPU frame time and actual scene calls are **not** measured, and mobile budget remains provisional.

## Executed
- Exact parent and candidate: 10/10 native HEAVELL gameplay logic tests each; RECORDING=1 bypasses disk/audio checks. Exact pinned 183 expected recording filenames separately compared to 183 remote filenames; no audio bytes played or changed.
- Four native Three r170 scene builds (parent/candidate normal/low), same real stage and authored tiles, mock Canvas only (not WebGL): all positive contacts, matching unchanged goal, ledger, solids, other scene placements and exact collider; source-geometry winding, finite normalized normals, nondegenerate triangles and disposal; both arms preserve mismatch fallback. 58 existing source/texture blobs matched the previous pinned fixture evidence; new renderer hashes recorded. 
- Exact exported selected model triangles rendered with Blender 4.3.2 CPU Cycles, 48 samples, matched neutral studio camera/light and viewport in each arm. All 4 images inspected; they are **isolated geometry diagnostic views**, not in-game screenshots or a photoreal claim. Blender image has no live game shaders, textures, input or lighting.
- Actual loopback browser test attempted; Chromium launcher exited 127 because executable missing. A paired source-only desktop emulated-touch/playback QA workflow and test are staged; no local playable, context-recovery, frame timing, hardware, full-build, or CI pass asserted. The usual `graphics-live` PR verification is separate. No release.
- Read-only public health and 6 routes returned HTTP 200 after redirects. This is endpoint availability, not playable production boot. Map worker disabled manually, no in-progress GH Actions at inspection; external deployment lanes unknown.

## Reproduce
Full checkout with pinned Three r170 and generated postfx/gltf modules:
```sh
P=docs/realism-evidence/2027-01-01-heavell-sofa
git show 72921d64a6fc266d6a1a256da3fa64dae1efb06f:axiom0-casino/floor/heavell-kit.js > /tmp/heavell-parent.js
mkdir -p /tmp/heavell-sofa
cp axiom0-casino/floor/heavell-kit.js /tmp/heavell-candidate.js
node --test test-heavell.mjs
node "$P/sofa-native.mjs" . /tmp/heavell-parent.js /tmp/heavell-candidate.js /tmp/heavell-sofa
blender -b -t 4 --python "$P/render-sofa.py" -- /tmp/heavell-sofa/candidate-normal.geometry.json /tmp/heavell-sofa/candidate-normal.jpg
CHROMIUM=/path/to/chromium python "$P/browser-pair.py" . /tmp/heavell-parent.js /tmp/heavell-candidate.js /tmp/heavell-sofa/browser
```

HOLD. Main and isolated DON unchanged by this task. No production write, dispatch, rollback, map expansion or new acquisition. Keep reserved pending the paired playable QA and explicit release authorization.

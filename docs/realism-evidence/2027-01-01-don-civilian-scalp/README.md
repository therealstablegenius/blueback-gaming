# THE DON — bounded, original civilian scalp hair (reserve only)

Parent: `4e91fde2c95afd75b92b5c3811982fe096867017` (#783), with the dedicated `the-don-production` preserved. Current main observed at `c30a470454d7ce2f0fb72bb35321fe2757ae5e0c`. No production deployment, shared engine, narration, geo/atlas, gameplay, map, collision, save or account writes.

## Defect and repair
The civilian survivor's hair was one generic smooth ellipsoid with crown at 0.389 head-local units and no scalp-contoured hairline. Replace only that primitive with an original close-cropped cap: forehead rising above brows, temple transition, lower nape, 32 angular samples and six rings, existing head parent and unchanged color family. The final rim is embedded in the actual head mesh. No external likeness or proprietary asset, no texture samples, no new scene draw or per-frame geometry work. Original stylized design; calibrated physical human dimensions and photorealism are not claimed.

| Metric | Parent | Candidate |
|---|---:|---:|
| Hair meshes per survivor | 1 | 1 |
| Hair vertices | 221 | 193 (-12.7%) |
| Hair triangles | 352 | 352 |
| Head-local crown Y | .389 | .375 |
| PBR roughness (metalness 0) | .68 | .83 |
| Actual scalp contact test | no contoured rim | 192 ray intersections: 160 exterior samples + 32 embedded rim samples |

160 exterior ray deltas: +.008024 to +.009906 world units, 32 rim deltas: -.005444 to -.005007 world units. Existing head-scaled transforms are kept. These are arena-local/world units, **not measured human-world meters**. Same geometry on high/medium/mobile; no added texture, no new collision geometry, no runtime quality-tier change. Vertex-color variation replaces a uniformly colored material, not a hair texture simulation. A bespoke rig remains in use; do not claim AXIOM pipeline adoption.

## Executed local checks
- 107/107 baseline title, original narration and existing test blobs independently verified against the pinned repository parent. The loopback fixture's existing Three.js r170 MIT module and game-input module match Git blob IDs `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`.
- Parent suite 185/185; final candidate suite 187/187, including the independent ray assertions. New tests 1/2 parent → 2/2 candidate; original civilian head and hair follow existing gait/head hierarchy, heroes unchanged by the civilian-only branch.
- 29/29 original MP3 decoded waveform checks with FFmpeg. No new narration or audio authored; 201 prepared cues still await approved originals.
- Local paired native Chromium run attempted; launcher failed before any page because `/usr/lib/chromium/chromium` is missing. No actual desktop/touch rendering, camera images, audible browser playback, hardware/mobile FPS or full campaign completion claimed locally.
- Dedicated draft-only CI workflow reproduces negative control, scoped suite, original waveform checks and matched-camera native WebGL desktop/touch captures, episode 7 survivor interaction, movement, original narration signal and save/memory integrity. No credentials persisted and no action to deploy. Browser evidence is pending until its actual run passes and screenshots are inspected.

## Asset provenance
Original procedural topology and vertex colors from this project, not an imported asset. General stylized anatomy proportions chosen to fit the existing authored civilian scalp. No third-party reference imaging or external packages incorporated, no asset acquisition, no license or redistribution obligations beyond existing project and pinned MIT runtime. No game-style homogenization.

## Rotation and release
See [coverage.md](coverage.md) for the current portfolio ledger. Candidate is **HOLD / DO NOT MERGE**; local browser gate blocked. Full production release and real-device gates unrun. No map expansion, including offline expansion; no spending.

Read-only coordination: the independent [live comparison run 53204910813](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53204910813) completed its comparison script but logged HTTP 403 for KC-3D, Truth Ave and Africa HTML routes. This is an access/verification blocker from that runner, not confirmation that maps are down; no rollback or production attempt was made. The Map worker workflow was verified to be manually disabled.

# THE DON — original civilian auricle (reserve only)

January 1, 2027 · exact parent `c3ac6f46ea02f6da3ec5ac154abc65e1b91cde12` / #788. Dedicated `the-don-production` at `1c87fde006311308057cfebc6186f38cb372e8e6`, current main observed `e2d2340b12b50ba8fb54d1279be179ce37458bc6`. Changes are title-local and non-map-affecting.

## Verified geometry defect and repair

The existing episode-seven fictional civilian survivor has four separate, overlapping primitive ear shells (two per side, including a separate darker ovoid). The attached original auricle approach already tested on the fictional Don is adapted to a narrower profile and lower segment count for these survivors. Each closed pinna includes outer helix, inner ridge, conchal bowl and lobule; the medial rim intersects the actual existing scalp. No new texture, material, external likeness, asset acquisition, skeleton, animation step or map geometry. The two hero rigs retain their exact prior geometry and pose behavior.

| Per survivor | Parent | Candidate |
|---|---:|---:|
| Ear meshes | 4 | 2 |
| Ear vertices | 884 | 484 (-45.2%) |
| Ear triangles | 1,408 | 960 (-31.8%) |
| Lateral extent (absolute head-local X) | .330 | .323 |
| Per-ear vertical extent | .186 | .176 |
| Detached dark insert meshes | 2 | 0 |
| Per-ear manifold validation | two overlapping primitives | one closed oriented manifold; 720 edges |
| Helix above bowl | no pinna relief | .03404 head-local units |
| Internal ridge above adjacent trough | no pinna relief | .01380 head-local units |

18 lateral scalp ray checks across two ears and three standing/moving/injured poses. Observed most buried medial offsets about -.0539 head-local units; outer ridge +.04845. These are original stylized rig units, not calibrated real anatomy or world metres; no photorealism claim. Same 960-triangle pair for existing high/medium/mobile quality modes; no extra textures, collision or per-frame work. Existing standard skin material roughness .73, metalness 0.

## Executed tests

- Repository connector supplied exact parent titles, dependencies, all current Node tests and existing approved narration; all fetched source and MP3 Git blob hashes were verified. Existing Three r170 MIT source and game input match repository blobs `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` and `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881`.
- Parent title suite 187/187; candidate 190/190. New ear tests 1/3 parent -> 3/3 candidate, negative control confirms the exact defect. Prior auricle test keeps its coalition-partner assertion; new test verifies replacement for civilian only.
- Paired exact parent and candidate: 363 animation states and 15 SHA-256 geometry/material/transform fingerprint checkpoints across both heroes and all non-ear survivor geometry match.
- 29/29 original recordings decoded to valid waveforms on the identical parent audio set. All 32 narration directory files (including metadata) independently match the dedicated production branch. The candidate changes no narration files; 201 prepared cues remain unrecorded.
- Local actual Chromium desktop/touch attempt failed before any page, missing `/usr/lib/chromium/chromium`. No current candidate visual captures, audible browser playback, FPS or physical-device measurements locally. An isolated PR-only workflow runs paired identical-camera native software WebGL captures, episode-seven actual desktop/touch controls, recorded survivor cue signal, movement and save/memory checks. Its initial status must be reviewed separately; no live release gate passed here.

## Read-only live status

Direct GETs on January 1 returned actual HTTP 200 game HTML for KC-3D (14,598 bytes), Truth Ave (10,648), Africa (22,021), Big Blue (8,104), and THE DON (8,424). Live `/casino-floor/kc-3d.js` returned 152,400 bytes, SHA-256 `a128a0c6dcc2c90e75213e9a8276b2808a5dd09ac9fbc92f374c443fa35a8c4b` and Git blob `e95f20eb0adda20410dd90ad291aec64fec1e292`—exact match for inspected main's `axiom0-casino/floor/kc-3d.js`. These are HTTP/byte checks, not map boot or full gameplay verification. Earlier independent [monitor report](https://github.com/therealstablegenius/blueback-gaming/issues/347#issuecomment-8292753910) recorded 22/34 checks and runner-specific HTTP 403s, 0/5 smoke cases. Map worker is manually disabled. No map data expansion (online or offline), rollback, production write, merge or release.

## Provenance and next

All mesh data is original project-authored parametric topology adapted from the previously reviewed fictional hero pinna; no photograph, scan, reference image, commercial model, copyrighted score or outside package was imported. Distinct fictional profile with reduced segments; no new license/redistribution obligations. See [coverage.md](coverage.md). Reserve **HOLD / DO NOT MERGE**. Candidate visual/playable CI and full release gates remain separate. No spending.

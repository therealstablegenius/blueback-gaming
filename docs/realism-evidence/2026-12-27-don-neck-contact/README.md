# THE DON — original articulated neck/jacket support (reserve only)

December 27, 2026 CST. Isolated `the-don-production` parent 3ed555fbbce6f86fd0af8f3cc1d69c829b6eab56; inspected main 9e386cb87c7c1258fbe5769546581cd405aae843. No live work, deploy, merge, main push or permission expansion. Original fictional portrayal. Not a scan or exact human anatomy.

## Defect and correction

Previous rooted hair evidence identified a pre-existing neck/collar seam. The original rigid circular tapered neck has an exposed lower rim: actual jacket mesh ray tests show 6 of 12 circumferential baseline samples outside the original torso surface. Replace that rigid cylinder in the Don only with a closed seven-ring mesh (24 samples/ring, welded caps), elliptic cross-sections, modest bilateral anterior muscle relief and progressively weighted head-pivot deformation. Lower ring is fixed to chest, top follows existing head rotation even during supported recovery. Existing jacket, collar, hair, facial animation, speech seam, materials, partner and civilian visuals are retained. No added texture, shader, download, bones or animation inputs. Existing skin PBR material (roughness .73, metalness 0) reused. Geometry only, one mesh in every quality tier; 170 vertices/336 triangles. Reuse original Three r170. Bounds recomputed on changed poses and cached quaternion skips unchanged updates. This adds CPU mesh updates and 288 triangles, no hardware performance claim.

General anatomical reference: OpenStax, *Anatomy and Physiology 2e*, [11.3 Axial Muscles of the Head, Neck, and Back](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-3-axial-muscles-of-the-head-neck-and-back), consulted Dec 27, 2026, factual relation between paired neck muscles and skull/chest used as general reference only. Original geometry is authored from existing game proportions; no source images, models, text, textures or third-party code imported. All dimensions in original arena/world units, not calibrated real-world metres. Original fictional creative direction preserved. Images show still-stylized collar edges, eye forms and skin; no photoreal or medically accurate claim.

| Measurement (actual mesh or fixed WebGL scene) | Before | After |
|---|---:|---:|
| Lower rim points outside original jacket | 6/12 | 0/24 |
| Maximum signed lower rim distance to actual jacket surface (world units; negative inside) | +0.022814 | -0.037764 |
| Maximum signed upper rim distance to actual head at rest | -0.017694 | -0.032781 |
| Upper ring inside head through check-in, gait, and recovery | not tested for old nonarticulated cap | 504/504 |
| Maximum upper ring tracking error (chest-local units) | rigid, not tracked | 5.95e-8 |
| Maximum observed upper displacement / fixed root error | not applicable | 0.051441 / 0 |
| Neck position vertices / triangles | 76 / 48 | 170 / 336 |
| Visible calls each frozen view | 36 | 36 |
| Visible triangles each frozen view | 16,240 | 16,528 |

Surface distance uses ray direction from the actual tested mesh center, not Euclidean minimum signed distance. Discrete multi-pose samples do not prove all continuous-time positions or absence of all collar intersections. The white collar remains the existing separately authored garment; no claim of complete tailoring.

## Tests

- Exact pinned sparse local source: 83 files byte-verified as Git blobs, including all 29 installed recordings and all inherited Node tests. Source manifest documents other nonexecuted Python browser helpers and fixture-only README discrepancy. Shared renderer module exactly matches cached pinned Three 0.170.0. Baseline inherited suite 113/113; three new geometry tests fail baseline (root protrusion, no welded or articulated neck); final suite 116/116, no skips. One inherited selector updated to locate actual new neck while preserving identical silhouette, height, root and overlap thresholds. No change to gameplay assertions. Initial selector failure fixed before final pass.
- 29/29 local approved narration clips decode and reproduce expected energy/timing with FFmpeg. Independently matched Git blob SHAs to audio-v1 b29972b48883e69d31aa88e2a543b91ae6cc2338; source score.mp3 excluded; main manifest empty. 29 of 230 scripted recordings present, 201 missing. No new recordings or music. Audio signal measured, not human listening or phoneme certification.
- Four paired actual local browser cases (Chromium 158.0.8127.0, SwiftShader, low quality): desktop 1366x768 keyboard/companion, emulated touch 390x844/Don, each before/after. Played original opening MP3 with RMS >.005, entered episode 1, used interact, moved >.75 units, paused/inspected actor with visible face, retained player, ally, score and progress, resumed. No uncaught page errors; external requests blocked. The system Chromium launcher initially missing binary; cached executable used, all cases then passed. Both fixed angles per viewport used identical camera, target, pose, lighting and renderer. "front"/"side" filenames denote authored camera-angle IDs (.24/1.25 radians), not exact anatomical profiles. Four fixed image pairs show neck contour and collar, and play images are separate snapshots of actual role play.
- Execute: `node --test the-don-tests/*.test.mjs`, `python the-don-tests/verify_reconciled_audio.py`, and `python the-don-tests/neck_contact_browser.py --before /path/to/baseline/public --after /path/to/candidate/public --output /tmp/evidence --chromium /path/to/chromium`. Local serve fixture uses existing rig; no external data. Full build, CI, complete nine-episode play, real phone/audio listening, performance/frame pacing, dense scene and physical GPU benchmarks not run. Release HOLD.

## Ownership

Only one runtime file (`public/the-don/character-rig.js`), scoped test additions/selector update, and documentation/evidence changed. No main merge, deploy, existing game publication, payment/ledger/worker change, shared engine change, unrelated source or new dependency. Current 24 main and six isolated workflow sources checked; no matching push deployment trigger for isolated branch. No competing release PR; commit is the reserve review candidate. See dated coverage ledger for current title inventory, prior candidates and next work.

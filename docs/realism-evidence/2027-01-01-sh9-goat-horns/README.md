# Slaughterhouse 9 — original curved infected Goat horns
January 1, 2027, reserve only. **HOLD — do not merge or deploy.** Exact parent #741 `b917294f7b3e3b53574f21c196c360ec7e25aa98`; earlier Crow and Tiger geometry retained. Independent #441 gait and #353 estate candidates are not bundled. Current main at inspection `acd9cfde9c970608db44de062e680973f61f280c` differs from this reserve chain, and must not be assumed equivalent.

## Verified defect and change
In the existing fictional cave creature, each Goat horn consists of three separately capped straight pieces, with a sampled centerline corner of 93.825927°. Replace only those six primitives with two closed, smoothly tapered curved meshes sharing the existing skull pivot/material and original four control anchors. No changes to map geometry or geography, encounter code, input, saves, story, narration, release, other animals, shared render pipeline, or casino/payment systems.

| Metric | Exact parent | Candidate |
|---|---:|---:|
| Horn mesh primitives prior to existing skull batch | 6 | 2 |
| Worst sampled centerline bend | 93.825927° | 51.250750° |
| Horn triangles | 192 | 320 |
| Complete Goat rig triangles | 1,752 | 1,880 |
| Complete rig mesh draws (structural count) | 7 | 7 |
| Candidate root ring inside actual skull geometry | — | 16/16 points |
| Candidate nonmanifold edges / degenerate triangles | — | 0 / 0 |
| New downloaded assets, texture bytes | 0 | 0 |

Each horn: 10 eight-sided rings and a point; initial radius 0.102, final sampled ring 0.018561, 1.47756 sampled centerline length in existing game units. The candidate retains exactly 1,560 non-horn triangles and both original root/tip centers. The continuous geometry approximates a curved horn in the existing fantasy style, not anatomically calibrated goat morphology. Material is the title's existing vertex-colour flat-shaded Phong, not PBR. It retains the existing single quality tier for all devices (+128 triangles per Goat, +0 structural draws, no new downloads or textures); no new global LOD, shader or engine adoption.

## Evidence and provenance
- Original programmatic geometry; no external media, models, textures, code, geographic data or music was acquired. Reference only: [Zoo Idaho goat fact sheet](https://zooidaho.org/animals/fact-sheets/goat/) describes curved goat horns; no image or text copied. This fictional variant retains the existing stylized silhouette.
- Read current AXIOM README/config: shared three r170, optional GPU quality/assets pipeline. SH9 uses the existing local Three studio batch, not the AXIOM asset library. No compatibility migration is required for this change.
- Exact-source Node 24 paired geometry/pose checks: 288 unchanged pose records across all four species, Tiger/Crow/Walker geometry unchanged, 5,760 exactly paired state ticks across eight actual cave encounters, 192 render callbacks (stub renderer), 5/5 inherited title tests. Negative-control baseline-as-candidate fails precisely at 6 versus 2. See native-results.json, title-tests.log, negative-native.log.
- Local browser launch attempted; Chromium wrapper exists but /usr/lib/chromium/chromium is absent. No local pixel captures, rendered draws, or WebGL/frame-time claims. The dedicated read-only PR-only workflow prepares exact paired actual Act II source for desktop and emulated-touch keyboard/tap, action and lane control, context loss/recovery, same-camera portrait and encounter screenshots. Browser success and artifact inspection remain gates; a fixture is not the full title shell. No real-device/GPU/whole-game/audio/full release claim.

## Release safety
Checked all 25 workflows in the exact parent tree: publishing push triggers are main/azure branches or specific named release branches; the candidate branch matches none. New workflow is PR-only for this exact child/parent and has contents:read, no deployment step/secrets. Reviewed main deploy worker SHA-gated manual lane and read-only monitor; map worker disabled_manually. Direct read-only GET /health, /kc-3d, /casino-floor/truthave.html, /slaughterhouse9/, /the-don/ returned 200. HTTP reachability is not playable map verification. Current monitor run 53241412287 completed successfully; current Azure run 53240988775 and school-only 53241127765 failed. None retriggered. No main merge, map writes, deployment, rollback or release. No new geography (live or offline), no purchases, no voice changes. Re-read dedicated THE DON branch and narration directory (29 existing MP3s, 201 remaining authored cues per earlier audit); unchanged.

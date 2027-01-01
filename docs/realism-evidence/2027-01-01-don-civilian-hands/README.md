# THE DON — original relaxed civilian hands
January 1, 2027 • isolated reserve candidate • release HOLD

Parent is exact reserve [212af8b0](https://github.com/therealstablegenius/blueback-gaming/commit/212af8b0b04b3319a81f581142c48fdde3c0d936), draft #775, not main or the dedicated production branch. The verified baseline used a scaled ellipsoid palm and one ellipsoid thumb on each civilian wrist; four distinct fingers were absent. The new original static relaxed profile has palm, index, middle, ring, little finger and inward mirrored thumb in one indexed PBR mesh per wrist, with gently flexed fingertips, staggered lengths and intentional intersecting shell joins. The design is a stylized approximation based on the repository's existing original hero hand proportions and common everyday anatomy, not a calibrated human scan or measured reference. No external artwork, protected music, new recordings, dependencies, licensed data or geographic asset acquisition. Neither map nor shared rendering source is changed.

| Per wrist | Parent | Candidate |
|---|---:|---:|
| Meshes | 2 | 1 |
| Vertices | 442 | 240 |
| Indexed triangles | 704 | 456 |
| Explicit digit profiles | 1 thumb | 5 |
| Wrist-local length (game units) | .272 | .249 |
| Wrist overlap past y=0 (units) | .063 | .012 |
| Additional bones / skinned meshes | 0 | 0 |

Each of the 6 candidate shells has closed indexed edges, finite positions and normals, minimum triangle area > 0.00000436 units²; intersections at the palm are not a watertight boolean union. Two arms' mirrored five tip coordinates tested across a moving actor. Static hand follows the existing wrist; no independent finger flexion, nail topology, wrinkles or hand collision. Skin material preserved (roughness .73), colors and current quality tiers unchanged. No hardware FPS or physical dimensions claimed. Hero rest-hierarchy geometry/material hashes are identical across the compared builds. See geometry JSON and hero hashes.

Executed locally against verified Git blobs: parent 181/181 existing title regressions, intended negative controls 0/2, candidate 183/183 title regressions including 2/2 new tests, 29/29 nonzero original MP3 waveform checks. No audio replacement or timing change; 201 recordings remain outstanding. Exact source aliases r170 and game-input used for loopback preparation. Local browser launch attempted but /usr/bin/chromium points to missing /usr/lib/chromium/chromium; no browser session, screenshots, playable or PCM playback evidence produced. This is not a full release gate. The draft-only, read-only paired CI workflow prepares both exact fixtures and requires desktop keyboard and emulated touch movement, survivor follow, original cue PCM, unchanged save/memory, paused state and fixed-camera before/after captures. Its outcome must be verified separately. No full-game or dense hardware benchmark.

## Reproduce
- `node --test the-don-tests/*.test.mjs`; negative control copy new test into exact parent.
- `python the-don-tests/verify_reconciled_audio.py`
- Build or materialize exact repo source aliases `in-the-margin/game/js/three.module.js` and `axiom0-casino/floor/game-input.js` into each `public/casino-floor/` as shown by the reserve workflow.
- `python the-don-tests/civilian_hand_browser.py --before /path/to/parent --after /path/to/candidate --out /tmp/don-hands --chromium /path/to/chromium`
- No local browser screenshots are represented as executed. Review CI evidence before considering a release.

Production separately: latest report-only monitor run [53167145780](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53167145780) checked main ebf488c9. Run reports success overall because failures are report-only, but monitored public route/API probes returned HTTP 403, 31/200 sampled file checks reported missing, and 0/5 real-browser checks passed, including Truth Ave short URL and 3D walk. This is evidence of failed external checks, not confirmation of a map crash or cause; 403 could be an edge access restriction. No new deploy, rollback, map write, activation or expansion. Current map stability/release freeze remains in effect. See coverage.md and workflow-review.json.

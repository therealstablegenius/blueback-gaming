# THE DON — rooted original hairstyle (reserve, do not deploy)

December 27, 2026 CST. This is a single-game, character-only milestone on the established `the-don-production` line. Pinned parent f1b99578d9826d94a8fc6ea4ca7eaac0f55de7b6; current main inspected at 507fb0c2a24df4ba570019bcded71be0b0fe339d. The authorized existing game source is the creative reference. No copied artwork, model, texture, third-party likeness, recording, or proprietary material acquired.

## Defect and correction

The prior rig intersected six rounded tube-locks with a crown ellipsoid and two separate side ellipsoids. Matching close-ups show abrupt clipped ends, overlapping locks and a detached-looking perimeter. Replace those nine meshes with a single indexed cap: same head coordinate convention and scalp proportions, asymmetric front volume, tapered temples/nape, shallow oblique comb relief, rooted boundary, shared seam indices, original vertex color and standard nonmetallic PBR material (roughness .78). The cap follows the existing head articulation without a new animation, shader, texture, alpha sorting or runtime update. The visible result remains stylized, not photoreal; individual hair strands, fine hairline edge detail and exact anatomical scale are not qualified. The neck/collar seam visible in close-ups is pre-existing and outside this pass.

| Measured | Before | After |
|---|---:|---:|
| Hair-only meshes | 9 | 1 |
| Hair-only position vertices | 1,313 | 1,025 |
| Hair-only indexed triangles | 2,096 | 1,984 |
| Total Don rig meshes | 49 | 41 |
| Partner rig meshes | 42 | 42 |
| Frozen desktop front/side renderer calls | 37 / 38 | 29 / 30 |
| Frozen touch front/side renderer calls | 41 / 42 | 33 / 34 |
| Nominal fixed-view triangle delta (each view) | — | -112 |

64 unique perimeter edges, zero extra open seams; 320/320 rim ray samples across neutral and four original face morphs beneath actual skull (clearance -0.022568 to -0.004669 head-local units). 1,280/1,280 sampled outer points in rings 2,6,10,12 remain above actual skin (+0.014090 to +0.054834 local units); these are sample-based checks, not a no-intersection guarantee for every triangle and expression blend. Prior scalp contact not asserted because old separate meshes had no coherent rim. No metric conversion claimed: this game uses stylized arena units, not calibrated metre dimensions. Same one-mesh 1,984-triangle budget on every quality setting; capacity measured in actual low-quality game inspection and frozen WebGL fixture, not high/medium hardware benchmarks. All captures use Three r170, paired viewport/angle, fixed camera/location/light/material settings, original live rig modules on a local static server; actual play screenshots are separate from the fixed-view comparisons.

## Reproducibility

Fetched source files at exact isolated parent; reproduced static Three module from the repo's pinned offline npm package (three 0.170.0). No production reads/writes needed for testing. Node v24.24.0 `node --test the-don-tests/*.test.mjs`: baseline 110/110; final 113/113, zero skips. Three new invariant tests fail baseline (no continuous cap), then pass candidate; one inherited hard mesh-budget expectation updated 49→41 exactly (-8), not weakened. Initial unadjusted budget test failure was investigated before rerunning all tests. No game-state/mission/save/voice changes. `verify_reconciled_audio.py` with FFmpeg 7.1.6: 29/29 local original clips matched waveform/energy timing; byte hashes match approved audio branch b29972b48883e69d31aa88e2a543b91ae6cc2338. No new recordings, no score import. 29/230 installed, 201 missing; main manifest still empty as inspected. Audio output signal is measured, not a human listening certificate; exact phonemes not measured.

Run paired play and rendering check against local static public roots of baseline and candidate:
```sh
python the-don-tests/swept_hair_browser.py --before /path/to/baseline/public --after /path/to/candidate/public --output /tmp/evidence --chromium /path/to/chromium
```
Four cases in headless Chromium 158.0.8127.0 (SwiftShader), desktop 1366×768 keyboard (companion role) and mobile emulated touch 390×844 (Don role), each before/after. Both play real opening MP3 with measured nonzero RMS, boot and enter episode one, interact, move >0.75 units, pause, inspect on-screen character, preserve player/ally/score/progress on camera switch, resume. No page errors, external requests blocked, no simulated network data. All front/side pairs are identical camera per viewport. Final candidate rerun after visual refinement against the unchanged baseline (same harness camera). Full nine-episode playthrough, full repo build and CI, actual iPhone/Android/hardware GPU, dense scene benchmark, FPS and frame times not performed. Release HOLD.

## Evidence and ownership

- `before-node.txt`, `after-node.txt`, `before-target.txt`: actual console results.
- `browser.jsonl`, front/side pairs and play captures: actual loopback observations.
- `waveforms.txt`: actual decoded timing/level results.
- `workflow-check.json`: inspected push trigger scope.
- `coverage.md`: rotating source-verified portfolio ledger (prior candidates carried forward); new gallery/source title The Gay Area recorded for future independent review.

The only runtime edit is `public/the-don/character-rig.js`; only Don hair is replaced. Partner/civilians, unrelated games, branch workflows, shared rendering engine, audio player, payouts, production and all live content remain untouched. Dedicated branch fast-forward only; no main push, deploy, gallery publication, merge, workflow dispatch or production upload. The commit itself is the reserve review candidate; do not open a main-targeting release PR for this work.


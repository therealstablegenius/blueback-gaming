# Paseo — original fictional mansion hoop contact reserve
**2026-12-30, 06:47 CST pass. HOLD — no merge or deployment.**
Exact main parent: `fefa5cf867fc1cba7c933ef12eba965977b8c9f6` (the separately triggered map worker's commit; no map files changed here).
Original mansion blob `d1aea09913264ecad11b3c75b9c75063f79a33f3`; candidate blob `0b7228726eac4cf6ba5da04291aaf3a83d60024f`.
Existing `graphics/paseo-20261221-2247` and `realism/paseo-lamp-support-20261225-1747` both retain this exact original mansion file. No overlap with their roadside geometry. The mansion uses local model coordinates, independent of the street route; the candidate adds one original fixture contact without touching map layout, source data, original meshes, storyline or game logic.

## Measured source geometry
| Check (authored model metres) | Baseline | Candidate |
|---|---:|---:|
| Rear rim-to-board direct gap | 0.170 | bridged by original mount |
| Mount/backboard overlap | none | 0.010 |
| Mount at rear rim envelope | none | 0.030 |
| Mount clearance to scoring aperture | n/a | 0.010 |
| Sampled torus tube contacts | 0 | 25/25 |
| Additional fixture mesh / triangles | 0 / 0 | 1 / 12 |
The original glass board, rim, net, center, outer/inner hoop dimensions, color, metalness (.5), roughness (.6), shadow settings and shot path are retained; new mount shares the original orange rim material. No new texture, asset dependency, geographic feature, feed, procedural terrain, per-frame work or paid asset. Geometry is original generic procedural steel support, not a copied or certified real-world branded hoop. The physical reference is the actual authored board face and original torus; units are model metres, not a survey. No real-world equipment certification.

## Executed evidence at this commit
Exact-source comparison: only three added lines, all original code retained. Local Node v24 syntax check passed; `node deploy/test-paseo-rim-mount.mjs BASE CANDIDATE` analytically examined actual source geometry and asserted preservation. 25/25 candidate contact witnesses and 696 identical shot-chance, shot-points and release-quality input combinations. Native JSON retained. This is source-derived math, not a measured renderer/GPU result.
Local Playwright launch was attempted: `/usr/bin/chromium` wrapper exits 127 because its Chromium binary is missing. PR-only workflow requests exact-baseline/candidate source-module test using pinned original Three.js r170, loopback-only, deterministic synthetic weather, actual keyboard and touch movement/charge, matching close and gameplay cameras, mesh bounds and screenshots. No original cruise music is included or fetched; this test targets only the standalone mansion mode. Browser validation and images pending until hosted results verified; complete campaign, live-map context recovery, hardware FPS, full shared build, casino settlement suite/demo and release gates remain unverified. No deployment request.

## Portfolio and safeguards
Source universe contains 60 doors (includes indexes and school modes; not 60 verified playable titles), exact route and gallery reviewed; previous [#660 ledger](https://github.com/therealstablegenius/blueback-gaming/blob/13496beb1e14576f3be2ad16cfc496ef2b299369/docs/realism-evidence/2026-12-30-holler-stray-paws/coverage.md) preserves complete prior rotation and historical reserve evidence. The companion ledger records current checkpoint. Shared AXIOM README inspected: standalone mansion uses original pinned procedural Three.js, no shared engine changed. Dedicated Don branch still 29 original recordings, 201 outstanding of 230 prior catalog, original PR #105 already reconciled; no new approved tracks found in branch/PR review. Leave Don and #624 alone.

Read-only 2026-12-30 shell GET /health, /kc-3d, /truth-ave, /paseo HTTP 200 (redirects retained). This does not establish playable map recovery. Independently the scheduled Map worker wrote eight street JSONs to main at 06:17 CST; #615 records confirmed run 52748026328 and subsequent manual disable. This pass re-verified workflow state `disabled_manually`. Preserve all acquired data; do not reactivate, rollback or deploy. Existing 24 main workflow trigger files inspected: this branch matches no push-to-production pattern; PR-only scoped test permissions read, general graphics-live also may run and does not deploy. No operator/account/payment/ledger changes. Map expansion pause and release freeze remain absolute.

## First hosted QA attempt (test harness)
[Run 52755057806](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52755057806) passed exact staging and native math; installed Chromium and reached baseline desktop gameplay, but the harness reported HTTP 404 for the optional high-detail body kit and existing user portrait. In a QA-only follow-up, both sides use the original documented `quality=low` procedural body option, and the exact existing portrait (Git SHA `907ecc116211f9ea25ead2b5252c4317be5fd499`) is staged on both variants and served from loopback. These are test-scope fixes only; no runtime or art changes. Full high-detail avatar loading and full game remain unverified.

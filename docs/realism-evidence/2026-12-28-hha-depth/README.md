# Hell's Half Acre — camera-space billboard depth
2026-12-28 CST. **Reserve only; no merge, deployment or release-readiness assertion.**

## Scope and provenance
- Main baseline `74402c737b3d229c5400cc56a6031f1d62712f78`, original game blob `f575b74aa3bab3e2e97699f58dab95a0864d0dc0`. The main lobby has a Misfits Theatre link, `src/site-assets.ts` registers both slash aliases, and the build copies the public tree. Actual standalone source has 23 scene/goal records over four acts. This is source registration, not a claim that every sequence or live route has been played.
- The game is a Canvas2D raycaster with original procedural billboard art, per-column wall depth, authored cinematic framing and a variable-size canvas (320–800 by 240–600 pixels). AXIOM README was inspected: its opt-in compressed Three.js pipeline is not imported by this title. No engine conversion, new model, texture, soundtrack, geographic data, third-party code, brand, licensed asset, medical sequence, map, quest, narrative, audio catalog, control, checkpoint or route change was made. No new physical scale/asset-license claim; distances are renderer scene units. West Bottoms scenes are fictional and not verified real footprints.
- Searched current open PRs and branches for Hell's Half Acre/HHA and billboard work; no matching game-specific candidate seen. The Holler #370 is separate and untouched. No edits to KC3D, Sky Run, Don, payments or other games.

## Verified defect and targeted change
The raycaster projects camera-facing sprites using forward camera-space depth `tz` (wall depth comparison also uses forward depth). The painter instead used radial Euclidean distance. On a portrait viewport, an object that is farther radially but nearer in forward depth can be painted before a farther-forward object. That is incorrect for camera-facing billboard layers. The sole code change replaces radial sorting in `render()` with a stable far-to-near camera-axis comparator; Euclidean distance remains in gameplay, interactions, proximity and hazards. The projection, sprite sizing and coordinates, wall depth test, draw calls' object membership, scene theme and original art are otherwise identical.

## Executed before/after evidence
Execution workspace failed to connect. The exact checked-in source was retrieved over GitHub and the actual `render()` body, scene data, map and goal functions were executed via the JavaScript isolate with a recording Canvas2D stand-in, not a rendered canvas. For each chosen camera pose both versions receive the same actual authored scene, position, angle and active goal. The recorder counts draw columns where both identified billboards survive the real wall buffer. It does not sample alpha or GPU pixels. The native Node test wrapper is staged but was not executed locally.

| Authored sequence | Canvas width × height | Shared draw columns | Inverted before | Inverted after |
|---|---:|---:|---:|---:|
| 2 | 320 × 591 | 88 | 88 | 0 |
| 7 | 320 × 591 | 27 | 27 | 0 |
| 8 | 320 × 591 | 41 | 41 | 0 |
| 15 | 320 × 591 | 7 | 7 | 0 |
| 18 | 320 × 591 | 184 | 184 | 0 |
| 21 | 320 × 591 | 177 | 177 | 0 |
| Total | portrait | 524 | 524 | 0 |

- Twelve paired fixed-camera cases (six poses per desktop 800 × 504 and portrait 320 × 591); desktop shared-column count is zero for this exact sample, not evidence that all desktop poses are correct.
- Another 46 paired cases at all 23 authored starting camera positions across both canvas sizes. Exact per-column multisets of sprite types and wall-depth arrays preserved in all 58 pairs; original/reversed comparator mutation detected in all six chosen portrait cases. Reproduction code: `tests/realism/hha-depth-probe.mjs` and `tests/realism/hha-sprite-depth.mjs`. Candidate runtime parsed in JavaScript isolate. No native Node runner or connected desktop/mobile device in this pass.
- This metric describes renderer draw-order errors, **not** 524 failed frames, visible pixels or real-world measurements. Transparent regions may hide some inversions. We have not manually examined images, measured frame time or verified sound output, all sequences, full build or production availability.

## Pending real-browser gate
The branch includes a **PR-only, contents-read** local Chromium workflow. It checks exact parent/candidate Node regressions and real Canvas2D draw order, captures 24 paired camera PNGs and data at desktop and emulated touch sizes, and exercises the actual page start, input movement, pause/resume and checkpoint serialization for both variants. Audio/narration/guide are intentionally disabled in this smoke; no claim they were auditioned. No live network or production commands. Check actual CI results and paired PNGs before any further release consideration. Full release/build, continuous chapter progression, sound and actual hardware tests remain required.

## Rotating status
- Recounted 60 distinct universe door IDs and 60 unique door hrefs in main; these include indexes and components, not a count of live functioning games. Additional gallery/source entries include Hell's Half Acre, The Holler, Genine, Slaughterhouse 9, They Can't Hear You Scream aliases, The Don, and separate Don experiences. Heavell: The Veil and Sky Run confirmed in door source; no independent Stratusphere route assumed.
- Carry forward [Don dedicated ledger](https://github.com/therealstablegenius/blueback-gaming/blob/1c87fde006311308057cfebc6186f38cb372e8e6/docs/realism-evidence/2026-12-28-don-cleated-crates/coverage.md), [Don narration audit #399](https://github.com/therealstablegenius/blueback-gaming/pull/399), [orbital bay diagnostic #407](https://github.com/therealstablegenius/blueback-gaming/pull/407) and [Sky Run #411](https://github.com/therealstablegenius/blueback-gaming/pull/411). Don isolated head remains `1c87fde006311308057cfebc6186f38cb372e8e6`; 29/230 installed original recordings from prior audit, 201 outstanding. Sky Run exact-head CI previously verified: 4/4 scoped tests, 225/225 release tests, 5/5 SaaS tests, graphics suite successful and before/after local browser evidence. Its candidate is unchanged; do not assume later main exact integration. Main advanced independently with KC law-enforcement/shared core edits; none touched the HHA source or inspected workflow set. Do not duplicate either branch. No new aerospace assets or code imported this pass; existing Kepler, solar and LRO candidates remain separate.
- Next: review this paired HHA capture and actual CI, then inspect another not-yet-covered environment (They Can't Hear You Scream, scenery only) and qualify the orbital-bay caller before any flight-physics edit. Return to Don's original narration when approved recordings arrive. No release approval.

## Freeze and trigger review
All 24 existing workflow files at pinned main were inspected. Cloudflare push deploy is main-only; Azure push only main/azure-**, with main-only deploy; other production push jobs target main or voices; schedule/manual tasks are not triggered by a reserve push. No matching production PR trigger for these six files. New dedicated workflow only runs on pull requests with read contents permissions, no secrets, no publication, no dispatch. Remote reserve only. **No main/production changes. HOLD.**

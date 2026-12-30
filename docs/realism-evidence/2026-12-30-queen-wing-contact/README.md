# Infinite Queen — original wearable canopy contacts (RESERVE ONLY / DO NOT MERGE)

Date 2026-12-30 CST. Parent `d4c045bf766241eda33f7eeb719efb189fb69fcb`; branch `realism/queen-wing-contact-20261230-0447`. Only game runtime edit: `axiom0-casino/floor/queen-gear.js`, existing original fictional wearable wing. The previous sole-contact reserve modifies only Queen rig and caller and remains untouched. No geographic work, maps, placements, collision, missions, authored scripts, saves, physics, player inputs, audio bytes, shared runtime, other games, or account/payout/ledger changes.

## Reproduced defect and original design
The original 4.6 × 1.35 m arched canopy visibly detached all 12 suspension lines because the end height used only the quadratic arch, omitting the authored camber and ripples. The separate gold sheet extended 46 mm past the cloth back edge and did not conform to its surface. The candidate retains every primary canopy vertex/index and both original PBR materials (plum cloth 0x6b2a86 roughness .55 metallic .05, gold trim 0xe2ab3c roughness .50 metallic .20, both DoubleSide). The gold stripe becomes the continuous last 225 mm row of the actual canopy rather than an independent 200 mm overlay; span now flush with cloth edges. Original 12 lower line anchors, line opacity/material, opening/hiding/sway/tilt, contact point X/Z, model span, chord, and per-tier base topology remain unchanged. A construction-only ray intersection with the actual indexed triangle surface determines attachment height; no raycasts in the frame loop. No new textures, art, external source or dependency. Original game asset is the design reference; exact current gear blob and pinned MIT Three r170 [source](https://github.com/mrdoob/three.js/blob/r170/build/three.module.js) are recorded. This fixes visual contact, not actual load paths, harness fit, fabric dynamics, aerodynamic fidelity, flight simulation or real-world safety.

## Native measurements on actual Three r170
Original artifact bytes retrieved from authorized repository and exact Git blob hash verified. Source and all 18 Queen recorded-narration MP3s fetched as existing repository files; blob hashes matched, not newly synthesized, heard or altered. Three r170 source blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` matched exactly; temporary dependency not checked into repo. Each tier's actual raycast to the rendered indexed mesh independently verifies line height. Original primary vertex buffer and indices checked against original full authored formula. [Raw metrics](native.json).

| Scope | Parent | Candidate |
|---|---:|---:|
| High line contact max gap | 100.661 mm | 0.102 µm |
| Low line contact max gap | 95.821 mm | 0.109 µm |
| Detached ends, both tiers (>1 µm) | 24/24 | 0/24 |
| Gold overhang behind canopy | 46 mm | 0 mm |
| High wing mesh count / triangles | 2 / 588 | 1 / 528 |
| Low wing mesh count / triangles | 2 / 300 | 1 / 240 |
| High/low primary canopy vertices | 315 / 147 | 315 / 147 |
| New native regression groups | 2/6 (four expected failures) | 6/6 |
| Existing rule suite including all nine normal and nine hard challenges, recordings presence | 7/7 | 7/7 |

Both original material groups still draw, so no draw-call gain or frame-rate claim; geometry allocation shrinks, no new material/texture. Exact existing animation test with 180 steps per tier, and all prior rule tests pass.

## Browser evidence and release gate
Local Python Playwright and wrapper exist, but /usr/bin/chromium could not start because /usr/lib/chromium/chromium is absent. No local GPU or screenshot claims. Scoped draft-PR read-only workflow uses Ubuntu 24.04, pinned exact-source parent/candidate, pinned original Three 0.170.0, and paired software WebGL fixed-camera fixture plus actual unmodified Queen source page at explicit low/kit-off for both gameplay profiles. Actual keyboard Space and CDP touch Jump, original first drop, state parity, pause/resume/menu, no external requests. Intermediate logical frames suppress only render submission to manage software rendering; final frames are real renders. Fixture high desktop / low touch. Hosted evidence pending at this commit; mark HOLD until actual pass and inspect captures. No continuous render benchmark, physical mobile/GPU, all-game browser, shared full build, accessibility, listening, context recovery or release clearance. For reproducibility see `tests/realism/queen-wing-*` and workflow; local copies and tests never touch production.

## Production and coordination
25 exact main workflow files inspected. Reserve branch does not match deployment workflows (main, azure-**, etc.); named read-only PR workflow and existing read-only graphics-live check only. Main deploy run [52702573686](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52702573686) completed success at exact parent. Latest inspected monitor [52706322699](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52706322699) logs 22/34 HTTP checks and 0/5 browser checks; 403/timeout observations are not themselves proof of a game crash or recovery. No map expansion, direct live requests from local shell, production writes, map-worker invocation or release; continue pause. Don branch `1c87fde006311308057cfebc6186f38cb372e8e6` exists; current catalog explicitly lists 29 original files against 230 scripts, 201 not recorded. Fresh listing verified 29 original MP3s; separate #105, #584, #624, #507 remain intact. This pass introduced no new recordings or aerospace acquisition. AXIOM existing documentation and asset config, plus external Blueback 3D engine's README, were inspected; Queen uses direct pinned Three primitives rather than the GLB loader. No engine integration or external asset acquisition.

See [coverage ledger](coverage.md). Future work: rotate to distinct original non-geographic title or independent fictional SGP4 verification, preserving all previous reserve branches. No release or merge authorized.

### Hosted QA setup correction
Run [52735622676](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52735622676) passed paired native source checks and launched actual Chromium, but failed the first game session on nine existing texture HTTP 404s because the sparse QA checkout did not contain the already-authored limestone, concrete and dark-metal textures. Correct the **read-only QA checkout only**, pin/compare the existing texture bytes on both sides; no runtime, map geometry, visual asset, or release change. Repeat exact candidate scope.

### Executed hosted browser evidence — scoped pass, reserve only
The correction succeeded in [run 52735892633](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52735892633), on exact candidate `0411325497c0d81c046dbccbe836124a35bbc9c8` (runtime blob `b24050a8108c7b85b46e544ac93fc7c21cd83274`). The later evidence-only commit does not alter executable files. Downloaded and checked [artifact 18233414754](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52735892633/artifacts/18233414754), zip SHA256 `3fbd0037bdeda2fd9e9dfd6d355349cbf09ef8d0b6fd41b5f1a26847293cf76f`. Raw browser measurements and all image SHA256s are saved alongside this note; the four wearable-fixture captures are also checked into this reserve branch. No capture was edited.

| Actual software WebGL scope | Baseline draw calls / triangles | Candidate draw calls / triangles |
|---|---:|---:|
| Fixed-camera desktop high fixture | 77 / 69,566 | 77 / 69,506 |
| Fixed-camera touch low fixture | 77 / 34,996 | 77 / 34,936 |
| Existing game desktop low first drop | 95 / 39,474 | 95 / 39,414 |
| Existing game touch low first drop | 95 / 39,474 | 95 / 39,414 |

All four fixed-camera renders and four source-game cases passed; camera/projection matched per fixture profile. First drop used the original menu and keyboard Space or CDP touch JUMP, then 50 original game frame steps, with intermediate render submissions suppressed and a real final render. Final position y=514.9643510763526 and wing opening 0.9992190833859712 matched in both profiles; pause, resume and return to menu passed, without page errors, HTTP failures or unexpected external requests. The eight captures were visually inspected: on paired desktop fixtures the top-edge trim is more continuous, and the original character, canopy silhouette and lower line anchors are retained. Portrait fixture crops the extremities in both revisions; in portrait gameplay the existing caption overlays the canopy. The fixtures and numerical intersection checks are the stronger contact evidence, not a claim of photographic fidelity. The trim row is now 225 mm rather than the original separate 200 mm sheet, spans the actual full wing width rather than 98%, and uses the existing material. This small color-area change is intentional and reviewable. No scenery/placement or map expansion involved.

The successful scoped QA supersedes the pending/local-launch and first sparse-checkout failure notes, not the full release gate. The broader graphics-live workflow [52735892623](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52735892623) was still in progress when this evidence was prepared. No full continuous rendering, frame-time or FPS benchmark, actual mobile hardware, real GPU, all episodes, audio listening, kit-on, shared build or WebGL context-recovery test is claimed. No direct live-map check or live-map recovery claim. This is a reserve milestone; do not merge, release or deploy.

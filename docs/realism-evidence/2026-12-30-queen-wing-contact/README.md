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

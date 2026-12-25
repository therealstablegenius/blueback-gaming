# Slaughterhouse 9 — Ram Gate: contact-grounded original ram gait

**Release HOLD — isolated candidate only.** Local source and CPU regression checks passed; actual desktop/mobile WebGL visual playback, input timing and CI still required.
Baseline: main `bbaa64259879e97f4161a703fd92c403aa9968e1` (verified remote unchanged before commit). Isolated `realism/sh9-ram-gait-20261225-0347`.
Prior GENINE half-kneel candidate and isolated Don narration branch were inspected and left untouched. This pass follows the prior coverage ledger.

## Verified defect and decision

The main gallery and router register Slaughterhouse 9; source contains nine distinct acts. The server-side release function opens Acts I and II on the inspection date and schedules III–IX. That is source-state evidence, not a production playability assertion. Act II, Ram Gate, makes the charging animal the player's central visual cue. The animal's four single rigid hip pivots rotated at `time*14` regardless of travel, with no separate knee/hoof joints. The packed vertices repeatedly penetrated the cave floor. The goat's visual charge therefore receives the narrowest meaningful character/animal fix. Act I roadside fauna and the Act III/V tiger pose path are out of scope.

- Original geometry only. Kept the existing stylized materials, head/horns, eyes, shadow, dimensions, progression/camera and sound. Articulated four hips, four knees/hocks and four counter-rotated cloven hooves. The 1.3 model scale remains.
- The same 7.43 m charge travel used to place the ram now drives its gait. Diagonal planted feet maintain world contact; swing uses a smooth endpoint trajectory and bounded lift. Independent fore/hind knee bend and small body motion preserve the existing ominous style. This is a procedural trot approximation for this arcade charge, not a veterinary-quality rig.
- The ram's legs now have 12 batched mesh draws instead of 4 (3 per leg). This adds eight bounded draws, with no extra textures, light, shadows, external assets or network requests. Actual GPU cost is not measured. Existing tiger meshes/pose remain on the old path.
- No modifications to release gate, current/future act availability, controls, gates/timing, difficulty, player collision, score, save, co-op, narration, payment/ledger, maps, or production services.

## Reproducible before/after

`measure-goat.mjs` loads the pinned baseline and candidate with Three r170; it evaluates their **actual baked mesh vertices** after applying world transforms. For each of ten authored charge durations, sample 121 positions across the unchanged path (1,210 poses), using the 1.3 scale. A supporting pose is a floor penetration failure when its lowest leg vertex is below −0.015 m, or a hover failure when every leg vertex is above +0.015 m.

| CPU mesh metric | Baseline | Candidate |
|---|---:|---:|
| Sampled poses | 1,210 | 1,210 |
| Ground penetration >15 mm | 598 | 0 |
| Lowest sampled leg vertex | −19.979 mm | +0.0000043 mm |
| Frames all legs >15 mm above floor | 0 | 0 |
| Articulated knee/hoof joints | 0 | 4 of each |
| Leg mesh count | 4 | 12 |

In the new stance-specific regression, 2,740 planted hooves and 2,460 continuous stance intervals were checked: maximum world ankle drift **1.78e−15 m** (floating-point round-off), hoof soles within 1 µm tolerance, at least two supporting hooves throughout, 0.20–0.24 m swing clearance. These are geometry/mathematics measurements, not visual realism or performance scores. The former rig had no stance target, so a common per-stance drift metric is not available on baseline.

Commands, run from repository root with Node 24 and existing dependencies:
```sh
node docs/realism-evidence/2026-12-25-sh9-ram-gait/measure-goat.mjs
node --test test-slaughterhouse9.mjs test-sh9-hub.mjs
node --check public/slaughterhouse9/cave-kit.js
node --check public/slaughterhouse9/act-2.js
node --check test-slaughterhouse9.mjs
```
For an extracted fixture, pass the exact baseline cave-kit JS as argument to the measurement script.
Verified baseline blob: `61e5b26ab68340a2c46e2ba6c68750d81f07e415`. Fixture copies of all target runtime/data/test source files were matched by Git blob SHA; Three dependency r170 and source module blob `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7` matched. Node uses the pinned Three package via a resolver hook. No extra test-only files are loaded by game runtime.

Executed: **12/12** scoped Node groups, including unchanged Act I win/loss at 24/30/60/120 simulation steps/sec, the 500 questions and 6,000-person source data integrity, timed act-release rules, coordinate round trips, new real Three mesh gait/stance, Act II actual scene logic (win eight braces and lose three breaches) with mock renderer at 16:9 + 9:16, tiger legacy pose, and five private-room/hub tests including local Azure WebSocket loopback. All changed JavaScript syntax checks passed. No account/network transactions or production mutations.

Browser attempt: Playwright Chromium launch failed before page creation because `/usr/bin/chromium` points to an unavailable `/usr/lib/chromium/chromium` executable. An isolated local fixture was prepared with the Act II release response and current locked acts; remote browser could not connect to the local fixture (connection refused). Neither actual desktop nor touch-emulated browser play/visual inspection ran; mock renderer aspect checks are not browser or device evidence. No frame time/FPS, audible playback, full-portfolio suite/build, physical device, or CI claimed. No live merge/deploy. Keep release held until paired browser tests include Act II start, keyboard and held touch Brace, lane shift, pause/resume, retry, actual rendered stance/silhouette, Act I smoke, and source gate routing.

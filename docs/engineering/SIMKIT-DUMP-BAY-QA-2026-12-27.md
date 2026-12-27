# Dump truck classroom bay interlock — independent QA, 2026-12-27

Status **reserve, partial QA**. No merge, push, publish, new network feeds, payments,
student records, or deployment. Current official school branch source
[194eb8022aa24a0db9316f13481be3345e9e14d1](https://github.com/therealstablegenius/blueback-gaming/commit/194eb8022aa24a0db9316f13481be3345e9e14d1).
The local source snapshot at ae03a1d has exact Git blob hashes
d6ab5decea0457c1ef15b70a3248e4a7b8c64d10 (core) and
5fd0c58d264afa2e170de4d42a8d2eb00e0b7099 (spec); patch parent is
ce4c7da965ae2d5f23cdaafeac2e2c5cc545fe1f, the earlier local recovery/inspection
QA branch. This is a partial source snapshot, not a complete GitHub checkout.
Do not merge earlier unrelated reserve changes automatically.

## Rotation and evidence
The roster and SIMKIT.md were read before editing. Cross-checking the separate
unmerged earlier reserves for barber, blacksmith, broker and corrections and
the parent QA branch for aircraft/engine/preflight/ATC/CDL/blockchain/tugboat/
forklift/wind/construction avoids repeating recent work. Bodywork, consent,
range and vault are not eligible public action-only rooms in this school
source; don't substitute decision questions. Dump is the next least recently
worked eligible item. Next unworked eligible roster item: helicopter, subject
to fresh checks of concurrent work. The records and other independent reserves
retain separate evidence; they have not been merged into this branch.

## Confirmed reproducible defect and fix
Completing the loading or unloading checkpoint only updates a step; a learner
can then move the physical model away and activate load/unload from anywhere.
The exact source and local parent reproduced three failing assertions out of
four new tests. The new target in each of the two operations references the
existing designated bay, activating the existing target highlight and requiring
the same current 1.5-model-unit Euclidean proximity at operation time. No
state/cargo/action/credit mutation on rejection. Correct return succeeds.
This is an educational spatial interlock, not a real equipment safety standard,
hydraulic simulation, vehicle mass model, or roadworthiness check. The current
model units are deliberately not SI dimensions. IEEE-754 calculations in the
single-runtime replay are deterministic for identical bounded inputs; no claim
of cross-platform bit-identical physics.

## Reproducible acceptance
- `node --test school-simulators/dump-bay.test.mjs`: exact remote baseline
  1 pass, 3 fail; after 4/4. Boundary 1.5001 rejected, 1.5 accepted. Both
  rejected operations leave the entire run unchanged; two five-goal replays
  match exactly, detached material remains stationary. Motion uses bounded
  coordinate inputs, not manual teleports.
- `node --test --test-concurrency=1 school-simulators/*.test.mjs`: 67/67
  passed with the existing Three.js 0.170.0 local dependency made available
  at floor/three.module.js as a test-only symlink. This is not all repository
  tests; the existing broad immersive generic test can directly assign a
  position when movement fails, so it is not end-to-end driving evidence.
- `QA_OUTPUT_DIR=/tmp/simkit-dump-evidence node school-simulators/qa-dump-pack.mjs`:
  17 local assets, 1,568,526 bytes. Recursive static import resolution and
  SHA-256 manifest. No remote resources or restricted question sets.
- `QA_OUTPUT_DIR=/tmp/simkit-dump-evidence QA_ASSET_DIR=/tmp/simkit-dump-evidence/offline-assets/casino-floor CHROMIUM_PATH=/tmp/chromium node school-simulators/qa-dump-bay.mjs`:
  desktop 1140×800 keyboard button activation and 390×844 emulated touch
  completed five goals, with real WebGL2 draw calls (30,950 and 82,019).
  Native UI movement controls, operation buttons, off-bay attempts, both
  bay returns, context interruption with controls blocked, identical
  downloaded loaded state after restore, no external network or page
  exceptions, local-only synthetic JSON, reset and detached material.
  HTML fit checked, no primary Q&A. Browser was offline after initial load.
- 75 RAF interval samples per profile, software-rendered Chromium, before
  moving: desktop p50/p95/p99 16.5/21.6/655.9 ms; mobile-emulated
  16.6/26.6/585.6 ms. These show long tails and are NOT physical-device
  frame-time or sustained motion performance. Initial scheduling/warm-up
  can influence max/tail; memory, GC, actual hardware and latency unmeasured.
- Browser reported 0 installed voices; device speech/audio not verified.

## Unresolved confirmed discrepancy / limitations
The loaded desktop and touch screenshots show aggregate above the cab while
the original truck rig itself contains permanently visible baked cargo
(`buildDumpRig()` defaults to payload 1 through `setDumpView`).
The room's single cargo state doesn't drive the bed payload mesh. Hold for a
separate focused follow-up wiring the existing original bed/load/gate model
to classroom state; do not claim an accurate material model or realistic
hydraulic dynamics. This narrow patch only addresses bay state validity and
does not change original geometry, operation rules in other rooms, any actual
game, or asset permissions. The public resource menu navigation was not built
or retested across all courses; only the dump entry redirect and all available
school Worker route unit checks ran. Instrumented context-loss test uses the
public Khronos WEBGL_lose_context extension, not an actual handset GPU failure.

## Release gates and independent authority
Latest observed [school QA workflow 52068503543](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503543)
failed school-integration at `npm run test:azure`; later casino build,
genine/release/SaaS checks skipped. Isolated school-browser job succeeded on
that historical commit, as did historical school-only deployment 52068503539;
neither tests this local patch. Deployment workflow pushes to its named
school branch for school paths and can be manually dispatched. No push of this
or any branch, no PR, no job reruns, no deployment. Full school and normal
game gates remain blocked in this partial checkout with insufficient workspace
disk for parallel casino builds; parent worker coordinates independently.
Instructor review, hardware timing, calibrated loads, visual load fidelity,
collision geometry and type-specific validation remain open. No certification
or formal conformance claimed; see the standards applicability matrix.

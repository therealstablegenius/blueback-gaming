# Aquatic motion: event-resolved marker timing and record integrity
December 28, 2026, 08:57 CST. **Reserve only / do not merge or deploy.** Selected swim as least-recent eligible public specialist from the 27-entry checkpoint after #386; exact stacked parent [#324](https://github.com/therealstablegenius/blueback-gaming/pull/324) 997e7a15b6e39041473627c90d9093836c5f71ef, school release 194eb8022aa24a0db9316f13481be3345e9e14d1. Latest main 7cfd99b4ac53b143a6c11dc9eefd08d248a6b480. No shared game, map, audio, asset, UI, school menu, provider, secret or workflow edits. Original #324 physical controls, model meshes, manual turn, local narration/export, reduce-motion handling and no-Q&A layout retained; actual candidate rendered behavior not reassessed.

## Requirements / source pedigree
- SW-E01: resolve arrival to the model marker within an accepted tick using a bounded 48-iteration bisection of monotone analytic displacement. Time advances by the accepted portion only; original endpoint, hard speed stop, manual turn and two lengths retained. At a floating-point rounded endpoint with no exact bracket, accept the full tick rather than create another. This is an educational hard stop, not contact force or biomechanics.
- SW-E02: exact first-order response, same invented drive 2.4 model m/s², drag 2/s, top speed 1.2 model m/s. Integrate nonnegative initial velocity and target terms using expm1; near zero use a Taylor expansion through z^6 to avoid cancellation. No new solver or dependencies. dt >0 and <=.1 s; designed 60 Hz; IEEE-754, absolute tolerances, no cross-engine bit-exact claim. Time-to-marker reference from rest solves 1.2*(t-(1-exp(-2t))/2)=5.2. Coast fixture t=5, x=2.51, v=.6, remaining .09 model m; reference t=5-log(1-2*.09/.6)/2. Six partition sizes (30/60/120 Hz, .02/.013/.1 s) verify model clocks, not device rates.
- SW-E03: before advancing/turning/recording validate finite values, phase/direction/length/position/distance agreement, bounded speed, nonnegative elapsed time and minimum plausible elapsed time, drive/record booleans and stopped terminal state. Invalid transition denies credit, fault export returns null distance/time and no completion. Ordinary invalid-phase actions remain no-ops. These are internal model consistency checks, not protection against malicious manipulation, real-world competency or safety.
- SW-E04: parent controls and model invariants retained; six baseline regression failures targeted, three deliberate weakened implementations caught. No new skin, rig or assets. Actual model pose is unchanged; no new visual fidelity claim.
- Sources: [OpenStax Calculus Volume 2 §4.5](https://openstax.org/books/calculus-volume-2/pages/4-5-first-order-linear-equations) general first-order linear ODE mathematics; [SciPy solve_ivp v1.18.0](https://docs.scipy.org/doc/scipy-1.18.0/reference/generated/scipy.integrate.solve_ivp.html) event-root concept; [NASA-STD-7009 B Change 1](https://standards.nasa.gov/node/263), active revision/date 2024-03-05, traceable acceptance criterion principle only. No third-party code/data copied, library installed, provider service or costs, license/conformance/physical certification claim. See #324 for original geometry/model assumptions.

## Executed evidence
Independent specialist read exact parent source and reproduced full-tick timing error; ran 45/45 exploratory assertions on a separate minimal V8 bisection prototype (not the candidate review). Lead executed actual fetched and candidate ES module code in tool V8 after stripping export keywords, plus exact baseline/new test bodies after substituting a small synchronous test/strict-equality/plain JSON assertion adapter for Node imports; **this is not the Node suite or a browser**. Parent original 8/8; expanded parent 10/16 (six fail as expected); candidate 16/16. All three changed mutants rejected (full terminal tick, removed coherence, unstable small-step integral). [Evidence JSON](evidence/swim-event-20261228/results.json).
 
| Partition | Driven marker error before → after (s) | Coast arrival error before → after (s) |
|---|---:|---:|
| 1/30 | .0000316824 → 7.11e-15 | .0216625280 → 0 |
| 1/60 | .0000316824 → 1.07e-14 | .0049958614 → 8.88e-16 |
| 1/120 | .0000316824 → 3.11e-14 | .0049958614 → 7.99e-15 |
| .02 | .0066983490 → 1.42e-14 | .0016625280 → 3.55e-15 |
| .013 | .0026983490 → 2.75e-14 | .0036625280 → 2.66e-15 |
| .1 | .0666983490 → 1.78e-15 | .0216625280 → 0 |

All candidate endpoint round trips 10.4 model m, absolute numerical reference errors under 1e-9 s; precision is computational consistency for this simple equation, **not actual physical accuracy**. No actual timing benchmark or 60–240 Hz claim; bisection only on terminal tick. Exact candidate Node commands pending after execution environment restores:
```sh
node --test school-simulators/swim-room.test.mjs
node school-simulators/build.mjs
node --test school-simulators/immersive.test.mjs school-simulators/swim-room.test.mjs institute/test/*.test.mjs
# use #324 exact browser script with parent/candidate preview and Chromium; keyboard, touch, reduce-motion, context loss, no-WebGL, JSON, actual narration, screenshot, full ordinary-game regression.
```
At this pass executor handshake failed; no current browser/live site access, no Node build/run, no actual devices/WCAG screen reader/audio, no frame times, no screenshot, no full repo gate. Prior #324 46/46 Node and paired SwiftShader screenshots/controls belong to historical parent only. Preserve #298/#305 school release gates and reconcile additive builder patches; no release.

## Industry scorecard — 2026-12-28
[IOC/SEGA released Olympic Games Tokyo 2020 official title](https://www.olympics.com/ioc/news/olympic-games-tokyo-2020-the-official-video-game-now-available): documented 18 arcade events, avatar customization and online play, PC/console; not purchased or run, no matched resolution/hardware/input method or audio. No proprietary assets copied. Score 0 absent, 1 basic, 2 evidenced classroom demo, 3 industry-comparable independently validated, U unverified. Prior #324 historical 1280×800 desktop/390×844 mobile emulation (software GPU) not rerun. No industry equivalent/outperforming metrics.
| Dimension | Historical parent → candidate | Relative status |
|---|---|---|
| Photoreal, material / geometry, scale | 1/2 → unchanged source | Stylized, below visual target; actual candidate U |
| Lighting, GI, reflection, atmosphere | 1 → unchanged source | Basic transparent water/lighting, below target; candidate U |
| Anatomy, rig, movement and camera | 2/2 → unchanged rig/source | Exact fictional event timing improved; anatomy/visual comparison U |
| Gameplay depth, controls, input | 2 → 2 model-only | Below documented commercial event breadth; corrected elapsed time; latency and mobile controls U |
| UI, onboarding, accessibility | 2 → unchanged source | Keyboard/touch/reduced-motion historical; screen reader/current candidate U |
| Frame time, load, memory, stability | U → U | No current actual measurements |
| Audio | U → U | Narration retained, not listened to |
| Save, recovery, reliability | 2 → 2 model-only | Guarded records; persistent save/network/context recovery current U |
| Map, online network/multiplayer | N/A/U | Fictional tabletop; below documented online breadth; no map claim |
No claimed visual leap or operating qualification. Candidate is a computational correctness improvement. Separate opt-in The Long Swim integration remains unverified. 
[Portfolio navigation inventory](evidence/swim-event-20261228/portfolio-navigation.json): exact current main public index 213 anchor occurrences, 121 unique destinations including aliases/support, not a game count. Three additional paths discovered in the two-game Don Saga source release; current playable status and benchmarking unknown. 27-entry [standards matrix](simulation-standards-coverage-20261228-0857.json); next eligible law, restricted bodywork/consent/range/vault remain queued pending suitable scope.

## Read-only release checks
Main 7cfd99b4a... other-worker [Cloudflare 52314719302](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52314719302) success, [Azure 52314719225](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52314719225) failed. School QA [52068503543](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503543) failed; school deploy [52068503539](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503539) successful historical. Live homepage and swim direct retrieval failed; no live availability or asset verification claim. Main compare vs previously audited 212e496872b822cc247ef0f06e7030217cdaad50: 56 commits, 161 changed files, no workflow changes. #324 school base comparison one commit/21 files with no workflow changes; production triggers previously audited main, release/Azure, exact school only. Verify detached candidate comparison and branch/PR trigger exclusions before reserve publication. No merges, production deployment, main push or configuration changes.

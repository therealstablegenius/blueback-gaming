# Fixed-wing instrument workshop — sampled cockpit and truthful fault evidence
**2026-12-28, Central. Reserve only.** This is a stacked follow-up to [#345](https://github.com/therealstablegenius/blueback-gaming/pull/345), exact parent `10792aa1d135ef2f62c783e069d26a38d9447ac1` (school base `194eb8022aa24a0db9316f13481be3345e9e14d1`). Main independently checked at `316eae2f8dfe12e092b675e06be32b7b5852eeca`; no school release/main merges. Re-read both SimKit rosters and handoff docs. Last rotation matrix [#423](https://github.com/therealstablegenius/blueback-gaming/pull/423) selected fixed-wing as the least recently completed eligible public room. Independent fixed-wing specialist reproduced trace loss and control defects with exact source; no concurrent edits. Only this reserve room, its tests and evidence change; shared builder, original trainer, original game controls, maps, existing rooms and flight law unchanged.

## Design and verification
The original parent displays live model attitude directly except on a freeze, and copies the current ground truth at freeze. It does not distinguish measurement time from delivery; high-frequency pause/resume silently removes the start from a bounded record. New action-based experiment lets the learner change the attitude, freeze the *delivered* sample, observe its age and stale annunciator, and restore the most recently delivered sample. No questionnaire or separate game HUD. Fictional, nonoperational, educational model only.

- Existing model runs at 60 logical ticks/s using integer-microsecond scheduler. New sample period 5 ticks (12 Hz); delivery delay 3 ticks (50 ms), chosen purely for this classroom demonstration, not measured aircraft avionics. Initialization explicitly creates sample 0 delivered at tick 0. One pending receipt maximum, since latency < period. Deliver only at its scheduled simulation tick, not wall time. Sample pitch/roll in radians from original local model, preserved unchanged; the existing model-speed/height/power/heading indicators remain distinct and unaffected. Healthy sample age 3–7 ticks after startup; held beyond 7 ticks is labeled stale. Simulated age does not advance while paused or when elapsed wall time is discarded.
- Freeze copies the last delivered receipt including original sequence and both ticks; background sensor continues sampling. Restore reveals last background delivery, never creates or restamps a measurement. Separate model truth and sampled panel are visible. No change to aerodynamic or kinematic state, ground contact, traffic, real aircraft, routes or input law.
- Original procedural two-box brushed bezel and emissive status lamp, with green/amber/red states, added to parent dashboard outside the attitude display; existing PBR material factory. Canvas displays original sample and delivery ticks and explicit SIM FREEZE/STALE text; accessible DOM shows corresponding tick/age and role=status transition, not color-only signaling. Canvas texture refresh includes sample sequence and status, not per-tick age solely to repaint; other existing speed/heading/power updates retained. Dimensions are authored local mesh units (.20 × .12 × .055 bezel, .145 × .065 × .028 lamp); no OEM or calibrated optical model. Actual visual legibility and occlusion unverified.
- Trace remains capped at 256; export explicitly reports omitted event count and event-history completeness. No claim of full replay from retained tail. No identity, network, live feeds, new dependency or paid asset.

| Requirement | Current pass evidence | Status |
|---|---|---|
| FW-S1 original ground truth vs receipt | 5th tick sampled; no delivery before 8th; exact original state at delivery; 180 tick test proves max age 7 | Passed synthetic model |
| FW-S2 freeze/restore | Hold sample from tick 5, stale at age 8, pending/background continue; restore sequence/times preserved | Passed synthetic model |
| FW-S3 deterministic pause/gap/partition | Identical sample receipts and flight state for 10 vs 20ms partition; paused age frozen, 900ms discard explicit | Passed synthetic model |
| FW-S4 evidence integrity | Independent reproduced 150 pause/resume pairs: 301 events, 256 retained, 45 omitted; new record discloses 45 and incomplete event history; detached export | Passed synthetic model |
| FW-S5 original behavior | Identical dynamics with or without fault and restore across 140 steps; original model, builder and ordinary games unchanged by diff | Passed synthetic / source scope only |
| FW-S6 rendered cue & accessible labels | Exact view functions executed against Canvas/DOM/material stubs: sample ticks, age, text warning, color transition, no redundant redraw for identical input | Passed stub checks, **not actual WebGL** |
| FW-S7 real input, screenshots, timing, audio and release | Updated paired browser fixture prepared; executor connection unavailable | Blocked / not run |

Executed existing 8 synchronous parent test callbacks, all passed; candidate 17 synchronous model callbacks (8 retained/adjusted, 9 additional) and 2 exact view-stub tests, **19/19** passed; 7 model and 3 view guard-removal variants caught (10/10). Existing ninth asynchronous actual Three camera projection test retained, **not executed** this pass. Exact model and test source in V8 evaluation (only ESM imports/exports stripped and minimal synchronous assertion/test harness supplied, exact unchanged original flightStep); view test uses actual code strings and synthetic DOM/Canvas/material objects. Syntax of modified JS parsed after stripping imports. No native Node runner, build, real rendering, screenshots, GPU, mobile device, screen reader or actual audio listening. Prior parent #345 actual SwiftShader screenshots and build are historical only. No physical validity or certification.

## Official research and adoption boundary
- [ASAM OSI 3.8.0](https://www.asam.net/standards/detail/osi/), current listed 19 May 2026, and [SensorData reference](https://opensimulationinterface.github.io/osi-antora-generator/asamosi/latest/gen/structosi3_1_1SensorData.html): measurement time and delivery time are distinct concepts. Automotive OSI used as cross-domain conceptual inspiration only; no protobuf/API, sensor calibration, library, data or conformance adopted. Exact release license inaccessible; do not claim OSI licensing or interoperability. Public documentation is not a license to redistribute.
- [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009), active 5 March 2024 public standard; intended use, assumptions and V&V evidence only, no NASA approval or compliant certification.
- Existing Blueback procedural Three.js and trainer retained; no new third-party packages or assets. The new model is deterministic educational sampling, not real equipment, atmosphere or calibrated flight.

## Fixed-wing school / Sky Run compatibility and benchmark scorecard
Comparator released **X-Plane 12** PC, [publisher manual](https://x-plane.com/manuals/desktop/12/) and [free demo/feature page](https://www.x-plane.com/desktop/try-it/), reviewed Dec 28. Publisher documents clickable cockpit instruments, joystick/axis calibration, weather, flight-model visualization, replay, and hundreds of failures. Its demo requires a desktop GPU and substantial disk space; did not download or run, no direct comparison or purchase. Compare features only, never metrics from different hardware/method. School is a bounded browser classroom, not a claim to reproduce the desktop simulator.

Score criteria: 0 absent; 1 basic/limited from source or explicit defect; 2 functionally checked at the stated level (model/stub only this pass); 3 measured like-for-like benchmark; U no current evidence; N/A out of scope. Do not aggregate U or score historical screenshots as current.

| Metric | Parent → candidate | Relation / gap |
|---|---|---|
| Material fidelity/lighting, reflections, shadows, photorealism | U → U | current actual render unverified; basic original PBR vs documented richer environment |
| Geometry/scale/characters/anatomy | 1 → 1 (source) | basic authored trainer/dashboard and new bezel; below documented cockpit detail; no characters, OEM or calibration |
| Camera & synthetic cockpit instrument/fault animation | 1 → 2 (model/stub) | one explicit sample/hold/delay fault, below documented broad fault and clickable instrument depth; current actual scene unverified |
| Game feel/depth and input responsiveness | 1 → 1 | basic deterministic educational flight; below documented control and flight-system breadth, no matched timing. Independent defects below |
| Input latency, frame pacing, load, memory/GC | U → U | no current hardware, resolution or timing run; 60 Hz logical simulation ≠ 60 FPS |
| Desktop/mobile controls | 1 → 1 (source) | right mouse and overlapping keyboard token issues independently reproduced; actual touch/device unverified |
| Onboarding, navigation, UI legibility/accessibility | 1 → 2 (stub) | labeled DOM time/age and text fault warning; no current actual screen-reader/reduced-motion/physical device evidence |
| Audio | U → U | source optional speech, no listening |
| Save/export/recovery | 1 → 2 (model) | local trace omission explicitly labeled, no full replay; real download/context recovery unverified |
| Network/multiplayer | N/A | single-user classroom; no interoperability |
| Map fidelity/georeferencing | N/A classroom; Sky Run U | invented fictional terrain, no current Sky Run world measurement |
| Casino demo/receipt | N/A | untouched |
| Reliability | 1 → 2 (fixtures) | bounded model and status assertions; full production and ordinary mode release gates unverified |
| Outperforming / comparable | none | no matched benchmark measurements |

Prior parent #345 measured software Chromium 158, virtual AMD EPYC 9V74 / SwiftShader at 1280×800 and 390×844 DPR1; historical active p95 83.4ms and 33.4ms respectively. These are not current candidate measurements or actual-device performance. Updated browser fixture compares same parent workshop and candidate at same settings, 60 RAF intervals, nearest-rank p50/95/99, captures paired screenshots and tests desktop keyboard, emulated touch/reduced motion, stale/restore/pause/export and WebGL loss/no-WebGL. Actual GPU/phone, assistive tech, memory, load, input latency and listening remain separate gates.

Reproduce on matching checkout with installed dependencies:
```sh
node school-simulators/build.mjs
node --test school-simulators/fixed-wing/flight-workshop.test.mjs school-simulators/fixed-wing/flight-workshop-panel.test.mjs
BASELINE_PREVIEW=/path/to/parent/dist-school-preview CHROMIUM_EXECUTABLE=/path/to/chromium python docs/engineering/evidence/fixed-wing-sampled-20261228/browser-regression.py
```
Run full repository build, graphics and interaction regressions, actual desktop/mobile/reduced-motion, school QA, instructor review before further release consideration. No external accounts, no spending or real wagers.

## Gates, coordination and next rotation
Live root, school lab, Sky Run, flight-school retrieval unavailable via current web tool; not evidence of outage. Main Cloudflare run [52388817125](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52388817125) successful, Azure 52388817254 failed; monitor 52389389667 successful. School QA 52068503543 failed, isolated school deployment 52068503539 historically successful (not this change). Examined all 24 main and 25 parent workflow trigger definitions, school publication restricted to named school release branch and production casino to main/manual; no path match for these new scoped files, no workflow trigger deliberately initiated. External triggers not independently inspectable.

Independent review also reproduced right/middle mouse activation path, simultaneous Space/Enter button token collision, and potential BFCache teardown issue. These input/lifecycle repairs remain separate; no claim they are resolved. Keep previous #345 and this stacked reserve separate; only a reviewed reconciled school integration may proceed. Ordinary game entrances to Sky Run and airport worlds are candidates only, no integration or actual feed activation. Next least-recent eligible specialist: aircraft-engine (Dec 27 17:55 Central). Four adult vocational-only entries remain gated, not delivered. Preserve all 27 matrix rows, source navigation 121 distinct anchors/213 occurrences and 133 inherited portfolio entries plus fixed-wing reserve-only room. No merge, main push or deployment. 

# Fixed-wing instrument workshop — reserve verification (2026-12-27, Central)
**Status:** tested school-only candidate; no release approval or deployment. Specialist rotation: fixed-wing aviation, next aircraft-engine. Read the roster and SIMKIT.md at the school branch and earlier CDL reserve branch. Independent flight specialist read-only review confirmed baseline variable-frame stepping, cab camera not roll-linked and no actual cockpit panel; reviewed the scope rather than touching shared code.

## Scope, provenance and requirements
School base 194eb8022aa24a0db9316f13481be3345e9e14d1; main first read 35ba36137200ba21a6156fbbb84bf8a4390d7461; rechecked 9bf2373db22ee3baba8caef0148b3544141f71ba. Retain original vehicle practice direct link and all original ordinary game files. Only school build menu, four authored room assets, one test, and these evidence files change. Original school preview model from Blueback motor-pool solo('plane',0x216c98,{detail:true,shadow:false}) (generic high-wing not OEM scan); no copied game assets, external data, external requests or new dependencies. New authored mesh dashboard, panels, yoke and lever, canvas instrument surface, terrain, runway, PBR materials and light. Stylized not photorealistic. Original vehicle-practice.js, vehicle-practice-core.js, motor-pool.js, simkit-dynamics.js built bytes match baseline. School menu remains 23 specialist rooms. No change to casino, auth, betting, payout, RNG, wallet, gameplay or live feeds.

| Requirement | Evidence | Result |
|---|---|---|
| FW-01 fixed tick, no variable-frame state drift | 60 ticks in 1s independent of 10ms vs 20ms partition; same IEEE-754 values as direct existing flightStep | Pass |
| FW-02 long gaps bounded | 1s input executes 6 ticks, discards 900ms; pause drops fractional remainder | Pass |
| FW-03 camera follows body and separate rendered cockpit | Actual WebGL screenshots, analytic ±0.5rad camera horizon sign test; pitch visualization approximate | Pass, partial visual fidelity |
| FW-04 intentional synthetic display freeze, independent true state | Identical dynamics with/without frozen display; real keyboard/touch changes demonstrate fault and restore, export | Pass |
| FW-05 fail closed on missing/lost WebGL; pause interrupts motion | Browser tests and no-WebGL screenshot | Pass in Chromium |
| FW-06 accessible controls, privacy | keyboard and CDP touch events, labelled DOM readouts, local export, no external requests; reduced-motion emulation (no nonessential camera shake) | Partial, no assistive technology or listening test |
| FW-07 original room, ordinary mode intact | byte comparison for four shared built JS files; unchanged routes other than school aircraft primary | Pass for byte isolation; full ordinary game interaction unverified |

## Model assumptions and validation limits
Local +Z forward, x lateral, y up, metres/radians/seconds, speed m/s converted to model KT, height m above fictional ground, heading degrees. Starts at y=130m, speed=39m/s; existing flightStep law deliberately unchanged (bounded classroom pitch/roll, first-order speed and vertical response, yaw response and classroom bounds). No aircraft-specific lift/drag tables, wind, calibrated moments, real altitude datum, ground/takeoff/landing, control surfaces aerodynamic validation, OEM cockpit or professional procedures. Integer microsecond accumulation times 60; 1,000,000 units per tick, max frame 100,000us / six substeps. Gap discard reported; pause clears fractional accumulation and input. No cross-platform bit-exact guarantee. Event trace capped 256; snapshot/export synthetic and detached; trace not a complete replay if older events are discarded. No student data. Reference attitude is the model truth, not a real independent instrument. Freeze affects artificial horizon only, not speed/height/power/heading. Horizon canvas rotation signs checked against actual projected Three camera line; pitch display scaling conceptual. No standards compliance claim.

Research verified Dec 27: [NASA Glenn aircraft rotations](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/aircraft-rotations/) for axis terminology; [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) active March 2024 for credibility and traceability. Official public references, no code or assets imported, no implied NASA certification. Eight-domain applicability in accompanying JSON. No external libraries adopted.

## Benchmark scorecard
Comparator: released X-Plane 12 on PC, publisher [free demo/features](https://www.x-plane.com/desktop/try-it/) and [feature listing](https://www.x-plane.com/product/x-plane-12-home-digital/). Publisher documents 3D cockpits, richer aerodynamic surface physics, hundreds of fault scenarios, photometric HDR lighting and weather. No comparable run of X-Plane here: no purchases, executable, exact hardware or same-settings data. Feature gaps are descriptive, not measured product-wide rankings. Rubric per metric: 0 absent; 1 basic/limited; 2 functioning documented and locally checked; 3 comparable benchmark measured at matched settings; U unverified. Do not aggregate U into a numerical quality score.

| Metric | Baseline → reserve | Relative to comparator | Evidence/gap |
|---|---|---|---|
| Visual/material/environment fidelity | 1 → 1 | Below documented feature depth | Original simple mesh and new PBR cockpit; no HDR environment or volumetric weather |
| Geometry/scale | 1 → 2 | Below documented cockpit depth | generic trainer and rendered equipment, approximate dimensions, no scan or terrain mapping |
| Lighting/reflections/shadows/atmosphere | 1 → 1 | Below feature depth | hemi/sun/panel light, tone mapping; no GI/reflection/volumetric claims |
| Characters/rigging | N/A | N/A | no characters |
| Camera/animation/instruments | 1 → 2 | Below feature depth | actual camera body roll/pitch and mechanical yoke/lever; single attitude fault |
| Game-feel/control/depth | 1 → 2 | Below feature depth | movement, pause, deterministic ticks, fault isolation; simple classroom dynamics only |
| Input latency | U → U | Unverified | functional controls tested, no end-to-end latency measurement |
| Frame pacing | 1 → 1 | Unverified | sample below; stalls remain, no guaranteed 60 FPS |
| Load/memory/GC | U → U | Unverified | no comparable measurement |
| Desktop/mobile controls | 1 → 2 | Unverified | keyboard and real Chromium touch event emulation; mobile requires scroll, actual device pending |
| Onboarding/navigation/UI/accessibility | 1 → 2 | Unverified | school menu, written alternatives, visible status and labeled buttons; formal audit unverified |
| Audio | U → U | Unverified | optional browser speech request, no actual listening or engine audio |
| Local save/recovery | 1 → 2 | Unverified | bounded JSON and fail-closed, no replay/import or automatic recovery |
| Network/multiplayer | N/A | Unverified | isolated local room, no networking |
| Georeferencing | N/A | N/A | fictional terrain |
| Casino demo/receipts | N/A | N/A | untouched |
| Reliability/regression | 1 → 2 | Unverified | local tests, fail-closed; full repository gates outstanding |
| Outperforming/comparable | none | none | no matched comparator measurements |

## Execution evidence
AMD EPYC 9V74 host, Chromium 158.0.8127.0, ANGLE SwiftShader software WebGL, viewport 1280×800 desktop and 390×844 mobile touch/reduced-motion emulation; DPR 1. Browser rAF time delta, 12 warm-up callbacks then 60 successive intervals, nearest-rank p50/p95/p99 milliseconds; includes browser scheduling stalls, not isolated GPU frame time. Baseline idle cab vs candidate idle cockpit are feature-different; candidate active after input exercise. No physical GPU/phone tested.

| Profile | Baseline idle p50/p95/p99 | Candidate idle p50/p95/p99 | Candidate active p50/p95/p99 |
|---|---:|---:|---:|
| Desktop | 16.7 / 16.8 / 416.7 | 16.7 / 16.8 / 983.3 | 33.4 / 83.4 / 116.7 |
| Mobile emulated | 16.7 / 16.7 / 33.4 | 16.7 / 16.7 / 266.7 | 16.7 / 33.4 / 50.0 |

Idle p99 regressed in this sample, active p95 remains too slow; large variability with shared software renderer. No 60 FPS claim. Next optimize render demand and profile actual hardware. Evidence screenshots show a visibly simple cockpit (lower edge yoke partly clipped desktop) and readable DOM metrics; mobile scrolling separates scene and controls. Improve layout and calibration next. No audio listening or assistive tech test.

Reproduce from checkout with installed project dependencies and matching baseline school checkout separately built:
```sh
node school-simulators/build.mjs
node --test school-simulators/immersive.test.mjs school-simulators/fixed-wing/flight-workshop.test.mjs
BASELINE_PREVIEW=/path/to/baseline/dist-school-preview CHROMIUM_EXECUTABLE=/path/to/chromium python docs/engineering/evidence/fixed-wing-20261227/browser-test.py
```
School-only build passed. Node v24.24.0 **47/47** (38 inherited + 9 new), including projection direction and baseline parity. Browser scenarios desktop/mobile pass, no external requests or page errors, no-WebGL fallback pass; no actual audio listening. Browser records and before/after/fault/exterior JPEGs in evidence/fixed-wing-20261227. Live read-only GET status evidence: 11/11 HTTP 200, redirects explicitly recorded including Sky Run to paramotor and London to Truth Ave. HTTP checks do not prove gameplay. Maintain 105-entry carried portfolio navigation inventory; other title scores unchanged/unverified.

## Gates and release prevention
Main Cloudflare deployment run 52183278583 succeeded; Azure 52183278543 failed. School QA 52068503543 failed; earlier isolated school deployment 52068503539 succeeded. Current main and school workflows checked; latest unrelated main commit message reports a pre-existing flight rotation assertion failure; not independently reproduced on main this pass. previous 23 main/25 school files audited, subsequent new/updated scream-release-gate.yml reviewed at 9bf2373d (path-scoped PR-only, added test command, no deploy); game/School deployments are scoped to their explicitly named release branches, not reserve. Recheck refs and workflow changes immediately before reserve branch creation. Actual device, instructor, full repository build/Graphics/interaction/audio, ordinary mode world integration and CI gates outstanding. Preserve school-only isolation; no merge, no deployment, no release, no real-world aircraft feeds. No costs. Next rotation aircraft engine; upgrade the existing original cutaway while preserving other rooms.

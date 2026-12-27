# Decorative metalwork laboratory — reserve pass, 2026-12-27 06:52 CST

Scope: physical interaction with fictional cold decorative training props, not an actual forge, operational instruction, or trade certification. Baseline blacksmith room was three generic mock transfers with a static Blueback anvil. This stand-alone 3D room reuses the original local anvil asset and adds original beveled samples, articulated carriage, rails, fittings, bounded slide motion, and color-coded energy instruments; no copied competitor assets, new libraries, actual working temperatures, weapons or student data. No Q&A, global HUD, ordinary gameplay, maps or assessment changes. Selected next unworked eligible equipment specialist after wind #315; independent specialist reviewed physics/reference and scope.

Base school: 194eb8022aa24a0db9316f13481be3345e9e14d1. Main read: 127a5cdd6cfeaf7d7ebcdef55ea1b9885a11e1a9. School builder changes only the metalwork entry and copies four local files. KC 3D/Howard Mall entrances remain candidate integrations, not tested in game.

## Requirements / verification
| ID | Requirement / evidence | Result |
|---|---|---|
| M01 | Move a physical carriage to contact with slider or buttons; no penetration; separate before record | Model tests; actual keyboard/touch WebGL, both completed |
| M02 | Energy only transfers during full-contact ticks; immediately stop when opening or faulted | Tests and visible instruments; injected fault retracts and blocks credit |
| M03 | Deterministic replay, conservation, bounded state, timestep refinement | Nine added tests; analytic heat-balance example below |
| M04 | Two camera views; readable labeled controls; reduced motion | Actual desktop and touch-emulation screenshots, no horizontal overflow |
| M05 | Context loss / absent WebGL must inhibit exercise and export | Local actual browser tests; reload required |
| M06 | Local-only training result; no external requests or PII | JSON download exercised on both profiles, zero external requests/page errors |
| M07 | Whole-world ordinary gameplay and full release gates | Blocked; no ordinary-game wiring; shared QA failures and hardware review outstanding |

Fictional two-lumped-capacity model: CA=10 and CB=20 dimensionless energy per normalized level; G=2 model units per normalized level per second; initial levels 0.8 and 0.2; virtual gap 0.8 m, carriage speed 0.6 m/s. Contact tick q=(a−b)/(1/CA+1/CB)×(−expm1(−G(1/CA+1/CB)dt)), equal/opposite updates q/CA and q/CB. Default fixed step 1/60 s, max 1/60 s; no heat exchange if initially separated, opening, or faulted. Record after at least 2.5 model units and full retraction, no fault. Analytic 5 s full contact q=3.107479359406281; 60 Hz q=3.107479359406281 residual 0; 120 Hz q=3.1074793594062826 residual 7.105e−15. Both approach normalized level .4, max transferable energy 4. Exact linear lumped solution under assumptions, not proof of stability of arbitrary solvers; no metallurgical properties, radiation, deformation, contact resistance measurement, realistic thermal field or reference-material validation. No claim of physical operation or standards certification.

## Evidence / reproducibility
Build each exact school base and candidate using existing dependencies: `node school-simulators/build.mjs`. Local preview produced 23 rooms plus five bonus entries. `node --test school-simulators/immersive.test.mjs school-simulators/metal-room.test.mjs`: 47/47 (38 inherited +9). Syntax checks pass. A broad local wildcard initially returned 49/54 because a separate scratch-only tug-clearance test from prior work was present; verified that the exact school commit has no such test (GitHub 404); the identical baseline scratch test also fails five of seven, thus excluded from the exact-base count. No unrelated tug files changed or included. Full repository QA not claimed.

From parent containing baseline worktree named harbor-base and candidate named metal-reserve, run `CHROMIUM_EXECUTABLE=/tmp/chromium python metal-reserve/school-simulators/metal-room-browser.py` (or installed Playwright Chromium). Both served locally, route alias maps /simulation-lab/ to preview /casino-floor/. [Evidence](evidence/metalwork-20261227/): screenshots, JSON browser profile results and Node/browser logs. Desktop 1280×800 keyboard; emulated mobile touch 390×844 with reduced motion, DPR1; Chromium 158.0.8127.0 ANGLE SwiftShader software Vulkan, virtual AMD EPYC 9V74 9 logical CPUs. One sample of 60 requestAnimationFrame intervals after 12 warmup, milliseconds p50/p95/p99.

| Profile | Baseline idle | Candidate idle | Candidate active |
|---|---:|---:|---:|
| Desktop | 16.7 / 66.7 / 383.2 | 16.7 / 16.8 / 66.8 | 16.7 / 99.9 / 183.3 |
| Mobile reduced motion | 16.7 / 16.7 / 16.8 | 16.7 / 16.7 / 16.8 | 16.7 / 33.4 / 133.3 |

Candidate active tail falls short of stable 60 FPS on this software renderer. Idle samples not enough to establish a win; no actual GPU/phone, actual listening, measured input-to-photon, screen reader review, load/memory or network test. Desktop recorded q=3.1760996071804657, energy residual 0; mobile q=2.8308296892765625 residual −1.776e−15. Wall clock sequences differ and are not equivalent numerical cases. Both block early credit/fault, reset, move to contact, retract, record and download; context loss blocks export; no WebGL disables controls.

## Dated benchmark scorecard
Closest publicly documented browser-learning comparator: [PhET Energy Forms and Changes](https://phet.colorado.edu/en/simulations/energy-forms-and-changes), HTML5 v1.4.26, documented multiple energy contexts, transfer and conservation. [PhET licensing](https://phet.colorado.edu/en/licensing) CC BY-NC 4.0 content; no code, assets, interface, or redistribution adopted. [OpenStax University Physics Vol 2, Mechanisms of Heat Transfer](https://openstax.org/books/university-physics-volume-2/pages/1-6-mechanisms-of-heat-transfer), conceptual heat flow and thermal principles only; [current preface](https://openstax.org/books/university-physics-volume-2/pages/preface) CC BY-NC-SA 4.0, no text/assets copied. [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) active 2024-03-05, credibility reference only. No comparable independently run leading retail simulator; no paid products or new data.
 
Scores: 0 absent; 1 basic; 2 classroom demonstration evidenced; 3 independently comparable industry-quality measurement; U unverified. Benchmark categories below do not assert measured competing performance.
| Dimension | Before → after | Classification / gap |
|---|---|---|
| Photoreal/material | 1→1 | Below high-end target; procedural stylized materials; comparison U |
| Geometry/scale/environment | 1→2 | Working rail/carriage/blocks; fictional scale; actual dimensional validation U |
| Lighting/reflections/shadows/atmosphere | 1→1 | Basic physically plausible material lighting; GI and reflections U |
| Character/anatomy/rigging/motion | 1→2 | Equipment articulation; no characters applicable; detailed physical motion U |
| Camera/effects/staging | 1→2 | Actual overview/detail, competitor comparison U |
| Controls/depth/feel | 1→2 | Basic heat-transfer conservation feature comparable to documented PhET objective only; PhET breadth greater; latency U |
| UI/onboarding/accessibility | 1→2 | Keyboard/touch, state feedback, reduced motion and no overflow; formal screen-reader access U |
| Frame pacing/load/memory | U→U | Actual software rAF tail above budget; comparable product/device data U |
| Audio | U→U | Local narration listening U |
| Save/recovery/reliability | 1→2 | Local JSON and fail-closed rendering; reload required; durability U |
| Map/network/multiplayer | N/A/U | Not needed inside standalone room; ordinary-world integration unverified |

No verified above-industry result. Next rotation construction site training specialist; maintain all other checkpoint evidence. Next metalwork milestone actual hardware and instructor review, calibrated materials/scale, more accessible equipment interactions, audio, recovery and opt-in game integration.

## Release / coordination
Read-only HTTP 200 root, simulation-lab, existing blacksmith, KC 3D, Truth Ave, I-70, Gulf Fleet, River Run, Train, London, St. Louis; not render/runtime validation. Guessed /arena and /oracle returned 404 but source modules are casino-floor components, not proven broken routes. School commit and 25 workflows inspected; 23 current main workflow blobs match prior audit. Production main only, school deploy exact school release branch, Azure main/azure**, no matching reserve trigger. Previous school deploy succeeded 52068503539; integration QA failed 52068503543. Main builds failed 52108180591 and 52108180585. #298/#305 shared packaging/parser gates unresolved. Coordinate additive builder lines with #306/#310/#315, preserve every unrelated change; no production modification, spend or deployment. All candidate work stays in reserve until gates and explicit release approval.

# Construction layout laboratory — reserve pass, December 27 2026, 07:56 CST

School base 194eb8022aa24a0db9316f13481be3345e9e14d1; main inspected 127a5cdd6cfeaf7d7ebcdef55ea1b9885a11e1a9. Independent construction specialist reviewed requirements, reference physics and comparators. The previous school construction exercise had three generic object placement goals (barrier, crate and signage) and static scaffold; no moving equipment or clearance dynamics. Candidate is a standalone original miniature unloaded rail trolley, with wheels/axles, rails, end stops, marked parking bay, accessible manual drive/reverse/brake controls, predictive obstacle interlock, and local observation export. Existing original Blueback barrier, crate, sign and scaffold reused; no competitor or vendor assets. School menu changes only for this room; legacy generic room and assessments preserved; normal games untouched. Physical classroom interaction, not an actual vehicle, workplace or operational instruction.

## Requirements and independent analytic model
| ID | Requirement | Verification |
|---|---|---|
| C01 | Physical trolley motion with bounded speed, reverse and brake, rolling wheels | Fixed-step tests and actual WebGL |
| C02 | Interlock predicts safe clearance from virtual obstacle and latches; repeated commands cannot defeat it | Model tests and browser barrier run; no credit |
| C03 | Credit only stopped inside marked bay; reject early, wrong or faulted run | Node and keyboard/touch actual browser |
| C04 | Deterministic replay, braking closed form and timestep refinement | 11 new tests; analytic and 60/120 Hz below |
| C05 | Context/no-WebGL failure disables operation/export; local results only | Actual browser tests; no external requests or PII |
| C06 | Shared integration, real GPU/device performance and ordinary-game regression | Outstanding; reserve only |

All dimensions/settings fictional SI classroom model, not real machine parameters: trolley length 0.90 m, wheel radius .14 m, rail top .09 m, wheel center .23 m; 1-D center range -3..2.9 m, acceleration .8 m/s², braking 1.4 m/s², speed cap 1 m/s. Virtual barrier center .9 m, half-length .24 m, gap guard .20 m; inserted only while x<=-1 m. Bay center interval [1.75,2.35] m (painted footprint covers entire cart when inside). Constant acceleration integrated piecewise analytically until velocity reaches target; v²=v₀²+2aΔx. Fixed 60 Hz, refinement at 120 Hz. Reverse first decelerates, then moves on next tick. Predictive stop uses v²/(2b) plus conservative one-tick lookahead, then latches braking; swept fallback clamps center before guard/track bounds, invalidates credit. No mass, traction, deformable contact, actual sensors, slope, multiple vehicles, human factors or actual operating limits.

At 1 m/s braking reference 1/(2×1.4)=0.357142857 m. Model exact within 1e-9 m at 60/120 Hz. With barrier inserted at reset and forward command for 10 s, 60 Hz center -0.0011904761904796887 m, gap 0.2111904761904797 m, velocity 0, latched, no guard contact; 120 Hz center -0.0011904761904830234, gap 0.21119047619048303, difference 3.33e-15 m. Model self-verification only, no physical safety validation. Wheel rotation is signed translation / radius; wheel/rail contact dimensional assumption, not calibrated force/contact model. Deterministic repeated report in same JS engine.

## Evidence
Reproduce local school preview at base and candidate with `node school-simulators/build.mjs` (23 rooms + five bonus, 63 initial preview assets). `node --test school-simulators/immersive.test.mjs school-simulators/construction-room.test.mjs`: 49/49 (38 inherited +11 new); syntax passed. Broad scratch-only tug test is not in exact school base and excluded, as documented in #316. Full repository QA not claimed.

From parent containing dirs harbor-base and construction-reserve, execute `CHROMIUM_EXECUTABLE=/tmp/chromium python construction-reserve/school-simulators/construction-room-browser.py` or use installed Playwright Chromium. Local HTTP route alias only. Evidence: [paired screenshots and logs](evidence/construction-20261227/). Desktop 1280×800 keyboard and mobile reduced-motion touch emulation 390×844, DPR1; Chromium 158.0.8127.0, ANGLE SwiftShader software Vulkan, virtual AMD EPYC 9V74 9 logical CPUs. One 60 sample rAF interval set following 12 warmup; frame intervals include software/browser scheduling variance, not GPU-only timings.

| Profile | Baseline idle p50/p95/p99 ms | Candidate idle | Candidate active |
|---|---:|---:|---:|
| desktop | 16.7 / 16.8 / 1233.2 | 16.7 / 16.7 / 33.4 | 33.3 / 83.4 / 150 |
| mobile-reduced-motion | 16.7 / 33.3 / 133.3 | 16.7 / 16.8 / 66.7 | 16.7 / 16.7 / 16.8 |

Desktop active p95/p99 exceed the 16.7ms target; mobile active sample meets interval target but prior valid run had a 349.9ms p99, therefore stability unverified. Final desktop and mobile completed at 1.965476190476186 m and 2.0488095238095188 m, zero velocity, no guard contact. These are different interactive sequences, not a physics comparison.

No actual GPU or phone, measured input-to-photon, memory, load, network, assistive-tech or actual narration listening tests. Single short samples do not support comparative performance win. Actual software render and both completion workflows, barrier latch, export, no horizontal overflow, context-loss and no-WebGL failure verified. Page error and external request counts zero. No persistent student records.

## Industry benchmark scorecard, Dec 27 2026
Primary commercial reference [Construction Simulator 4 official publisher](https://www.construction-simulator.com/en/cs4.php) lists >80 machines/attachments, >100 jobs, 2-player multiplayer and detailed cockpits; this isolated miniature single-room is below breadth and visual target. Public [PhET Forces and Motion: Basics v2.6.8](https://phet.colorado.edu/en/simulations/forces-and-motion-basics) documents force/friction/motion/speed classroom interactions. Only documented feature comparison, no retail/light demo execution or comparable hardware metrics. [PhET license](https://phet.colorado.edu/en/licensing) CC BY-NC 4.0 sim files; no code, visual assets, screenshots or copying. [OpenStax College Physics 2e §2.5](https://openstax.org/books/college-physics-2e/pages/2-5-motion-equations-for-constant-acceleration-in-one-dimension), conceptual constant acceleration; book [preface](https://openstax.org/books/college-physics-2e/pages/preface) CC BY-NC-SA 4.0, no content or assets imported. [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) active 2024-03-05: credibility evidence discipline; not independent conformance. Original local Three.js MIT, no new runtime dependencies, no spend.

Score 0 absent, 1 basic, 2 classroom demonstration evidenced, 3 independently comparable industry-quality measurement, U unverified.
| Dimension | Before → after | Comparator / gap |
|---|---|---|
| Photoreal/material | 1→1 | Below high-end; stylized procedural materials |
| Geometry/environment/scale | 1→2 | Reused site props, original rail trolley; CS4 breadth below; actual scale validation U |
| Lighting/indirect/reflection/atmosphere | 1→1 | Basic lights and materials, GI/reflections U |
| Character/rig/motion | 1→2 | Rolling wheels, fixed-step movement and stop; no character applicable; articulation scope below CS4 |
| Camera/staging | 1→2 | Overview/detail; detailed cockpit comparison below |
| Gameplay/depth/feel/input | 1→2 | Basic motion/velocity learning feature comparable to PhET documented scope only; no traction/force experiment, CS4 breadth below; latency U |
| UI/onboarding/accessibility | 1→2 | Labeled buttons, fault/stop state, keyboard/touch and reduced-motion tested; screen reader U |
| Frame pacing/load/memory | U→U | Measured software intervals above; stable 60 FPS not demonstrated; cross-title metrics U |
| Audio | U→U | Opt-in narration available; actual playback U |
| Save/recovery/reliability | 1→2 | Local JSON, reset, context-loss fail closed; reload required; durability U |
| Map/network/multiplayer | N/A/U | Standalone fictional model; ordinary KC/Truth Ave integration unverified; CS4 multiplayer breadth below |

No outperforming claim. Portfolio coverage checkpoint advances construction; next unworked eligible equipment/animal-care scene zoo; remaining unworked tracks rotate afterwards. Candidate world connections KC 3D and Truth Ave remain proposals only, no actual docking/ordinary-mode tests. Further model work: additional spatial tasks, calibrated geometry and material fidelity, actual hardware and instructor testing.

## Release and coordination
Read-only 12/12 HTTP 200 root, school lab, existing construction room, KC 3D, Truth Ave, I-70, Fleet, River Run, Train, London, St. Louis and casino-floor after canonical redirects; only HTTP shells, not rendering/gameplay. Main push runs 52108180591/52108180585 failed; previous school deployment 52068503539 succeeded, school QA 52068503543 failed. Main workflow blobs unchanged since prior audited 55a8fd2 (changes only aerospace-core.js and monitor-report.md), school exact same base and 25 workflow files. Main and exact school deployment triggers not matched by reserve branch. No merger into main or school, no deploy/publish. #298/#305 gates pending; coordinate additive school builder entries #306 #310 #315 #316 #297 rather than overwrite. No production secrets, data feeds, cost or unrelated assets.

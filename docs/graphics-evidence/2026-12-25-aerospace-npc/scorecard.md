# KC3D civil NPC aerospace — 2026-12-25 CT
Base b98f0cc19820fbb234e0dce9d63f87b7ade07d4a; live build initially matched. Candidate only, no deployment. User directed aerospace simulation and adaptive NPCs for all games; this is first safe reusable kernel and optional KC integration.

## Evidence and scoring
Score 0 unusable, 1 primitive, 2 functional, 3 polished, 4 competitive on comparable evidence, 5 measured leadership. U = not tested, no numeric aggregate when major categories U. Before: no optional fictional NPC aircraft layer in KC3D. Other player flight/traffic systems remain. After candidate source + local Node 24.24.0 tests: 4/4 (30/60/120 synthetic step partition at 180 s exact state equality, 120-s envelope checks, scripted intent transition and bounded history, wind drift/catchup/invalid input). This tests simulation cadence, NOT rendered FPS/input latency.
| Category | Before → candidate | Comparison |
|---|---|---|
| NPC flight/decision | 0 → 2 (new optional system) | below high-fidelity simulation model tier; no real pilot intelligence |
| Geometry/PBR | U → U (original 11m fuselage/13m wing, standard material, 9 instanced components) | U visual evidence until CI |
| Geometry scale/environment, lighting/GI/reflection/shadow, camera/staging | U → U | no comparative capture yet |
| Character anatomy/animation, input, game feel, gameplay depth, onboarding, navigation, UI accessibility, mobile controls | U → U | optional labeled action; rest unchanged; exact browser gate pending |
| Frame times, latency, load, memory, real hardware/device stability | U → U | no claims about throughput or 60FPS |
| Map fidelity, audio listening, save/recovery, network/multiplayer, reliability | U → U | no changes to external feeds, player positions or network, no actual listening |
| Casino demo/receipts, wallet, RNG, payout, auth | out of scope | untouched; release/SaaS tests required |

## Primary references (accessed Dec 25)
- [X-Plane press kit](https://www.x-plane.com/press-kit/): blade-element model applied to aircraft structure.
- [MSFS 2024 SDK — basic aerodynamics](https://docs.flightsimulator.com/msfs2024/flighting/samples-tutorials/tutorials/tuning-the-flight-model/basic-aerodynamics/): surface geometry & calibrated performance, advanced CFD.
- [JSBSim equations of motion](https://jsbsim-team.github.io/jsbsim-reference-manual/formulation/equations-of-motion/): force/moment-based dynamics.
Blueback's limited kinematic coordinated turning is below documented force/component model complexity; it is useful for ambient scenery, not a substitute for full aircraft simulation. No like-for-like hardware or visual/input measurements; outperforming = none, comparable = none, below = model complexity only, otherwise unverified. No copying models, UI, or assets.

## Reproduce
`node --test test-npc-aerospace.mjs`; `npm run build:casino && npm run test:release && npm run test:saas`; `node deploy/check-kc-air-npcs.mjs` with installed engine Playwright Chromium. Browser harness uses local tile fixture, software renderer, 1280×720 desktop high and 390×844 mobile low/reduced-motion emulation, no external network. Candidate default off and paired camera fixture screenshots. No physical device equivalent, no live map or audio validation. See Actions artifact after completion. Explicit opt-in, only Map/Fly, lazy allocation and disposal; no live flight or private tracking. The 30Hz kernel limits catch-up to .25 seconds, 2Hz decisions, max memory 8 events, 1/3 aircraft, nine shared draw components. All routes and models original procedural. No purchases.

## Priority backlog
P0 complete actual browser and build gates; sync latest main and repeat on exact head before any release. P1 instrument physical device p50/p95/p99 frames, CPU/GPU/memory, startup and input latency, test reduced motion and keyboard/touch on hardware. P1 extend to other georeferenced worlds through verified fixed public-region bounds and terrain clearance. P1 integrate existing JetCore where supported and validate actual flight dynamics. P2 original glTF/PBR assets, independent articulation, perception and goal memory for existing story NPCs, sound & accessibility and behavior stress tests. Keep existing authored gameplay and no automated player-facing deployment until proven.

## Follow-up on December 25, 18:44 CT
Main 26dee4dee31f2ded80b6d2b0aa74785efc4c70f2 matches live manifest; existing new aerospace modules retained. Corrected test import for browser ESM inside CommonJS casino package; no type change. Add landscape mobile fixture, actual tap, identical single-task render pair, and abort media network. Candidate still opt-in, unverified until the new browser and release gates finish. Local assertions are synthetic; comparable commercial title execution remains unavailable.
Primary comparison added [How X-Plane Works](https://www.x-plane.com/desktop/how-x-plane-works/) (element forces versus constrained coordinated-turn approximation). Browser toggle duration includes Playwright and assertion overhead and is not hardware input-to-photon. No paid comparison or protected assets.

Synced again at 284406a35470e24c582831ffd842e4fcfc5ca661 (Sky Run now uses main’s HyperAerospaceCore). Main source differences preserved. Full root suite is appended after targeted tests, so a baseline voice-recording failure cannot suppress browser evidence and still blocks a release.

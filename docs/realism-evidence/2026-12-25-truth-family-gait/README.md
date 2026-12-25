# Truth Ave — family pedestrian contact and anatomy (candidate, release HOLD)

**2026-12-25 CST · `realism/truth-family-gait-20261225-0547`**  
Initial inspection main `be45d76fbb3b6707ad3f032c86a026e1f5fe21ff`; final chosen branch parent `a79fae614dbc337a22e0eaff3c1e51df06270049`. We checked exact original runtime blob `957b5e8eee9f9281253d9ef81347b6aeac04f33e`, city-life rules `a5161c1fc94fe13da975efe084ed0c21b460fd16`, canonical relay entry `b1bff782fdd5c1befafeed98c90b625f324a750d`, existing test, dependency version and build allowlist across both parents; all matched. This is not a whole-repository checkout or a production deployment.

## Defect and change

The canonical `/truth-ave` route redirects to `/casino-floor/truth-ave.html`, whose game module imports and instantiates CityLife and calls its update while running. Family NPCs were two floating shapes with no feet or articulated limbs and their party frame faced backward (including the pets). Replace just the family renderer's human figures with original metric, stylized jointed models: one skinned mesh per person with 11 bones, shared geometry per palette, age-sensitive child scales, articulated shoes and knee/arm segments, inverse kinematics with flat stance soles, distance-driven cycle and modest pelvis bob. The same x/z road segment, speed, schedules, household labels, cast counts, spawn and persistence logic remain. Correct the existing +X party heading; keep pets' old geometry and visual bob (not yet a pet-animation milestone). Dispose per-figure skeleton textures and old pet geometry at eviction/hour change without disposing shared body geometry. No external art, music, real-resident identity, controls, shared Crowd/runner rigs, GIS, transactions, missions or audio changes.

The Things We Keep was the next rotation row but is under an active staged gamification revamp (2a/3 on observed main); defer rather than edit the moving game. Review included 239 branch records and 45 open PR records, including graphics #137/#138, NPC #67, civic/streets and dedicated DON. CityLife hashes matched the civic/streets branch, KC3D NPC branch, London facades branch and Truth core recovery branch. No overlapping change found to this file on those refs. Dedicated `the-don-production` remains at `3c733e5f91278e55f8f64594b7575380b902d237` (previous 29 installed original narration assets; remaining 201 cues not supplied here).

## Reproducible paired evidence

| Check | Original | Candidate |
|---|---:|---:|
| Unsupported human poses (>1 mm above ground, adult/elder/child, 480 frames each) | 1,440/1,440 | 0/1,440 |
| Whole-body clearance (original) / lowest deformed sole (candidate) | 0.2945–0.5250 m hovering | lowest -0.000000000745 m (FP roundoff), swing clearance 0.1050 m |
| Human articulated bones | 0 | 11 |
| Continuous near-ground stance intervals (straight, 1.4 m/s, 120 Hz) | no feet to measure | 1,725 intervals, peak slip 0.000763 m |
| Heading dot product with path direction | -1 | +1 (six signed cardinal/diagonal probes) |
| Human meshes per figure | 2 | 1 |
| Paired browser fixture draw calls (3 people, dog, plane) | 9 | 6 |
| Paired fixture rendered triangles | 458 | 4,172 |

CPU sole evidence is sampled from actual deforming shoe geometry, not just the theoretical target, across 2,880 sole samples. Browser Chromium 158 SwiftShader: desktop 1100×720 keyboard and 412×760 emulated touch; each original and new scene advanced 0.35m, reversed, returned, WebGL retained, zero page errors (4/4 paired sessions). This fixture directly imports exact old/new CityLife and locked Three.js 0.170.0. It is not a full-city playable route or physical-phone test. Screenshots are fixture evidence, not live captures. Triangle count is materially higher despite fewer draws; performance on a dense crowd/physical mobile remains **unverified** and blocks promotion. No FPS/frame-time measurement or AAA claim. Hard 180-degree turns/foot contact across terrain elevations, child body proportions, facial articulation and pet morphology remain open.

## Executed checks

- `node --test test-citylife.mjs`: **9/9**, existing four + five new (root runner automatically discovers the import), including actual deformed sole contact, signed route-facing, schedule/travel/readout integrity, disposal and canonical route/build wire-up.
- `cd axiom0-casino && npm test && node src/demo.js`: **51/51** on exact inspected source fixtures; local sandbox demo 5 settlements, witness accepted intact export and refused altered export. No service/account action.
- `node --check axiom0-casino/floor/city-life.js` and actual browser module compilation succeeded. See attached logs/JSON and four screenshots. Browser default system binary missing; used cached Chromium build and SwiftShader, not simulated hardware claims.
- Not executed: full root suite, whole casino build (the current full checkout/build artifacts not available here), CI, full Truth Ave playable browser route or other relay alias games, real phone, visual stress/dense crowd frame pacing, full navigation/mission/save/audio regression. Candidate only; **release HOLD**.

## Replay

From the candidate checkout root with dependencies installed, run the Node gate above. For the paired fixture, copy the exact parent runtime and rules to `original/axiom0-casino/floor/` (e.g. git show parent:path), and copy `node_modules/three/build/three.module.js` into each floor directory (build-generated file, not tracked). Run `node docs/realism-evidence/2026-12-25-truth-family-gait/baseline.mjs`. Serve checkout root with `python -m http.server 8999 --bind 127.0.0.1`; execute `CHROMIUM=/path/to/chromium python docs/realism-evidence/2026-12-25-truth-family-gait/check-browser.py` on a compatible machine with Playwright. This fixture is outside deployed floor assets; no route or service change.

Next: return to The Things We Keep once the active revamp is settled, otherwise KC3D pedestrian contact with civic-worker coordination. See [coverage ledger](coverage.md).

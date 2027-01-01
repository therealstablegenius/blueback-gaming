# Slaughterhouse 9 — original infected crow tail fan
**December 30, 2026 · reserve only · HOLD.** No deployment or new map data, runtime, coverage or expansion.

## Scope and provenance
Exact base `a7686e856d17b379e0ae0937176b31c29c20caf7`. Only runtime change: seven additive lines in `public/slaughterhouse9/infected.js` (Crow branch). The actual fictional creature in caves 1, 4, 6, 7 and 8 has an existing wing, head, leg and torso rig but no tail. The original five low-poly feathers follow the torso's transforms and existing vertex-colour batching. No new resource, dependency, texture, sound, gameplay, hit volumes, save, release clock, geography, cave layout, route or real-world data. Creature proportions, eerie palette, original rig pose equations and stylized artistic direction are retained. The existing Phong material pipeline is deliberately retained rather than changing the shared engine or claiming PBR adoption.

The [Cornell Lab American Crow identification text](https://www.allaboutbirds.org/guide/American_Crow/id) describes a relatively short, rounded or squared tail. Consulted for general anatomy only, December 30, 2026; no copyrighted photo/model/texture copied or redistributed. The source mesh is original user-project procedural geometry; the new feather placement/layout is original Blueback work. The monster's scale and stylization are fictional, not a zoological or geographic recreation. Five coarse visual feathers are a silhouette approximation, not a biological feather count. No new geographic material or aerospace asset licensed/imported.

## Measured evidence
Model units (not real-world animal dimensions):
- Rearward body mesh bound: -0.495111 → -0.971105; extension 0.475994 model units. Feather roots intersect the pre-existing torso. Actual Three r170, double-sided vertical ray intersection at 1 cm-equivalent model grid: 49/91/100/91/49 positive-overlap samples per feather (380 total); maximum overlap depths 0.038851, 0.043627, 0.044314, 0.043627, 0.038851 model units.
- Crow original 1,544 triangles retained exactly (positions, normals, colours, material/mesh transform tuples); 1,724 total (+180 / 11.66%). Five actual rendered calls → five. Same procedural geometry and no textures added. All quality/device tiers inherit the existing simple mesh; no new tier or compression claim. In the measured Act I encounter, 54 calls and 12,940 → 13,120 triangles desktop; touch profile 55 calls and 12,954 → 13,134 triangles, unchanged calls.
- All original Walker (1,884), Goat (1,752) and Tiger (1,744) triangles and counts unchanged. 72 paired native pose samples per species (288) identical, encompassing alive/attack/despawn inputs. 5,760 paired exact status snapshots (720 updates each, all eight actual cave encounters) identical; 192 actual draw-function callbacks using mock renderer, not pixels or hardware. Some scripted encounters still in progress at test end; not campaign completion.
- Four real software-WebGL browser runs, baseline and candidate on both 1280×800 desktop keyboard and 390×844 emulated mobile touch/reduced motion, Chromium 141.0.7390.0/SwiftShader. Actual native model and Act I fight module rendered; input lane change, action clear, return lane, loss/recovery of WebGL context and exact paired encounter state passed. No page errors, failed HTTP loads, or non-loopback requests. Same seeded cave scene and camera; four portraits and four gameplay captures. Portrait shows the new tail from rear three-quarter camera; actual fight screenshot is front-facing so the tail may be occluded. Images are unmodified captures.
- [Native raw results](native-results.json), [browser raw results](browser-results.json).

| Profile | Existing portrait | Candidate portrait | Existing actual Act I | Candidate actual Act I |
|---|---|---|---|---|
| Desktop | [Before](desktop-baseline-portrait.png) | [After](desktop-candidate-portrait.png) | [Before](desktop-baseline-fight.png) | [After](desktop-candidate-fight.png) |
| Touch | [Before](touch-baseline-portrait.png) | [After](touch-candidate-portrait.png) | [Before](touch-baseline-fight.png) | [After](touch-candidate-fight.png) |

## Repeat
This evidence folder contains standalone source-driven regression harnesses. With repository checkout at this candidate, Node 24, Python 3 + Playwright and installed Chromium, from the repo root run:
```sh
bash docs/realism-evidence/2026-12-30-sh9-crow-tail/prepare-fixtures.sh /tmp/sh9-tail-regression
cd /tmp/sh9-tail-regression
node sh9-test.mjs > native-results.json
SH9_CHROMIUM=/path/to/chromium python browser-test.py
```
The environment variable is optional if Playwright's Chromium is installed. The test fixture directly imports pinned source, not a rebuilt production game; the local dependency r170 binary hash is `6bc781491ae24ffd29ee22c8f019cdb67c2c61b7`, matching the repo's identical vendored module. Parent rig blob `80a2ae8258c39cfc6d5e3be3202c0876e4e59868`; candidate `d82f52f08a284fea1df5c0d9a19eca27fc977e83`; unchanged fight `dd7416aad61efbc36199125c1eaeab87207a4ded` and cave module `d9a843c97a08047b6998aa1ebbb929b144c9d5df`. Browser tests are real local WebGL2 using software rendering, not the full public shell, registered maps, mission completion, physical hardware, narration, input accessibility audit or CI. No audio played.

## Release discipline
Existing 24 main workflow files inspected; no reserve push matches production deploy branch filters. Existing draft #441 touches a different cave-kit.js path; estate #353 is separate and untouched. No source merge; no deployment or personal data sourced. No complete map/runtime validation, whole-repo build, physical GPU performance, or release requested; HOLD. Public `/health`, `/kc-3d`, `/truth-ave` and `/slaughterhouse9` HTTP checks 200, not evidence of complete playable map health. Latest observed Worker #52768492197 and Azure #52768492167 workflow runs completed successfully on the exact main commit at 14:19Z; Monitor #52768887382 success. The previously identified post-pause map-worker change remains in main history; map-worker workflow state `disabled_manually`. No rollback, service state change or map work initiated.

Next: rotate to another fictional non-georeferenced character or set after checking the previous ledger and open PRs; dedicated Don recordings remain urgent if approved materials appear.

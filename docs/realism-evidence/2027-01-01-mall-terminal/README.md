# Howard Mall — original counter terminal

January 1, 2027, reserve-only child of PR #638 (parent b8b5d07884e491be29494cfcad28cdbed849803e). Current main 556a3ad0c71c26f2796eda3a93c0699de8101b13 has the original mall script blob b706756470587c0ddee18a34686273a5ff46adfd, identical to #638's original baseline (not the shelf fix). Candidate retains #638's full shelf and stock contact changes. No unrelated main work imported.

## Realism issue and reference

Each of 100 counters on the reusable floor has one existing monochrome rectangular register with no structural base, stand or display. The candidate replaces only its appearance with an original generic nonfunctional retail terminal: seated base, support stem, narrow screen housing, and matte clerk-facing panel. Existing store, countertop, story, collision, rules, interaction, receipts, character, audio and accessibility source unchanged. The old block was already touching the counter; this is a visual-structure upgrade, not a repair of a floating object.

General scale reference: [Elo Android I-Series POS specification, page 2](https://www.elotouch.com/media/product-documents/ELO_Android_I-Series_for_POS_DS_16062AES00053_1.pdf#page=2), publicly accessible manufacturer's document, copyright retained (all rights reserved); 10-inch active screen about 217 × 136 mm. Read dimensions and the generic concept of a stand only, not a licensed asset import. Original display is 218 × 120 mm nominal, different aspect and design. No brand mark, vendor model, photo, diagram, texture, text or code copied, downloaded or redistributed. Blueback original geometry, no external asset dependency or endorsement. Original scene game units treated as nominal metres, not surveyed real-world accuracy. No payment or actual financial system: the game retains its existing fictional receipt interactions.

| Metric per terminal | Parent | Candidate desktop and low |
|---|---:|---:|
| Existing rectangular block | 1 | 0 |
| Grounded base, stand, housing and face | 0 | 4 |
| Base footprint | — | .31 × .36 m |
| Outer housing width/depth/height | — | .27 × .12 × .15 m |
| Total upper edge | 1.42 m | 1.42 m |
| Face width × height | — | .218 × .12 m |
| Face orientation | none | mirrored toward clerk for both store sides |
| Triangles | 12 | 48 |
| Added texture bytes | 0 | 0 |

100 terminals rendered per existing floor, reused on all four levels. Measured exact instance bounds: all 100 joined base/stand/head/face, each interface overlaps nominal 2 mm (measured -2.000021 to -1.999594 mm negative gap). Components collectively remain strictly within the old envelope and counter support. Body uses existing roughness .65 matte nonmetal material, face existing roughness .75 pale matte nonmetal. The face is non-emissive; no interactive display, copied UI, physically accurate glass/reflection, normals or photographic realism claim. Existing two renderer quality tiers maintained, both support geometry retained beyond near-detail distance. Same shared unit box geometry, existing two material bins; no additional mesh batch per cell. Dense-scene count: high static 102,000 → 105,600 triangles (+3.53%); low 87,600 → 91,200 (+4.11%); both 144 batch meshes unchanged. This is static full-floor geometry, not rendered per-frame or hardware FPS.

## Executed local evidence

Exact 12 fetched text blob SHAs verified (10 game/dependency files and inherited two test scripts), with the original cached Three.js package r170 and isolated Node v24.24.0. The terminal native harness evaluates the actual existing instanced geometry section, uses the actual Three BoxGeometry and actual instance transforms, both tiers. Exact parent negative control exits 1 (100 old blocks vs expected 0); candidate native exits 0, 100/100 assembled and contact/mirror tests per tier and all 3,600 stock recolor checks per tier; exact non-terminal instance transforms/materials/tier flags compare equal. Existing 400 reach checks, nine fictional receipts/369 cents, 6,000 one-employee simulation steps (19 distinct stations) passed. JS and Python syntax checks succeeded. [Native output](native.json), [negative](negative.log).

Actual local Chromium/Playwright launch attempted and failed because installed headless browser executable was absent; no local browser, device FPS, audio, full-game or release-readiness claim. Paired read-only hosted workflow stages exact parent/candidate at loopback, identical clerk/customer views, genuine keyboard/touch movement, fictional receipt and elevator stage. The screenshots and browser results are pending at checkpoint time; no fake screenshot or claimed visual review. CI locally mutes audio and suppresses campaign media using existing store fixture; no new narration. Release HOLD.

## Scope, coordination and live observation

No geography, map assets, boundaries, map coverage, expansion datasets, character or shared engine edits; no new spaceflight asset/import; no production, casino/payment, ledger, billing, account or service modification. Source-only fictional interior prop. Parent and all 26 workflow triggers inspected; production deploy pushes match main or specific nonmatching branches. New PR workflow has read-only contents permission, exact head selector, loopback test and artifact upload; no release command. Main map worker is disabled_manually. No active Actions runs when inspected. Latest main Azure deploy [53211004699](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53211004699) failed. [Read-only monitor 53210793617](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53210793617) reported 22/34 checks (including HTTP 403 for Truth Ave), 2/200 sampled live files missing, 0/5 browser smoke and 90-second 3D walk timeout. Runner results are not proof of a public map crash or recovery. No restoration or deployment attempted.

[Coverage ledger](coverage.md) preserves all 60 registered doors, separate routes, dedicated Don and active independent reserve branches. Next non-map title: Keeper of the Rage after competing work review.

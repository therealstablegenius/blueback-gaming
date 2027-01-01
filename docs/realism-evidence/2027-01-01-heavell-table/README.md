# HEAVELL: The Veil — original protagonist's table (reserve only)

January 1, 2027. Exact child of [pendant reserve #697](https://github.com/therealstablegenius/blueback-gaming/pull/697), parent `6797c9fddf51205af875e2d92a24a45fb13f242e`; baseline renderer blob `bb1c1df87d79f72141491c16ed6ff343a4e42ee1`, candidate `ba6e07803eb3d2fb720499d48b2a7c9ddb439480`. No main, live site, geography, shared engine or release change.

## Defect and authorized scope

The first chapter's box clue sat on a monolithic brown collision cube, not a convincing table. At the same original 2.0 × 1.1 × 0.8 m envelope, the candidate adds an original 65 mm solid top, four 100 × 100 mm legs, two long and two short aprons. Rough dielectric walnut-colored materials use the existing MeshStandardMaterial adapter; no additional texture/map downloads or dependencies. The original table collision proxy remains as gameplay geometry, with only its visual rendering hidden if the exact home bounds and a single matching batch are confirmed. Any future shape mismatch leaves the original geometry visible. Original box, lid, figure, location, scene layout, mission state, ledger, inputs, audio, settings and save code unchanged. This is a fictional interior; no real-world footprint or coordinates asserted.

Conceptual reference, consulted January 1: [Canadian Woodworking, rails, aprons and stretchers](https://canadianwoodworking.com/techniques_and_tips/the-difference-rails-aprons-and-stretchers/). This confirms the usual structural relationship of horizontal rails beneath a tabletop; dimensions and all geometry here are original, based on the game's authored bounds, not a reproduction of any product or reference. No third-party image, model, texture, code or copied text incorporated.

| Actual geometry or render witness | Parent | Candidate |
|---|---:|---:|
| Visible table triangle count (normal and low) | 12 | 108 |
| Visible table mesh submissions | 1 | 9 |
| Floor-touching legs | 0 | 4 |
| Leg-to-tabletop connections | none | 4/4 |
| Apron-to-top and two-leg connections | none | 4/4 |
| Box bottom relative to tabletop | contact | contact within 0.000001 m |
| Fixed-view desktop calls / triangles | 43 / 5,064 | 51 / 5,160 |
| Fixed-view emulated-touch calls / triangles | 39 / 3,078 | 47 / 3,174 |
| Collision bounds | 2.0 × 1.1 × 0.8 m | exactly unchanged |

Both existing quality paths share this small 108-triangle geometry. Desktop shadows remain on; low touch path shadows remain off. Added 96 rendered triangles and 8 visible submissions, no new texture bytes, no additional lights or per-frame animation. No measured frame-time or hardware-FPS claim. Original rug extends 12 mm above physical floor so the legs meet/penetrate the rug slightly rather than float. Existing chairs remain blocky and unsupported; separate reserve chair work was not merged. The unchanged conservative full collider prevents movement under the table despite the now-visible open space. Collision was deliberately not remodeled.

## Actual tests and evidence

- Local Node: 10/10 exact parent and 10/10 candidate, with `RECORDING=1` for existing recording pathname assertion. Independently compared generated 183 expected filenames to the exact 183 present in pinned remote directory; no omissions/extras. Audio bytes not downloaded or played, tests muted using ordinary UI.
- Actual Chromium 158.0.8127.0, Three r170, software WebGL2, loopback source-only fixture. Paired baseline/candidate normal desktop 840×560 and low emulated touch 390×844. KeyW/real CDP touch movement, release settlement, Escape/touch Pause and Resume. Existing stage, initial goal, serialized ledger, collision arrays, clue bounds and fixed camera match. All 4 pass, no page errors, failed requests, blocked URLs or warnings. Candidate moved .923 m desktop and .884 m touch; not identical timing runs. Actual gameplay screenshots show initial clue HUD and controls; diagnostic captures show table at identical camera and target per viewport. All 8 captures inspected. Candidate assertions confirm four feet, four leg/top, four apron contacts, exact top extent and clue alignment. Parent distinct zero-leg result is the negative comparison.
- Exact source hashes checked against connector source/asset blobs; Three and six existing home material textures are exact pinned Git blobs. Generated `postfx.js` from an existing local build cache (identical in both arms, version not independently rebuilt); `gltf.js` also staged from cache but not exercised in home. Fixture is not a full build or physical device. No full campaign browser, context recovery, hardware benchmark, full CI/build, or live production map boot. No additional narration clips created, imported, edited or claimed.

Reproduce from a fully built checkout with same parent and candidate plus existing generated Three/postfx:
```sh
git show 6797c9fddf51205af875e2d92a24a45fb13f242e:axiom0-casino/floor/heavell-kit.js > /tmp/heavell-parent.js
RECORDING=1 node --test test-heavell.mjs
CHROMIUM=/path/to/chromium python docs/realism-evidence/2027-01-01-heavell-table/browser-pair.py . /tmp/heavell-parent.js axiom0-casino/floor/heavell-kit.js /tmp/heavell-evidence
```

## Release hold

Inspected current main, game catalog, open drafts, dedicated DON branch; reviewed parent workflow triggers and the two modified main workflow policies. Reserve branch has no matching production push trigger. The graphics-live PR verification gate does not deploy. Map worker disabled manually. Current main read-only health and four routes returned HTTP 200, not evidence of playable production boot. Most recent observed Azure main build failed. No main merge, deployment, dispatch, rollback, geographic expansion or production write. HOLD until Howard approves that specific release and established gates pass.

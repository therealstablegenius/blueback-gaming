# ALES CIRCLE: Toby's garage storage contact — reserve only

January 1, 2027. Parent: [#635](https://github.com/therealstablegenius/blueback-gaming/pull/635) / `e79ec823856d19ac710bcaaa1662e6e32f3795f0`. Main inspected at `c30a470454d7ce2f0fb72bb35321fe2757ae5e0c`; garage function byte-identical to parent. Dedicated THE DON and competing Ales landing branch untouched. Engine package specifies Three 0.170.0, used from existing local installation (Three revision 170; module SHA256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb). The parent bicycle milestone is included, not duplicated. Only the title's fictional garage export changed.

## Defect and repair

Original garage model has fourteen primitive boxes at repeated height rows with no visible shelf or physical support; all fourteen lack exact floor support (some penetrate floor), maximum absolute floor-contact gap ~1.63 title metres, and a box extends 0.55 m into the existing walk corridor. Actual baseline matched-camera image confirms the floating rows. The repair retains all fourteen original material/dimension/longitudinal-position identities, turns the long sides to fit existing wall bays, and adds three timber decks and twelve metallic posts as two instanced meshes. Every cargo footprint seats on a deck, upright bottoms meet the original floor, and uprights engage all decks. All objects stay behind the existing x boundary without any gameplay collision or scene-size changes. No geographic, engine, light, audio, dialogue, save, mission or vehicle changes.

| Native measurement (both desktop and low) | Parent | Candidate |
|---|---:|---:|
| Original storage items | 14 | 14 |
| Items supported, tolerance 0.000002 m | 0 | 14 |
| Maximum unsupported distance from support | 1.630 m | 0 |
| Cargo overlap pairs | 0 | 0 |
| Minimum cargo clearance to walk envelope | -0.550 m | +0.235 m |
| Added rack depth, bay pitch, upright height | none | 0.68 m / 1.3 m / 2 m |
| Prop scene nominal mesh draws (all mesh objects) | 27 | 29 |
| Prop scene triangles (all instances) | 304 | 484 |
| Added texture bytes | 0 | 0 |

Dimensions are independently chosen for the fictional scene. A public [modular shelf manufacturer reference](https://www.constructor-gmh.com/products/shelving/longspan-shelving/) supplies a scale sanity comparison, not a copied design or imported asset. Steel and wood use existing MeshStandardMaterial pipeline, no maps/normal maps or new textures. Actual game light and building geometry remain unchanged. No physical load-bearing claim.

## Executed local regressions

Using exact Git blob copies of the source closure from parent, verified by Git hashes; the candidate differs in `ales-models.js` only. Both paired rule suites 7/7; prior bicycle regression 4/4 each phase across desktop/low. New contact checks: parent 1/3 (two intended negative controls fail) each tier, candidate 3/3 each tier. Geometry uses actual Three r170, with a no-op canvas only for unchanged sigil in the native fixture. Logs included.

## Browser and screenshots

Actual local Chromium 158.0.8127.0 + Three r170 software WebGL2, 4/4 cases (exact parent/candidate × desktop 1000×680, touch 390×844), scoped to localhost. Used actual resume control for saved chapter 4, W/A keyboard or CDP touchscreen press/release, E/USE interaction with Toby, original introductory dialogue and next line, save remained 4. Existing dev test multiplier g.fast=2 accelerates game ticks; no teleport, no state injection other than initial checkpoint. Audio muted at browser level; no audible-playback claim for this game. No page errors, failed local requests or external requests. First harness attempt incorrectly expected Toby's speaker name on the introductory narration card; corrected to validate the original intro and advance to Toby, then reran all four cases successfully.

| Candidate case | Forward travel (title m) | Left travel (title m) | Interaction and checkpoint |
|---|---:|---:|---|
| Desktop | 4.619 | 2.940 | Toby dialogue, saved chapter 4 |
| Emulated touch | 4.060 | 4.060 | Toby dialogue, saved chapter 4 |

Paired inspection cameras were held identical per viewport, using the original garage export (not a game camera pose), original garage point light plus same QA illumination. Both show the unsupported boxes now resting on real decks and the garage retains the same wall/floor volume. Both modes rendered 18→20 calls, 206→386 triangles. Actual gameplay screenshots are interaction evidence, not identical-camera comparisons (input travel varies, mobile view does not show the rack). All eight screenshots inspected. The repair remains intentionally low-poly; no high-resolution textures, fastener/bracing detail, full-campaign, hardware FPS, dense-scene performance, physical device, real microphone/audio, full production build or release gate claimed.

## Release / coordination

Main Azure workflow latest known run [53186681458](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53186681458) failed; no in-progress GitHub Actions runs were returned when checked. Map-worker is disabled_manually. Prior read-only monitor [53184022606](https://github.com/therealstablegenius/blueback-gaming/actions/runs/53184022606) reported access/file-check failures; not proof of a live crash. No production map change, rollback, deployment, release or expansion. Reviewed all 26 exact-parent workflow definitions and current main deploy/worker definitions; reserve branch is not targeted by any push deployment. Existing generic graphics PR workflow is read-only; draft parent is the #635 reserve branch, never main. No deployment workflow or external services invoked by this milestone.

Next: inspect another non-map title, e.g. Howard Mall indoor props, after branch conflict review. THE DON's 29 original recordings have identical narration-tree SHA across dedicated branch and #783; no additional approvals/assets found in that directory. Continue narration reconciliation only with approved originals. No third-party imports or spending.

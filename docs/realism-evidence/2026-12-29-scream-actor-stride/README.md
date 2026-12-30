# They Can't Hear You Scream — original articulated stride (reserve only)

Pinned main `a5f7d533f463c7d5369b0a731778f9340c81fb5c`, exact `world.js` blob `5a252d1835245de1e043e5eaee934cf7782cbdf8`. Dedicated THE DON `1c87fde006311308057cfebc6186f38cb372e8e6` unchanged.
Independent of the [city lamp reserve #422](https://github.com/therealstablegenius/blueback-gaming/pull/422) and Hooligan/Mind work. The current published source is an original fictional KCMO-inspired district and nine-chapter campaign, not a measured city reconstruction.

## What changed

The same procedural actor factory is used by the playable city (1 player + 12 walkers) and original campaign (Tanya, shadow, rescue). The former rig swung each leg as one rigid piece, with no articulated knees or ankles; during the default posed walk/crouch/strike, the boots tilted, sank or floated relative to the simulation's nominal body plane. Preserve the existing capsule and box meshes, palette, material properties and all existing limb dimensions; reparent the existing shin and boot under 0.38 and 0.37 scene-unit links. A bounded sagittal two-link solve targets a 0.32-unit forward/back stride amplitude, a smooth alternating 0–0.14-unit swing arc at full existing animation intensity, and a level sole. The local visual pelvis compensates for reach; the gameplay root, orientation, vertical jump/climb displacement and existing crouch scale remain caller-owned. Idle boots are also grounded at construction. Existing arm swing, strike upper-body gesture and torso yaw are preserved. No new geometry buffers, textures, materials, audio, dependencies, or physical interaction surfaces. No change to `makeWorld`, disposal, city, chapter input, collisions, movement speeds, puzzle/story/audio/save code, shared engine or account logic.

This is an original rig fitted to the authored nominal metric dimensions (hip 0.83; joints 0.38/0.37; shoe thickness 0.13). Three.js r170 is already bundled with its MIT license. No new third-party model, artwork, map or music. The existing AXIOM test rig and named-bone FootPlanter are not direct replacements for these primitive actor trees; no claim of adopting that pipeline or cross-game compatibility.

| Exact actual-mesh sampling, nominal root plane | Baseline | Candidate |
|---|---:|---:|
| Paired cases | 12,096 | 12,096 |
| Contact within 1e-6 scene units | 0 | 12,096 |
| Penetration | 3,744 | 0 |
| Air gap | 8,352 | 0 |
| Worst penetration | 0.006853 | < 1e-6 |
| Worst gap | 0.066206 | < 1e-6 |
| Worst boot sole tilt (height difference across sole) | 0.169452 | < 1e-6 |
| Max candidate swing clearance | no controlled target | 0.140000 |
| Knee / ankle joints per actor | 0 / 0 | 2 / 2 |

Numbers assume authored units are nominal metres, not surveyed city heights. Maximum tested knee bend 1.2782 rad (~73.2 degrees), largest local pelvis shift from the original root -0.09469 units. The resulting lowest-sole/target error is 2.385e-9 units. Contact is relative to the simulation root plane only: sidewalk/road overlays, raised fixtures, obstacle top contact, ground-normal slope and physical friction are not sampled by this change. The phase remains the game's fixed time-based cadence; world-space planted-foot slip at fast walking/running speeds, ankle roll and toe articulation remain unresolved, as do closer-view anatomy, expressions, hair and materials. This is not a biomechanics-validated animation or ground-terrain solver.

## Rendering and quality budget

| Existing actor type | Meshes before → after | Triangles before → after |
|---|---:|---:|
| Tanya / city walker | 17 → 17 | 4,906 → 4,906 |
| Shadow | 17 → 17 | 4,778 → 4,778 |
| Rescue | 17 → 17 | 4,906 → 4,906 |

City actor-only geometry: 63,778 triangles at the existing 13-actor population; original three campaign actor resources total 14,590 triangles when all present. No new renderable mesh or texture and no LOD change; +5 nonrendering transform groups per actor, same on existing quality tiers. The analytic per-frame solve adds bounded trig/rotation work without allocating geometry or vectors; no real frame-time or dense-scene/GPU-memory test was performed locally. The fixture will check actual draw calls and triangles at paired identical cameras.

## Tests and evidence

Actual in-memory V8 execution imported the exact fetched bundled Three.js r170 by adapting its module export wrapper; the exact fetched base and proposed source were evaluated after adapting import/export wrappers. Tested 3 original actor variants × 3 poses × 7 speeds × 4 root yaws × 48 phases (including elevated roots). Actual boot vertex coordinates transformed through Three's matrices; geometry/material signatures, root parity, arm/crouch/strike parity, link lengths, correct side/forward targets and swing height measured. 94,617 assertions passed; five independently mutated candidates all rejected (no pelvis, no swing, no knee, no ankle compensation, wrong stride sign). Eight existing adventure test callbacks also executed through V8 with strict equality/truth assertions and original fetched game modules. Native Node suite, full built release gate, desktop/mobile playable browser QA and screenshots **not executed locally** — workspace connection failed. [Machine-readable exact evidence](results.json).

The scoped read-only GitHub PR workflow is staged to run native Node against the exact parent, the full existing isolated game test suite, and actual loopback Chromium desktop/emulated touch. The browser harness uses the original factory, exact paired camera/projection/light, three actor pose captures per profile, contact metrics and render counts; then loads actual city and campaign pages with real inputs (enter/drive/brake/exit, walk, pause/resume, jump, preserve initial chapter/progress). Only local served bytes, no production requests. Capture artifact `scream-actor-stride-paired` is pending until it actually runs; check images visually before release. No physical device, audio, frame timing, all-nine-chapter interactive playthrough or full CI claims.

## Freeze

Reviewed all 25 main workflow definitions at the pinned source; production deploy is main-only, Azure is main/azure-prefix, other push-only workflows target dedicated release branches or voices. No production triggers match `realism/scream-actor-stride-20261229-0647`. Existing Scream PR gate is contents-read and runs isolated build/tests, not deploy. New workflow is exact-head PR-only, branch guarded, contents read, no persisted checkout credentials, no source or production writes. Independent #422 lamps branch untouched. No spending, merge or deployment; HOLD pending evidence and Howard's release instruction.

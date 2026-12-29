# CDL air circuit workshop: seat both original schematic supply hoses
**RESERVE ONLY / DO NOT MERGE OR DEPLOY.** 2026-12-29, exact stacked parent [#469](https://github.com/therealstablegenius/blueback-gaming/pull/469) `a35169a66cf20dd5037620753857716ad8e19df4`, prior #363. School release head `194eb8022aa24a0db9316f13481be3345e9e14d1`; ancestor comparison shows only prior school bench files/evidence, no workflow or shared map changes. Leave #469 and #363 in reserve. This is a bounded original 3D geometry revision to the optional fictional bench: no real operating procedures, pressure, routing recommendation, qualified equipment, manufacturer dimensions, force/flow, brake performance or real vehicle simulation. The original normalized state, controls, materials, scenery, linkage, audio, ordinary games, missions, saves, maps and school/live production remain untouched.

## Reproduced defect and exact correction
Independent CDL specialist reproduced both supply tubes ending in open air. Old endpoint x = circuit x − .8; fixed housing blind face x = circuit x − .725; tube radius .044. Even a sphere enclosing the terminal ring cannot bridge .031 authored units. Using the actual inherited Three r170 geometry and complete mesh world transforms, sampled nearest tube vertex was .04342767 authored units outside the analytic housing cylinder, 0 of 539 tube vertices in the housing. This is a discrete CPU vertex witness, not a continuous collision bound or rendered screenshot. Retain the first four original control points; add a near-axial terminal straight section; seat the terminal ring .020 units into the original housing; coaxial original collar, using existing bright material, bridges the seam. Both collars visibly tie fictional hoses to housings. CAD-like values are authored schematic units, not validated SI dimensions. New helper returns actual Three geometries used by the scene; in `?qa=1` the actual transformed controller meshes supply test witnesses. No extra per-frame computation in ordinary mode. Only two small static meshes added.

| Requirement/witness per circuit | Exact parent | Candidate |
|---|---:|---:|
| Tube vertices | 539 | 539 |
| Terminal ring vertices contained in housing | 0/11 | 11/11 |
| Sampled minimum distance to analytic cylinder | .04342767 | 0 |
| Tube vertices in collar | N/A | 17 |
| Collar vertices in housing | N/A | 98 |
| Existing normalized model code | Original | byte-identical original prefix |
| Identical 36,000-tick replay state | baseline | exact JSON equality |

Both mirrored circuits returned identical counts. Displaced collar and old-path negative controls detect the separation. Original reservoir port start ring containment, first four waypoints, existing actuator rod closure, isolated leak/recharge, fixed-step replay, and bounds/conservation verified. Original brake disc may intersect tabletop and separate schematic spring support remains unresolved (independent specialist); tackle separately and preserve normalized physics. No claim supplied that this is a physically realistic pneumatic design or full mechanism.

## Reproduction / evidence
Local Node 24.24.0 Linux x86_64 AMD EPYC 9V74 virtual CPU; partial exact source fixture with inherited school preview Three revision 170 module SHA256 `ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb` (existing MIT module). Native **22/22** targeted tests (16 inherited + 6 actual Three CPU geometry cases); source ESM syntax checks from stdin and 36,000 fixed tick exact state equality. No new library or assets, no runtime external request. Full checkout reproduction:
```sh
node school-simulators/build.mjs
node --input-type=module --check < school-simulators/cdl-airbench/cdl-airbench.js
node --test school-simulators/cdl-airbench.test.mjs school-simulators/cdl-airbench-feed.test.mjs school-simulators/immersive.test.mjs
node school-simulators/cdl-airbench-browser.mjs
```
CI only on exact stacked draft branch: read-only permissions, assets built locally, native tests and paired Chromium actual browser evidence at desktop 1280x900 DPR1 and touch emulation 390x844 DPR2 (renderer DPR capped 1.5), keyboard, touch, reduced motion, real focus/picks, physical state, export/readout, context loss and restoration (candidate), no-WebGL fallback and screenshots. Browser executable missing locally (Chromium wrapper points to absent /usr/lib/chromium/chromium); full build, actual current WebGL, browser screenshots, actual controls, frame pacing, device, keyboard AT and audio not yet verified. The old #363 rendered evidence is not candidate evidence. The new CI is read-only and never deploys. Keep draft regardless of results pending all release gates and explicit authorization.

## Benchmark and traceability
Reference: [American Truck Simulator (SCS Software)](https://www.scssoft.com/projects/american-truck-simulator), released Feb 2 2016, documents detailed licensed models, modeled truck behavior, broad control options and driving/management scope. Adjacent genre reference, not a matched airbench; no comparator assets, visuals, designs or procedures copied. No comparable settings/hardware, matched play or performance measurements, no above-leader claim. [Three TubeGeometry docs](https://threejs.org/docs/pages/TubeGeometry.html) and existing MIT revision 170 module reference: authored original path and materials; no additional dependency. [NASA-STD-7009B Change 1 (active, 2024-03-05)](https://standards.nasa.gov/node/263) and [NASA-HDBK-7009B (active, 2026-02-03)](https://standards.nasa.gov/standard/nasa/nasa-hdbk-7009) used only as credibility/traceability guide, not formal compliance. No standards-based physics, fluid/tire/collision, glTF/OpenUSD interchange, OSI sensor or actual vehicle validation. Local normalized tick clock, no distributed state, no agents. See fully reconciled dated 27×8 matrix for scope and next action.
Rubric 0 absent, 1 incomplete schematic, 2 source-functional, 3 reproducible scoped geometry/action, 4 comparable real measurement, 5 independently above comparable leader; U unverified.
| Dimension | Parent → candidate | industry evidence |
|---|---|---|
| Geometry/scale/detail | 2→3 (scope: seated hoses only) | below documented broader vehicle realism; matched visual U |
| Materials, illumination, reflections, shadows, atmosphere | 1→1 schematic | actual comparison U |
| Animation/articulation | 3→3 inherited linkage | actual render U |
| Controls, camera, feedback and depth | 2→2 | below broad documented trucking scope; input latency U |
| UI, onboarding, navigation, accessibility/mobile | 2→2 | actual current rendered/touch/AT U |
| Frame pace, load, memory, device scaling | U→U | U; two additional static meshes, not measured |
| Audio, recovery, save/export, network/reliability | U→U | actual candidate U; no network required |
| Map fidelity, demo and receipts | N/A | no georeferenced or casino code altered |

## Map stability and other gates
Current main `979fb7b31d5e7e07381a2328abe96332a1ca4e1a`; Worker 52604640837 and Azure 52604640747 failures. Confirmed missing KC imported module from explicit packaging list; [#602](https://github.com/therealstablegenius/blueback-gaming/pull/602) is the repair owner's separate candidate, 2/2 inventory and full casino assets, desktop boot/movement/navigation/context recovery passed, 390x844 RUN overlay intercepts Map already tracked #594. Municipal suite 636 pass / 7 fail / 3 skip. [Incident #347 14:42 CST](https://github.com/therealstablegenius/blueback-gaming/issues/347#issuecomment-8199316277) documents last known served manifest 99c7c2ab, latest 14:19 monitor 22/36 and 0/5 browser, 12 HTTP403; independent later KC shell/health returned 200, actual sustained gameplay unverified. No overlapping map work, writes or rollback. School QA 52068503543 failed; prior school deployment 52068503539 succeeded. Reviewed latest main delta from 99c7c2ab and exact school-to-parent diff (no workflow changes); full 26 workflow bodies audited in previous #469, reserve exact parent has no push runs. New gate never triggers release. Previous #598 rotorcraft geometry CI 52602623853 failed only at initial raw Node --check on ESM under CommonJS package scope after school asset build; browser was skipped. Repair that gate in separate reserve before claiming candidate browser proof. No new spend.

Rotation: use #591 full matrix rather than stale abbreviated #598 rotation snapshot, incorporate #598 independent rotor geometry and fresh #596 preflight / #604 ATC QA without representing branches as merged. This CDL pass follows prior checkpoint; reconciled history reveals barber earlier than CDL, next eligible barber. Restricted 4 adult tracks remain separately held, no public deployment. No unrelated game integration or release approval.

14:54 CST read-only refresh: exact main/school/stack parent still unchanged. Direct research retrieval of homepage and build manifest inaccessible in environment; no independent HTTP response or newer deployment identity inferred. Use incident-owner evidence above.

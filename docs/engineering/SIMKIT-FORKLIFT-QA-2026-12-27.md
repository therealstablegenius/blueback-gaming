# Forklift focused independent QA — Dec 27, 2026 (CST)

## Baseline and correction

Official action-only school branch: [194eb8022aa24a0db9316f13481be3345e9e14d1](https://github.com/therealstablegenius/blueback-gaming/tree/194eb8022aa24a0db9316f13481be3345e9e14d1), unchanged from the prior pass. Official content blobs matched locally:

| File | Git blob SHA |
| --- | --- |
| practice3d-core.js | d6ab5decea0457c1ef15b70a3248e4a7b8c64d10 |
| practice3d-specs.js | 5fd0c58d264afa2e170de4d42a8d2eb00e0b7099 |
| practice3d-models.js | 2ada4b5fd540d12ae01ef2dfb5de2cf9986a468d |
| Worker | 4613d3ed4de92f9364d0a9bb19e58c4dbc0d024a |

Testing uses the existing partial local snapshot, including prior shared reserve WebGL-loss correction. It is not a fresh full repository build or a live deployed verification. Only the core cargo-orientation defect below is new in this pass. Source files were not changed in the concurrent decorative-metalwork specialist scope.

**Confirmed defect:** the generic attached virtual cargo model inherited vehicle yaw only after translation. Attachment while already turned and turning in place kept a stale pallet heading, so rendered vehicle and pallet state diverged even while locked together. At attach the desktop browser export recorded vehicle 0.16 rad versus cargo 0; at the next stationary turn 0.32 rad versus 0. The actual loaded classroom model then updated at translation, demonstrating the inconsistency. No physical forklift fidelity is implied.

**Small fix:** inherit heading on load/attach and update the attached object's heading on any vehicle turn. Release retains former heading and is independent of subsequent movement. Existing geometry, positions, goal counts/collision calculations and input speeds unchanged.

## Verification matrix

```sh
node --test school-simulators/forklift-cargo.test.mjs school-simulators/immersive.test.mjs school-simulators/worker.test.mjs
CHROMIUM_PATH=/path/to/chromium node school-simulators/qa-forklift-cargo.mjs
# Before-fix source core only: QA_BASELINE=1 plus the same browser command
```

| Acceptance | Evidence | Scope |
| --- | --- | --- |
| Attachment and in-place yaw match | Browser before 0.16/0 then 0.32/0; after 0.16/0.16 and 0.32/0.32 in both viewport profiles | Radians, equal values in shared classroom model; not real vehicle angle error |
| All forklift actions are reachable | Five out of five completed in desktop keyboard and emulated touch; wrong checkpoint and wrong selected object refused; completed controls disabled | Actual HTML controls, not direct state mutation |
| Cargo release remains stable | Released pallet stays unchanged through next drive task; no collisions on tested route | Stylized local sandbox |
| Loss/restoration while attached preserves state and blocks new movement | Real WebGL2 loss extension, disabled controls, identical exported state, restored draw activity, both viewports | Requires prior reserve context-loss correction |
| Regression check for another attached load | Deterministic full simulated dump worksite cycle and stationary turns pass twice; released cargo stays stable; forklift contact stops and awards no credit | Node model tests only for dump; no physical dynamics |
| Privacy/offline | Successful browser runs after network offline, no external requests/page errors/HTTP failures; export records screened for direct identifiers; no real data or feeds | Offline after load, no fresh offline reload |
| Targeted suite | 48/48 passed | Full build not run |

Environment: Chromium 158.0.8127.0, Playwright 1.66.1, Three.js 0.170.0, Node 24.24.0, software WebGL2 SwiftShader; 1140×800 desktop and 390×844 touch-emulated mobile. Detailed control-driven JSON before/after exports and logs are in `evidence/2026-12-27-forklift/`. No physical handset, sound playback or frame timing claim.

## Standards applicability (focused VV&A matrix)

The named shared engineering matrix was not accessible at the checked official `docs/engineering/README.md` or `STANDARDS-MATRIX.md` paths and repository search found no NASA-STD-7009 reference. Do not treat this focused record as proof that a complete central matrix exists or is absent everywhere.

| Protocol | Official source/revision | Applicability/status | Evidence and next steps |
| --- | --- | --- | --- |
| NASA-STD-7009 | [Official NASA listing, B, 5 March 2024, active](https://standards.nasa.gov/node/263) | Researched; focused verification only. No adopted standard code or conformance claim | Trace from reproducible baseline → correction → deterministic tests. Intended use is local educational sandbox; no external referent data, accuracy uncertainty, calibrated stiffness, validation domain or independent acceptance. |
| ASAM OpenDRIVE | [Source, 1.9.0, released 19 May 2026](https://www.asam.net/standards/detail/opendrive/) | Not applicable to this isolated fictional workspace fix; official download is free; no standard data or libraries incorporated | No road network exchange or schema processing. The full road simulation workstream should separately evaluate OpenDRIVE/OpenSCENARIO/OpenCRG and license before adoption. |
| Spatial transform | Local Cartesian classroom coordinates with heading radians; no real GPS | Partial simplified transform verification | Exact cargo heading equality; no meter calibration, survey/ECEF, collisions of articulated meshes or vertical-load validation. |
| WebGL context recovery | [Khronos ratified WEBGL_lose_context extension](https://registry.khronos.org/webgl/extensions/WEBGL_lose_context/) | Verified targeted fault injection | Both browser profiles lost/restored real context; not hardware reliability, comprehensive WebGL compliance or 60 Hz measurement. |
| Lightweight deterministic state | Program-defined fixed bounded actions; IEEE-754 values | Partial verification | Exact replay for same inputs; numerical convergence, floating origin, articulated physics, XPBD, sensors, DDS, performance percentiles, real equipment references not part of this change. |

No external specification, library or new hardware acquired; no certification claimed. Next checks: forklift clearance geometry, attachment offsets and visual forks, equipment interlocks, realistic bounded safety/physics assumptions reviewed by domain expert, real device input and frame timing, offline package. Do not use this as real equipment instruction or clearance.

## Hold release

Current official school CI [52068503543](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503543) failed full integration; [52068503539](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503539) is the previous successful deployment only. No new release attempted. Duplicate wx in the school branch and missing packaged court/KMKC modules remain shared build blockers, assigned separately. Full npm gates, fresh offline bundle, all normal game modes, actual devices, audio, and professional validation remain blocked or unverified. All changes in nondeploying local reserve; never main or production.

# SimKit shared action-room recovery QA — 27 December 2026 (CST)

## Scope and provenance

Independent check of the action-only school release branch
[`194eb8022aa24a0db9316f13481be3345e9e14d1`](https://github.com/therealstablegenius/blueback-gaming/tree/194eb8022aa24a0db9316f13481be3345e9e14d1).
The official `practice3d.js` blob is still `22076d0889699332db85345205c336d74e535435`, unchanged from
`a2288455fa91c3db819e0b676d6847c02dce5d3a`. The official branch includes Doctor Academy changes, not the prior graphics-loss repair.
This pass **tests the isolated prior reserve fix** (`edc225d192f2f5da132dda04df273eb2911d0621` in the local partial snapshot), not a live or merged fix.
Source sync of the current isolated Worker, worker tests and build script used exact blobs
`4613d3ed4de92f9364d0a9bb19e58c4dbc0d024a`,
`75d2d57adb5f4c2ffeaf2cd24b99d999f9597f76` and
`056722390040a7877c2253bfbdc7f08fc3f67162` respectively.
The partial snapshot uses the previously checked official app modules, exact Worker handler, a disposable local static asset binding and locally cached Three.js.
No full repository checkout, no external feed, no production write and no remote push.

The previous independent airplane-preflight verification exposed invisible progress during WebGL context loss and fixed it in reserve. This pass tests other room types with the same state machine, rotating into tugboat movement and blockchain ledger. It is independent of the equipment-physics specialist.

## Reproducible matrix

Run from the repository root with existing development dependencies, a supported Chromium executable and the prior reserve recovery fix:

```sh
node --test school-simulators/immersive.test.mjs school-simulators/worker.test.mjs
CHROMIUM_PATH=/path/to/local/chromium node school-simulators/qa-context-movement-ledger.mjs
```

The harness serves no production data, uses the real Worker routing function, checks legacy redirect targets and rejects every external request. Chromium exercises a real WebGL2 context in software (SwiftShader), desktop viewport 1140×800 with keyboard and emulated mobile viewport 390×844 with touch. The recorded run used Chromium 158.0.8127.0, Playwright 1.66.1, Three.js 0.170.0 and Node 24.24.0. An attempted launch via the system Chromium wrapper and an absent default Playwright browser failed before page load; the locally cached binary succeeded. Network is turned offline after the room and its dependencies load. Session records are local JSON downloads, screened for direct contact, location and user-identifying fields; all exercised records are explicitly fictional/training-only.

| Case | Baseline and fault | Reserve result | Limits |
|---|---|---|---|
| Tugboat desktop/mobile | Incorrect checkpoint, held W or touch while graphics interrupt | No credit when away; no movement or new credit while lost; stale controls cleared; logical state preserved, new input moves the model, actual first drive checkpoint completed with zero collisions in each viewport | First checkpoint of shared prototype only; not harbor physics, maneuvering approval or route validation |
| Blockchain desktop/mobile | Wrong target; pending order during loss; tampered block exported while lost | 7/7 action workflow; pending and fault state survive; independently recomputed SHA-256 rejects alteration; restored chain verifies; balance reconciles to fictional 989984 cents, 1 unit, 11 cents fee; zero real transaction | Toy model and one workflow; no real wallet, peer consensus or network settlement |
| Blockchain desktop transient failure | Inject one failed digest; hold next digest and lose context after click | Pending transaction retained after injected failure; no extra credit, retries safely; accepted in-flight action finishes atomically once (not a newly admitted invisible action); state preserved and retry no duplicate | Synthetic one-failure case on desktop only |
| Airplane-preflight no-WebGL fallback | Emulated unsupported WebGL2 | Clear unavailable state, action disabled, Enter does not award progress | No hardware-specific recovery claims |
| Automated Node checks | Current isolated Worker + existing action-only model | 45/45 passed | Not full game release suite |

Raw JSON exports, browser output, summary and Node output are in `evidence/2026-12-27/`. No uncaught page errors, failed resources, external requests or viewport overflow. Successful draw calls observed after restoration; they demonstrate rendering resumed, not hardware visual accuracy or frame timing. Browser emulation is not a measurement on real mobile hardware. Fresh offline reload, audio playback, all remaining rooms, normal game modes, full build and instructor validation remain unverified.

## Protocol applicability and source checks

- WebGL context fault injection uses Khronos's ratified [WEBGL_lose_context extension](https://registry.khronos.org/webgl/extensions/WEBGL_lose_context/). The specification describes the context loss/restore mechanism. Tested the browser's mechanism directly rather than just dispatching synthetic DOM events. This is a focused run-time recovery test, not full WebGL conformance.
- The toy ledger uses the public SHA-256 algorithm described by NIST [FIPS 180-4, Secure Hash Standard](https://csrc.nist.gov/pubs/fips/180-4/upd1/final) (2015, with a 2023 revision planning notice). Exported hashes are independently recomputed using Node's crypto implementation. This test is not FIPS certification, cryptographic product validation, financial accounting approval or real consensus validation.
- No ITTC seakeeping/resistance or ASAM vehicle specification claim: tug movement is shared, bounded classroom kinematics with no reference hull/test tank data. Numerical convergence, 6-DOF, hydrodynamic force and control surface validation are still missing. No geographic datum, synthetic radar/LiDAR, atmospheric ocean spectrum, HLA/DIS/DDS, professional reference calibration or aerospace fidelity claim is made. No actual device latency/memory/frequency benchmarking was conducted. A later independent pass should measure actual device frame-time and exercise remaining domain-specific mechanics; owner and next actions remain recorded in the rotating roster.

## Release status and blockers

Official school deployment workflow [52068503539](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503539) had succeeded before this pass; this work neither invoked it nor verified public behavior. The official school's QA workflow [52068503543](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503543) had an isolated browser pass but its full integration job failed. Observed school branch blockers: duplicate `wx` declaration in `aerospace-core.js` and unresolved `court-cases`, `court-people`, and `kmkc-scenarios` packaging. Main has separately superseded the duplicate syntax defect; another assigned owner handles shared packaging rather than duplicating it here. No full `npm test`, `test:release`, `test:saas`, casino build, audio release check or fresh complete offline bundle was rerun in this partial source snapshot.

**Hold in reserve.** The December 26 freeze applies. No publish, push, deployment or merge. The test suite and evidence depend on the prior reserve context-loss correction.

# ATC specialist — retain physical traffic board on history navigation (2026-12-28 18:50 CST)

**Isolated reserve only.** Exact parent [#354](https://github.com/therealstablegenius/blueback-gaming/pull/354) `4572cff8c89b68b01e2ac62048797c4f2c0c0815`. Main `8d458c7e3d1f57eb7161152016daa184ecbc1c3d`; school release `194eb8022aa24a0db9316f13481be3345e9e14d1`; CDL roster `ed32a26704756eaf04a8c0181f5171a1bb3039cf`. Matrix carries 26 unchanged rows from #442; ATC was oldest eligible (Dec 27 19:58 CST). Next barber (Dec 27 20:53 CST). Four separately gated tracks remain blocked. No questions/assessments, menu rewrite, model replacement or ordinary world edits.

## Action-based defect and behavior
Independent ATC specialist inspected exact prior code and replayed mocked page lifecycle: persisted pagehide disposed mesh board, renderer and ResizeObserver (one each), kept Step enabled and registered no pageshow. After return Step advanced to 12 and invoked update on a disposed board once. The one-shot hide listener was also absent for a later terminal navigation. This is reproducible source-level evidence, not an observed live rendering failure.

Preserve prior original motor-pool airplane meshes, procedural board, gates, levers and sample indicator geometry and integer-state physics. Pause and retain the in-memory room on persisted hide; disable all input, camera changes, narration and rendering while suspended or hidden. On genuine persisted return, redraw the same state and require deliberate Start/Step; no catch-up or phantom movement. Final exit tears down observer, board, renderer and related listeners once. Context loss remains reload-only, and reduced-motion mode retains manual steps. No persistent storage, private identifiers, real aviation data, remote audio or professional clearance. No new assets, dependencies or purchases.

| Requirement and acceptance | Current evidence |
|---|---|
| Preserve contested gate and coordinates | At tick 60 Amber owner, both original positions held across synthetic cache trip; return redraws once, explicit step reaches tick 72 retaining Amber. |
| Suspend interaction | All nine controls, keyboard, camera resize, RAF, synthetic speech and voiceschanged inert while suspended; hidden tab blocks input. |
| Time / context safety | One-hour simulated wall-clock gap results in zero catch-up; explicit restart establishes a new epoch. Loss of GL context while suspended never re-enables controls. |
| Terminal release | Three cache trips retain one mocked instance; terminal disposal once, listener counts zero; no mock render-after-dispose. |
| Accessibility | Reduced motion never auto-runs; manual step still works. Controls preserve existing semantics, live textual state, local opt-in narration (actual assistance/voice unverified). |
| Determinism | Seven original pure core tests (including 32 seeds × 800 ticks, invariants, faults and idle bound) pass unchanged. Parent historical Node geometry evidence not re-run. |

**Executed:** exact source callback bodies in available V8 with minimal assertion shim. Browser/Three/speech/DOM/clock surfaces were explicit mocks; parent 1/8 new cases pass, candidate 8/8 pass, seven inherited pure state cases pass (15/15 candidate callbacks). Five negative mutants detected: destroy on persisted hide; bypass hidden/suspended guards; automatic resume; omit lifecycle listener removal; resurrect context loss. Independent baseline reproduced separately. V8 assertion shim uses primitive equality and JSON equality for fixture objects; native node:assert remains in committed test. No measured current wall time, hardware, frame pacing or FPS. Current environment unavailable due Noise relay; cannot build or run Node/Chromium. Parent #354 had separate actual Node mesh construction/bounds verification and school preview build; not current run evidence. No before/after rendered screenshots. See [machine-readable evidence](evidence/atc-lifecycle-20261228/results.json).

## Primary references and limits
- WHATWG [HTML Living Standard §7.2.7.6](https://html.spec.whatwg.org/multipage/nav-history-apis.html#the-page-transition-event-interface), 21 Dec 2026 snapshot: persisted indicates a potentially reusable hiding page or actually restored showing page. Chrome [Page Lifecycle API](https://developer.chrome.com/docs/web-platform/page-lifecycle-api), updated 16 Oct 2026, describes suspension. Public docs consulted conceptually; use native browser API, original code, no code/data copied, new licensing or standards implementation claim.
- [NASA-STD-7009B Change 1](https://standards.nasa.gov/standard/nasa/nasa-std-7009) official active status rechecked; traceability and intended-use evidence only, no NASA certification. Prior OSI/Three references unchanged; no network, sensor model or real ATC standards adoption.
- No continuous dynamics, contact solver, actual airport model, calibration or distribution protocol. Prior single authority / logical 60 Hz integer ticks unchanged.

## Reproduction and release gate
At exact parent and candidate in separate worktrees with existing dependencies:
```sh
node --test school-simulators/atc-workshop/atc-crossing-lifecycle.test.mjs
node school-simulators/build.mjs
node --test school-simulators/immersive.test.mjs school-simulators/atc-workshop/atc-crossing.test.mjs
BASELINE_PREVIEW=/path/to/parent/dist-school-preview CHROMIUM_EXECUTABLE=/path/to/chromium python docs/engineering/evidence/atc-lifecycle-20261228/browser-test.py
```
To reproduce negative baseline use the candidate test file alongside exact parent UI/core files (no release branch edits). Real browser script unexecuted, captures native persisted flag and paired screenshots on 1280×800 desktop and 390×844 mobile-emulated DPR 1, software SwiftShader. A cold reload is not a native cache pass. Manually inspect model continuity, gate/controls, reduced motion; test actual Chrome/Firefox/Safari, phone, accessible focus, local voice and context loss on physical hardware. Capture GPU, resolution, load and frame p50/p95/p99, memory/GC, input latency and screenshots. Prior #354 Node CPU timing only historical; no physical validation or current speed claim. Native/actual rendered full graphics and normal-game regression, build and school QA required before any separate release. 

## Dated industry scorecard
Developer [Tower! Simulator 3](https://feelthere.com/shop/tower-simulator-3/) Update 9 (14 Dec 2026) documents detailed airport 3D tower operations, voice command, multi-user control and dynamic day/night/weather. [Onboarding](https://feelthere.com/tower-simulator-3-onboarding/) describes guidance. Feature-scope only, no title purchase or rendered comparative data. Scores: 0 absent, 1 basic/wired, 2 bounded capability verified at stated layer, 3 comparable measured leader, U unverified. Baseline #354 → candidate; no outperforming/comparable measurement claimed.

| Category | Baseline → candidate | Industry relationship |
|---|---|---|
| Visual fidelity/PBR materials, geometry/map detail | 1→1; inherited model definitions and prior mesh verification, no screenshots | Below documented full airports in scope; visual quality U |
| Lighting, camera, atmosphere | 1→1; existing two camera modes, authored lighting | Below documented dynamic lighting scope, actual quality U |
| Animation/anatomy/movement | 2→2; discrete model, gates, lever unchanged | Below wider airport operations; rendered animation U |
| Game feel / depth | 2→2; one gate and two miniatures, state recovery added | Below full commercial task scope |
| Input latency, frame times, device scalability | U→U | Unverified; no comparable hardware |
| Load, memory and GC | U→U; disposal counts not actual memory | Unverified |
| Desktop/mobile input and legibility | 1→2; bounded mock input lifecycle; actual touch/visual legibility unverified | Unverified |
| Navigation/onboarding | 1→2; source-level restoration instead of false-ready state | Unverified |
| Accessibility / reduced motion | 1→2; mock deliberate step and hidden-input guards | Unverified actual AT/physical device |
| Audio/voice | 1→1; local narration, no listening; no command recognition | Below documented voice-command feature scope; quality U |
| Session recovery | 0→2 for mocked persisted return; no durable save | Unverified actual commercial recovery |
| Network/multiplayer | 0→0 intentionally offline | Below documented multiplayer; out of teaching scope |
| Reliability/polish | 1→2 source-layer regression; release/build unresolved | Unverified comparability |
| Georeferenced map and casino demo/receipt | N/A; fictional school board | Not applicable |

## Portfolio / release safety
Main read-only check: public/index.html blob 0fd9a1d5899444dd9f100b9cefc1cfc7d4c25792 unchanged vs aa9c7e71; intervening commit changed only KC grid/live/perf patch. Carry 135 source/alias rows and 121 navigation entries (not live game count) from #436/#442 with no new route. Direct https://bluebackgaming.com/ and /simulation-lab/ inaccessible via available web retrieval; not an outage assertion. Main Cloudflare run 52414548717 failed; Azure 52414548690 failed; monitor reporter 52414768034 succeeded, not proof of availability. School QA 52068503543 failed; school-specific deploy 52068503539 succeeded, unrelated to this candidate. #405 generic placement, #283 replay, #218 aircraft source and #351 preflight unrelated; no overlap.

Reviewed 25 exact parent/school workflow definitions, 24 current main (shared blobs checked once). Deployment triggers limited to main, Azure branches with main production deploy, and exact school release branch. Reserve target and changed paths match no deploy workflow; monitor schedules/automatic restoration not invoked, no dispatch. Draft stacked against #354 reserve head, not main or release branch. No merge, production configuration or deployment; no schedule changes. Coordinate QA/University on browser gate and reserve menu integration; future ordinary-game opt-in adapter only after explicit independent evidence.

Matrix: `docs/engineering/simulation-standards-coverage-20261228-1844.json`.

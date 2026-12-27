# Airplane-preflight specialist — independent action-room QA, December 26, 2026 CST

**Source:** school/simulation-laboratory-rooms-20261226 at a2288455fa91c3db819e0b676d6847c02dce5d3a. The source snapshot used for this independent reserve pass is partial, not a checkout of the whole branch: 39 GitHub blobs individually matched the published Git object hashes prior to editing (source-manifest.json). The authenticated GitHub connector supplied the source; direct Git clone/ref lookup failed with SSL certificate-chain error. No production modifications, branch push, merge or deployment. School branch push workflow explicitly deploys production. Its one-time authorized school deploy completed (52059976556). Independent QA run 52059976515 failed the full-school integration job (160970545903): duplicate aerospace-core.js wx at 571:10 plus missing packaged court-cases.js, court-people.js, kmkc-scenarios.js. The isolated school-browser job passed. The shared game integration gates remain blocked; the full-casino build and release checks were skipped by that failed job. Existing repair of the duplicate declaration belongs to the parent worker; no duplicate patch here.

## Selected workstream and demonstrated defect

Roster's prior engine rotation identified airplane-preflight as next eligible item. The school directory's public entry targets the action-only practice3d room rather than its old decision lab. The WebGL room renders the stationary classroom aircraft and four component samples; six sequential inspection/report tasks manipulate virtual state (not real maintenance, airworthiness or operational training).

On **both desktop Chromium and emulated mobile Chromium, with actual WEBGL_lose_context injection**, the unmodified application allowed progress while view was unavailable: 1/6 before loss, 2/6 after clicking the still-enabled action. On context restore it continued to display “3D interrupted — reload to resume” and did not resume rendering. A missing renderer at startup also lacked a state-mutation guard by source inspection. This is a shared room release blocker; red reproduction in evidence/preflight-before.json.

Reserve correction only in practice3d.js: use context availability as the input and action guard, disable state mutation and camera/object/reset controls on loss, clear keyboard/touch/drag inputs, keep local export and objective text usable, and use Three.js restoration to resume existing logical state/scene. In-progress accepted asynchronous operations are allowed to finish atomically; new mutations are gated. A pending reset rebuilds the scene after graphics return. No scoring, aircraft mechanics, payments, real-world feeds or student records changed.

## Verification matrix

| Check | Result |
| --- | --- |
| Existing school worker and immersive Node tests | 44/44 passed, exact school-source subset |
| Desktop 1140×800, keyboard activation | wrong selection rejected; 1→1 during actual loss; resumed draws after restore and six tasks completed |
| Mobile 390×844 touch emulation | wrong selection rejected; 1→1 during actual loss; resumed draws and six tasks completed |
| Context restoration | action, object selection, reset controls disabled while lost; previous progress kept, controls available after restore |
| Export | both completed logs record six correct fictional events, wheel and lamp reported, normal tag not reported; trainingOnly=true |
| Privacy | no external requests in isolated airplane-preflight browser sessions, no names, email or player locations in captured logs |
| Source-backed physics, camera calibration, hardware timing, device audio, full cross-game build | not claimed; not measured |
| Moving, ledger, other shared-room restoration paths | regression retesting still required; existing pure logic tests passed |

Observed WebGL draw calls (not FPS or frame timings) are in the before/after evidence. The target room is a simplified rendered exercise, not an industry-validated or aerospace-certified simulator. Physical device playback, actual device performance and instructor review remain unverified. No live aircraft data activated.

## Applicable engineering reference

- WebGL context lifecycle: WebGL 2.0 context, forced loss/restoration via WEBGL_lose_context; Khronos extension specification reference https://registry.khronos.org/webgl/extensions/WEBGL_lose_context/ and event behavior https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextrestored_event. The fault injection exercises context restoration and CPU-side logical continuity, not general conformance certification.
- Three.js dependency pinned in package.json to 0.170.0, locally installed version matched, MIT license. Its own registered restoration listener recreates graphics internals; the application handles interaction consent and state. No new dependency or spend.
- Other cross-domain protocols (ASAM OpenDRIVE/OpenSCENARIO/OpenCRG, ITTC, HLA/DIS/DDS, sensor standards, atmosphere, medical/numerical methods) are not implemented by this narrowly scoped rendering and action-integrity fix; the scene uses virtual model units and scripted educational observations, not real-world operational data. NASA-STD-7009 and other VV&A standards remain roadmap references, not certified compliance.

**Next:** finish moving and ledger shared-path context-loss checks, physical-device and accessibility/performance measurements, instructor review, complete isolated school integration gates. Do not deploy this reserve patch or claim hardware validation.

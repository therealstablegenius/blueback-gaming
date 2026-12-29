# SimKit swimming specialist verification — December 29, 2026

School source 194eb8022aa24a0db9316f13481be3345e9e14d1. This reserve change is based on the independently tested physical-room lifecycle repair 141e5c92800c4f592e5b31fa4f274fe639786409 (PR #476). Keeping that change in its own branch makes the pool patch independently reviewable. The roster and prior dated evidence show broad room access checks for swimming and no completed swimming specialist pass. Recent specialty work covers the more recently tested tracks.

The public school route leads to an action-only 3D pool built from Blueback assets. Its description calls the swimmer animated, but the original model used four fixed limbs. Model translation and checkpoint assignment already work. Four joints now swing in opposition under the same accepted movement used for distance. A visual cycle repeats every 3.2 model units, with shoulder and hip excursion bounded to 0.9 and 0.3 radians. These are chosen animation parameters. Existing movement, scoring, checkpoint bounds, inputs, and JSON schema are preserved. The animation does not model forces, buoyancy, stroke technique, or learner ability.

| Verification | Gate |
| --- | --- |
| Model transforms | Parent must move with rigid limbs. Candidate must exhibit changing real scene-joint quaternions after movement, then hold its pose while idle. |
| Three checkpoints | Loopback Worker route, desktop keyboard and emulated mobile touch, no credit at spawn, ordered completion, reset, local JSON, no outgoing requests, cookies, or browser storage. |
| Failure and recovery | Lose real Chromium WebGL context via the Khronos test extension. Prove movement and progress freeze, restore, explicitly resume, observe draws, then finish. |
| Narration | Browser speech request on a user gesture when the API exists. Physical audio and availability remain open. |
| Package and integration | School-only asset build, existing room and Worker tests. Full game suite, real mobile device, motion-capture validation, and hardware timing are outside the focused evidence. |

This uses Three.js Object3D group transforms and WebGL loss tests. See [Three.js Object3D](https://threejs.org/docs/pages/Object3D.html) and [Khronos WEBGL_lose_context revision 15](https://registry.khronos.org/webgl/extensions/WEBGL_lose_context/). No standards conformance or professional instruction is claimed. The school deployment only targets its exact release branch, the casino deployment targets main, and Azure targets main or azure branches. The reserve workflow uses read-only contents permissions and builds local assets without production credentials.

The draft PR's paired Chromium results and run artifact are the dated pass record. Broader school QA at the source commit previously had an Azure gate failure. The physical suite on reserve is independent of that release gate.

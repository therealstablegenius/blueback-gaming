# SimKit independent QA — December 28, 2026

Source of record for this pass: `ed32a26704756eaf04a8c0181f5171a1bb3039cf` on the school decision-lab reserve branch. This pull request is tests and evidence only.

## Rotation

All 27 roster records have `lastWorkerPass: null`. The first eligible ID under the documented chronological ordering with ID as the tiebreaker is `aircraft`.

| Workstream | Last evidence | This pass | Remaining evidence and next action |
| --- | --- | --- | --- |
| Aircraft | December 28, 2026, source SHA above | Deterministic four-leg decision graph, deferred findings, flight controls and academy-link assertions passed in the available V8 isolate | Classroom exercise only. Independently verify actual action-only room, desktop and mobile controls, camera, WebGL lifecycle, speech and physical-device measurements with the school room owner. |
| Remaining 26 | No `lastWorkerPass` in the inspected roster | Shared data and logic coverage only | Keep eligible. Continue ID-order rotation, excluding applicability and ownership conflicts. |

## Reproduced test setup failure

The extensions and core suites imported ESM browser files as `data:` URLs. Law, aviation and the expanded dynamics module contain relative imports. Node cannot resolve a relative specifier against a `data:` base. The v2 suite had ad hoc dependency rewrites that omit the newer dynamics modules. The specialty suite directly imported browser `.js` files underneath the casino CommonJS package boundary.

The replacement test fixture copies the existing modules to a disposable ESM directory, preserving relative imports. It retains the small court-renderer fixture from v2 and removes the temporary directory at suite completion. No production loader, package boundary, room, content, assessment or scoring code changes. Node reference: https://nodejs.org/api/esm.html#data-imports.

## Evidence matrix

| Check | Result before Node CI |
| --- | --- |
| Specialty catalog, 119 decisions across 17 tracks, first-attempt calibration, stable choice order, remediation and roster | 6/6 V8 test bodies passed |
| CDL route and school logic plus package/navigation source assertions | 12/12 V8 test bodies passed |
| Shared SimKit models, bounded telemetry JSON/CSV and opt-in I-70/KC telemetry | 11/11 V8 test bodies passed |
| Legacy dump, law, swim, paper-market and barber practice | 7/7 V8 test bodies passed |
| v2 scenarios including fictional career/local-storage fixture and court record | 9/9 V8 test bodies passed |
| Toy-ledger settlement, concurrency, tamper and recovery | Node WebCrypto suite queued. The V8 isolate lacks WebCrypto. |
| Specialty and ledger export/privacy | Source inspected. Export handlers create a local JSON/CSV download; no network or storage calls are present in those two page modules. Browser behavior and physical device playback remain pending. |
| Normal game modes and package | Existing route/build assertions passed at source level. Full packaging, actual browser navigation and normal game play were unavailable in the shell. |
| Deployment | Test workflow uses read-only permissions on this reserve pull request. |

The 45 V8 assertions were executed with module resolution, filesystem, assertion and context fixtures. The environment shell was unavailable. The exact newly wired suites require the linked Node CI result. These learning activities do not establish actual equipment performance, operating proficiency or credentials.

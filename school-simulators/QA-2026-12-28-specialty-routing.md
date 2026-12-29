# SimKit independent routing verification — December 28, 2026

School base `194eb8022aa24a0db9316f13481be3345e9e14d1`. Legacy coursework reserve inspected at `ed32a26704756eaf04a8c0181f5171a1bb3039cf`. The shared roster and SimKit contract were reviewed. The independent specialist exercised the action-room entry for airplane preflight and related specialty routes, separate from the physical preflight work in #442. This pass verifies route selection and access controls only. Roster equipment-fidelity statuses are unchanged.

An unknown nonempty specialty track made the Worker serve the packaged decision screen. The school-only Worker now returns 404 before requesting assets when it cannot resolve a specialty room. Known tracks still go to their physical rooms, missing and blank values select the existing engine default, and existing restricted track handling remains in place. Formal assessments are untouched.

| Verification | Before | Candidate |
|---|---:|---:|
| Canonical and legacy GET/HEAD fixtures | 120 | 120 |
| Problematic cases reaching decision assets | 40 | 0 |
| Existing redirect and restricted cases preserved | 80 | 80 |

Ran the actual routing function with disposable Fetch and asset doubles. Cases include misspelling, case variant, whitespace, unknown track, repeated fields, legacy paths and an explicit casino-floor route. Candidate status, canonical target and asset-fetch assertions passed. Reproduce with `node --test school-simulators/worker.test.mjs` in a working checkout. The Node invocation and expanded real browser suite were unavailable this pass.

[School integration run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52068503543) failed at the existing Azure test gate due to a duplicate `wx` declaration in shared aerospace code. Its isolated browser job passed historically. Fresh WebGL, physical mobile, navigation on the actual Worker, context recovery, offline build and instrumented performance remain unverified. This pass did not change physics, provider feeds, credentials, or storage. Next action is to exercise the four source entry paths over an isolated browser build and rerun the full school gate.

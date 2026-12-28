# Level Zero — close the browser verification gap (27 December 2026 CST)

**RESERVE ONLY: full release HOLD.** This is an evidence checkpoint on the existing draft PR #342, not an additional game or modification of the existing candidate. Parent candidate `bd9fa229a15ce98dae303c4f3b0191012b326aa9`; baseline `1d21468545d12fcb3b9231fe7f8ddccc6b2050c9`; current main at inspection `9e386cb87c7c1258fbe5769546581cd405aae843` retains the baseline Level Zero UI blob. See the [original geometry and provenance report](../2026-12-27-level-zero-construct/README.md).

## What actually passed

| Check | Before | Candidate |
|---|---:|---:|
| Scoped Node tests | 9/16 (7 new geometry assertions fail) | 16/16 |
| Local actual encounter UI desktop + emulated touch | 2/2 | 2/2 |
| Actual local title entry through chapter 1 construct victory | 2/2 | 2/2 |
| Objective interactions per entry test | 7 | 7 |
| Saved first construct victory | 2/2 | 2/2 |
| Uncaught page errors / foreign requests in final actual entry runs | 0 | 0 |
| Sole gap above showcase surface (prior measured geometry, reproduced constraints) | 0.060 m | within 2e-9 m |
| Construct height | 1.80 m | 1.80 m |
| Geometry triangles | 604 | high 1,396; low 764 |
| Mesh batches | 8 | 18 |

Re-ran the prior failed-launch harness with cached Chromium 158.0.8127.0 and SwiftShader. Both the encounter-only fixture (with local photograph) and actual game HTML/entry module were exercised in two viewport/input profiles each. Actual entry test begins from normal profile menu, enters the first authored chapter, advances seven dialogue cards, uses seven objective interactions, completes the original displayed-intent encounter and asserts the real `level-zero.record.v2` victory. Test assistance: the shared engine's existing `g.fast` hook accelerates waits, eye coordinates moved to each actual current marker before using normal keyboard/touch controls. All external requests blocked; mock local map, today and campaign API responses return 503 to exercise existing fallback. The supported `kit=off` quality switch intentionally selects primitive human rigs, not full skinned-character assets. An earlier attempt with kit enabled hit missing optional fixture module `kc3d/humans.js`; its baseline desktop victory still persisted, but strict fixture health failed. Corrected final four runs passed; no claim of full skinned-body coverage. The initial result is retained.

Matched actual WebGL stage screenshots: [desktop before](actual-before-desktop.jpg) / [after](actual-after-desktop.jpg); [touch before](actual-before-touch.jpg) / [after](actual-after-touch.jpg). Source camera identical (36° FOV, position 0, 2, 6.7 and target 0, 1, 0), reduced motion, same respective viewport and quality. These are actual rendered game stage captures from isolated source fixtures, not a production site or a Blender render. Grounded original fictional construct remains stylized; no external materials, geometry, music, or new dependencies added. Existing original Howard photo was staged locally only (verified blob), not newly added to repository.

## Reproduce

Stage exact source files from the two refs at their original paths according to source-blobs.json, stage Three 0.170.0's module, stage public/media/dealer-howard.jpg (as top-level dealer-howard.jpg for the actual route runner). For Node tests only append export {makeOpponent}; to before UI; do not alter game runtime. Run node --test test-level-zero*.mjs separately in both snapshots; stage exact package, router, gallery, universe and build source too. For browser, use separate exact-source snapshot folders named before and after and clean served/ before rerunning. Run CHROMIUM_EXECUTABLE=/path/to/chromium LZ_REFERENCE_PHOTO=/path/to/dealer-howard.jpg python paired-browser.py <before> <after> <output>; run CHROMIUM_EXECUTABLE=/path/to/chromium python full-route.py <fixture-root>. Python Playwright and Chromium with SwiftShader available; on the cached Linux bundle LD_LIBRARY_PATH=/tmp was needed. Scripts and machine results are attached. The test runner uses mock offline API data, not a live or validated city route. Full assembled build, actual geographic drive/walk navigation, skinned assets, audible narration, quiz/chapter completion beyond first victory, physical phone, dense scene FPS and full CI not measured. No production change.

## Coordination

Main and isolated Don, current gallery/build/router, AXIOM render/hyper and asset manifest, open PRs and branch heads inspected. Current 60 unique universe door IDs, not 60 verified releases. Current Don 29 isolated MP3 files, zero main MP3s; prior 29/230 approved-catalog status carried forward and 201 missing. No user audio added. Prior #350 Gay Area, #353 Slaughterhouse 9, #322 aerospace LRO and #292 coordinate SDK remain independent. No third-party aerospace model or code imported in this checkpoint. No spending. Candidate's exact 23 workflow files match reviewed original triggers. Current main's 24 include new Scream PR-only read/test gate, none match this reserve push for production. Existing draft stays draft; no main merge, no deployment. Next: rotate to an independent environment (not KC Living City or I-70); continue dedicated Don authorization reconciliation and neck/shoulder work.

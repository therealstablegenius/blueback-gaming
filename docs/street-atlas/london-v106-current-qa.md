# London v106 bridge seam QA — 2026-12-28 CST

Reserve only; no runtime files altered. Base: 0691ac74b6cc5a0a9f6d640d455865fd1912d766. Previous reserve #477 head 36d055495301319e796c9542dc09e76e29f8e633 passed focused actual Chromium Tower Bridge → Tower Bridge Road (run 52449809086). Prior observations (software-rendered CI, not physical device benchmarks):

- desktop: 8.699 m, 55 frames over 85.486 s; source-edge/HUD/GPS and real keyboard/touch controls passed.
- mobile: 7.414 m, 51 frames over 18.928 s; source-edge/HUD/GPS and real keyboard/touch controls passed.

The current main bridge geometry, city profile and core blob hashes match that tested reserve, but truth-ave.js, atlas, HTML and CSS differ. Do not transfer that earlier result to current main. This branch only carries the pinned source fixture and matrix harness against the exact current runtime, with all six bridge-to-approach name seams, local gameplay, disposable storage, blocked external/API requests, and desktop and emulated mobile touch per seam. Sequential repository tests are independent. No gameplay identity count changes. No route, lane, grade, accessibility or physical-device validation claims. Each test positions one simulated car before one short seam, then moves through real controls. If tests fail, hold and inspect exact evidence; no production changes.

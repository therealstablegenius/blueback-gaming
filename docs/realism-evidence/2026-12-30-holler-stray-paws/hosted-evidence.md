# Hosted evidence — exact tested runtime, reserve only

Exact candidate runtime commit `4f1ad1793beb45cdb0bd69e2469894e40133267b` and runtime blob `3839ee385bc82513c61e871bef2499c76eb64eeb`.
[GitHub Actions run 52744630625](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52744630625) completed **success**: exact native regression 4/4, 4/4 matched fixture cases and 8/8 actual playable scene/input/mercy choices (2 scenes × 2 profiles × before/after). Chromium 159.0.8154.6, software WebGL. No page errors, HTTP failures or external requests. Directly downloaded artifact ZIP SHA-256 verifies against GitHub artifact digest `a67e02c0f1cd7eebcf96102adfee32c10c82c9bdc41a54d8fb56800d898a9532`. Native report byte-identical to local results. [Full screenshots and raw artifact](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52744630625/artifacts/18237119007). [Raw browser readings](browser-results.json).

| Matched render (actual calls / triangles) | Before | After |
|---|---:|---:|
| desktop fixture | 11 / 1,114 | 19 / 2,170 |
| touch fixture | 11 / 1,114 | 19 / 2,170 |
| desktop scene 4 | 180 / 17,881 | 188 / 18,937 |
| desktop scene 41 | 96 / 10,655 | 104 / 11,711 |
| touch scene 4 | 123 / 13,667 | 131 / 14,723 |
| touch scene 41 | 54 / 7,167 | 62 / 8,223 |

Actual movement on original keyboard or emulated touch controls moved 0.213–0.581 authored units before the QA positioning helper. Input hold duration varied (not a frame-rate comparison). Both variants achieved the same mercy outcomes (health 95, soul 100, progress 1, same cumulative mercy count, seals 0 and completed true), same target positions, no map route, same scene identifiers. Fixture camera/projection, size, and revision matched exactly; all four screenshots plus eight actual scene screenshots inspected. Before legs appear as cylinders terminating without paws; after rounded feet and pad ground contact are visible, including at actual scene camera where the avatar partially occludes the dog. Fixed camera examples: [desktop before](desktop-before-fixture.png) / [desktop after](desktop-after-fixture.png); [touch before](touch-before-fixture.png) / [touch after](touch-after-fixture.png). Existing protagonist partially blocks the animal, portrait chapter heading is partially obscured by pause, and the HUD distance sometimes remains stale for one captured frame after QA teleport. These are unchanged baseline limitations, not repaired. The dog remains a highly stylized primitive with no articulated gait, eyes, fur detail or calibrated anatomy; paw-pad geometry is intentionally simple. No actual hardware FPS, audible sound, full campaign, shared build, map recovery or release certification.

Evidence-only follow-up: no game runtime changes beyond tested commit. No geography, map activation, production changes or release.

QA-only housekeeping: sparse checkout fetch depth increased from 2 to 8, allowing the exact pinned baseline to remain visible after the evidence-only follow-up. Runtime art blob unchanged. The original exact-head browser run above remains the measured evidence.

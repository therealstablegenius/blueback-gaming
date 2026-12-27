# THE DON — conformal eye surfaces and material detail (December 27, 2026)

**Reserve only.** Dedicated isolated parent `1eff67da19f67403d98907727d71204bb0b73a23`; main independently pinned at `e521f503136b91015325190365127b22e1858901`. No deployment, merge to main, production upload, game rules, external service, narration asset, music or unrelated change. The prior ear sculpt, all other face surfaces and the two role rigs remain. Current main placeholder in AXIOM HyperEngine is independently addressed by #329; no duplicate fix here. No new aerospace dependency or model; the LRO #322 and coordinates #292 remain separate.

## Defect, reference and implementation

In the exact parent, the iris and pupil are two nested scaled spheres per eye. The pupil has an eccentric neutral shape (x/y ratio .75); the colored shells can protrude more than .006 head-local units or intersect the existing sclera depending on gaze position. Existing lid contours, outlook, pupil gaze timing and morphs must remain consistent. The paired frozen inspection shows darker, rounder pupil and radial iris ring, rather than depth formed by an ellipsoid bead. This is an original stylized surface, not a physical or medical eye simulation.

The National Eye Institute's [About the Eye](https://www.nei.nih.gov/eye-health-information/healthy-vision/nei-for-kids/about-eye), last updated December 10, 2025, describes the iris as the colored eye structure, pupil as its central opening and cornea as a clear dome. The implementation uses only general anatomical concepts; no reference image, scans, copied artwork, model, proprietary API, or copied text was imported. Geometry and palette are original. The iris is a 32-segment annulus with five rings, deterministic radial vertex colors and darker outer rim (160 vertices); a circular dark pupil disk (33 vertices) overlaps its inside edge. A thin .00065/.0011 analytical depth lift is evaluated against the prior sclera ellipse each time gaze changes; no extra draw batches. Both use MeshStandardMaterial, zero metalness, roughness .37/.36 respectively. No texture memory, new runtime dependency or separate LOD assets. Existing Three r170 and shared input are compatible; the game imports no AXIOM asset package. The same reduced geometry is used at all existing quality settings; no separate hardware tier or device calibration is claimed. Brow/eyelid/skin are unchanged, including the intentional blink-scale presentation. Perspective geometry and material remain stylized; no true corneal refraction, dilation response, wet tear layer, or real-world scale calibration is modeled.

## Concrete measurements and tests

| Metric | Baseline | Candidate |
| --- | ---: | ---: |
| Both eyes' colored-surface vertices | 884 | 386 |
| Both eyes' colored-surface triangles | 1,408 | 576 |
| Colored eye mesh objects | 4 | 4 |
| Neutral pupil x/y ratio | .75 | 1.00 |
| Actual ray contact lift minimum (head/opening-local units) | -.0018071 | +.0006493 |
| Actual ray contact lift maximum | +.0064396 | +.0013843 |
| Ray samples per variant, across five expressions and three gaze directions | 2,520 | 2,520 |
| New regression tests passing | 0/2 | 2/2 |
| Full scoped Don Node tests | 105/105 original | 107/107 including new tests |

Ray tests intersect the actual tessellated sclera and each colored mesh, not an analytic proxy. Candidate colored surfaces remain slightly ahead of the sclera on all sampled points and gaze positions. Both variants reached a gaze offset .0195623 (bounded by existing .022); pupil remains circular before common aperture scaling. Previous blink, gaze, eye aperture, expression, dialogue, movement, save/continuity, rig and narration checks still pass. Unchanged partner/civilian original spherical eye implementations tested.

## Reproducible browser evidence

Source fixture: fetched exact commit's 65 non-binary Don/project/input files and all 29 MP3s, verified Git blob hashes against the commit tree or file result. The Three 0.170.0 cached archive matched previous pinned SHA-512 `1502be2c4a587347c10fe27c83aa12132c8dce3a7e43b2acd42e7af1659aa0c44b5be4e434d5a67a759e1a0263575d3919dfa9ff6aa5d5972362f3623d9061b9`. Recreated build-produced `public/casino-floor/three.module.js` and exact shared game-input blob `4b86115c18a3ec456b8ac33fc3445f1d6ce1d881` solely for loopback fixture. Node 24.24.0 and Chromium 158.0.8127.0 software WebGL, actual desktop keyboard and emulated mobile touch, both existing playable roles. Four runs: browser launched the actual Episode 1 scene, interacted, moved right, paused, inspected, preserved player/ally/score/progress while inspecting, then resumed. All passed, no uncaught page errors. External requests blocked by browser route. The initial attempt with system /usr/bin/chromium could not launch (binary missing); final passes used available pinned Chromium binary. No claim of equal elapsed motion or frame-rate (movement polling time varies).

| Identical frozen rig camera | Render calls before → after | Rendered triangles before → after |
| --- | ---: | ---: |
| Desktop 1366×768 | 41 → 41 | 16,544 → 15,712 |
| Touch 390×844 | 44 → 44 | 17,184 → 16,352 |

Visual evidence: [desktop before](before-desktop-rig.jpg) / [desktop after](after-desktop-rig.jpg); [touch before](before-touch-rig.jpg) / [touch after](after-touch-rig.jpg). Also see actual playable inspection pairs and raw JSON. Both sets of eyes are visible in the fixed views; the touch crop excludes part of the ears but not the eyes. Hair, skin and lid/white transitions remain stylized; full character facial/head mesh continuity remains future work. No photorealism or measured device performance claim.

## Narration and release

Current main narration manifest is empty. No new approved exact catalog recordings were discovered; the 29 isolated MP3s and 230-cue catalog are byte-preserved. The candidate reran inherited byte provenance, caption/media timing, gaze and measured speech articulation tests plus the existing FFmpeg waveform validation (29/29 passed). 201 cues remain unrecorded. The candidate also passed both real local Chromium media checks: decoded opening and first briefing signals and companion line-0020 speech at media-clock samples, keyboard/touch interactions, pause/resume and mute. On desktop/mobile, line RMS peaked .2575/.2609 and the lip aperture reached .0135/.0140 (silent .004); 43 speaking samples in each profile, zero uncaught page errors. See audio-browser.jsonl. This proves decoded signal and synchronized articulation, not acoustic output on an actual speaker. Every chapter and real physical mobile devices remain unverified.

All six isolated workflow definitions and 23 main definitions inspected; pinned parent unchanged at refresh. Cloudflare main-only, Azure main/azure-* only, voice worker push only voices, Don release gate targets the-don-release. No matching push to the-don-production. Main deployment workflows 52140883090 and 52140883064 failed. Candidate is not a full integration build; actual hardware, nine-chapter playthrough, CI and release gates remain HOLD. No deployment initiated. No new PR against main because the dedicated branch diverges and carries multiple independently held changes.

Reproduce: from exact isolated parent snapshot or candidate, stage pinned Three and the approved shared input as above, use `node --test --test-concurrency=3 the-don-tests/*.test.mjs`, `python the-don-tests/verify_reconciled_audio.py`, serve public folder on loopback, then `THE_DON_BASE_URL=http://127.0.0.1:8784 THE_DON_VARIANT=after THE_DON_SCREENSHOT_DIR=/tmp/don-eye-evidence CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/iris_browser.py`. Use the same candidate test files against the exact parent to reproduce failing new checks. No production requests needed.

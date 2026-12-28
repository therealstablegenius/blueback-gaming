# EKG Lab reserve candidate: physically proportional training-paper reference

December 28, 2026 CST. **HOLD — no deployment, no merge.** This is a game-specific educational presentation milestone, not clinical validation. Main observed at `be5f80b91e79af0c9e1211b68d0cf542b79bff58`. The candidate starts from graphics draft #237 head `302899493dacaf3f5ee8807acb57219c947476aa` to avoid competing edits. That parent is older than main; it is not a release baseline or full current-main reproduction. Branch: `realism/ekg-paper-calibration-20261228`.

## Reference and provenance

The baseline has a 25 mm/s, 10 mm/mV proportional grid but no reference pulse in Learn or Read. The IHE Cardiology Technical Framework, Vol. 2 (2013), [ECG waveform reference pulse and mm grid](https://ihe.net/uploadedFiles/Documents/Cardiology/IHE_CARD_TF_Rev5.0_Vol2_FT_2013-08-29.pdf#page=36) supports the nominal 1 mV, 200 ms pulse convention. Consulted for physical dimensions only; no third-party code, images, clinical recording or data imported. Original Canvas path and existing Blueback rhythm model; no asset licensing/redistribution dependency, texture, PBR, LOD, collision, or 3D system applicable.

Reference is offset from the actual rhythm by a 10 nominal-mm margin, labeled as screen-proportional (NOT physical screen mm). Pulse height 10 small boxes = 1 mV; width 5 boxes = 200 ms. Both grid axes and wave amplitude share the same nominal scale, baselines land on a major grid line, and three-second markers originate at rhythm t=0. Margin taps do not place calipers; both six- and ten-second waveform endpoints are preserved. Fractional device pixel ratios use rounded backing dimensions with corresponding CSS transforms. No timing/model/scoring logic, monitor, electrode placement, CSS, or other game changes.

## Measured Canvas geometry (Learn; same assertions in Read)

| Profile | CSS canvas width | Before reference | After pulse width × height in CSS px | Margin CSS px | Rhythm before → after |
|---|---:|---|---:|---:|---|
| Desktop | 1174 | none | 22.577 × 45.154 | 45.154 | 10 → 10 s |
| Touch portrait | 364 | none | 11.375 × 22.750 | 22.750 | 6 → 6 s |
| Compact touch | 294 | none | 9.188 × 18.375 | 18.375 | 6 → 6 s |
| Touch landscape | 542 | none | 16.938 × 33.875 | 33.875 | 6 → 6 s |

All 16 actual Learn/Read paired caliper interval selections measured 1000 ms (25 small squares). The candidate's eight reference-margin taps left calipers empty. Added two major-grid columns to each strip; waveform sample count decreases to reserve margin, while plot time duration stays constant. Existing cap on DPR of 2 retained; no frame pacing / physical device / dense 3D benchmarking done.

## Reproduction

Extract the exact four files from `axiom0-casino/floor/` at the parent SHA into `before/` and at candidate into `after/`. Verified parent Git blob IDs:
- `ekg-core.js`: 53a0c044f91fc1302b7c3907f2889cd287835eff
- `ekg.css`: 31d3b5fdfc0a8445c6ad4fa2df88b4d925514ec1
- `ekg.html`: c417305e1659e4158f421c7b550dddc732e44f20
- `ekg.js`: c7d25138fd74982435751850873cbf9d7ddf967b

Run `node --check after/ekg.js` and `node ekg_core_guard.mjs before after` from a directory with the fixture inputs (or pass explicit paths). Actual: syntax pass; 15/15 Node guards, including exact non-Strip JS, CSS, core, and 14 rhythms × two durations × three seeds with sampled voltages, schedules and answers identical. [core-results.txt](core-results.txt).

Run `python ekg_paper_browser.py --before before --after after --out evidence --chromium /path/to/chromium` using Python Playwright and Chromium. Actual Chromium 158.0.8127.0 on local offline HTTP fixtures; all external requests blocked. 8/8 sessions passed: four before and four after; desktop 1280×720 DPR1, emulated 390×844 DPR3, 320×568 DPR1.25, 568×320 DPR2, touch inputs and real Canvas draw calls. Tested all 14 rhythm options in each (112 selections), Learn and Read calipers, quiz score once and next reset, monitor muted start, ten electrode chips and return. No page errors. [browser-results.json](browser-results.json) and matched same-profile screenshots (default waveform seed 11, full-page Learn view). 

## Limitations / release gate

No real clinical ECG, screen-mm calibration, medical accuracy assessment, hardware or mobile device test, full game integration, CI, audible playback or 3D frame rate test. The parent's compact/landscape post-drag electrode Reset issue is out of scope and remains unresolved; existing compact selector overflow/viewport behavior also not addressed here. Strip labels extend the vertical page on compact screens. Tests assert document scrollWidth ≤ innerWidth, not a physical-device fit guarantee. No graphics parent merge; this child PR targets #237's branch only. Main and parent root workflow sources checked; no production trigger for this reserve branch name. Do not merge or deploy. Other title work, DON narration, and aerospace code/assets remain independent.

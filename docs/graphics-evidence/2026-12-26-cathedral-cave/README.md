# Cathedral Cave — paired controls and visual baseline
**2026-12-26, 16:44–16:50 CST.** Selected as under-covered original exploration world. Canonical [public scene](https://bluebackgaming.com/casino-floor/cave-world.html); [live build](https://bluebackgaming.com/build.json). At observation, live and main were same commit [333439f8…](https://github.com/therealstablegenius/blueback-gaming/commit/333439f8e01ffac79d19d9b52fe24c303d333b6a) built 22:35:21 UTC, public alias redirected with HTTP 200. Live Git blob hashes matched main for cave CSS 8584fe09dcc1be50b029db70d04642f4c260d43f, page JS 732c70a8bfcb53a3e5ea0985e5e3cbc7eea1570a, and scene cc23cdc3ea948422b71248a014cc92d191fa29de; live HTML matches source after removing known build-injected narrator and music tags (trailing newline normalized). These cave files are not covered by the selected build manifest SHA-256 list. No gameplay action on production. Current main production workflows [Cloudflare](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52018817250) and [Azure](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52018817280) succeeded, following restoration of the aerospace kernel; candidate gates remain independent.

## Observed defect and scoped remedy
The desktop and wide-touch layout puts the global Music anchor over the Chambers summary. Real hit testing finds the music anchor rather than the chamber control. Short portrait/landscape also has a hard-coded 132px top offset, leaving little visual room for the list. Existing native scroll can reach those buttons, so this is not claimed as a total functional outage at smaller widths. The candidate groups the HUD and native details in a fixed safe-area grid with pointer-transparent free space, dynamic panel fit, contained scroll, and nonoverlapping collapsed Music anchor: bottom-right for fine pointer, bottom-center for landscape coarse pointer, reserved title space for portrait. No scene JS, water/geometry, movement logic, keyboard mapping, authored music/narration, gameplay/backend or third-party assets changed. Opening music explicitly still shows its existing panel. Accessibility: native details/buttons retained, 44px coarse controls retained; not a formal WCAG conformance determination.

## Reproduction and paired data
The attached JSON records local Chromium software-rendered actual page with original live compiled assets and the two scoped modifications. AMD EPYC 9V74 virtual CPU, ANGLE Vulkan SwiftShader (Subzero), device scale 1, low quality, hardware GPU unavailable. Headless Chromium with callbacks throttled to 120ms for this diagnostic; **not a frame-time or input latency test**. External and media requests blocked (no listening/network performance validation). For each profile: enter, walk/fly and return, collapse native details to same initial state, browser click/tap summary, scroll each chamber button into view and activate it through the actual browser, compare resulting camera to seed-7 teleport within 3 virtual units, open/close Music, hit-test seven touch controls or use keyboard digit 2. Capture menus and final states; no pageerror tolerated. No scripted dispatch bypass of pointer navigation checks. Re-run exact full tree with `deploy/test-cave-navigation.mjs` under the paired PR workflow; it rebuilds baseline HTML/CSS then exact candidate, preserves remaining current built files, uploads report and screenshots. Local timing is not comparable to commercial hardware; boot timestamps in JSON are diagnostic only.

| Profile (CSS px; DPR 1) | Before all | After all | Before/after chambers |
|---|---:|---:|---:|
| 1024×640 desktop | 5/12 | 12/12 | 0/6 → 6/6 |
| 390×844 touch | 18/18 | 18/18 | 6/6 → 6/6 |
| 320×568 touch reduced motion | 18/18 | 18/18 | 6/6 → 6/6 |
| 640×360 touch reduced motion | 18/18 | 18/18 | 6/6 → 6/6 |
| 640×360 fine pointer reduced motion | 12/12 | 12/12 | 6/6 → 6/6 |
| 844×390 touch | 11/18 | 18/18 | 0/6 → 6/6 |
| **Total** | **88/102** | **102/102** | **24/36 → 36/36** |

Open summary 4/6 → 6/6. Entry/walk/fly, Music open/close, keyboard digit teleport, and touch hit-target checks unchanged at all tested widths. No uncaught page errors in 12 contexts. Held movement/camera drag, actual radio listening, screen reader, hardware performance, resize/rotation during play and WebGL loss not validated in this local pair. Candidate stays draft until full build/Graphics/regression and device gates. Local raw files in evidence.json; workflow artifacts to be attached after completion.

## Dated rubric / comparator
Rubric 0 broken/unavailable, 1 primitive/major gap, 2 coherent stylized/preproduction, 3 convincing production, 4 validated leading result under comparable method; U unmeasured/not applicable. No aggregate with missing dimensions. Original procedural tunnel has instanced spires/crystals, 256/512 generated bump/roughness/albedo maps, point/spot lights, ACES and a simple custom water shader. Screenshot shows repetitive smeared rock bands, uniform water edges, hard silhouettes and a broad headlamp highlight. No real reflected scenery/indirect GI, physical shadow casting, realistic water-rock interaction, or true volumetric scattering evidenced; shafts are explicitly translucent geometry. No character shown. Grades: M 2, G 2, L 1, A U, C 2, I 2, UI 1→2, P U, R U (full gates pending). This is an original stylized environmental prototype, not AAA photorealism.

Genre peer: [Scanner Sombre, developer Introversion's released PC listing](https://store.steampowered.com/app/475190/Scanner_Sombre/) describes a distinctive LiDAR exploration loop and purposeful darkness/soundscape. Blueback's free walk/fly/chamber exploration is different and does not demonstrate an equally developed discovery loop; qualitative documented-feature deficit, not a numeric commercial benchmark. No purchase or peer execution; settings/hardware/resolution on peer unverified. [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) focus obstruction/target-size criteria are engineering checks, not evidence of complete conformance.

| Metric | Status vs peers / exact evidence |
|---|---|
| Outperforming | None verified |
| Comparable | None measured on equivalent hardware/settings |
| Below benchmark | Documented environmental discovery mechanics/atmospheric staging qualitative gap; local chamber obstruction baseline below own control standard. |
| Visual fidelity/animation | Below aspirational photoreal target according to screenshots and source; peer quantitative comparison U. |
| Game feel/depth | 6 teleport destinations and walk/fly input; physical responsiveness, traversal depth U. |
| Frame pacing, stability, load, memory | U; software rendering and throttled diagnostics distinguish from hardware. |
| Desktop & mobile controls, onboarding/navigation | Own paired checks improved; peer comparison U; no actual mobile hardware. |
| Accessibility | Native details/control size/hit tests only; actual AT and keyboard focus coverage U. |
| Audio | Controls preserved; actual listening U. |
| Save/recovery/network/multiplayer/reliability | U; offline synthetic pageerrors are limited, not reliability certification. |
| Map fidelity / casino demo receipts | N/A for fictional cave; other portfolio rows retain historical evidence, no user location collected or casino activity. |

Priority: P0 exact branch CI and real desktop/mobile/AT review, verify drag and held movement/release, actual focus visibility at orientation changes; P1 authored original limestone strata, wet roughness with calibrated contact illumination, non-repetitive erosion geometry and water edge/reflection model; P1 profile real frame times and memory (p50/p95/p99, 16.67ms target), load and context recovery; P2 add purposeful original exploration discoveries/audio staging as scope permits. No costs, no licensed content copied, no release.

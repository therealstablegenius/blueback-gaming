# Sky Run — paired evidence, December 21, 2026 (CST)

Candidate measurements are local-only; the live Cloudflare build remains separate. The earlier baseline source was main 99eea973e4e5, which matches the served Sky Run files on production a6b613990575 after the London-only update. The latter is the paired visual-test base. Final branch synced again to 61eaeb3a6566 (London-only changes, exact Sky Run patch unchanged); the production build and complete automated regression suites passed again on that newer base. See validation.log. No release performed.

- `*-launch.jpg`: actual free-flight entry with HUD and prompts, before takeoff.
- `*-controls.jpg`: actual run/throttle, view and pause input result; baseline mobile did not launch because throttle was covered.
- `*-chase.jpg`, `*-pilot.jpg`, `*-side.jpg`: local diagnostic images at identical location, 300 m AGL, matching view and heading; HUD hidden solely for visual comparison.
- JSON: original instrument, UI hit test, renderer handle counts, local timing, action state and any detected errors. Baseline mobile cannot be used to claim successful takeoff.
- Small and landscape evidence is candidate-only, not a paired performance comparison.

Environment: Chromium 158, SwiftShader software renderer via ANGLE Vulkan, AMD EPYC 9V74 host (allocated cores and effective GPU throughput unknown), DPR 1, desktop 960×540, mobile emulated 390×844 / 320×568 / 844×390. All external/API requests blocked except the local fixture. Forced flat/noimagery/day/clear; no USGS or actual meteo benchmark, no live accounts, no real transactions, no purchased assets. Diagnostic draw poses bypass actual flight physics for the visual comparison only; actual free-flight takeoff and steer precede the diagnostic.

To reproduce:
1. Extract `paramotor.{html,css,js}` from the verified baseline commit into a directory (e.g. `git show a6b613990575:axiom0-casino/floor/paramotor.js > /tmp/sky-before/paramotor.js`, repeat for both other files). Shared world defaults remain unchanged.
2. `npm run build:casino`.
3. Run `BASELINE_ASSET_DIR=/tmp/sky-before EVIDENCE_DIR=/tmp/sky-evidence node deploy/test-sky-run-visual.mjs` with available local Playwright/Chromium (set `PLAYWRIGHT_MODULE` and `CHROMIUM_EXECUTABLE_PATH` to their paths if needed). Optional `VISUAL_CASE=after-mobile MOBILE_WIDTH=320 MOBILE_HEIGHT=568` or `MOBILE_WIDTH=844 MOBILE_HEIGHT=390` for candidate-only checks.
4. Observe actual page, reject missing assets and compare screenshots/JSON. The probe is manual, not yet a CI graphics gate.

25 rAF intervals describe software fixture scheduling, not physical presented frames. 12 synchronized `renderer.draw + gl.finish()` elapsed samples are wall times (not dedicated GPU timestamps); p95 is the highest (12th) observation for this sample size. These are not a 60 FPS certification. Timing can vary with CPU scheduling and caching; compare the whole distribution and cold boot, not just the median.

Production asset comparison after rebasing (build a6b613990575):

| Path | SHA-256, production bytes and current main source bytes equal |
|---|---|
| /casino-floor/paramotor.js | 69153d4cbca91d0104a3ce229d8707ae44a3fe69067f497af34a03880033ba2e |
| /casino-floor/paramotor.css | f1e9845acaab5696bfd71ae5e2f59fe45da62dc8ec8f6fe184ca862b5b485a07 |
| /casino-floor/paramotor.html | 0f375f1d32ea858e655fb5e2375e6c96436e7a94dd985f3de92a390701f9d37e |

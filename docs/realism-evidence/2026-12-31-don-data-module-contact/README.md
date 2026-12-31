# THE DON — ground existing data modules and restore the road objective ring

**Reserve only.** No change to live production, map coverage, real geography, atlas, missions, saves, gameplay logic, recorded narration, or shared engine. Parent `0cd8eaa8b273ec3a394759419db912ba3c019721` (#728), dedicated branch `1c87fde006311308057cfebc6186f38cb372e8e6` unchanged.

## Reproduction and result

The existing 0.95 × 0.65 × 0.75 m case was centered at y=.39, giving bottom y=.065. The original arena floor is y=-.06; the unchanged raised road is y=.005+.08/2=.045. Fourteen modules had a .125 m air gap, the one on a road had .020 m gap. Its objective ring y=.03 was .015 m below the road, so the golden interaction ring disappeared entirely. The other rings hovered .09 m above the floor.

Move only the existing case and cap down .065 m inside their marker and seat the marker at its existing visible surface height. The ring remains .03 m above its surface, including the road. Reuse the exact height constants in the unchanged floor/road render construction. Keep the original x/z, dimensions, material, cap overlap .025 m, spin and marker visibility mechanics. No extra meshes, textures, collision or asset dependencies. This is an object-contact presentation correction in fictional arenas, not geographic or terrain expansion.

| Check | Exact parent | Candidate |
|---|---:|---:|
| grounded cases (episodes 3, 5, 8) | 0/15 | 15/15 |
| largest air gap | 12.5 cm | 0 cm (float tolerance < 0.0001 cm) |
| road selection ring clearance | -1.5 cm / hidden | +3 cm / visible |
| data mesh/triangle count | 3 / 84 | 3 / 84 |
| objective coordinates, gameplay variables | original | unchanged |
| new textures/dependencies | 0 | 0 |
| scoped Node suite incl. intentional defect test | 161/162 | 162/162 |
| original audio waveform checks | inherited 29 | 29/29 reverified |

Node checks all 15 original objects and three spin orientations (45), both original component sizes, cap contact, ring clearance, actual core interact and score. Baseline suite includes new negative control; inherited prior tests all passed. First candidate full run was 161/162 because the old civilian-motion data-marker fixture called the method without a renderer episode; captured in initial-scoped-fixture-failure.log. The fixture now binds the existing real episode and actual data objective, asserting unchanged simulation object and new intended road height. No weakened assertion; updated intended presentation contract. Rerun 162/162.

## Actual loopback browser (Chromium 158.0.8127.0, software WebGL, Three 0.170)

Paired baseline/candidate sessions ran real Episode 5 input, movement, pause/resume, same goal/object coordinates, unchanged save, nonzero original opening MP3 digital samples and no page/non-aborted request errors. 1100×700 desktop keyboard and 390×844 touch emulation with actual CDP touch. Four actual playable sessions passed. No gameplay state, media-clock or input-handler substitutions. The parent render override is its exact original source. Additional two directly controlled fixed cameras per profile/variant use actual WorldRenderer and raycast the unchanged visible road/floor geometry. 8 captures and 4 gameplay screenshots inspected. The candidate road ring is visible in both profiles; desert prop is seated. The existing nearby drone partially occludes the upper part of the close portrait road view; the ring can extend off the portrait edge at this close fixed test distance. Low-poly material/style and stylized spin remain unchanged. The screenshots are not a photorealism claim.

| Fixed view | Calls before → after | Triangles before → after |
|---|---:|---:|
| desktop episode 3 | 68 → 68 | 8,874 → 8,874 |
| desktop episode 5 | 444 → 444 | 21,552 → 21,552 |
| touch episode 3 | 42 → 42 | 7,906 → 7,906 |
| touch episode 5 | 117 → 117 | 9,020 → 9,020 |

See browser.log and paired images. No frame time/FPS, physical GPU/phone, full campaign, real map boot, WebGL context recovery, shared production build or full CI tested. No new recorded audio: 29/230 installed locally, 201 prepared cues remain unrecorded; live manifest 0. Digital amplitude is not speaker listening verification.

## Reproduce locally from exact parent and candidate; no external network needed during tests

Use Node 24, Three 0.170 (local bundled `public/casino-floor/three.module.js` from the pinned dependency), original game-input.js copied into the served casino-floor path as the build does, Python+Playwright Chromium with software WebGL and FFmpeg. This run reused the locally available, version-pinned Three package and Chromium binary; neither was committed. Local Three module SHA256 ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb. Use `git show 0cd8eaa8b273ec3a394759419db912ba3c019721:public/the-don/render.js > /tmp/don-parent-render.js` then:

```sh
node --test the-don-tests/*.test.mjs
python the-don-tests/verify_reconciled_audio.py
python the-don-tests/data_module_contact_browser.py --parent-render /tmp/don-parent-render.js --out /tmp/don-paired --chromium /path/to/chromium
```

Current main source and workflow triggers inspected; no matching production push or PR trigger. Read-only canonical /health, KC3D, Truth Ave, Don and manifest GET 200 (not interactive verification); /kc3d without hyphen was 404, canonical /kc-3d redirected correctly. Main Cloudflare worker deploy success, Azure deployment failed, map worker disabled manually. Hold pending Howard-specific release authorization, actual shared release gate and full map stability checks. No release or rollback.

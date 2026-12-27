# Orbital Slots — original matte cabinet and source parity, 2026-12-27

**Reserve only.** Base main `e521f503136b91015325190365127b22e1858901`; dedicated Don unchanged at `1eff67da19f67403d98907727d71204bb0b73a23`. Branch `realism/orbital-cabinet-20261227`. No production upload, deploy, merge or direct main edit.

## Verified defect and bounded design
Main's `orbital-slots/index.html` had three production-source details not in its canonical template: desktop two-column styling, screen-fit data attributes and the privacy policy link. A baseline local `node tools/build.mjs` deleted all three. Reconciled from the actual main output (not guessed), then rebuilt from the source. This restores build parity and prevents a future visual/accessibility/privacy regression. The baseline 320 px portrait layout also had only 0.945 CSS px of minimum clearance on each side of the widest symbol label. It did not clip in this browser, but had little reserve for different fonts.

Original CSS matte coated cabinet with fine brushed pattern, fixed upper-left highlight, inset reel bezel and 15 recessed display wells. It is a 2D physical-material approximation, not PBR or a real manufacturer's design. Existing navy/gold artistic direction, labels/glyphs, payoff colors, layout and result behavior are retained. Original CSS only, no external model/photo/texture/font/code or trademark added, no NASA/SpaceX assets or content, no imported music. No new action/sound/attention or reward-linked effect; forced-color fallback added. CSS pixel scale, not metric CAD. Same stylesheet for desktop and mobile, narrow CSS adjustments only; no WebGL, LOD, texture, additional runtime asset or GPU budget required. Payload +1,099 bytes uncompressed.

## Actual tests
Node 24.24.0:
- 12/12 inherited engine tests, including 300,000 seeded spins (RTP 94.78%, hit 31.6%, partial 12.0%, bonus 1/28). Actual engine source and both built inline scripts unchanged byte-for-byte.
- New presentation contract 0/3 on exact base → 3/3 on candidate. `npm test` 15/15; exact single-file rebuild passed.
- Targeted existing root Orbital receipt regression 1/1 before and after. Other cabinet tests not run.
- Browser Chromium 158.0.8127.0 (loopback standalone artifact + exact pinned main screen-fit helper, not full site audio injection): paired 1280×800 keyboard, 390×844 touch/reduced motion, 320×700 narrow touch/reduced motion. Six actual browser executions with deterministic RNG override in test harness only; all nine symbol identities, 15 displayed cells, one paid spin via Space or touch, same settled grid/export/hash/receipt (10 play credits wagered, 0 returned, -10 net), limits locked, sound toggled off, history export, End session and summary. No clipped labels/glyphs or horizontal overflow in any sampled profile; zero uncaught page errors/external requests. `paired-summary.json` has CSS box geometry and script hashes; screenshots align the reel grid using identical profile and settled symbols, not an equal-resolution 3D camera.

| Profile | Minimum label clearance per side before | After |
|---|---:|---:|
| 1280 desktop (screen fit zoom) | 27.78 px | 26.95 px |
| 390 touch | 7.95 px | 11.07 px |
| 320 touch | 0.95 px | 5.33 px |

No payout, money, accounts, RNG, probability, limits, receipt code, audio code or settlement changes. Engine simulation is not a prediction of individual play. Existing animations unchanged. Emulated mobile only, no physical phone, forced-colors hardware/assistive technology, full production mixer/audio, full game assembly or graphics CI, dense-scene/GPU/frame timing, or complete release certification tested. No claim of photorealism or hardware FPS.

## Reproduce and review
From checkout root, run `cd orbital-slots && npm test && node tools/build.mjs`. Verify rebuilt `index.html` equals committed output. From root: `node --test --test-name-pattern='Orbital Slots' test-slot-receipts.mjs`. With Python Playwright + Chromium installed, `ORBITAL_CANDIDATE=1 CHROMIUM_EXECUTABLE=/path/to/chromium python orbital-slots/test/presentation_browser.py . /tmp/orbital-after`; rerun from the pinned parent snapshot with the same test copied in and ORBITAL_CANDIDATE unset. The test copies exactly the checked-out HTML and screen-fit into a temporary loopback fixture; it never contacts production. Use the output images and JSON for paired review.

## Release and source coordination
Current main universe has 59 verified door IDs, same blob as previous ledger; Orbital is a separate non-door title linked in `axiom0-casino/floor/index.html` and copied into `orbital.html` by `deploy/build-casino.mjs`. Main engine AXIOM README and graphics license inventory inspected: this self-contained file does not import that engine, so forcing it into the page would be incompatible with its standalone design. No shared-engine edits. Main branch search for "orbital" returned zero branches, PR search only general #30 (other casino tables). Dedicated Don, #266 arsenal, #325 Long Swim, #322 NASA LRO asset and #292 aerospace SDK drafts left untouched; main Don manifest still lists no recordings; prior dedicated 29/230 accepted recordings unchanged, 201 remain. No new licensed assets or code dependencies imported during this portfolio rotation. The LRO and SDK keep their own review gates.

All 23 pinned main workflows parsed and reviewed; proposed branch and file paths match no push or PR workflow. Main-only Cloudflare, main/azure-* Azure, voices and the-don-release triggers excluded; monitor's workflow_run is tied to Cloudflare deploy, which this branch cannot trigger. Independent scheduled mutators are not invoked or modified. At time of review main's [Cloudflare run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52140883090) and [Azure run](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52140883064) failed. Full release gate remains HOLD, including shared engine repair #329. Next rotation in coverage.md.

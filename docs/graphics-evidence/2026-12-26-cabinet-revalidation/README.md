# Cabinet layout + bounded render-size revalidation — 2026-12-26 00:51 CST

**HOLD. NO MERGE OR DEPLOY.** [Existing draft #144](https://github.com/therealstablegenius/blueback-gaming/pull/144) (supersedes #130/#141) advanced from old candidate `8936dad8214be970419cb899ffae5e65fdad0c68` to runtime `97ecb0240eda2d3d9313db1f5d729e25516a0d32`, based on latest `d302f9a1235caba1702a371bc7ad68d6f824d252`. Both main and live manifest remained at that base at the end of the pass. Preserve all other workers' changes.

## Current live and code scope

Public GETs only: /, /casino-floor/index.html and /cabinet?mode=classic returned 200, and their SHA-256 hashes matched current live build.json. /stage.js and /app.js also matched its declared SHA-256, and /stage.css, /styles.css, /screen-fit.js were byte-identical to main tracked blobs. No public spins, deposits, payouts, logins, accounts, physical location, or backend write testing. Live smoke is **asset/document validation** only.

Candidate retains the previous draft's two HTML label-only substitutions plus a CSS-only, scoped, responsive grid. New width cap `min(100%, calc(108svh + 200px), 960px)` avoids expanding the stage unnecessarily on short wide screens. It uses the previous 108svh width budget plus space for side controls. The width/height and device-scale measurements below verify the layout; this is not a renderer optimization or a claim that smaller buffers equal faster rendering. The existing graphics-live CI workflow now includes public/cabinet.html and public/stage.css in its PR path filters, so those changes cannot silently omit this existing build/visual gate. Runtime code changed only these two files; no new assets or paid services. Original existing Blueback materials, symbols, geometry, voice links, game semantics, RNG, bets, wallet, payouts, auth, backend, doors, cards, dominoes, multiplayer and unrelated worlds unchanged by the patch.

CSS blob `4364f74a29572230a93d7c15437d72dadabd3bae`. HTML blob `58dd7be431bfc2252a26b9cfa039a40a64071f00`. Exact candidate source [graphics gate #51911138929](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51911138929) **PASS**, engine unit 2/2, full static casino build and visual 10/10 (I-70, Killa City, Ozark Dive, She Devil, engine smoke at 1280×720 and 390×844). This is a cross-scene visual regression, not full interactive certification or physical hardware.

## Method and paired cabinet baseline

AMD EPYC 9V74 80-core host model, ~10 GiB reported RAM, actual GPU unavailable; Chromium 158.0.8127.0, Node 24.24.0, ANGLE Vulkan SwiftShader/CPU software rasterizer. Browser muted; **no claimed actual listening**. Nine paired CSS viewport profiles below, DPR and touch/desktop emulation explicit. Disposable local demo store, external requests blocked, service workers disabled. The initial production-format cabinet build came from cd4558b61c9b (the subsequent #221 main delta was five airport-only files). Main runtime source matched; stage/app payloads matched live after stripping generated build-banner line. The independent local server used copied current main source; static cabinet HTML/CSS overridden only for paired versions. Initial read-only build asset links were subsequently materialized into the test folder when an unrelated worker rebuilt its checkout to the verified main. Same cabinet source/runtime payloads; generated IDs/timestamps differ, as visible in screenshots. Extra diagnostic ran after that pinning. Exact CSS differed by only an inert trailing blank line in initial pairs, removed before completion. Separate exact-head CI performed full build. Other workers and shared host load are uncertainty, not a controlled device benchmark.

**72 mode observations** (36 per version): all 3 core controls initially in viewport, hit-testable at center, and >=43.5 CSS px each dimension (rounded 44px target) in **24/36 before → 36/36 after**. All four modes independently improved from 6/9 to 9/9. Explicit demo/no-cash disclosure 0/36 → 36/36. Labels unclipped, status and reels visible 36/36 both, no horizontal overflow, zero sampled page exceptions/missing asset responses. All 18 local Royale receipts matched settled cost, return and net exactly; receipt tests 5/5 on current source and candidate HTML. No live wagers or dollars. The actual receipt is still accessed with Restore, not immediately in focused play; this can be improved in a future pass without changing balances or logic.

| CSS viewport, DPR/motion | Classic backing buffer pixels before → after | Pixel area Δ | Initial Spin bottom CSS px | Core fit (all 4 modes) |
|---|---|---:|---:|---|
| 568×320, DPR1 touch reduced | 282×84 → 260×92 | 1.0% | 378.4 → 288.2 | fail → pass |
| 844×390, DPR2 touch reduced | 353×102 → 301×113 | -5.5% | 381.0 → 272.8 | pass → pass |
| 480×320, DPR1 touch reduced | 282×79 → 214×87 | -16.4% | 351.0 → 268.2 | fail → pass |
| 667×375, DPR1 touch reduced | 338×98 → 292×108 | -4.8% | 376.3 → 272.8 | fail → pass |
| 1348×928, DPR1 desktop normal | 834×283 → 834×283 | 0.0% | 847.9 → 865.0 | pass → pass |
| 390×844, DPR1 touch reduced | 274×124 → 274×124 | 0.0% | 536.3 → 547.7 | pass → pass |
| 320×568, DPR2 touch reduced | 223×101 → 223×101 | 0.0% | 522.2 → 522.2 | pass → pass |
| 1024×560, DPR1 desktop normal | 523×147 → 403×156 | -18.2% | 524.1 → 326.1 | pass → pass |
| 1366×500, DPR1 desktop normal | 463×131 → 367×144 | -12.9% | 416.6 → 272.8 | pass → pass |

Wide landscape candidate buffer area now 34,013 pixels, 5.5% below current baseline (36,006) and 29.0% below previous draft (47,912). The 568×320 area is ~1.0% higher than current baseline, width lower and height higher. This is a measured layout/raster-size trade-off, not a timing win. Existing stage is still a stylized render with visibly soft reel symbols, especially against higher-DPR DOM text; no new PBR/geometry/HDR/physically based GI, temporal anti-aliasing or ray-tracing achievement.

Screenshots (existing original assets, no new asset licensing): [568 before](before-landscape-focused.jpg) / [after](after-landscape-focused.jpg); [844 before](before-wide-focused.jpg) / [after](after-wide-focused.jpg); [480 before](before-short-focused.jpg) / [after](after-short-focused.jpg); [receipt before](before-landscape-receipt.jpg) / [after](after-landscape-receipt.jpg). The local receipt results are independently generated demo fixtures, not matched game outcomes, so compare the label and layout only.

## Frame diagnostic and interaction

Same classic neutral frame fixture, 4 warmups + 10 synchronous stageFrame/gl.finish/1-pixel readback samples per layout per round, two rounds. Median / nearest-rank p95 (with n=10, p95 is max), milliseconds. No comparison to real GPU, continuous FPS or actual hardware input latency.

| Profile | Run 1 before → after p50 / p95 ms | Run 2 before → after p50 / p95 ms |
|---|---|---|
| 568×320 DPR1 | 17.35 / 23.4 → 15.00 / 35.3 | 17.00 / 24.2 → 22.50 / 96.9 |
| 844×390 DPR2 | 26.30 / 37.6 → 36.70 / 146.5 | 61.60 / 98.4 → 35.55 / 58.4 |

Mixed timing, significant tail spikes. In 568 profile run 2 candidate 96.9ms maximum, in 844 profile run 1 candidate 146.5ms maximum. Software target 16.67ms for 60 FPS not established; reduced pixel area did not consistently lower measured cost. Do not infer FPS or a statistical regression from 10 samples; prioritize a controlled GPU/device trace with real frame pacing. Candidate orientation portrait/back, +/− input, Escape Restore/Focus, 200% root-font enlargement (reachable by scrolling, not actual browser zoom), WebGL context loss with visible 2D fallback and recovered 3D: 4/4 candidate profile/round scenarios passed. Normal/reduced-motion preferences were selected; no assurance every animation is compliant. Actual screen reader, browser zoom, voice, end-to-end latency, sustained frame times, memory, low-end physical devices and multiplayer are U. Full release suite was started from a shared read-only current checkout but stopped when another worker changed it, so **not credited** as a pass. No SaaS certification this pass. Exact source build and graphics gate are credited separately.

## Per-game scorecard and industry benchmark

Scale 0 broken, 1 prototype, 2 coherent stylized, 3 convincing production quality, 4 demonstrated comparable leader, U unverified. M/G/L/A/C/I/UI/P/R = materials, geometry/scale, lighting, movement/animation, camera/effects, input/feel, UI/accessibility, performance, regression polish. Historic visual rubric not promoted; current static screenshot and controls support the existing stylized/UI assessments. Anatomy and georeferenced map fidelity N/A for cabinets, not portfolio-wide. Score 2/4 UI remains justified instead of 3 due focused receipt access, small lobby target, soft reels, and no real-device/screen-reader coverage.

| Mode | Historical M/G/L/A/C/I/UI/P/R | Current fit before → after | Current UI | Demo disclosure | Receipt evidence |
|---|---|---|---|---|---|
| Classic 777 | 2/2/2/U/2/2/2/U/2 | 6/9 → 9/9 | 2/4 | 9/9 | shared renderer unit only |
| Five reels, single line | 2/2/2/U/2/2/2/U/2 | 6/9 → 9/9 | 2/4 | 9/9 | shared renderer unit only |
| Five reels, five lines | 2/2/2/U/2/2/2/U/2 | 6/9 → 9/9 | 2/4 | 9/9 | shared renderer unit only |
| Blueback Royale | 2/2/2/U/2/2/2/U/2 | 6/9 → 9/9 | 2/4 | 9/9 | 18/18 local paired receipts |

Public genre references, revisited this pass: [FlowPlay Casino World](https://www.flowplay.com/games-casino-world) documents a free-to-play social casino with user city-building and group rooms; [Pragmatic Play Sweet Bonanza POP](https://www.pragmaticplay.com/en/games/sweet-bonanza-pop/) documents a distinct released 3×5 reel title. No third-party gameplay, purchases, accounts, real wagers or proprietary materials used. Broader feature sets are documented but not directly equivalent to Blueback's original modes. No comparable measurement of commercial titles from these public descriptions. Design requirements cross-reference [W3C enhanced 44px target](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html), [orientation](https://www.w3.org/WAI/WCAG22/Understanding/orientation), [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [resize text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html). No WCAG conformance claim from sampled controls only.

| Comparable category | Commercial status | Blueback observation / internal gap |
|---|---|---|
| Outperforming industry leaders | None proven | No method-matched competitor metrics |
| Comparable industry leaders | None proven | 44px internal sampled core target met, not global accessibility |
| Below industry leaders | None established with comparable measurement | Below aspirational photorealism and tail/60 FPS validation targets |
| Unverified: visual fidelity/animation/camera, anatomy N/A | U | Stylized screen, soft reels, no fresh actual motion/GI evidence |
| Unverified: depth/game-feel/responsiveness/input latency | U | Local mode and touch/keyboard checks, latency U |
| Unverified: frame time/stability/load/memory/device | U | Diagnostic table above, load not matched, memory/physical hardware U |
| Unverified: desktop/mobile control/navigation/onboarding | U | Core initial layout 36/36; receipt still requires Restore |
| Unverified: accessibility/audio | U | Motion emulation/context recovery only, no screen reader or listening |
| Unverified: demo/receipt/save/recovery/network/multiplayer/reliability | U | Local receipts and context recovery verified; production transactions, save, session recovery, network and multiplayer U |

## Reproduction and next gates

1. Build current baseline, copy dist-casino/cabinet.html and stage.css into evidence folder as baseline-built.html/baseline-stage.css. Apply only candidate files and build into an isolated assets folder. Run `CHROMIUM_EXECUTABLE_PATH=/path/to/chromium EVIDENCE_DIR=/path/to/evidence CABINET_ASSET_DIR=/path/to/build node deploy/test-cabinet-landscape.mjs`. Default 9 profiles. Run `node deploy/test-cabinet-landscape-extra.mjs` twice with same vars, no parallel load. Data: [paired raw observations](paired-report.json), [diagnostic 1](diagnostic-1.json), [diagnostic 2](diagnostic-2.json), [receipt tests](receipts.tap). 
2. P0 physical GPU desktop and real iOS/Android, 200%/400% browser zoom, actual screen reader, voice/Ezmerelda, complete interactive release/SaaS checks at exact current head. Use sustained p50/p95/p99 frame times and actual input latency, verify no unacceptable regressions. Current hold is intentional.
3. P1 clearer focused receipt entry and sharper original reel/material detail, calibrated exposure and adaptive native resolution only after actual performance trace. Preserve rules and boundaries.
4. [Coverage matrix](portfolio.md) updated, including explicit component rows. Rotate next Dominoes #196 and single-player/System Solitaire, then Oracle #145, Killa City, I-70/Diesel. Separate workers own street/feed/CSP changes. No merge/deploy this pass.
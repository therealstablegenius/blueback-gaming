# Cabinet short-landscape layout — 2026-12-24 18:55 CST

## Scope and release status

**HOLD; no merge/deploy.** Base `1b8879d87fb803c08243da2ca8521839ca0fbcaa`. Builds on [#141](https://github.com/therealstablegenius/blueback-gaming/pull/141)'s identical two HTML substitutions, and adds 22 lines of cabinet-only CSS in short landscape. Supersedes #141/#130; don't merge them separately. Runtime change only public/cabinet.html and public/stage.css. CSS grid puts reels/status and controls side-by-side instead of vertically stacked below the fold; labels, touch sizes, existing scrolling, status/proof, Restore, and reduced-motion behavior remain. It does not change game rules, bets, payout, wallet, RNG, auth, backend, Ezmerelda, active doors, table/card/dominoes/multiplayer, audio or assets. No real plays, external requests from tests, account, purchases or location.

### Current live and main
[Stability worker report #84](https://github.com/therealstablegenius/blueback-gaming/issues/84#issuecomment-8051181438) at 18:40–43: 144/144 sampled service and 20/20 browser checks, full live manifest matches base; deploy 413 and Azure 241 succeeded, [#142](https://github.com/therealstablegenius/blueback-gaming/issues/142) placeholder module release failure recovered before current build. Independent cabinet GET in this pass timed out in 3.006 s at connection establishment, HTTP 000/zero bytes. Not proof of downtime, no retry to avoid burden. No direct current live gameplay or underlying assets claimed. Previous [17:53 evidence](../2026-12-24-cabinet-validation/README.md) directly retrieved exact prior live cabinet. Current main changed quality/car modules, civic assets and room restart (other owners), not these cabinet files. No overlap with their work.

Local source parent `8d00b930d96e`; identical current-main tracked blob SHA for public/stage.css, screen-fit.js, cabinet.html, styles.css, stage.js, app.js, deploy/build-casino.mjs, src/machine.ts, local.mjs; repo comparison confirms no changes to graphics/table.js or its graphics/ dependencies. Candidate HTML blob `58dd7be431bfc2252a26b9cfa039a40a64071f00`, CSS blob `ab25daabf5a2fa8220afd63b4f9950d3e29bd87a`. Local full static build passed, engine 2/2, release 172/172, SaaS 5/5 and receipt Node 5/5. **Not exact full-current release or physical-device certification**; main unrelated differences were not imported into older local clone. Immutable candidate build protected from simultaneous release rebuilds.

## Dated per-mode evidence and comparable settings

AMD EPYC 9V74 80-core host, execution quota visible as 9 CPUs / ~9.7 GiB RAM, Node 24.24, Chromium 158.0.8127.0 headless, ANGLE Vulkan SwiftShader software WebGL. Desktop mouse/keyboard emulation normal motion; mobile emulation reduced-motion, touch, no physical phones/hardware GPU. Before baseline compiled HTML and stage CSS override only; after actual local server compiled files; no equivalent HTTP/CSP boot-time comparison. Fresh disposable memory-only store per profile/version. External requests aborted; browser muted, no actual listening.

Nine paired profiles × four mode selections = **72 observations total** (36 candidate). Three existing short landscape profiles failed fit before; repaired after. 24/36→36/36 modes with all three primary controls' bounding boxes fully inside initial viewport, hit-test center, width and height >=43.5 CSS px (rounded 44 px target); label/status/reel visible 36/36 both; explicit persistent demo-credit disclosure 0→36/36; no horizontal overflow in all observations or restored views; 18/18 exact local Royale demo receipts (cost/return/net checked against local response, both wins/losses). No page exceptions or failed sampled JS/CSS/HTML/image requests. No public wagering. Restore itemized receipts retain existing values and units.
 
| CSS viewport, DPR | Canvas before → candidate (px, Classic) | Initial Spin bottom, CSS px before → after | Fit |
|---|---|---:|---|
| 480×320, 1 | 282×79 → 214×87 | 351.0 → 268.2 | fail → pass |
| 568×320, 1 | 282×84 → 272×92 | 378.4 → 272.8 | fail → pass |
| 667×375, 1 | 338×98 → 326×108 | 376.3 → 272.8 | fail → pass |
| 844×390, 2 | 353×102 → 424×113 | 381.0 → 272.8 | pass → pass |
| 1348×928, 1 | 834×283 → 834×283 | 847.9 → 865.0 | pass → pass |
| 390×844, 1 | 274×124 → 274×124 | 536.3 → 547.7 | pass → pass |
| 320×568, 2 | 223×101 → 223×101 | 522.2 → 522.2 | pass → pass |
| 1024×560, 1 | 523×147 → 488×156 | 524.1 → 282.1 | pass → pass |
| 1366×500, 1 | 463×131 → 488×144 | 416.6 → 272.8 | pass → pass |

Screenshots (original existing art only): [568 before](before-landscape-focused.jpg), [568 after](after-landscape-focused.jpg), [480 before](before-short-focused.jpg), [480 after](after-short-focused.jpg), [five-reel after](after-568-five.jpg), [receipt before](before-landscape-receipt.jpg), [receipt after](after-landscape-receipt.jpg). Short-width dropdown text truncation pre-existing; no new visual claim beyond layout. Canvas dimensions vary; at 480 backing buffer area decreases ~16%; at 844 rises ~33%, which is a quality/performance trade-off. No new model/material/lighting asset, HDR or GI claim; visual fidelity unchanged.

### Interaction and performance diagnostic
Two full repeat passes at 568×320 DPR1 and 844×390 DPR2. Candidate actual app: select five-line, tap +/− 1→2→1, rotate portrait/back without reload, Escape Restore, Focus, enlarge root fonts to 200% (not browser zoom; initial control not in viewport but reachable with scroll, no horizontal overflow), WebGL context loss with visible 2D fallback then restored 3D. All four candidate profile/run scenarios passed; actual screen reader, physical touch, browser zoom and motion changes U. Reduced motion setting was selected, not a proof of all animation behavior.
 
10 synchronous render-only stageFrame + gl.finish + one pixel readback samples per variant, four warmups, same neutral Classic fixture, no ledger interaction. Nearest-rank p95 is MAX with only ten samples; no continuous FPS, GPU timer, end-to-end input latency or load benchmark. Round 1 overlapped local build/test load; round 2 ran after main tests, same browser and settings. Buffers differ, so this is layout cost comparison, not renderer speedup. Raw samples linked. 
 
| Profile | Round 1 p50 / p95 ms before → after | Round 2 p50 / p95 ms before → after |
|---|---|---|
| 568×320 | 17.7 / 45.6 → 33.3 / 54.9 | 16.85 / 37.5 → 17.15 / 36.5 |
| 844×390 | 23.55 / 44.0 → 32.15 / 133.9 | 15.45 / 38.4 → 20.35 / 35.8 |
 
Mixed cost evidence; more pixels at wide landscape, possible CPU/software overhead, variation between runs; not verified stable 60 FPS. Hold for real device + exact-head graphics gate and frame budget. No memory measurement. Readiness timestamps are single non-equivalent warm/cold observations, not speedup. Sources of uncertainty: emulation, SwiftShader, CPU load, raster buffer mismatch, hardware absent, n=10. 
 
## Scoring and industry benchmark
0 broken, 1 prototype, 2 coherent stylized, 3 convincing production, 4 comparable verified leader, U unverified. Shared historic cabinet M/G/L/A/C/I/UI/P/R (materials, geometry, lighting, motion, camera, input, UI, performance, polish): 2/2/2/U/2/2/2/U/2; not newly requalified. All four game modes UI 2/4→2/4 (proved objective fit improvement, existing tiny selector and larger-font scroll remain; 3 not justified). Actual receipts only Royale local demo. Anatomy/map fidelity N/A, individual fresh visual/animation, full depth/feel, latency, audio, save/recovery other than context recovery, network/multiplayer, memory and scalability U. 
 
Released references: [FlowPlay Casino World](https://www.flowplay.com/games-casino-world), [Pragmatic Play Sweet Bonanza POP](https://www.pragmaticplay.com/en/games/sweet-bonanza-pop/). Public descriptions document genre/three-reel browser mechanics; neither played under matched settings. No accounts/purchases. [WCAG orientation](https://www.w3.org/WAI/WCAG22/Understanding/orientation.html), [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) informed responsive treatment. Comparable to internal 44px target on sampled core controls; not global WCAG conformance. Relative commercial metrics: outperforming none, comparable none, below benchmark none established by matched tests, unverified all competitor actual gameplay/visuals/animation/latency/frame stability/load/memory/controls/onboarding/accessibility/audio/save/network/reliability/demo transparency. Below project 60 FPS verification target; significant player-visible internal fit win, no industry superiority assertion.

## Reproduce and gate 
Build current main baseline, copy dist-casino/cabinet.html to EVIDENCE_DIR/baseline-built.html, stage.css to baseline-stage.css. Apply candidate, rebuild, copy dist-casino to immutable folder separate from release tests. Run with existing authorized Chromium/Playwright:
`CABINET_ASSET_DIR=/path/to/immutable EVIDENCE_DIR=/path/to/evidence CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node deploy/test-cabinet-landscape.mjs` (nine default profiles), and `node deploy/test-cabinet-landscape-extra.mjs` with same vars, run twice after other tests. Test raw reports: [7-profile](report.json), [desktop short edges](edge-report.json), [diagnostic 1](extra-report.json), [diagnostic 2](repeat-report.json). Run exact current branch CI, full current-main regression, real desktop/mobile, 200/400% zoom where applicable, screen reader and actual audio/network; no merge/deploy until timing/regression safety verified. Previous #141 exact-head CI not returned by connector. Preserve all other workers' scope. [Portfolio coverage](portfolio.md); rotate Oracle Sanctum next, then card/dominoes and unverified titles.

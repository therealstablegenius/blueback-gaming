# Cabinet demo and receipt clarity — 2026-12-24 07:47 CST

**Release status:** HOLD; isolated draft only. Parent `a059f647fc84d45160ca82b2b456eb9a95c4e4a5`; change `e27dd04fce208286a7f8dc656b515b5bbbe09284`. No merge, deployment, wager, private account, purchase, audio changes, or backend changes. The command environment failed its connection handshake; public web retrieval of the live cabinet/health/build endpoints did not return their contents. This is not evidence of a site outage. Separate [repository monitor record](https://github.com/therealstablegenius/blueback-gaming/blob/a059f647fc84d45160ca82b2b456eb9a95c4e4a5/monitor-report.md) reports 07:29 CST health 200 DEMO_ONLY (~103 ms), homepage 200 (~69 ms), Truth Ave 200 (~61 ms), Killa City 200 (~144 ms), game-rules 200 (~59 ms), and non-upgrade world/ws GET 426 (~102 ms). These are another worker's single endpoint observations, not this worker's independent smoke, actual multiplayer, congestion measurements or game performance.

## Selected inventory and finding

All four variants share [cabinet HTML](https://github.com/therealstablegenius/blueback-gaming/blob/a059f647fc84d45160ca82b2b456eb9a95c4e4a5/public/cabinet.html), [stage CSS](https://github.com/therealstablegenius/blueback-gaming/blob/a059f647fc84d45160ca82b2b456eb9a95c4e4a5/public/stage.css), [stage controls](https://github.com/therealstablegenius/blueback-gaming/blob/a059f647fc84d45160ca82b2b456eb9a95c4e4a5/public/stage.js), and [app](https://github.com/therealstablegenius/blueback-gaming/blob/a059f647fc84d45160ca82b2b456eb9a95c4e4a5/public/app.js). The stage defaults to Focus, which hides header DEMO, side wallet notices, footer, intro, progressive disclosure, Ezmerelda guide, and full receipt; initialized status also changes as the game operates. A persistent visible statement of demo-only/no cash value is consequently absent from the source-visible balance readout. Full receipts remain available through Restore (or Escape); the existing cost, returned and net credits are unchanged. Source shows separate existing canvas fallback and stage-mounted 3D rendering; not verified in this pass.

Patch replaces the balance label with two textual lines **DEMO CREDITS / NO CASH VALUE**, in the existing readout (not transient status or hidden header), and adds DEMO CREDITS to the restored receipt heading. It changes no element IDs, control, stylesheet, script, wager, outcome, limits, rules, wallet, payout, proof, RNG, auth, audio, Ezmerelda, or backend. The same two changes apply to Classic 777 (`/cabinet?mode=classic`), Five Reels single (`mode=single`), Five Reels five line (`mode=five`), and Blueback Royale (`mode=royale`). No new assets; text authored in this pass, existing art and stage retained. **Tradeoff:** the balance label may take one extra line or wrap at compact widths, and focus still hides itemized receipt. No claim of improved visual fit or accessibility conformance until browser/assistive-tech verification.

## Scorecard and benchmark

Rubric unchanged from portfolio: 0 broken, 1 primitive, 2 coherent stylized/preproduction, 3 convincing production-quality, 4 demonstrably photoreal/industry-leading with comparable evidence, U unmeasured. Dimensions M/G/L/A/C/I/UI/P/R = materials, geometry/scale, light/reflection/atmosphere, character/motion, camera/staging, input/feel, UI, performance/load/memory/scalability, polish/regression. N/A for human anatomy in standalone cabinet. Current full-dimensional score cannot be assigned without a fresh rendered measurement. No composite average.

| Game | Current source score M/G/L/A/C/I/UI/P/R | Historical qualitative candidate (Dec 22; not revalidated) | Specific demo-label source check before → candidate |
|---|---|---|---|
| Classic 777 | U/U/U/U/U/U/U/U/U | 2/2/2/U/2/2/2/U/2 (shared cabinet) | Absent in persistent focus readout → present |
| Five Reels single | U/U/U/U/U/U/U/U/U | Shared cabinet; separate score U | Same |
| Five Reels five line | U/U/U/U/U/U/U/U/U | Shared cabinet; separate score U | Same |
| Blueback Royale | U/U/U/U/U/U/U/U/U | Shared cabinet; separate score U | Same |

Historical shared cabinet [Dec 22 evidence](../2026-12-22-cabinet/README.md): original curved reels/analytic normals, printed art, metal rails, physical material model, synthetic environment probe, no captured HDRI or physical GI. Existing discrete stops, not continuous physical roll. Historical Classic staged software draw+readback, AMD EPYC 9V74/Chromium ANGLE Vulkan SwiftShader, CSS desktop 1348×928 DPR1 (actual buffer 982×334 → 834×283): 64.3→61.8 ms; portrait 390×844 DPR1 (323×146 → 274×124): 19.7→13.3 ms; compact 320×568 DPR2 (526×238 → 223×101): 36.3→10.7 ms; high same 982×334 buffer 133.7 ms. Different buffers confound speed comparisons; synthetic isolated measurements, not FPS, physical GPU or current build. No new screenshot, listening, frame timing, load/memory, latency or device measurement available.

Genre/platform reference: FlowPlay's released [Casino World](https://www.flowplay.com/games-casino-world) describes social casino-style play and 40+ games; its [public web landing](https://www.casinoworld.com/fx/?env=casinoworld) clearly says no real-money prizes / gambling, and optional in-app purchases. Reference is documentation only; no account created and no session or spending. It establishes a disclosure reference, not an equivalent default in-game focus view, performance or AAA art benchmark. Blueback focus's persistent no-cash-value disclosure is below the desired explicit-disclosure criterion, not a measured comparison to that title's active game view. Relevant public techniques: [Three.js PBR material](https://threejs.org/docs/pages/MeshStandardMaterial.html), [WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) (historical references); [MDN canvas accessibility](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/canvas) motivates preserving semantic text rather than drawing critical labels; [WCAG 2.2](https://www.w3.org/TR/wcag/) requires reflow checks where applicable. None establish product conformance.

| Metric (all four variants unless noted) | Blueback evidence | Relative status |
|---|---|---|
| Visual fidelity, geometry, animation | Historical stage/canvas evidence; no new paired capture | U |
| Gameplay depth and feel | Four variants in source; no current run | U |
| Input, frame times, stability, load/memory | No physical or synthetic new runtime | U |
| Desktop/mobile controls and accessibility | Source keyboard focus, Restore/Escape, aria live and reduced-motion branch; no rendered reflow or screen reader | U |
| Onboarding, demo/receipt clarity | Source default focus hides notices; candidate preserves text; full receipt only Restore | U against competitor's actual in-game view |
| Audio | Existing source references untouched; no actual listening | U |
| Save/recovery, network/multiplayer and reliability | Separate shell monitor report only; no gameplay/session verification | U |
| Map fidelity | Not a georeferenced world | N/A |

Outperforming: none established. Comparable: none established under comparable methods. Below competitor: no directly comparable measurements. Unverified: all relative metrics above. This is a narrow, player-visible UX candidate, not a photorealism upgrade.

## Evidence and reproducible gates

Executed in tool JavaScript, not Node on a checked-out repo: all ten source assertions listed by [verify-source.mjs](verify-source.mjs) returned PASS and the inverse of exactly the two text substitutions reproduced the original HTML byte-for-byte as represented by the UTF-8 connector. Source test results:
- PASS — Persistent balance disclosure is real DOM text
- PASS — Balance, return and total bet remain distinct
- PASS — Focus is default for cabinet
- PASS — Focus hides old disclosures and not readouts in the named hide list
- PASS — No direct focus readout hide rule found
- PASS — Restore affordance and Escape handler retained
- PASS — Receipt specifies demo units and retains existing fields
- PASS — All four existing cabinet modes retained
- PASS — Changing status or balance does not replace persistent label
- PASS — Existing reduced motion branch retained
- PASS — Exact inverse patch reproduces parent (no other bytes changed)

To reproduce on a checkout: `node docs/graphics-evidence/2026-12-24-cabinet-demo-disclosure/verify-source.mjs`. Full Node build, existing regression suites and physical/browser tests **not executed this pass**. Before merge:
1. Sync latest main, compare cabinet and styles/JS against parent, resolve only with separate worker coordination; run existing `npm run build:casino`, `npm run verify:saas` and cabinet/table regression tests as described in Dec 22 evidence. Check exact candidate assets.
2. In isolated disposable local demo only (no real wager/account), load all four mode URLs. At 1348x928 DPR1, 390x844 DPR1, 320x568 DPR2, 568x320 DPR1, verify default focus text remains visible and fully legible; test initial, ready, changing status, simulated completion/retry, Restore/Escape, exact old receipt values and no new overflow. Capture matched before/after PNGs at same viewport, device/quality and reduced motion. Check keyboard screen reader focus, 400% zoom/reflow, touch buttons and motion setting. Existing voice, doors, cards/dominoes, multiplayer and all other regression gates unchanged.
3. Compare current desktop and mobile frame-time traces with matched hardware and resolution (warm 60s loop; p50/p95/p99, actual GPU/browser, buffer, memory scope and load), separately capture input-to-present latency in a controlled fixture. Target 16.67ms frame budget on capable physical devices, no guarantee. Assess competitor only with open comparable no-purchase/no-private-account methods.
4. Hold unless benefit and regression safety established. After authorized Cloudflare path, verify live build/asset hashes and idle no-transaction smoke.

## Prioritized backlog / rotation

P0: resolve execution environment and finish browser/full release checks for held hallway, I-70, arena and this candidate; do not combine untested patches. P1: explicit itemized receipt access in focused view (measure layout first), physical reel motion tied only to authoritative stops, original credible material/detail, calibrated physically plausible lighting, true device profiling. Rotate to solitaire/card/dominoes and unverified original worlds; georeferenced city/traffic outside scope coordinate with appropriate worker. The [portfolio matrix](portfolio.md) retains 90 route/alias records, not 90 certified unique games. 

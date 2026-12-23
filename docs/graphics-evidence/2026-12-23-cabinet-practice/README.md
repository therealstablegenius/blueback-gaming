# Classic 777 practice cabinet · December 23, 2026 CST

The live cabinet opened as HTML, and the production stage.css bytes matched the baseline tested here. Health responded in DEMO_ONLY mode and the open-table endpoint returned JSON. This pass used only public GETs on the live site. All completed spins below used disposable loopback demo balances. [Live cabinet](https://bluebackgaming.com/cabinet?mode=classic) · [Source baseline 9eefe20](https://github.com/therealstablegenius/blueback-gaming/commit/9eefe201332cfa25f1f82af269ff44bd2f258636).

## Verified player issue

The root cabinet opens in Focus mode. It hid the full receipt, header badge and legal footer. The initial Ready message disclosed no cash value. The status replaced it with the result after play, leaving no persistent disclosure beside Spin and no itemized wager, credit return or net change. In the candidate, a compact receipt stays in place before, during and after play. It names the unit and no cash value, and the existing status message gives wager, return and net. The Spin action references the notice in the accessibility tree. The focused compact layout reduces cabinet heading and reel height to keep the whole button in view. The established models, materials, animations and audio are reused.

| View | Baseline | Candidate |
|---|---|---|
| 1280 × 720 desktop | [Ready](before-desktop-ready.jpg) · [Settled](before-desktop-result.jpg) | [Ready](after-desktop-ready.jpg) · [Settled](after-desktop-result.jpg) |
| 390 × 844 touch | [Ready](before-touch-ready.jpg) · [Settled](before-touch-result.jpg) | [Ready](after-touch-ready.jpg) · [Settled](after-touch-result.jpg) |
| 320 × 568 touch | [Ready](before-compact-ready.jpg) · [Settled](before-compact-result.jpg) | [Ready](after-compact-ready.jpg) · [Settled](after-compact-result.jpg) |

The browser runs use the standard cabinet entry and original local API. Generated reel stops may differ between runs. After each completed spin, compare the three visible receipt values with the returned demo transaction and confirm signed net. Then change cabinet variant and exit Focus. Confirm that the previous spin clears, the disclosure stays, and the regular receipt remains visible. The status role is tested as a browser accessibility property. Screen reader speech and actual listening remain unverified. [W3C status-message guidance](https://www.w3.org/WAI/WCAG21/Understanding/status-messages.html).

## Dated scorecard and released peer

Each dimension uses 0 for unusable, 1 for prototype or material defect, 2 for coherent stylization, 3 for convincing production quality within the tested slice and 4 for measured leadership on comparable equipment. U means unverified. [Portfolio criteria](../../graphics-quality-baseline.md).

| Dimension | Baseline → candidate | Evidence and limit |
|---|---|---|
| Materials | 2 → 2 | Rendered symbol ink, metallic trim and contrast hold under the sampled lighting. Material response is stylized and the close trim lacks fine wear. |
| Geometry and scale | 2 → 2 | Three curved reels have legible symbols. Exterior, doors and a routed walk-up were outside this cabinet test. |
| Lighting and atmosphere | 2 → 2 | Clear cabinet fill, simple highlight response. Physically measured reflections and indirect lighting U. |
| Character anatomy and animation | U | No character rig in the root cabinet. The existing audio host is separate. |
| Camera, animation and staging | 2 → 2 | Stable closeup and tested reduced-motion result display. Smaller compact reels trade some screen area for the fully visible action and receipt. |
| Game feel and input | 2 → 2 | Desktop Enter and two emulated touch profiles produced complete demo spins. Input-to-display latency and full play depth U. |
| UI integration and legibility | 1 → 3 | Persistent disclosure and itemized credits across three sizes. Cabinet menu text can truncate at 320 px. Actual assistive technology U. |
| Frame pacing, load and memory | U | Short idle software samples only. GPU hardware, full reel animation intervals, live load, memory and device scalability U. |
| Polish and recovery | 1 → 2 | Existing Focus control and variant change preserve the disclosure and clear stale receipt. Lost replies, recovery and two-player behavior U for this run. |

| Comparison | Outperforming | Comparable by documented feature | Below reference | Unverified |
|---|---|---|---|---|
| Classic 777 and Slotomania browser edition | None established on a matched run | Browser slots with an amusement-only player experience and no cash prizes from play | Slotomania documents broader machine selection. This pass covers one Blueback root machine and tests switching variants, so the whole Blueback catalogue was not ranked. | Peer receipt layout, account-free entry, art, motion, gameplay depth, frame and input performance, accessibility, listening, memory, save, recovery and network behavior. |

Peer comparison uses the published product description only. No peer gameplay, login, purchases or wagers were used. Paytable and receipt clarity are the relevant test surfaces. No relative FPS or art claim. [Slotomania official product details](https://www.slotomania.com/about/slotomania/).

## Reproduction

Node 24.24.0, Chromium via Playwright, Linux AMD EPYC 9V74 host and ANGLE SwiftShader Vulkan. DPR 1. Desktop uses the normal motion setting. Touch profiles use reduced-motion emulation. Each profile and version gets an independent browser context and fresh disposable server, with no external media fetched. Ready duration covers navigation to an enabled local Spin button. The frame sample uses 30 sorted animation callback intervals after five warmups with the settled preview at rest before play. It measures browser callback cadence. It does not measure actual display frames or spin performance.

```sh
npm run build:casino
baseline="$(mktemp -d)"
for file in cabinet.html app.js styles.css stage.css; do
  git show "9eefe20:public/$file" > "$baseline/$file"
done
BASELINE_DIR="$baseline" node deploy/test-cabinet-practice-receipt.mjs
node --test test-slot-receipts.mjs deploy/test-cabinet-reels.mjs
npm run verify:saas
```

Set CHROMIUM_EXECUTABLE_PATH or PLAYWRIGHT_MODULE where needed. [Raw comparison](receipt-results.json). Values below are before → candidate.

| Profile | Receipt height in CSS pixels | Spin button bottom in CSS pixels | Local ready ms | Idle callback P95 ms |
|---|---:|---:|---:|---:|
| Desktop 1280 × 720 | 0 → 97 | 684 → 694 | 1,254 → 881 | 16.7 → 16.8 |
| Touch 390 × 844 | 0 → 92 | 536 → 652 | 850 → 624 | 33.3 → 16.8 |
| Touch 320 × 568 | 0 → 92 | 503 → 560 | 781 → 892 | 16.7 → 16.7 |

All six spins in this sample returned zero on one credit wagered, and all displayed the correct −1 net. Unit tests inject additional settled partial, even and positive outcomes into the renderer. Candidate Spin targets measured 403 × 74, 167 × 74 and 137 × 85 CSS pixels respectively. All three fit the tested initial viewport with no horizontal overflow. The startup samples are single runs in a fixed before/after order on a software-rendered host, so cache and host scheduling can affect them. No latency win or sustained 60 FPS claim.

At 17:50 the sampled live build matched 9eefe20. Public health, root cabinet, Truth Ave, Prospect, Killa City, Slaughterhouse 9 and Show Me the Dark returned their expected JSON/HTML content types. The [production monitor on this build](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51466900818/job/159046936655) passed 36 service checks and five browser launches. Arena needed 37.5 seconds to its first wave in that harness. The hallway and walk reported an embedded YouTube warning. Games outside that smoke have HTTP or source evidence only.

## Portfolio rotation

[Historical full portfolio matrix](https://github.com/therealstablegenius/blueback-gaming/blob/02251b0a57bf1a57756b4ea79907608de4ae3207/docs/industry-benchmark-coverage.md) · [Current audit ledger](../../graphics-quality-baseline.md) · [I-70 control audit](https://github.com/therealstablegenius/blueback-gaming/blob/8295459ddc77eedc30cec94f0bc878bb926502be/docs/graphics-evidence/2026-12-23-i70-control-release/README.md).

| Mobile/desktop coverage | This pass | Priority |
|---|---|---|
| Cabinet root | Visual and interaction tests above | Extend to short landscape and assistive technology, then compare cabinet trim and night reflections on hardware |
| Oracle Classic, standalone slots, Orbital | Receipt calculation tests. No new playable visual sampling | Apply the same accessibility check to each distinct receipt layout |
| Blackjack, cards, dominoes | Blackjack guest entry in the public monitor. Full card and domino sessions U | Play the local practice loops and check touch contact, result disclosure and Ezmerelda captions |
| Truth Ave / Prospect | Current source restores seven Truth Ave episodes while keeping six distinct Prospect jobs. Monitor covers one Truth Ave launch | Test separate scenario entry and local progression. Street and landmark fidelity U |
| Hallway and walk | Monitor counts doors and draws the scene | Verify every route transition and contextual controls |
| Killa City Arena | Monitor reaches wave one | Time spawn readiness and audit effects under low detail |
| Slaughterhouse 9 | Source has an Act I route and upcoming act schedule | Separate visual, onboarding, terrain and accessibility audit when rotating |
| Show Me the Dark | Night 4 is present in current source | Sample the new game's lighting and scene startup |
| I-70, Estates and remaining earlier matrix | No new quality scores | Retain prior evidence and rotate to oldest coverage after casino inputs and arena |

No mechanical, economic or server changes are part of the candidate. No production release was made in this pass.

The staged release build and verify:saas passed 266 root tests, 51 nested tests, 155 release tests and 5 SaaS tests, with 22 mock Peer Pay checks and the local demo. Two additional reel marker tests passed. The three responsive pairs above completed without script errors. The isolated branch is current against the observed main and the live Cloudflare build. The earlier production outage remains with the stability owners.

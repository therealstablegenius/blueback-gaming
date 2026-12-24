# Three Card Poker and Pai Gow — graphics/UX pass, December 23, 2026 (CST)

**Status: tested isolated candidate; production blocked.** Baseline main `f51fd4df0aa36af84dca44823aef321cca374043` matched the live build at the initial check. Live health returned DEMO_ONLY and the selected room shells and JS/CSS returned HTTP 200; room JS differs from source only by its generated first-line build stamp. Main advanced during validation to `36f1e435c0e52d5249a293bd3ee7396213374052` (remote ref query); the new main has not been certified by these tests. No production release, real play, account creation, payment, real wagering, backend edit or asset purchase.

## Findings and improvements

* Pai Gow: version updates from the other seat previously erased the local two-card low hand, and rerender removed keyboard focus. Retain only a still-editable, exact same room/seat/round/seven-card order split. Preserve card focus using a stable identity, native pressed state and accessible text. Label both low and high cards; lock unavailable actions including pending/paused or already committed hands. The exact selected indexes are passed to the existing action envelope at its latest version. This does not change game rules or the authoritative server.
* Three Card: distinguish the current hidden dealer from the actual completed hand; render previous own/dealer cards and hand names, dealer qualification, decision and net practice chips. Both Play and Fold remain available even if the legal recommendation suggests just one. Completed view reveals only the player's own settled cards and dealer. Compact side-by-side cards improve access to the existing controls, including tiny-phone sizing. No external assets; original existing card glyphs, CSS, DOM and game art retained. Audio, Ezmerelda, RNG, wallet, payout, auth, game rules and multiplayer transport unchanged.

## Controlled evidence

Actual Chromium 158.0.8127.0, Linux virtual AMD EPYC 9V74 runner, headless software rendering (`--disable-gpu`), DPR=1; 1280×720 keyboard/pointer and 390×844 / 320×568 touch emulation; reduced motion set to reduce. No physical phone or discrete GPU. Real room HTML/JS/CSS and browser accessibility tree, with scripted transport/state fixtures and no network other than public read-only smoke separately. Screenshots are room-play crops, not 3D geometry or real player records. Reproduce with `python deploy/test-pai-gow-ui.py --root . --chromium /path/to/chromium --output /tmp/pai`; add `--profile desktop|phone|small` for separate processes. For baseline extract the four UI source files plus lobby.css from the exact parent into a separate public folder. Candidate built verification uses the built output in the same fixture layout; the phone rerun used final candidate source following a screenshot timeout. Candidate build passed. Use `--benchmark` only for the synthetic DOM exercise.

| Profile | Pai Gow before → after | Three Card before → after | Three Card controls top relative to room before → after |
|---|---:|---:|---:|
| 1280×720 | 17/34 → 34/34 | 8/12 → 12/12 | 819 → 707.7 px |
| 390×844 | 16/34 → 34/34 | 8/12 → 12/12 | 718.5 → 653.2 px |
| 320×568 | 16/34 → 34/34 | 8/12 → 12/12 | 846 → 772.7 px |
| Total | 49/102 → 102/102 | 24/36 → 36/36 | 111.3 / 65.3 / 73.3 px less scrolling respectively |

These checks are feature assertions, not a market-quality percentage. Pai Gow labels add vertical space; that is an intentional readability tradeoff. No horizontal overflow in the tested layout. No benchmark claim for FPS or end-to-end latency. A desktop-only matched 20-sample synthetic synchronous DOM rerender plus layout flush after six warmups yielded median Pai Gow 1.0→1.6 ms and Three Card 1.4→1.0 ms. This is a small, noisy single-run CPU observation on a virtual machine, not a statistically repeatable performance improvement or GPU measurement. No matched final mobile timing sample (baseline phone benchmark encountered screenshot instability; final phone did not run the timing). Heap snapshots in raw JSON are fixture-only and not a peak memory or device budget measure.

| Screen | Pai Gow | Three Card |
|---|---|---|
| Desktop | [before](before-pai-gow-desktop.jpg) / [after](after-pai-gow-desktop.jpg) | [before](before-three-card-desktop.jpg) / [after](after-three-card-desktop.jpg) |
| Phone | [before](before-pai-gow-phone.jpg) / [after](after-pai-gow-phone.jpg) | [before](before-three-card-phone.jpg) / [after](after-three-card-phone.jpg) |
| Small phone | [before](before-pai-gow-small.jpg) / [after](after-pai-gow-small.jpg) | [before](before-three-card-small.jpg) / [after](after-three-card-small.jpg) |

## Industry comparison and gaming quality rubric

Primary, publicly documented same-genre browser peers: Wizard of Odds [Pai Gow Poker free game](https://wizardofodds.com/play/pai-gow-poker/) and [Three Card Poker free game](https://wizardofodds.com/play/three-card-poker/). Reference rules/features only, no matched runtime measurements or wagering. WAI-ARIA [button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) for native toggle semantics. Visual craft standards for separate 3D rotation: [Epic Lumen performance guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-performance-guide-for-unreal-engine), [Khronos KTX](https://www.khronos.org/ktx/). These are reference techniques, not features Blueback is proven to implement.

| Category | Pai Gow | Three Card |
|---|---|---|
| Documented mechanic / choices | Comparable at basic two/five split plus house-way | Comparable at basic Play/Fold and dealer qualification |
| Genre feature depth | Below documented peer feature breadth (joker/banking variations); intentionally different original rules | Below documented peer breadth (optional strategy warnings/Pairplus); not a bug or authorization to add wagers |
| Visual fidelity / animation, environment, character scale, PBR light, camera | Unverified | Unverified |
| Input feel / accessibility | Better than Blueback baseline in exact-split continuity/focus/low-high disclosure, native toggle; external comparison unverified | Better than baseline in practice wording, receipt clarity/scroll distance, manual choice preserved; external comparison unverified |
| Comparative latency/frame times/stability, load/peak memory | Unverified (synthetic DOM only) | Unverified (synthetic DOM only) |
| Onboarding/navigation, audio/listening, save/recovery, live network/multiplayer reliability | Unverified; simulated poll, pause, commit/retry only | Unverified; simulated decision and result only |
| Outperforming industry leaders | None verified | None verified |

Scores use 0 broken, 1 primitive, 2 coherent stylized/preproduction, 3 convincing production quality, 4 empirically industry-leading, U unverified. Dimensions M materials/G geometry/L lighting/A animation/C camera/I input/UI legibility/P hardware performance/R polish. No averaging U. Pai Gow U/U/U/U/U/1/1/U/1 → U/U/U/U/U/2/2/U/2; Three Card U/U/U/U/U/2/1/U/1 → U/U/U/U/U/2/2/U/2. Limited scoped UI ratings; not an aggregate game score, much less photorealism. No georeferenced worlds were traversed; no real locations obtained.

## Release gate

Full root retry and serial test runs did not complete cleanly: serial result 271/272; isolated KC map and STL Nights tests were terminated with SIGKILL. Other suites and build passed as listed in verification.md. 3D visual suite had browser page crashes on the constrained runner; this is unavailable evidence, not proof that the game itself crashed on actual player hardware. No deployment until current main is synced, full regression and 3D route checks pass, and the existing authorized Cloudflare release can be verified. Coordinate resource/release follow-up with reliability worker. No manual push to main or deployment trigger.

See [portfolio route and rotation snapshot](portfolio.md); [public read-only HTTP log](live-curl.txt); baseline and final per-profile machine-readable JSON.

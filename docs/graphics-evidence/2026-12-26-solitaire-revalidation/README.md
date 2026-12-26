# Silver Solitaire gesture and accessibility revalidation — 2026-12-26 CST

**Release state: HOLD.** This pass revisits existing draft #131 instead of starting a duplicate; Floor Dominoes #196 is already on main. Parent and live build: `c1bdf4d7326f404109bbac7c988d2b9ca3b8c56f`. Public GETs: standalone Solitaire HTML, JS, CSS, rules/platform, room mode menu, floor lobby, Floor Dominoes JS/CSS and new Operating Room. Live standalone game/rules/platform are byte-identical to corresponding source (the local extraction added an extra terminating newline). Built HTML/CSS includes the established mode-back link, no-wager note and reduced-motion override. Live Floor Dominoes SHA-256 `fcfb504c8583517c0e19cb28220699a1c10197562e121ca324ae365c2cbbfac4` and lobby SHA-256 `83a3c0c350b85e2dbb0863712ade2d3ba51c76c105c6963283edae1e43eeefba` match production manifest. The live JS contains normal double-six pip positions and accessible tile labels. No live gameplay sessions or money transactions.

## Scoped change
- Preserve the first pointer until release/cancellation; clear every dragging class and reset visual positions on pointercancel or genuine loss of board capture, without committing a move. Ignore other pointer IDs. Stock captured; off-board release aborts.
- Preserve Space's native button activation (Hint, Undo, etc.) when focus is on a control, instead of inadvertently drawing a stock card.
- In reduced-motion mode, the source card and destination retain a static gold hint outline, rather than losing the source cue when animation is suppressed.
- No rules.js, RNG, legal move checks, score, wallet, auth, backend, system/friend match, Ezmerelda, audio, maps or other scenes altered. Assets original existing CSS/DOM only, zero added costs.

## Evidence and limitations
- Paired actual Chromium 158.0.8127.0, headless, AMD EPYC 9V74 virtual CPU, about 9.7 GiB visible RAM, software rendering; DPR 1. 1280×720 desktop mouse/default motion; 390×844, 320×568 and 568×320 CDP touch/reduced-motion emulations. No physical phone, GPU, actual listening or input-to-photon device. Read-only copied live assets served from ephemeral local HTTP, candidate overrides only JS and added source CSS. Test-only ordered deck, actual game rules. No SDK, accounts, external traffic or public actions.
- 9/9 original rules unit tests passed. First paired browser run 16/38 base and 34/38 candidate. Investigation identified two harness artifacts: screenshot duration exceeded the 1.5-second hint timeout; CDP partial touchEnd ended the owner rather than the second touch. Both corrected in the test. Corrected paired run: **16/38 baseline → 38/38 candidate**. Each of the 22 previously failing observations now passes: cancellation 4/4, actual board capture loss 4/4, stock off-board abort 4/4, focused Space/Hint 4/4, second touch isolation 3/3, static reduced-motion hint 3/3. Normal tap/undo, legal drag, stock/save/reload and screen bounds 16/16 unchanged. See results.json and screenshot pairs. Never treat harness artifacts as app regressions.
- CI workflow [51918669558](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51918669558) runs actual current build, portals/full/release/SaaS/engine tests, paired built asset smoke, existing local mode/system regression, and visual suite. Do not merge until successful evidence and release safety; actual hardware/assistive tech not exercised. 
- Reproduce: `npm run build:casino`; construct pinned base as workflow describes; `BASELINE_ASSET_DIR=/tmp/solitaire-before CANDIDATE_ASSET_DIR=dist-casino/casino-floor/solitaire PLAYWRIGHT_MODULE=... node deploy/check-solitaire-pointer-browser.mjs`. All results and screenshot pairs from local test recorded separately.

## Comparative scorecard
Scoring per dimension: 0 broken, 1 severe, 2 visible deficit, 3 usable, 4 measured polished, 5 measured leader-equivalent or above, U not verified. No composite while major dimensions unverified. B = below documented feature scope, C = comparable measured, O = outperforming measured, U = unverified comparison. No C/O claims. Genre peer [Microsoft Solitaire Collection, official released PC title](https://www.xbox.com/en-us/games/store/Microsoft-Solitaire-Collection/9WZDNCRFHWD2) documents five variants, progression, challenges, achievements and cross-device saves. Browser tabletop reference [Tabletopia](https://help.tabletopia.com/knowledge-base/actions-with-game-objects/) documents component manipulation and multiple camera views. These are feature comparisons only, no like-device runtime for the references. [W3C pointer cancellation and motion guidance](https://www.w3.org/TR/WCAG22/) and [motion from interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions) are design references, not conformance certification.

| Dimension | Silver Solitaire baseline → candidate | Floor Dominoes current | Comparative status / next work |
|---|---|---|---|
| Material/geometry/lighting, reflection, atmosphere | 2→2, original 2D graphical cards; no 3D PBR or GI | 2 provisional source only; canonical tile faces, no same-pass view | B on documented Tabletopia camera/3D feature range only; visual parity U |
| Camera/cinematic/post effects | 2→2 fixed screen | U | B vs documented tabletop camera breadth; no copy |
| Character anatomy/rig/animation/audio | N/A avatar in solo; card motion and audio unchanged except static hint, sound U | U; voice and house opponent unchanged | U, actual listening absent |
| Input, responsiveness, animation | 2→3, cancellation/stock/capture recovery, focused Space and secondary touch verified over four configurations | U runtime | U peer latency, need physical mobile |
| Legibility/UI/navigation/onboarding | 2→3, reduced-motion source and destination cue; mode button on live shell | 2 source-only pips/labels and AI/practice disclosure | U peer comparison; full keyboard card navigation still absent, no screenreader; all five HUD buttons 34px high in all four profiles, below 44px internal target |
| Depth/controls | 3→3; classic Draw 1/3, hint, undo, tap and drag; existing system and friend modes unchanged | Classic/All Fives source, gameplay U | B vs Microsoft's documented variants/challenges/progression and Tabletopia object controls |
| Load, frame pacing, input latency, memory, scaling | U hardware / peer; software local layout and interactions only | U | U, instrument active graphics later; target stable 60 FPS on capable GPU, no claim |
| Save and recovery | 3→3 local save/reload observed; no account | U | B vs documented cloud saves on Microsoft title; local parity only |
| Network, multiplayer, reliability | U system/friend; local solo isolated | U, floor practice only source-confirmed | U; no public room creations or personal accounts |
| Demo/receipt safeguards | Live no-wager note and mode menu confirmed; no new settlement actions | Live text discloses practice/house AI; receipts N/A | U, separate actual demo receipt verification on cabinet pass |
| Map fidelity | N/A | N/A | N/A |

Portfolio updated to 113 route/component/adjacent portal rows plus 10 nested component rows. New Operating Room Simulator aliases are not new distinct games. Priority after this pass: Oracle #145; Killa City #137; I-70/Diesel #177/#174; new Operating Room and Floor Dominoes runtime; longest-unverified routes. Do not merge older #146 separately. No industry-superiority claim.

Historical Floor Dominoes verification: [paired gate 51861201596](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51861201596), [graphics gate 51861201671](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51861201671), and [Cloudflare deploy 51861697429](https://github.com/therealstablegenius/blueback-gaming/actions/runs/51861697429) all completed successfully on #196. This pass confirmed serving assets, not recertified gameplay.

## Local browser diagnostics (not FPS or peer benchmark)
Three fresh contexts per side at each viewport, alternating before/after order. Each collects 60 idle requestAnimationFrame intervals, one actual stock action from pointerup to next rAF, loadEventEnd (localhost, not live CDN), and coarse browser JS heap. All 12 draws made one move. Median of 3 runs:

| Local diagnostic | Desktop 1280×720 before → after | Portrait touch 390×844 before → after |
|---|---:|---:|
| Navigation load event (ms) | 92.5 → 135.7 | 148.4 → 171.7 |
| Median idle rAF interval (ms) | 16.7 → 16.7 | 16.7 → 16.7 |
| Median run p95 idle rAF interval (ms) | 16.8 → 16.8 | 16.8 → 16.8 |
| Median pointerup to next rAF (ms) | 10.1 → 11.0 | 14.3 → 25.7 |
| Coarsely rounded JS heap (bytes) | 10,000,000 → 10,000,000 | 10,000,000 → 10,000,000 |

The worst reported idle interval in individual desktop runs was 1.85s baseline / 2.00s candidate; candidate portrait pointerup-to-next-rAF reached 125.4ms. Sample small, virtual shared CPU scheduling/noise large. No performance gain and no stable 60 FPS claim, no causal timing regression claim from this sample. **Release hold** for mixed timing and missing physical-device, full integrated and comparative evidence. Browser rAF callbacks are not presented frames; pointerup-to-next-rAF excludes physical input, compositor and display latency. Heap counts are not process or GPU memory. Reproduction script and raw JSON are included; no real commercial peer timing obtained.

Runtime draft commit `231cbfdf76b94652f9249f4b68c6725f401f46dc`; candidate JS blob `198dc554b56910a66e21f1e3295139068572b1ab` and source CSS blob `6863be9ca600b770fa1fab336ef0fec883198f27` match tested files. Source base game blob `94cab91376f44c835614c3f31ab99c140ad3eae8` equals production game.js blob. The later evidence commit changes documentation/test diagnostic only. No live publication.

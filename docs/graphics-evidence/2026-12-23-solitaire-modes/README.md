# Silver Solitaire — mode choice and game feel (2026-12-23 CST)

## Scope and baseline
Current production and main at the start of the pass: `404c867857bb8320229f48a6088ece07a541bf06`, live health 200 DEMO_ONLY, prior Cloudflare run 51474869297 confirmed successful. [Baseline build](https://github.com/therealstablegenius/blueback-gaming/tree/404c867857bb8320229f48a6088ece07a541bf06). The live room's HTML and JS matched its build manifest, CSS matched the Git source byte-for-byte. Baseline navigation called a two-board race "solo." It had no playable standalone room entry, and neither race choice was fully visible in the initial viewport at any tested size. The source already contained a plain browser Klondike game under portal/solitaire, so the candidate ships that game rather than changing the dealer or inventing another rules engine. Original source asset provenance: portal/solitaire, commit 7dd14dd. No new assets or licenses, music, voice, costs, real wagers, auth, wallet, payouts, RNG or server rules changed. The race and invitations remain intact. [Existing portfolio inventory and scoring rubric](../../graphics-quality-baseline.md) remains authoritative for other games; this is the separately scored Solitaire row, not new coverage of other worlds.

## Actual controlled comparison
Loopback, disposable in-memory MachineCore, baseline live room HTML/JS/CSS fetched with public GET and substituted into the same local built assets. No production API writes. Chromium 158.0.8127.0 Linux on AMD EPYC 9V74, ANGLE Vulkan SwiftShader software renderer, DPR 1, reduced motion, muted playback, no external requests/media, service worker blocked. Fresh browser contexts, one run each. "Visible" requires full vertical bounds in viewport plus center hit-testing. Idle rAF measures JS callback cadence, not actual GPU render throughput.

| View / canvas (px) | Fully visible choices before → after | First-choice top before → after (px) | Menu-ready ms before → after | Menu rAF p95 ms before → after (30 samples) | Solo ready ms / idle rAF p95 (60 samples) |
|---|---:|---:|---:|---:|---:|
| Desktop 1280×720 / 980×230 | 0/2 → 3/3 | 731.6 → 222 | 814 → 439 | 83.3 → 66.7 | 603 / 16.7 |
| Touch portrait 390×844 / 390×144 | 0/2 → 3/3 | 814.3 → 281 | 457 → 679 | 49.9 → 16.8 | 542 / 16.7 |
| Touch compact 320×568 / 320×130 | 0/2 → 3/3 | 800 → 313 | 529 → 493 | 16.8 → 16.8 | 506 / 16.8 |

All three candidate mode actions are 44 CSS px tall, hit-testable and fully visible at initial scroll. No horizontal overflow and no page errors. Candidate solo page documents/modules/styles total 31,435 decoded bytes (1,930 HTML + 29,505 resources); network compression and real cellular load not measured. Chromium performance.memory reported a coarse 10,000,000 bytes in every solo scenario, not reliable measured memory, so memory remains U. The menu-ready local timing includes preview renderer initialization and is noisy; compact/mobile and desktop values cannot be treated as a speedup. Actual power, GPU, physical phones, frame pacing under motion, input-to-display latency, and 60 FPS remain unverified.

Evidence: [compact before](compact-before.jpg) · [compact after](compact-after.jpg) · [mobile solo](mobile-solo.jpg) · [mobile system race](mobile-system.jpg) · [benchmark raw](benchmark.json) · [interaction raw](results.json). Screenshots are actual local pages, not concept art.

## Peer: released browser Solitaired (primary product docs)
[Classic Solitaire](https://solitaired.com/) and [multiplayer](https://solitaired.com/solitaire-multiplayer), accessed 2026-12-23. Documentation-level comparison only. No third-party accounts or purchases or live match. No peer runtime data at equivalent hardware/settings.

| Metric | Blueback baseline → candidate | Comparison |
|---|---|---|
| Solo gameplay | No independent lobby option → original local Klondike with Draw 1/3, hint, undo, auto-finish; real stock actions and reload verified | Comparable documented basic features (Turn 1/3, hints, undo). |
| Onboarding and navigation | 0/2 → 3/3 initially reachable modes; explicit system/friend/solo choice and return navigation | Verified internal improvement; peer reachability unverified. |
| Depth | Existing system/friend races, random deals and local score; no guaranteed-solvable choice, daily challenge, leaderboard or hand/theme selection added | Below documented peer feature breadth. |
| Interaction/scalability | Desktop mouse and two emulated touch sizes, undo, stock, Draw 3, reset/reload and system stock action observed | Peer input feel/latency and actual hardware unverified. |
| Visual quality, character animation, 3D materials, lighting, cinematic staging | Original 2D cards and room preview kept; 3D art and renderer unchanged | No comparative visual claim. |
| Accessibility | Semantic mode actions, reduced-motion media rule, 44px selectors; standalone cards still pointer-oriented, full keyboard play and screenreader unknown | Below internal accessibility target; peer assistive tech unverified. |
| Demo clarity | Explicit no wager/no redeemable credit label; no room or guest API write during Play Alone | No monetary actions tested or altered; peer comparison unverified. |
| Audio, save/recovery | Existing race sound/voice untouched; solo existing sound switch and local device save; reload verified. Audio muted during tests | Actual listening, cross-device sync, all network recovery and multiplayer contention unverified. |
| Map fidelity | Not a georeferenced game | Not applicable. |
| Reliability/perf | No local runtime errors, tests pass; software rAF only | No peer-comparable load, memory, latency, frame rate, reliability or user-experience superiority claim. |

## Rubric and backlog
0 unavailable, 1 primitive/defect, 2 coherent stylized, 3 convincing production, 4 independently comparable measured leader, U unverified, N/A inapplicable. For standalone 2D Solitaire M/G/L/A/C = N/A (not a 3D game); room preview M/G/L/A/C = U this pass. I/UI/P/R = U/1/U/1 baseline → 2/3/U/2 candidate. Includes explicit mode selection and confirmed interaction only. No AAA rating. Next: accessible card selection/keyboard focus/zoom, readable full-stack cards on compact screens, guaranteed solvable optional deal without touching existing default RNG, physical mobile and desktop performance, user-audio checks, network recovery and two-client match, then rotate to unmeasured parlor games. Do not change game rules in a graphics pass.

## Reproduction and release gate
1. Compare against baseline exact built room assets (`live-room.html`, `live-room.js`, `live-room.css`) captured from baseline build above, or build that commit in a separate directory. Baseline HTML SHA256 adc81d207e2f06ce5910cd52d61be13302f3e72097ac27d77e5cbb84982c64c1; JS 5c9844cbedbde7ac754ffc969adc9b0fd5d360b042085fe1e2fa17b73b0799; CSS c714d485e9dc2494fd8e6f451f774e10d4bc65fa72bb680be13adb5b0e30cd7c. Room HTML and JS include build stamping, so rebuilt timestamps differ.
2. With current main plus PR #89, run `npm run build:casino`, `npm run test:portals`, `npm run verify:saas`. 9 + 270 + 51 + 157 + 5 = 492/492 automated tests passed. Run browser tests **after** the build and release tests finish, since release tests rebuild assets.
3. `CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node deploy/test-solitaire-modes.mjs`. Actual stock draw, undo, switch to Draw 3, reload, return to mode selector, AI race stock action and unrelated Blackjack verified at all three sizes.
4. `BASELINE_ASSET_DIR=/path/to/assets CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node docs/graphics-evidence/2026-12-23-solitaire-modes/measure-menu.mjs`. Local only. Captures comparable screenshots and raw measurements; may vary with runner load.
5. Only release on the checked parent, with production healthy and no competing deployment. Verify exact served HTML and module hashes, HTTP MIME types, health and public smoke after the authorized workflow. No production test wagers or persistent guest accounts.

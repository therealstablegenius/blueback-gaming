# Solitaire race — December 23, 2026 (CST)

**Release gate: HOLD.** Exact baseline main/live build `b936a0e4f5fc`; candidate tested on isolated branch `graphics/benchmark-tables-20261223-1347`. No production play or bets, no external assets, no purchases. Visual/interaction correction is significant; high-quality cold start was slower twice, despite fewer submissions. Do not release this combined change until startup cause is characterized and addressed. Physical device, actual audio and peer performance evidence remain unavailable.

## Actual observations and original improvement
Live public [Solitaire room](https://bluebackgaming.com/room?game=solitaire) at 1348×926 cloud desktop showed generic giant card blocks, instead of a recognizable Solitaire board. It offers solo AI and invite options and explicitly discloses practice points/chips only. Existing board beneath the 3D stage is retained, with existing rules, authoritative game-state projection, opponent data and input paths unchanged. No changes to RNG, bets, wallet, auth, payout, server, audio or other room modes.

Candidate replaces the blocks with a compact original 13-position card-table view: stock, waste, four foundation slots and seven tableau slots, including empty spaces. Preview is labeled SAMPLE TABLE and actual top-card view TOP CARDS. It remains an overview, not an alternative playable full tableau. One bounded original canvas atlas and one rounded solid mesh (count-limited stack depth), woven felt guide and existing frame; no reused proprietary artwork. Court cards use crests rather than finished portrait illustrations. Existing high PBR environment and compact diffuse fallback are retained, not new physically measured GI. Removes redundant generic deal wobble only in this view. Keeps controls in the original semantic DOM. CSS larger exposed ranks/suits, visible keyboard focus and control bar in normal flow specifically prevent playable-card occlusion.
Atlas compact 416×640 RGBA8 ~1.016 MiB and high 832×1280 ~4.06 MiB theoretical raw texels, without mipmaps, not measured GPU memory. Authored code/geometry/canvas surfaces entirely original; conventional suit symbols and ranks; no asset purchase.

## Paired local actual WebGL and interactions
Comparison is candidate versus baseline built from exact source parent (baseline bundle SHA matched live). Hardware: remote AMD EPYC 9V74 x86-64, Chromium 158.0.8127.0 headless, ANGLE Vulkan SwiftShader software renderer, DPR 1, Node 24.24.0. Mobile sizes/touch emulated, **not physical mobile or GPU benchmarks**. Same local in-memory practice server implementation and fixture public state; baseline JS/CSS intercepted before navigation. Fixed render fixture has seven columns, two empty, stock, waste, and partial foundations. Seven synchronous draw/readPixels/finish measurements after three warm-ups. These are not continuous FPS; readiness is wall clock to rendered stage, and action time from stock interaction to updated label, not hardware input latency. No real wagers. Cold time varies from run to run.

| Profile viewport / render buffer | Draw calls | Triangles | Sync median ms before→after | Ready ms before→after | Action ms before→after | Playable card overlap px² before→after |
|---|---:|---:|---:|---:|---:|---:|
| Desktop 1363×936 / 980×262 | 12→3 | 3540→1022 | 123→26.8 | 871→640 | 140→65 | 6244→0 |
| Mobile 390×844 / 390×144 | 12→3 | 3540→1022 | 67.8→18.6 | 500→582 | 150→103 | 5570→0 |
| Landscape 568×320 / 568×90 | 12→3 | 3540→1022 | 26.2→29.5 | 658→2972 | 135→287 | 5790→0 |
| Compact 320×568 / 320×130 | 12→3 | 3540→1022 | 69.9→19.5 | 1507→497 | 382→167 | 0→0 |
| High 960×540 / 960×151 | 12→3 | 3540→1022 | 34.5→22.7 | 548→3148 | 369→71 | 6261→0 |

Reverse-order repeats: landscape ready 6162→4603 ms, sync 80.3→10.4; compact ready 1716→931, sync 70.4→39.1; high ready 450→906, sync 29.5→20.9; desktop ready 795→456, sync 68.4→39.8; mobile ready 569→506, sync 95.3→33.7. Repeated high cold-start downside mandates hold; landscape timing ambiguous. 75% fewer draw calls, 71.1% fewer triangles in this fixed same-buffer fixture; not comparable against an external game. On all profiles correct 7 columns, actual local stock 24→23, displayed waste, keyboard or touch selection and clear, pause/resume, no horizontal overflow, stage aria-hidden, column targets ≥24×24 CSS px, no shader/page/missing-asset errors. Reduced-motion and idle stage no unnecessary animation. Candidate final card selected rather than only first. Compact baseline did not overlap cards at sampled scroll position. Rank font mobile 7.8→11px; desktop 10.8→12px.

**Evidence:** [raw paired samples](paired.json), [reverse landscape/compact](reverse-landscape-compact.json), [reverse high/desktop/mobile](reverse-high-desktop-mobile.json), [regressions and hashes](regression-summary.txt).
- Desktop [before entry](before-desktop-menu.jpg) → [after entry](after-desktop-menu.jpg); [before fixed stage](before-desktop-fixture.jpg) → [after fixed stage](after-desktop-fixture.jpg); [before actual board](before-desktop-board.jpg) → [after](after-desktop-board.jpg).
- Mobile [before entry](before-mobile-menu.jpg) → [after entry](after-mobile-menu.jpg); [before fixed stage](before-mobile-fixture.jpg) → [after fixed stage](after-mobile-fixture.jpg); [before actual board](before-mobile-board.jpg) → [after](after-mobile-board.jpg).
- Tests: build; 3 new pure projection/mesh/pip checks; full SaaS verifier 239+51+150+5=445 tests passed; adjacent Blackjack, Dominoes, Roulette, cabinet browser scripts exit 0 (local practice only). Audio muted by browser fixture; no actual listening. No multiplayer invite, wallet or actual receipts tested live.

## Industry scorecard — relevant released peers
Free browser [Solitaired](https://solitaired.com/) actual observed on same cloud desktop 1348×926, no purchase/account. Start at home; visible stock/waste/four foundations and seven fanned stacks immediately, click stock, count 24→23 and moves 0→1. Blueback live public entry observed, actual comparable stock behavior only in local practice fixture; timing is not cross-title comparable. [Solitaired app guide](https://solitaired.com/guides/app-guide). Secondary feature-reference only: [Microsoft Solitaire Collection official listing](https://www.xbox.com/en-us/games/store/Microsoft-Solitaire-Collection/9WZDNCRFHWD2), documents five variations, difficulty, daily challenges and events; not locally tested. Technical reference [Three.js InstancedMesh documentation](https://threejs.org/docs/pages/InstancedMesh.html) for reducing draw submissions, not proof a given released title uses this technique. Original assets/design retained.

| Metric | Blueback (live or candidate explicitly identified) | Peer actual/documented | Comparative status |
|---|---|---|---|
| Material, geometry, lighting, visual clarity | Live four oversized cards; candidate accurate slots, simplified crests, stylized materials, no new GI | Solitaired directly visible fanned board and detailed conventional court art, 2D | BELOW for full visual board clarity/court art; photoreal 3D comparison U (different rendering) |
| Character/animation/cinematic staging | Stage now static overview; dealer audio and character presentation not tested | 2D card game, no equivalent character benchmark | U |
| Gameplay breadth/depth | Solo race vs AI or invitation; local draw/selection, not full playthrough | Solitaired visible hints, undo, settings, daily, timer/moves; Microsoft documented modes/difficulty/challenges | BELOW on evidenced onboarding/tool breadth; race differentiator not ranked |
| Stock mechanic / feedback | Local actual 24→23 and visible waste | Live free stock 24→23, moves 0→1 | COMPARABLE for basic functional draw only |
| Input/game-feel/latency | Local keyboard/touch stock update timing reported above | One actual live mouse stock click; no timing measurement | U for latency and full game feel |
| Frame time, stability, load, memory | Local synthetic draw tests only; high cold-start concern | No matching same-method instrumentation | U |
| Onboarding and navigation | Live menu requires solo selection; explicit AI/invite options | Solitaired directly presents playable board on entry | BELOW for immediate access, different intended game loop |
| Desktop/mobile controls and accessibility | Actual local keyboard/touch, visible focus, no occlusion, emulated widths; no full audit | Actual peer desktop click; peer mobile/full assistive technology test unexecuted | U |
| Audio | Existing audio unchanged, browser muted | No actual listening | U |
| Save/recovery/network/multiplayer | Adjacent local regressions passed; live invite and save/recovery not exercised | No matching test | U |
| Demo/receipt clarity | Clear live practice-only disclosure; no transaction receipt applicable to Solitaire | Peer free board open, no wager | COMPARABLE for free access only; receipt U/nonapplicable |
| Map fidelity | Not applicable to card room | Not applicable | N/A |
| Reliability | Local graphics/interaction tests pass; live route 200 only | Peer initial load and one stock draw succeeded | U for sustained reliability |

**OUTPERFORMING: none established.** Internal draw-count/occlusion improvement is verified but not a cross-title win. No unsupported 60 FPS or superiority claims.

Blueback rubric M/G/L/A/C/I/UI/P/R (0 broken, 1 primitive, 2 coherent stylized, 3 convincing production, 4 demonstrably photoreal/industry-leading with comparable evidence, U unmeasured): live 1/1/1/U/1/1/1/U/U; candidate 2/2/1/U/2/2/2/U/2 (only the reviewed overview and board interaction, not the full game).

## Reproduce and backlog
At parent worktree `npm run build:casino`, copy baseline dist-casino/blueback3d.js and room.css to BASELINE_ASSET_DIR. At candidate run `npm run build:casino`, `node --test deploy/test-solitaire-overview.mjs`, then `BASELINE_ASSET_DIR=/path/to/base EVIDENCE_DIR=/path/to/evidence CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node deploy/test-solitaire-overview-visual.mjs`; optional PROFILES=high,desktop,mobile and REVERSE_ORDER=1. Run `npm run verify:saas` and adjacent browser suites with their local test parameters. For live comparison use only guest/free routes.
P0 isolate high-tier initial shader/material/atlas first-render cost, test independently interleaved cold loads on hardware including mobile and compact. P1 improve original court artwork, folded/stacked card edges and readable miniature layout without simulating inaccessible controls; assess game progression, save, multiplayer invitation and audio alongside stability worker. Full portfolio ledger: [coverage matrix](../../industry-benchmark-coverage.md); route HTTP results [here](route-http-checks.txt).

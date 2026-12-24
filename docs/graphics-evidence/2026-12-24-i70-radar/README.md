# I-70 radar and visual-accessibility audit — Dec 24, 2026, 05:53–05:58 CST
**HOLD: source-checked candidate; not approved for production.** Audited main and matching live build `43b0de7b16b74d9245d4036d1ded6b163198486f`. Live /health ok, DEMO_ONLY. Final read-only shell checks 12/12 HTTP 200 at 05:53; four further I-70/phone HUD JS/CSS GETs 200. These are HTML/asset/health results, not playable-state or traffic-capacity measurements.

## Verified deficit and candidate
Live I-70 CSS exactly matches main and contains an indefinite `.3s steps(2)` red/amber radar animation (~3.33 cycles/s at nominal CSS timing) without radar-specific reduced-motion behavior. The inactive label also uses low-contrast dark gray on a translucent dashboard; its actual pixel contrast is unmeasured. Source [I-70](https://github.com/therealstablegenius/blueback-gaming/blob/43b0de7b16b74d9245d4036d1ded6b163198486f/axiom0-casino/floor/i70.js#L526-L529) updates only the class and separately beeps. Existing 3D patrol pursuit lights are a separate animation, not evaluated or changed.
Candidate replaces the CSS radar pulse with a solid, persistent amber AHEAD state, contrasting CLEAR state and actual text labels. No class/id change; no JS changes, no altered warning trigger, beep, route, game rules, scoring, input or driver movement, voice, Ezmerelda, wallet, auth, backend, RNG or multiplayer. No new assets, all original design; no purchase. The label is longer vertically (layout tradeoff); no browser fit or assistive-tech behavior verified. No declaration of WCAG compliance or verified flash failure: area, luminance, frame sampling and whole-scene strobe analysis are needed. See [WCAG SC 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) and [G19](https://www.w3.org/WAI/WCAG21/Techniques/general/G19).

## Evidence
- [Static test](../../../deploy/test-i70-radar-static.mjs) 10/10 actual source assertions using the exact source files and esbuild 0.25.12 parser (no parse warnings); [raw results](results.json). Solid proposed text/background ratios calculated via relative luminance: CLEAR 11.948:1, AHEAD 9.700:1 (not captured screen contrast). Class selectors and DOM text tested as source contracts, not computed style/interaction. 
- Live SHA-256 exact match for i70.css dee98eba754d5bdca18382d348b0737b4f79bfebf1ec734e21307e8205de006c; i70.js 7e5bbd113921c5340c23b3fe9cbc972f14091b9ff460e249f87d4bc4a4a0bb3d; phone-hud.css 359a1368562317f6b690540c6a3d2f6331476486b23d2ce1dff8f0a46d3f5793; phone-hud.js 9256c337dde57f4e693c8d15ba11db0ebf7c345c4ca1766618184cd0be0729fc. Live HTML differs only by build-injected narrator and radio stylesheet/module; radar HTML identical to parent.
- Workspace disconnected during isolated checkout; recovered host has only ~28MB persistent disk remaining and Chromium binary is unavailable (launcher points to missing /opt/codex/browsers/chromium). /tmp enabled source-only fixture. No whole build, browser regression, screenshots, physical mobile or GPU test possible. Host AMD EPYC 9V74; no browser rendering resolution or frame times collected. Prior tests in other dated commits are not this candidate's integration results.
- Process: read main through GitHub and compare read-only live GET assets. Run `git show 43b0de7b16b74d9245d4036d1ded6b163198486f:axiom0-casino/floor/i70.html > /tmp/i70-parent/i70.html` and same for i70.css after mkdir. With existing dependencies run `BASELINE_ASSET_DIR=/tmp/i70-parent node deploy/test-i70-radar-static.mjs`. Actual recorded execution used identical source extracted into /tmp, FILE_ROOT and REPO_ROOT overrides. Must follow with build, full regression, isolated browser (no private account or external media interaction), normal/reduced-motion desktop 1280×720, mobile 390×844/320×568 and landscape 844×390, actual radar reacquisition and audio, no action on real gambling or location permission. Take same-state screenshots; check speed sheet overflow, touch/keyboard/gamepad behavior, readability, assistive tech and 3D chase flashes.

## Per-game baseline scorecard and reference
Scale consistent with preceding 0–5 audits: 0 absent/broken, 1 prototype/deficit, 2 coherent limited functional feature, 3 verified production quality, 4 advanced measurable quality, 5 best-in-class only by comparable measurement, U unverified. Source ratings are provisional architectural evidence and do not replace prior captured visual evidence. 
| Dimension | Source evidence parent → candidate | Confidence |
|---|---|---|
| Photorealism/materials | 2→2 | 256×512 procedural fallback road; optional higher road kit; actual close shot U |
| Geometry/scale | 2→2 | Route/exits and tangent geometry, but 1 route mile = 55 game m; geographic feature placement not checked |
| Lighting/atmosphere/reflections | 2→2 | ACES, day/night ambient/directional, fog, optional sun shadows and snow; HDR/GI quality U |
| Character/rig/animation | U→U | Not assessed visually |
| Camera/staging | 2→2 | Chase offset/FOV increases with speed; actual comfort U |
| Game feel/input | U→U | Key, touch and gamepad source, no interaction run |
| UI integration/legibility | 1→2 (source only) | Static textual state and contrast; actual layout/AT U |
| Frame pace/load/memory/scalability | U→U | Tier selection + fallback source; no hardware data |
| Polish/regression safety | U→U | Candidate source passes only; release gate not satisfied |

**Genre/platform reference:** [American Truck Simulator](https://americantrucksimulator.com/), a released PC driving sim; its Missouri DLC [released 2025-04-03](https://blog.scssoft.com/2025/04/missouri-dlc-release.html). [Official road-network preview](https://blog.scssoft.com/2024/11/missouri-road-network.html?m=1) describes Missouri I-70 intersections including I-35 and US-71. Official title describes customizable detailed interiors and multiplayer convoy with sync traffic/weather/time. Not a matched browser reference; no purchase or download, no competitor executable run. Blueback I-70 is a compact car/bike/vehicle route game, not a truck business sim. 
| Metric | Industry classification and deficit |
|---|---|
| Visual fidelity/animation | U measured; below documented simulation scope for verified interiors and environment, not a comparative image rating |
| Map authenticity | U; source 55 m/game mile, real exits claimed; validate landmark/exit order/geometry against public Missouri DOT mapping, no player-location collection |
| Gameplay depth/feel | U comparative; current build source supports trips, cars/bikes, stops, radar and goals; different game genre depth |
| Desktop/mobile controls and onboarding | U actual; selectors and controls present, no device test |
| Input latency, frame times and stability | U; no comparable hardware/resolution/settings |
| Load/memory | U; only HTTP responses, no resource timing/device memory |
| Navigation/accessibility | U comparative; intended visual radar improvement source-tested, screen reader untested |
| Audio | U; source beep unchanged, no actual listening |
| Save/recovery | U; no save/reload gameplay test |
| Multiplayer/network/reliability | U comparative; health and assets only, no multiplayer or traffic test |
| Casino demo and receipts | N/A I-70; shell health DEMO_ONLY, casino lifecycle unverified this pass |

Outperforming = none. Comparable = none by matched method. Below = feature scope only. Unverified = every quantitative head-to-head metric. Do not claim 60 FPS or AAA. Use standard rendering/provenance evidence in previous [portfolio baseline](../../graphics-quality-baseline.md).

## Portfolio rotation and safety
[Full route matrix, prior pass](https://github.com/therealstablegenius/blueback-gaming/blob/6ced4ef5b0baf70d7be34460d3fdc7e721656a05/docs/graphics-evidence/2026-12-24-hallway-stream/portfolio.md) remains the 88-route/alias inventory, not a count of independent games. Updated overlay in [coverage](portfolio.md), capabilities beyond source/shell unchanged. Main advanced after hallway #120: #122 restored Truth Ave player core, #123 She Devil lighting/snow, map updates; these are other workers' changes, not independently revalidated. No edits to their scope. 
P0: recover reproducible full browser/build environment; check actual mobile fit, sound, warnings and desktop. P1: true geo fidelity at public map sample points, photoreal texture/material and calibrated lighting, measured physical-device tiers and input. P1: next rotation additional 3D game not recently covered, revalidate held hallway and table PRs against current main. No merge/deploy until all tests pass and traffic worker confirms release safety.

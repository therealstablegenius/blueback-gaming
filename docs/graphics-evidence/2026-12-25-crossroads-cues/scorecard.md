# Crossroads: The Ninth Frequency — graphics & experience pass, 2026-12-25 CST

## Scope / confidence
Main and live build initially agree at `95e9fb08753f7ff089760b92879af218065d7092`. GET [live Crossroads](https://bluebackgaming.com/crossroads) returned HTTP 200, 3,954-byte HTML shell, not a live rendered/played game. Source inspected: crossroads.js/.css/.html, book/core, shared story/walk kits and build manifest. This is Howard Rice's original nine-act supernatural mystery with real KC atlas tiles, fallback street, local decisions and procedural sets. No new art or third-party content; CSS and handler changes authored here. No rule, wallet, auth, payout, RNG, backend, source story, atlas, motion controls or audio code altered. Squelch invocation is preserved. No purchases.

## Finding and patch
- Normal CSS opacity animation is compressed to 10 ms in reduced-motion; final opacity is zero, so headings and cues vanish almost instantly. Reduced JS waits only 0.5/0.4 game-clock seconds. Long cue text is nowrap, and may extend off portrait/compact screen. These are source findings, paired browser evidence pending.
- Both cards now wrap within 90vw at every aspect ratio, centered, with reduced cue tracking on <=600px. Reduced mode shows static full opacity until awaited normal 2.4/1.6 game-clock holds, then removes the active class. Normal sequence delay unchanged; fade duration shortened by 0.2s to match existing wait; cue sound unchanged. Reduced mode deliberately gets longer reading time. Runtime clock is simulation time and may run slower than wall-clock if the renderer is overloaded. No new post filter.
- Acceptance: actual authored headings fit; opacity sampled at 450ms >=.95 and final <=.01; reduced baseline reproduces failure; first act can reach search task and move with keyboard/touch event, no uncaught page errors.

## Dated comparable benchmark and rubric
Released genre peer: [The Vanishing of Ethan Carter, developer photogrammetry](https://www.theastronauts.com/2014/03/visual-revolution-vanishing-ethan-carter/), [PC/console release confirmation](https://www.theastronauts.com/press/). Its scanned real-world mesh/texture process is a documented benchmark not a side-by-side test or asset source. [Xbox Accessibility Guideline 117](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117) provides text/motion design target (not a game performance measurement). Original visual references should be our own licensed photos or scans; no copied geometry, textures, writing, or UI.

Use established 0–4 rubric: 0 broken/missing; 1 primitive; 2 coherent stylized/preproduction; 3 production-quality; 4 demonstrably photoreal/leading under comparable measurements; U unverified. Below/Comparable/Outperform/Unverified labels separately apply to peer comparisons. No equal-hardware peer run, no leader claim. Source-only provisional ratings (not screenshots).

| Metric | Blueback baseline | Score / peer status | Next gap |
|---|---|---|---|
| M material fidelity | Standard materials and block surfaces in radio set | 1 / Below documented scan workflow, not measured image quality | Original radio-console texture roughness/normal/decals, scan real furniture with rights |
| G geometry/scale/detail | Room 10x8m, boxes for equipment; KC atlas and programmatic indoor objects | 2 / Below documented detailed scan pipeline | Beveled panel, readable physical controls, scale of mic/chair/desk |
| L light/reflections/atmosphere | Night/rain, local lights, shared tone mapping; atlas shadows disabled | 1 / U | Calibrated exposure, local shadow/contact and probe, mobile fallback |
| A anatomy/rigging/motion | buildHuman + procedural animation calls | 1 / U | Hand contact, grounded body, lip-sync/idle; evaluate screenshots |
| C camera/effects/staging | Authored camera cues, aerial shot, studio close-up; disappearing reduced headings | 2 / U | Cue repair, camera collision/framing testing |
| I gameplay depth/feel/latency | Nine acts and search/choice, key/pad controls source; input latency unmeasured | U / U | Real input-to-photon, full authored sequence, assistive alternatives |
| UI onboarding/navigation/legibility/accessibility | Intro keys, authored cards, reduced cue missing, long cue no wrap | 1 / U | Fix cue; actual AT, text size and adjustable time later |
| P pacing/stability/load/memory | No comparable actual device data | U / U | GPU, cold/warm, peak memory across devices; 16.67ms target, not achieved claim |
| R polish/regression/reliability | Candidate gate pending | U / U | Full act regression, context recovery, navigation |
| Audio | Web Speech + sound cues in source | U / U | Actual listening, mobile gesture, independent narration/mute, no voice inference |
| Save/recovery | Local chapter key, choice storage in source | U / U | Resume choice, offline corruption recovery |
| Network/multiplayer | Shared streamed atlas; no multiplayer claim | U / U | Verify offline fallback, connectivity; do not infer multiplayer |
| Real-world map fidelity | KC anchors, authored interiors, shared atlas; exact map accuracy not measured | U / U | Compare against fixed public centerlines, surveyed landmarks; distinguish fictional set |
| Casino demo/receipt | Not applicable to this story game | N/A | Retain through release gates |

Overall source-only M/G/L/A/C/I/UI/P/R: **1/2/1/1/2/U/1/U/U**. No candidate score upgrade until evidence. No metric currently marked comparable or outperforming. Peer documented quality gap is methods, not machine-equivalent frame/performance score.

## Reproduction
On isolated PR, CI builds full casino, release/SaaS checks; installs repo-pinned Playwright Chromium. `deploy/check-crossroads-cues.mjs` compares exact old JS/CSS with candidate built assets, actual book labels, five emulated profiles: 1280x720 desktop normal/reduced, 390x844 portrait normal, 320x568 portrait reduced, 568x320 landscape reduced; DPR 1. Fixture extracts exact two source handlers and styles with actual wall-clock timer and silent squelch spy. Screenshots are fixture, not photorealism or live gameplay evidence. Actual built app starts offline through Tune in; test-only accelerated simulation clock reaches first studio task, then ordinary keyboard/touch pointer-event movement and captures scene. Browser SwiftShader, no physical GPU, no audio listening; CPU/browser metadata and JSON results in artifact `crossroads-cues`. No network writes, accounts or real wagers. Performance comparisons with peer remain unverified. See workflow and artifact; release upon fresh exact-head checks only, before/after smoke with live hashes.

## Priorities and handoff
P0 readability and first task regression this pass. P1 next Crossroads pass: build original modeled mixing desk with bevels, varied finish, engraved text, articulated faders, realistic lamp spill; do not touch story controls. P1 full physical/mobile and AT, atlas positioning, speech audibility, save/recovery. P2 broader fidelity across remaining acts. Rotate next to a neglected genre/scene; maintain [portfolio matrix](portfolio.md). No claims of AAA or 60 FPS without measured evidence.

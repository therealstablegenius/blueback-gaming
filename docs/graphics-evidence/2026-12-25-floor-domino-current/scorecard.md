# Floor Dominoes presentation and interaction — 2026-12-25 CST

Baseline fc8e930f971946ff7636726b38dc45cb397a12be (live manifest matched). Prior draft #146 supplies the original canonical pip layout and board accessibility definitions. This new branch adapts only those presentation changes to current main. No rule, player data, randomization, scoring, audio calls, wallet, authored scenes or backend code changed. #177 and #186 concern the separate online table and remain outside scope. Original procedural graphic, no borrowed assets or costs.

Live smoke: /casino-floor/, /casino-floor/dominoes.js, /casino-floor/floor.css, /room?game=dominoes, /room?game=solitaire, /i70 and /truth-ave returned 200 before change. /oracle returned 404 (alias only, Oracle actual routes retained in matrix). No wagering or online seats exercised.

## Scorecard and comparison
0 broken; 1 severe issues; 2 visible deficits; 3 usable; 4 measured polished; 5 measured leader-equivalent or above; U unverified. Selected games are Classic and All Fives practice vs disclosed house AI. Documented primary benchmark [Tabletopia interaction reference](https://help.tabletopia.com/knowledge-base/actions-with-game-objects/) supports camera zoom, rotation, saved positions and drag interaction for various components. Below documented feature breadth in table camera/interaction. Not a same-device head-to-head measurement. No comparable or outperforming metrics verified. 

| Dimension | baseline/target (Classic / All Fives) | Evidence |
|---|---|---|
| Material fidelity and geometry | 2/2 → 3/3 desired | True blank and canonical 3x3 pip positions, original ivory surfaces. Flat DOM interface remains; no physically measured materials. |
| Lighting/reflections/atmosphere | 1/1 unchanged | CSS materials, no GI or reflections. |
| Character/animation/audio | U/U | No change to Ezmerelda, voice or animation; audio blocked in fixtures, physical listening not measured. |
| Camera/effects | 2/2 | No zoom/orbit, static practice table; Tabletopia documents broader controls. |
| Input, onboarding and legibility | 2/2 → 3/3 desired | Keyboard and touch practice, no blank dot, static board no tab stops, role img label. Score/rules explicit. |
| Load, latency, memory, pacing | U/U | Synthetic fixture init timing, no hardware FPS, actual latency/memory or load-time benchmark. |
| Save, network, multiplayer and reliability | U/U | Separate two-player route not exercised; local practice parity and navigation tested if gate passes. No save or receipt changes. No georeferenced maps. |

## Reproduction
Workflow pins baseline asset pair, builds current candidate, runs standard suites then paired actual-compiled table fixture (four profiles; all 49 ordered faces, 14 blanks, gameplay parity), and full app (three profiles; practice local AI, classic/Fives, pause/resume, hallway→floor→dominoes). External and audio requests blocked. Seed only in tests. Chromium software rendering, DPR 1, desktop 1280×900 default motion; portrait 390×844, compact 320×568, short landscape 568×320 reduced motion. Tests and screenshots uploaded as CI artifact; pending actual results, do not claim scores improved until measured. Compare feature scope separately from measured local parity. Real device, assistive tech and actual audio remain U.

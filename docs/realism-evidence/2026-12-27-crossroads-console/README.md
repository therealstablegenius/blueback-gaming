# Crossroads — Dead Air console, reserve candidate

**HOLD. Do not merge, publish or deploy.** Baseline `f8b3d24fd4b2452a52dd4d591fd7f7dab0a33fdf`. Existing story describes an extreme close-up of every channel becoming active; the old soundboard was a featureless rectangular deck with 16 animated green indicators. The original fictional console now has physically supported faders and rotary controls. No external model, image, music, recording, trademark or proprietary CAD was acquired.

| Metric | Before | Candidate |
|---|---:|---:|
| Deck footprint | 2.20 × .70 m | unchanged |
| Deck contact height | .90 m | unchanged |
| Fader tracks / caps | 0 / 0 | 16 / 16 |
| Rotary knobs / ticks | 0 / 0 | 48 / 48 |
| Fader scale marks | 0 | 80 |
| Existing story-actuated LEDs | 16 | 16 (unchanged) |
| Prop triangles (mobile / medium / high) | 12 | 3,468 / 4,236 / 5,772 |
| Prop batches | 1 | 6 |
| Identical desktop close-up calls / triangles | 27 / 46,706 | 32 / 50,930 |
| Identical emulated-touch close-up calls / triangles | 16 / 17,754 | 21 / 21,210 |

Deck upper face 1.020 m; fader tracks, knob bases and marks contact that surface; fader cap bottoms 1.022 m contact the track; knob indicators contact knob tops at 1.044 m. Decorative parts remain inside the original X/Z deck bounds, max height 1.046 m (below existing LED tops). High tier is opt-in via `?quality=high` on non-coarse-pointer clients; default medium and coarse/low mobile. The prop uses five physically based standard materials, no texture maps, instanced geometry, and no additional dependencies. Shape and dimensions are fictional scene estimates; no replica of a manufacturer or validated electronics, no active fader UI, new collision, or seated rig.

**Reference:** generic level faders, peak indicators and gain/EQ controls described in Yamaha's public [audio basics guide, channel strips](https://www.yamaha.com/US/houseofworship/downloadables/Audio-System-How-to-Guides/Understanding-Basic-Audio-new.pdf#page=7) and [generic mixer explanation](https://data.yamaha.com/files/download/other_assets/0/327680/mg12_4fxe.pdf#page=9). Used concepts only, not drawings or product geometry. The existing scene deck dimensions are the scale reference; new dimensions are independently authored. Preserve the dark fictional art direction and script.

## Reproduction / actual checks
- `node --test test-crossroads.mjs` (6/6 on pinned baseline and candidate).
- `node --test tests/realism/crossroads-console.test.mjs` (4/4 with exact Three 0.170.0; optional BLUEBACK_THREE file URL for scoped build).
- Syntax checks on changed JS and build script. Browser test `BLUEBACK_CHROME=/path/chromium python tests/realism/crossroads-console-browser.py BASELINE_FLOOR CANDIDATE_FLOOR OUTPUT`. Populate each local root with checked-in source dependency closure and exact Three 0.170.0 build module. Actual software Chromium 158.0.8127.0 / WebGL2; desktop 1100×720 and coarse pointer 390×844, both reduced-motion; actual intro, muted dialogue advancement, authored first goal, keyboard/touch forward and USE, next objective. 4/4; no page/runtime frame errors recorded. Playwright screenshots are directly captured WebGL canvas, not AI-created renders. Match exact authored close-up endpoint camera [0,1.2,-.5], pitch -0.3045108832, FOV 68 desktop / original portrait FOV. Story time accelerated for setup, camera/eye set for matched capture and movement start; animated clock can differ, no change to its implementation. No live assets accessed. Local atlas, campaign pack and bundled glTF absent; original fallback used; no actual hardware, physical assistive input, audio, full narrative, Act IX gameplay, full assembly or CI validation. See browser-results.json, image pairs and node.txt.
- Scope: new local prop/module, two lines of Crossroads JS, one build inventory entry. No source rules, narration/audio, save, map, traffic, payments or other game changes. Act IX uses existing studioSet as well; no separate Act IX play claim. Graphics #198 touches different slug/cue timing code; reconcile only if later explicitly approved. Both main production pipelines failed at checked SHA; separate existing packaging/wider graphics gate HOLD. No release authorization.

## Evidence
[Desktop before](desktop-before.jpg) / [after](desktop-after.jpg); [touch before](touch-before.jpg) / [after](touch-after.jpg). [Coverage ledger](coverage.md), [asset provenance](asset-provenance.json), [workflow audit](workflow-check.json).

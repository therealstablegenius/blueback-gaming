# Truth Ave / St Louis — December 25, 2026 (CST)
Baseline 225089555be863f1907f21e2eca3c14a0fb3566c. HTTP 200 public shell on /truth-ave and /st-louis. Live CSS and station JS hashes equal source (3af5af84b0ae830bac2d800759edd6fe3211e1bf and ea1cfb8c20254e396aeeede06f74ca30e28f0ced). No accounts, private sessions, gameplay wagers, real feeds, or media requested in browser tests.

## Benchmark
Watch Dogs Legion (released PC/console open-world city action): [Ubisoft accessibility documentation](https://www.ubisoft.com/en-ca/help/watch-dogs-legion/gameplay/article/accessibility-features-in-watch-dogs-legion/000079201). Documented settings and control options establish a genre reference, not a measured same-hardware comparison. [W3C modal dialog guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) establishes a non-proprietary interaction target: overlays outside the active modal must not receive interaction. No recreation of assets or UI.

Scoring: 0 broken, 1 severe, 2 frequent visible defect, 3 usable, 4 polished and measured, 5 leader-level on comparable evidence; U means insufficient evidence. No averaging U.
| Dimension | Baseline | Candidate |
|---|---|---|
| Photorealism / material fidelity | U | unchanged, U |
| Geometry / scale / detail | U | unchanged, U |
| Illumination / reflections / shadows / atmosphere | U | unchanged, U |
| Character rig / animation | U | unchanged, U |
| Camera / effects / staging | U | unchanged, U |
| Game-feel / input | P0 known intermittent pause-resume failure in #187 | pending paired evidence |
| UI integration / legibility | 2 provisional: radio may obscure pause controls and move panels; #188 | pending |
| Frame pacing / load / memory / device scaling | U | pending; no physical GPU claim |
| Polish / regression safety | U | pending build/test |
Below target: source allows a radio layer above a modal declared aria-modal and placement can resize it. Root cause of previous flaky resume is not yet proven. Outperforming/comparable: none established. Gameplay depth, latency, frame times, loads, memory, actual mobile controls, onboarding, save/recovery, audio listening, multiplayer/network, georeferenced road accuracy and accessibility beyond widget precedence are unverified against the reference. No claim of full focus trap or accessibility conformance.

## Candidate
Only the two marked Truth Ave dialogs take priority. Hide the floating widget while visible, release radio docking layout, resume normal placement after dismissal. No audio/media/prefs/game-rule changes. Original source change; no assets added. Tests use synthetic radio position and station state, block media and external network, observe element hit-testing, restore inline styles, real settings and resume interactions in compiled scene. Desktop 1280×720 and emulated 390×844/844×390 at DPR1; reduced motion on two mobile profiles. Software rendering is not a device benchmark. CI attempt 1 pinned baseline hashes but stopped on a test-harness syntax check treating the existing ES module as CommonJS. Corrected the check to explicitly parse as an ES module; retry pending. Reproduce: run build:casino, test:release, test:saas, then BB_MODAL_BASE=<folder with baseline CSS and JS> node deploy/check-truth-modal-priority.mjs. See workflow and screenshots; no deployment before verified gates.

## Backlog
P0 verify pause/resume, settings and radio layout safely with physical desktop/mobile and keyboard/screen reader; coordinate with #187/#188 before merging. P1 continue map accuracy and original material, character, and lighting improvements. Rotate through I-70/transportation and tabletop next; do not change rules, betting, audio, or multiplayer.

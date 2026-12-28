# THE DON — relief keyboard edge capture

2026-12-28 · reserve only · `the-don-arsenal`

## Change
The existing relief auxiliary parity fix sampled held controls before moving the
simulation. A keyboard press and release that both happened between frames was
still invisible to the held-state sampler. A freshly pressed Space after
resuming could also be lost before a neutral simulation frame. These are player
input defects in the fictional support-ring exercise, not real vehicle controls.

For the relief fleet only, capture the transition of the existing Space motion
state in the actual keyboard handler and invoke the common `useAux` guard
immediately, just as the existing on-screen auxiliary button does. Native
button keyboard behavior, paused-input rejection, repeat rejection and controller
neutral handshake are retained. Do not submit the same keyboard hold again in
the simulation frame for a relief craft. Preserve continuous auxiliary hold
behavior for non-relief craft and preserve the core's existing held/release API
for direct callers. Cooldown, reserve, already-marked ring, scoring, motion and
all nine campaign contexts are unchanged.

## Executed evidence

Pinned read-only heads:
- Main: `301d80310f99778351cba129055597d3e28aa1a4`
- Development production: `1c87fde006311308057cfebc6186f38cb372e8e6`
- Arsenal parent: `d140ccddd190cb18a54d8240a75cb9cc87bbc6a7`

The local executor failed its workspace handshake. Both the exact parent and
candidate mobility event-loop module bodies, actual HTML, input/core/graphics,
Garden records and hangar logic were exercised in V8 using the existing
`mobility-resume-controls.test.mjs` fake-DOM/draw-sink fixture, with explicit
module bindings, a strict/deep assertion harness and URL query shim. These are
executed event-loop regressions, not native browser, Node ESM or GPU tests.

- 12 existing fixture groups: 12/12 on both parent and candidate.
- New short-tap regression: failed on parent, passed on candidate.
- New immediate resume/fresh press regression: failed on parent, passed on candidate.
- New non-relief hold regression: passed on both.
- Combined: parent 13/15; candidate 15/15.
- Two new relief regressions exercise each of 12 craft × 9 episodes × 2 roles
  (216 contexts each, 432 total), plus three non-relief craft.
- Actual catalog registry remains 58 entries in 12 domains (33 playable
  vehicles, 20 utilities, two standard issue and three concepts). No
  model, PBR/LOD, camera, audio, inventory, campaign or realism worker files
  changed. Prior model-render evidence is not a new render measurement.

Native reproduction:
```sh
node --check public/the-don/mobility.js
node --test the-don-tests/mobility-resume-controls.test.mjs
```

Runtime source grows by 268 characters. No new frame loop,
geometry, textures, storage writes, external assets or real-world operational
procedures. A fresh relief key event uses the existing HUD renderer; physical
keyboard, touch, controller, graphics context, all-episode browser integration,
FPS/GPU and repository-wide release checks remain unexecuted.

## Release boundary
All 24 main workflow definitions and six arsenal definitions were inspected; the
production development branch has the same six as arsenal. None of their
production push triggers matches this reserve branch. Before this change the
arsenal branch was 132 ahead / 42 behind development production, and existing
draft PR #266 targets that branch but is not mergeable. No force push, main
merge, production deployment, or shared character/facial/dialogue edits.

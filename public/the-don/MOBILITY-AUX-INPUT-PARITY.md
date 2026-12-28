# THE DON — relief auxiliary input parity

2026-12-28 · reserve only · `the-don-arsenal`

## Defect and fix

The existing fictional relief fleet under keyboard/held-pointer control sampled
a new auxiliary press **after** steering, progressing along the course and
recharging the reserve. The controller's A edge and the on-screen auxiliary
button called the very same `useAux` guard **before** the next simulation
step. Thus one input could miss the very last eligible frame of a checkpoint,
claim a signal before the visible window had opened, or spend a newly
recharged reserve even though the button was not yet ready at press time.

Sample relief auxiliary edges before advancing the frame so all three
control routes use the same game-state decision. Preserve the hold latch,
release-to-rearm behavior, pause semantics, cost, cooldown, checkpoint ring
crossing interpolation and the single relief scoring ledger. Non-relief
held auxiliary timing remains unchanged. No new inventory, controls,
vehicle models, gameplay dimensions, storage keys, real-world procedures
or rendering allocations. All coordinates and scores are abstract arcade
game units.

## Evidence

Pinned read-only heads:
- Main: `2bdb50124eb4a26c51cd328601f798455ee346fe`
- Production development: `1c87fde006311308057cfebc6186f38cb372e8e6`
- Arsenal parent: `f216ab1192a6a546860cc96e8a22eda5ca14122b`

The local workspace executor failed its connection handshake. The actual
fetched and candidate JS module bodies (mobility core, mobility input,
Garden profile) were executed in a V8 isolate with explicit module bindings
and a synchronous strict/deep assertion harness. No game logic was stubbed.
This is logic-test evidence, not native Node ESM, repository CI, browser,
controller hardware or GPU evidence.

- Eight existing suites: 26/26 tests pass on parent and candidate.
- Four new regression tests: 0/4 on parent; 4/4 on candidate.
- Combined: 30/30 candidate.
- Candidate parity regressions: 12 relief craft × 9 episodes × 2 modes ×
  3 frame lengths (648 contexts), including six comparison scenarios
  per context (3,888 paired simulations). Covered last-frame credit,
  early press, cooldown, reserve, and both radial alignment directions.
  Compared actual snapshots, cooldown/effect timers, single-credit outcome
  and held/release behavior, not just static source.
- Existing fleet regressions continue to exercise the 33 playable vehicles,
  nine episodes and both modes. Prior catalog inventory and asset provenance
  are retained; no new art was added or re-rendered in this pass.

Reproduce with a native checkout:
```sh
node --check public/the-don/mobility-core.js
node --test the-don-tests/mobility-aux-parity.test.mjs the-don-tests/mobility.test.mjs the-don-tests/mobility-input.test.mjs the-don-tests/mobility-readiness.test.mjs the-don-tests/relief-support.test.mjs the-don-tests/mobility-guidance.test.mjs the-don-tests/mobility-debrief.test.mjs the-don-tests/mobility-replay.test.mjs the-don-tests/mobility-crossing.test.mjs
```

The 162 added source characters introduce no new rendering work or
per-frame allocations. FPS, GPU, audio and physical controller measurements
remain unexecuted. Native tests, browser/touch/controller passes, full
nine-episode integration, and release gate remain pending.

## Reserve coordination

All 24 main workflow and six arsenal workflow definitions inspected; the
production development branch has the same six as arsenal. None of the
production push triggers matches `the-don-arsenal`. Existing draft PR #266
is open, targets `the-don-production`, and is unmergeable; comparison before
this milestone was 131 ahead / 42 behind. Do not integrate by force, merge
or deploy. No shared character, facial, dialogue, terrain, casino, payment,
account or unrelated game files changed. Only the arsenal-owned mobility
core, focused regression and this note are touched.

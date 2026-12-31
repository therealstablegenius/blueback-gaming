# THE DON — recorded companion turn-taking (reserve only)

2026-12-31 Central. Exact stacked parent #710: `0538b6533917567c12063e9f7d2fb2edc6f855cf`; isolated dedicated branch remains `1c87fde006311308057cfebc6186f38cb372e8e6`. The only production-shaped source diff is five added title-local lines in `public/the-don/game.js` (candidate blob `fc6d085092d4872766c5e9ecbc0c0ea12fe1f06e`). No production write, map expansion, map asset, shared input, game-core, character geometry, animation, narration asset/manifest, payment, score, save, or workflow changes. This is an isolated candidate, not live.

## Defect and scope

The normal manual fictional check-in cooldown is four simulation seconds, but the two installed original clips are 6.68 and 6.66 seconds. On the parent, a second eligible Interact/Talk call while the first media element still advances issues the next line, clears the first, resets its clock, and increments the gesture/trust/talk counters immediately. This truncates original speech, even in its measured quiet intervals. The candidate gives the currently advancing, exact recorded **check-in** caption ownership of this ordinary conversation only. No additional cooldown or queued repeat input. The subsequent explicit check-in can begin immediately when the recording finishes and the existing cooldown has elapsed.

The real objective `interact(state)` still runs first. A wounded (<35 HP), downed, or distant (>5 model units) companion still uses the existing contextual logic. Unrecorded, muted, stopped, buffering or ended audio cannot lock the interaction; no change to the actual player motion/controls, other narration queues, caption fallback, or trust simulation. The turn-taking change is a deliberate preference for listening through a currently advancing original clip over repeated conversational input; user can still mute or interact with an eligible objective. This does not promise a humanlike consciousness or a phoneme/viseme model.

## Native, provenance and asset checks

- 95 exact input blobs fetched from the prior isolated head and checked by Git SHA; build-served Three 0.170 module and game input use their pinned source blobs locally. See [manifest](input-manifest.json). No new package or asset acquired; no geographical dataset fetched. Source branches and #105 original audio head still `b29972b48883e69d31aa88e2a543b91ae6cc2338`; no newly authorized recordings found. Existing 29/230 local original cues; 201 still text-only, all scripts untouched.
- New actual handler and real core/session controlled-clock tests: **3/4 → 4/4**, including both exact recorded check-ins (4.5s repeat does not change cue, trust increment, gesture or cooldown; next interaction after each actual duration succeeds), objective, silent/stalled and urgent-context controls. Baseline reproduction failure preserved.
- Full isolated Node test suite: **146/146 inherited → 150/150** with four new groups. All local original mp3 **29/29** decoded waveform checks passed. This is signal/clock verification, not human transcript or loudspeaker listening. No new geometry, texture, render budgets or hardware timings.

## Actual browser evidence

Existing `/tmp/chromium` 158.0.8127.0, software WebGL/SwiftShader, loopback only. Actual mouse/keyboard and emulated touch controls; test-only intercepted game source appends an isolated eligibility fixture. It removes unrelated threats deterministically and advances the simulation's existing manual check-in eligibility if needed (software rendering is slow); **does not accelerate or seek the recorded media clock**, change the handler, or inject a production debug API. Original decoded media history uses a silent analysis side branch, records each natural end or interrupted play and peak normalized RMS. The rendered aperture is sampled from the game's rig snapshot, not a claim of phonemic sync. Retried attempts preserved: first pause event arrived after the reset to zero (fixed diagnostic records the actual pause call as well), later screenshot delays exhausted the second recording before an unrelated resume assertion, and a mobile baseline tap arrived after natural media end. Simplified final harness measures the relevant turn and media and mutes with actual UI. Previous #710 verifies pause/movement/result save independently; this pass does not claim full campaign play or identical-camera visual change. See individual attempts and evidence below.

### Completed paired cases (4/4)

| Profile | Parent first clip | Candidate first clip | Candidate first/second peak RMS | Candidate sampled mouth aperture |
|---|---:|---:|---:|---:|
| Desktop keyboard | pause invoked at 2.218667s, reset to 0; no ended event | natural ended at 6.68s | .247749 / .266745 | .0086 model units |
| Emulated touch | pause invoked at 6.473478s, reset to 0; no ended event | natural ended at 6.68s | .262421 / .280024 | .0140 model units |

Parent 0/2 natural endings, candidate 2/2; the candidate held the same caption, check-in count and cooldown at the tested repeat, then the next explicit request played the second original cue with nonzero decoded signal. Simulation eligibility was forced only when necessary, so timings differ by device and are not performance comparisons. The touch baseline ended near the recording's trailing quiet portion; do not assert that all such interruptions cut audible words. Both installed durations also pass the deterministic native turn-taking assertions. All four completed sessions report no page or non-aborted failed request errors and unchanged save before mute. Digital RMS is not a loudness benchmark. Desktop and touch captures after the second cue/mute show the same title and preserve the control layout; they are not identical-camera geometry comparisons.

- [Parent desktop](browser-parent-desktop.log), [candidate desktop](browser-candidate-desktop.log)
- [Parent touch](browser-parent-touch.log), [candidate touch](browser-candidate-touch.log)
- [Desktop parent](interrupt-desktop.jpg), [desktop candidate](finish-desktop.jpg), [touch parent](interrupt-touch.jpg), [touch candidate](finish-touch.jpg)
- [Earlier passing touch candidate with UI pause/re-entry](browser-touch-candidate-earlier-pass.log). Earlier diagnostic failed or timed out: [reset sample](browser-first-attempt.log), [desktop resume parent](browser-second-attempt.log), [desktop resume candidate](browser-desktop-candidate-slow-attempt.log), [late mobile tap](browser-touch-slow-attempt.log), [desktop instantaneous second aperture](browser-desktop-sampling-attempt.log). Final harness intentionally uses first aperture sample plus per-element audio history rather than requiring a particular instantaneous second aperture on slow software WebGL. Candidate desktop also passed the additional second aperture check in the earlier iteration of the harness. No runtime changes between attempts.

## Production read-only

Initial live /health GET timed out at connection; retry HTTP 200. /kc-3d, /truth-ave, /the-don all HTTP 200 following redirects. Availability only, not complete map boot or recovery. Main `093ec1b2ec190806aa6025f966315ea9e32a761a`: [Worker run 52974070879](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52974070879) succeeded, [Azure run 52974070873](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52974070873) failed, [monitor run 52974335865](https://github.com/therealstablegenius/blueback-gaming/actions/runs/52974335865) succeeded. Map worker disabled_manually. Main's [full casino release test](https://github.com/therealstablegenius/blueback-gaming/blob/093ec1b2ec190806aa6025f966315ea9e32a761a/test-full-casino.mjs) remains an unconditional assert.ok(true) placeholder; a green deploy is not gate evidence. Current main and parent workflows inspected; new `realism/don-checkin-turn-taking-20261231-0747` has no matching production push trigger. Parent and base branch unchanged. Draft child only; no merge, deployment, workflow dispatch, rollback or activation.

## Reproduce

Use exact parent and candidate game.js files, the checked source manifest, and local Chromium; stage the existing Three.js and game-input files at build-served paths. Run `node --test the-don-tests/*.test.mjs` and `python the-don-tests/verify_reconciled_audio.py`. For each profile (desktop/touch) run:

```
CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/checkin_turn_taking_browser.py --root CANDIDATE --game PARENT_GAME_JS --expect interrupt --profile desktop --shots SHOTS
CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/checkin_turn_taking_browser.py --root CANDIDATE --game CANDIDATE/public/the-don/game.js --expect finish --profile desktop --shots SHOTS
```

No real device acoustic output, exact human anatomy benchmark, hardware frame rate, full CI/shared build, complete mission/campaign, production map boot, context recovery or release readiness tested. Keep in reserve.

# THE DON — one-time narration replay can be stopped without changing preference

December 31, 2026 CST. **Reserve only, do not merge or deploy.** Exact parent #723 `69eb898d42b171f96ce1e0435b171b3b08ceee50`, branch `realism/don-manual-replay-stop-20261231-1447`. Dedicated `the-don-production` remains unchanged. Current main `efc95ff21561009557f1aeead637278f9a551e57`.

## Verified defect and scoped repair

With automatic narration off, the title's explicit opening/briefing narration button starts an original recording one time. Parent continues to show "Narration off" on the global sound control even while original media advances. Activating it stops the old element *then starts a new recording* and changes the saved automatic preference to ON. This means the user cannot stop that one-time playback via the sound control without opting in.

The existing NarrationPlayer now derives a cancellable one-shot request from active, deferred, or queued media while automatic narration is disabled. The header uses the label **Stop replay** and a descriptive title, temporarily omits toggle-specific aria-pressed, and cancels the current queue/media without touching localStorage. On stop, natural completion or failure the normal preference control is restored. No recording, manifest, authored caption, speech envelope, save schema, input binding, game geometry, gameplay rule, map, shared runtime or quality preset changes. Enabled preference retains previous behavior. No new audio generation, voice imitation, or re-recording.

## Exact source and native regression

97 scoped original repository blobs match the remote parent's Git blob hashes. Existing local packaged Three.js 0.170 and a minimal local package.json allow the sparse offline fixture to execute; they are not candidate changes. Original recordings and all 29 waveform checks match the reconciled source branch `the-don-audio-v1` at `b29972b48883e69d31aa88e2a543b91ae6cc2338` (#105); human transcript/acoustic review remains open per the existing manifest. No license changes or external assets acquired.

- Actual handler test: 1/3 parent → 3/3 candidate, exercises opening plus all nine briefing clips, wait-before-manifest cancellation, natural end and ordinary preference toggle.
- Inherited scoped Node: 157/157 → 160/160 including new tests.
- 29/29 local MP3 waveform checks; original files/manifest and two energy envelopes unchanged. No claim of physical speaker playback or new visemes.

## Actual local playable Chromium

Chromium 138.0.7204.0 software WebGL; desktop 1100×700 and 390×844 mobile-emulated touch. Existing real original opening and episode-1 recordings (38 seconds each) started, advanced and produced measured digital RMS signal. Page interactions are actual Playwright clicks/taps and movement is normal keyboard/touch. No game-state or media-clock shim; only initial saved auto-narration-off preference and a noninvasive Web Audio meter/event history are instrumented.

| Scene/profile | Parent after pressing sound | Candidate after pressing sound | Candidate measured peak RMS / nonzero blocks |
|---|---|---|---|
| Opening / desktop | Restarts original; saves ON | Stops; no new file; save unchanged | 0.310 / 96 |
| Briefing / desktop | Restarts original; saves ON | Stops; no new file; save unchanged | 0.378 / 104 |
| Opening / touch | Restarts original; saves ON | Stops; no new file; save unchanged | 0.284 / 44 |
| Briefing / touch | Restarts original; saves ON | Stops; no new file; save unchanged | 0.379 / 95 |

0/4 → 4/4 correct same-preference stop transitions, original media reset to 0 and paused in all cases; candidate did not create a replacement audio element. Native test separately confirms cancellation before manifest arrives. Both browser profiles and both revisions subsequently explicitly replayed a briefing, launched the existing playable arena (replay cancelled), exercised normal movement and pause, and preserved campaign save with zero page errors/non-aborted request failures. Measured candidate forward travel 1.8 and 3.0 scene units on desktop/touch respectively (wall-time input duration was held, not a deterministic movement benchmark). No FPS or hardware performance comparison claimed.

Paired captures in shots/ depict actual stop action on desktop and touch. Desktop home active capture before clicking header was scrolled to the original explicit opening button; header returns into view after activating sound. Therefore use the identical-view desktop home **after** pair and briefing active pair for header comparison, and touch opening/briefing pairs. No geometry changed. First baseline fixture attempt failed because the Playwright route override accidentally bound its request argument as the body; retained first log, corrected handler and reran successfully. The later harness scrolls header into view before screenshots, which does not change source/runtime. Visual evidence not a full layout/accessibility audit.

Reproduce in a loopback fixture with original sources, approved audio and packaged Three:
```sh
node --test the-don-tests/*.test.mjs
python the-don-tests/verify_reconciled_audio.py
CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/manual_replay_stop_browser.py --root . --profile desktop --expect stop --shots /tmp/don-replay
# Repeat --profile touch. For exact parent comparison pass --expect restart
# and --parent-game /path/to/parent/game.js --parent-player /path/to/parent/narration-player.js.
```

## Release and open work

Read-only health, KC3D, Truth Ave, THE DON GET probes returned HTTP 200; not interactive map boot. Main Worker deployment run 53032221702 succeeded; Azure 53032221635 failed; monitor 53032521506 succeeded. Main full casino release test remains an unconditional placeholder. Map worker is manually disabled. Checked all 26 main workflows and eight candidate-parent workflows: no production push trigger matches this child branch; parent PR validation only targets other bases. No operations on production or live map, no main merge, no deploy/rollback, no account/payment/ledger work, no spending.

Read-only public /the-don/narration/manifest.json and pinned main manifest both contain zero installed files. Isolated branch holds 29/230 original source-matched recordings; 201 prepared cues remain unrecorded. Public narration is not represented as fixed by this reserve candidate. No physical phone/GPU, full campaign, full production build, complete real-device accessibility, live map boot/navigation/WebGL recovery or production release gate run as part of this milestone. Separate specific authorization and successful full gates required before any production change.

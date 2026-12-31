# THE DON — restore wounded-player reply priority (December 31, 2026 CST)

**Reserve, do not merge or deploy.** Parent `14b47a91fd80aee835af714092498fb49c8a7254` (#717); dedicated production-development branch unchanged. Branch `realism/don-wounded-checkin-20261231-1247`. No map expansion, geographical data, assets, scene geometry, quality tiers, PBR parameters, audio files/catalog, input bindings, game core, scoring, saving or shared code changed.

## Reproduced defect and minimal fix
The existing recorded check-in turn guard promised that urgent context would retain priority, but checked only the companion's health. At player HP 34 and healthy companion HP 100, after the existing four-second simulation cooldown, the parent still suppressed the player-wounded response. Align the guard with the existing character-context threshold: require both actors to be at or above 35 HP before protecting a routine recorded conversation. The existing nextCharacterLine handler still owns all contextual selection, text, cooldown and gesture. No new health or dialogue mechanics. The existing wounded cue has no installed audio; the prior check-in is intentionally stopped and the UI says **Text-only cue** rather than fabricating speech.

## Native evidence
- Parent existing: 155/155; focused tests with new regression: 5/6 (expected failure, actual context checkin instead of wounded).
- Candidate: 6/6 focused, 157/157 complete scoped Node, 29/29 original installed MP3 waveform checks (FFmpeg). The new tests check HP 34/20 and healthy threshold 35, early cooldown still held, no new audio synthesized, no false error, and no stale speech energy. Existing objective/companion-down/distance/healthy turn and shield regressions still pass.
- Source input: exact bytes of 96 scoped game/test/media/input files fetched and Git blob checks verified from the parent; Three.js 0.170.0 from the existing npm cache, consistent with repository dependency/build. No new dependency imported into the repo.
- Reproduce with the existing browser-ready packaged Three.js and original media, then `node --test the-don-tests/*.test.mjs` and `python the-don-tests/verify_reconciled_audio.py`.

## Actual loopback playable browser
Chromium 138.0.7204.0, software WebGL2, desktop 1100×700 keyboard and 390×844 emulated mobile touch. Actual local original line-0020.mp3 played and was metered. Test-only fixture suppresses unrelated fictional enemies, advances only existing cooldown eligibility for slow rendering, and sets player HP to 34; no changes to media clock, game handler, character selection, rendering or saves. Companion 100 HP, player x=0,z=31, close camera, both actors on screen. Original recording is 6.68 s. Evidence is **caption priority**, not guaranteed natural elapsed-time damage simulation.

| Profile | Parent context after input | Candidate context after input | Parent audio after input | Candidate recorded pause time | Candidate peak RMS / nonzero blocks |
|---|---|---|---|---|---|
| Desktop | checkin (incorrect) | wounded | advancing at 1.16 s | 4.36 s then reset | 0.269 / 29 |
| Emulated touch | checkin (incorrect) | wounded | advancing at 2.61 s | 1.71 s then reset | 0.251 / 21 |

0/2 → 2/2 correct priority transitions, four successful harness executions. Browser meter saw digital RMS signal, not physical speaker output. Candidate shows exact fictional text “THE DON: You look hurt. We can regroup. [fictional dialogue]” with text-only status. Candidate mouth aperture before intervention was 0.014 scene units in each browser, not phoneme timing. Same close camera, player screen height 158 desktop and 147 touch, position unchanged; companion projected height varies slightly with animation. Actual pause controls functional; unchanged campaign save and no page or non-aborted request failures in all four. Screenshots capture the same close view and visible caption; because the fixture sets health immediately between render frames, the depicted health bar can lag the measured internal HP; no HUD refresh or gauge behavior claim.

Reproduce:
```bash
CHROMIUM_EXECUTABLE=/path/to/chromium python the-don-tests/wounded_checkin_browser.py --root . --game public/the-don/game.js --expect wounded --profile desktop --shots /tmp/don-wounded
# Repeat --profile touch; for parent use parent's game.js and --expect blocked.
```

Paired captures: [parent desktop](blocked-desktop.jpg), [candidate desktop](wounded-desktop.jpg), [parent touch](blocked-touch.jpg), [candidate touch](wounded-touch.jpg). Detailed logs in this folder. Neither hardware GPU/FPS, physical phone, full campaign, assistive technology, full shared production build/CI nor live map WebGL recovery was tested. 201 of 230 authored cues remain text-only; further original narration and phoneme alignment remain open. No realism/physical dimension or environmental asset improvement claimed.

## Release gate
[Read-only production probes](production-readonly.txt): four routes returned HTTP 200, not a full map playability claim; main Worker and Azure latest runs failed. Candidate and main workflow triggers inspected: deployment branches main / Azure pattern / school reconcile, Don release gate only the-don-release; neither this unique realism branch nor PR base `realism/don-shield-feedback-20261231-0947` matches production deploy triggers. Scheduled jobs not touched. No release authorization; HOLD.

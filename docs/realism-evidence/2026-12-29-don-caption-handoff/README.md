# THE DON — grouped-caption natural media handoff (reserve only)

December 29, 2026 CST. Parent: `1c87fde006311308057cfebc6186f38cb372e8e6` on `the-don-production`; current portfolio main inspected at `6e25daa0a3c5783b670fb4c859d1d3e78f225d8e`. Candidate branch `reserve/don-caption-handoff-20261229` is a child, not a replacement for the dedicated branch or #266/#389/#399/#507. **No merge, deploy, rollback, map change or release approval.**

## Observed source defect and smallest repair

In the installed nine-chapter game's actual `caption()`, `updateGameplayCaption()` and `NarrationPlayer` code, two important events in a single simulation frame generate one grouped caption. The player resolves the exact installed clips in order. If the first real clip continues past the combined caption's nominal wall-clock deadline, its normal `ended` handler moves to the second clip. Until the second asynchronous play promise resolves, `isPlayingGameplayCaption()` is false. The next RAF can clear the still-current group and cancel that second clip before it ever starts. This is a reproduced native controlled-clock/media-double race, not a report of a physical device or the current live site.

The candidate keeps the exact owned caption for at most **1,000 ms** during a natural transition to a pending second clip. That limit is a deliberate conservative engineering choice, not a measured device-specific threshold. It is not granted to initial delayed cues, stale messages, errors or later buffer stalls. Existing priority events can immediately preempt it; mute, stop and scene changes invalidate it. Pausing freezes remaining grace, and resume does not requeue a clip. Actual media state and facial speech amplitude still use advancing media only: the hold is display ownership, not a playing/speaking claim. Both fictional voice roles, original authored stories, all nine episodes, input, existing character and arena geometry, mission state, saves, local files and quality tiers are untouched. No asset or shared runtime imported.

## Exact paired native evidence

Retrieved 105 exact parent project/narration/test blobs from the authorized GitHub repo and verified each Git object hash before use. Used installed Node v24.24.0 and exact cached Three.js 0.170.0 (the project's pinned renderer). No network input or generated voice.

| Check | Exact parent | Candidate |
|---|---|---|
| Inherited scoped Node groups | 124/124 | 124 inherited groups pass |
| New groups: late handoff, cap, urgency, pause/resume, initial/later buffer | 2/5 (three expected failures) | 5/5 |
| All candidate scoped Node groups | — | 129/129 |
| Actual original file FFmpeg decode, RMS & timing | 29/29 | assets byte-identical |
| Two original fictional Don energy envelopes | extracted from same MP3 bytes, matches tested | unchanged |
| 200 ms into handoff after caption deadline | caption empty, active file null, next media paused | exact group retained, cue-0216.mp3 owned, status playing false |
| Stalled handoff | second recording discarded immediately at expired frame | remains owned at 999 ms, releases at 1,000 ms; no fake playback |
| Urgent new caption during pending handoff | urgent cue plays | urgent cue plays; stale resolution cannot steal |
| Pause/resume during pending handoff | displayed group lost | restores same group, same element, no duplicate |

Input test data uses existing approved clips `cue-0214.mp3` (3.68s) and `cue-0216.mp3` (3.68s), display budget 7.51s including existing 0.15s padding. Original 29 installed recordings match catalog/source hashes; 201 of 230 authored cues are still unrecorded. No score or new music/assets copied, no invented historical recording. Reconciliation and original recording rights/provenance remain as documented in the existing `narration/reconciliation.json` (source PR #105). Human transcript review and physical sound remain outstanding.

### Reproduce on a clean candidate checkout
Install the existing pinned Three 0.170.0 and copy its module to `public/casino-floor/three.module.js` as in the existing build, or use the normal local build. Run:
```sh
node --test the-don-tests/caption-handoff.test.mjs
node --test the-don-tests/*.test.mjs
python the-don-tests/verify_reconciled_audio.py
```
The new native fixture extracts actual game handlers, uses actual installed manifest and controlled media doubles. It does not claim WebGL, natural audio scheduling or frame-time performance. Two existing test doubles were updated for the newly named semantic hold query; no inherited assertions were removed.

### Browser gate
Local Chromium wrapper was present but failed with `/usr/lib/chromium/chromium: not found` (Playwright launch closed before rendering); no falsely reported screenshots, local WebGL, audible speaker check or hardware FPS. The new PR-only, branch-specific, contents-read workflow fetches exact PR head, checks parent from its actual Git parent, stages original parent and candidate source game and matching pinned renderer locally, and runs the above native checks plus the paired browser script. It performs actual opening/game boot, keyboard movement and emulated touch movement in both profiles, controlled two existing cue events through the actual RAF, a deliberately delayed natural media handoff, decoded signal/RMS and caption ownership, baseline reproduced cancellation and candidate continuation. Fault injection is test-only on loopback and narrows unrelated enemy events; no live calls, no actual mission completion or hardware/audio-device claims. It uses an autoplay test flag for deterministic delayed media, so this is not a proof of normal browser autoplay permission. Screenshot and results artifacts are attempted, not claimed before the job succeeds.

## Coordination, release hold and next
- The current portfolio main has advanced from the dedicated branch; main's latest voice worker touched 167 said-voice MP3 paths and two metadata files. Do not conflate those with the dedicated 29 original clips or overwrite main. #105 provenance reused exactly; #266 arsenal remains independent; #389 rocks and #399/#507 audits not duplicated.
- Local installed build differs from full shared production assembly. All 25 main and six dedicated workflow definitions inspected. No existing branch-push deployment trigger matches this reserve ref; the added workflow is branch-filtered PR testing only, no remote production services, no write credentials. Complete shared build/CI, entire nine-episode playable run, actual hardware GPU, physical mobile/controller/audio, accessibility and live map boot/recovery remain unverified here.
- Site monitor issue #347 is open; the current main report says green while other read-only monitor evidence and older map tests conflict. Cloudflare run 52574294599 passed and Azure 52574294655 failed for a8ae236259bd53eb1ea993e58e4ed3121a12f631—not this candidate. #582 records a stale civic branch boot failure at kc-3d.js:698, ReferenceError: body is not defined. It is not a diagnosis of the intermittent production incident. No map runtime/data/feature changes or live requests from this test. Preserve all working map features and do not speculate a rollback.
- [Rotating portfolio ledger](coverage.md) retains current 60 source doors and other game titles. Continue separate civilian aerospace #554 / existing SDK evidence before any new acquisition; next independent non-map environment candidate as listed, and resume dedicated narration acquisition when new approved originals are available.

**Disposition: reserve only.** No merge or production action.

# THE DON — narration integrity and integration reserve checkpoint
December 28, 2026 CST. **Source audit only — not a gameplay patch, audio delivery, or release candidate. Do not merge or deploy.**

## Pinned scope
- Main: `2bdb50124eb4a26c51cd328601f798455ee346fe`.
- Dedicated `the-don-production` parent: `1c87fde006311308057cfebc6186f38cb372e8e6`.
- Approved original audio source [PR #105](https://github.com/therealstablegenius/blueback-gaming/pull/105), `b29972b48883e69d31aa88e2a543b91ae6cc2338`.
- Arsenal coordination [PR #266](https://github.com/therealstablegenius/blueback-gaming/pull/266), inspected head `f216ab1192a6a546860cc96e8a22eda5ca14122b`; independently divergent, not an integrated release.
- Other work remains separate: #389 weathered rocks, #395 Cuban Smoke saga coverage, #374 civilian Kepler, #383 EKG, #380 Prison Block, #376 Mystery Reels, #370 Holler, #367 Estates. No edits, redeployment or retesting of those candidates.

## Executed source-integrity checks
Read GitHub directory descriptors (name, blob SHA, size) for the exact parent and original-audio source; parsed scripts.json, manifest.json, reconciliation.json and the runtime caption duration table in-memory, and compared them deterministically. The execution workspace failed to connect, so this is an independent read-only metadata/JSON analysis, **not** new FFmpeg, Node, browser or game testing.

| Check | Result |
|---|---:|
| Authored catalog keys / file names, all distinct | 230 / 230 |
| Manifest clip keys / installed MP3 files | 29 / 29 |
| Record agrees with original source blob+size, dedicated blob+size, manifest key-file pair, and authored script file | 29 / 29 |
| Missing installed assets referenced by manifest, or stray installed MP3 | 0 / 0 |
| Runtime caption duration entries matching prior decoded metadata | 9 / 9 |
| Original source MP3 outside reconciliation | 1 (score.mp3, deliberately excluded) |
| Source-recorded duration (sum of existing measurements, not newly decoded) | 485.88 s |
| Installed source metadata byte sum | 2,932,060 B |

No new approved narration recording was found in #105 (unchanged source head), nor by the targeted Don/audio branch and narration PR inspection. This is not an exhaustive search of all private/raw voice holdings. No protected music or any additional audio is acquired or created.

### Voice-specific recording queue — before / after: unchanged audio, better documented coverage
| Voice in authored script | Installed | Authored | Missing |
|---|---:|---:|---:|
| Narrator | 27 | 36 | 9 |
| Fictional Don (not historical/real-person recording) | 2 | 106 | 104 |
| Coalition partner | 0 | 88 | 88 |
| Total | 29 | 230 | 201 |

Existing narrator measurements total 472.54 s and fictional Don 13.34 s; no partner voice recording exists in this dedicated manifest. This is 12.6% cue coverage; the companion role and dialogue need particular attention. Prior recorded waveform metadata shows 18 positive floating-decoded peak values, maximum +1.44 dBFS; the dedicated player sets volume 0.75. Do not infer physical-device clipping, acoustic safety, or transcript correctness from metadata/volume alone. Preserve originals and verify actual output on desktop/mobile with waveform and human transcript review.

Suggested next **approved original recording** tranche: the nine gameplay/status narrator gaps (cue-0218 and cue-0222 through cue-0229), then companion dialogue, then remaining fictional Don interactions. This ordering is a proposed recording priority, not new assets, a claim of approval, or invented factual quotations. All text remains existing catalog content. Keep fictional dialogue labeled.

## Integration hazard confirmed at arsenal head (not a claim that a merge occurred)
- Dedicated parent's `public/the-don/narration/manifest.json` has 29 MP3 entries, imported via `NarrationPlayer` and `CaptionTimeline` in game.js; its caption-duration table matches all nine measured recorded gameplay captions. The arsenal branch's same directory has only a manifest with an empty files array; its game.js instead has the older single audio object and opening/episode-only file lookup. A wholesale replacement with the arsenal tree would regress this feature.
- All 241 filenames returned by the three pages of #266's file list were checked. Its advertised change list modifies game.js, game-core.js and render.js, but does **not** list the narration directory, narration-player.js, speech-envelope.js or caption-timeline.js. This does not predict a three-way merge's result. Its PR metadata reports non-mergeable and is not a tested integration.
- On a future isolated reconciliation branch: preserve the dedicated narration directory and explicit imports; adapt arsenal changes without replacing the dedicated timing and audio pipeline. Require 29/29 exact file integrity, 9/9 runtime metadata checks, async manifest/replay/mute/pause/context-loss cases, audible delivery, matching speech/caption timing, desktop/touch playable cases, companion presentation, gameplay saves and release gate before any integration promotion. Do not change #266 directly or create new arsenal assets here.

## Portfolio rotation
Pinned main `axiom0-casino/floor/universe.js` (blob `24d6e66064967d93da08f8e8ffebeee7adb0f383`) yields **60 distinct door IDs and 60 distinct hrefs**; doors include indexes/components, not 60 verified live games. Main gallery and `src/site-assets.ts` route registrations include The Don, Genine, Slaughterhouse 9, The Things We Keep, The Holler, Hell's Half Acre and They Can't Hear You Scream. Main has the two source campaigns Cuban Smoke and Truth After Cuba under public/the-don-saga; the pinned lobby HTML has no link to that subdirectory, and #395 separately records the seven other reserve campaigns. Source presence does not prove live playability.
Carry forward [the prior full rotation ledger](../2026-12-28-don-cleated-crates/coverage.md) (including casino presentation-only, independent 3D environments and previously measured work; not retested). AXIOM's README confirms an opt-in graphics foundation (not every game), seven calibration/compressed assets, WebGL2 tested historically, WebGPU/device FPS not verified. No engine migration, geometry, terrain, or quality-tier changes here.
- Current Don checkpoint: audio assets unchanged; new cross-source verification, voice coverage breakdown and concrete arsenal preservation contract.
- Next game candidate: standalone cabinet presentation or independent 3D environment from the existing rotation after workspace recovery; keep payout/ledger/transaction systems untouched. Prioritize newly approved Don recordings if supplied; #389 paired game-browser evidence remains open.
- Civilian aerospace: no new source or license acquisition this pass; preserve #374 Kepler, #358 solar lighting, #292 frame SDK, #322 LRO. No SpaceX license claim or spending.

## Reproduction outline
Using exact pinned Git refs above, collect metadata from GitHub Contents API `public/the-don/narration` at both refs. Parse dedicated scripts, manifest and reconciliation files; for each record assert source/file names exist with identical sourceBlob and bytes; assert manifest.clips[record.key] and script.clip[key].file equal record.file. Compare the narration-player.js captionDurations literal against the durations in the nine caption records; group scripts and reconciled records by voice, subtract counts. Count distinct D(...) IDs and hrefs from universe.js at the pinned main. Read game.js and narration manifest at arsenal head, and inspect all three #266 changed-file pages. These exact checks were executed in-memory.

## Release / testing
Checked the 24 workflow sources from pinned main, six from the dedicated parent. Cloudflare push deploy is main only; Azure pushes match main/azure-** with main-only deployment; In the Margin main-only push; voice worker push is voices; all other relevant test workflows use path or dedicated branch filters. The new documentation-only child `realism/don-narration-integrity-20261228-1047` does not match production push filters. No workflow manually dispatched. No deployment, account, payment, live service or main change.

**Not run:** local workspace checkout, executable Node/automated gameplay regression, browser desktop/touch, identical-camera before/after images, new waveform decode/playback or physical device, full game/CI/build, frame-time or GPU test. Environment connection failed before local execution; do not consider this audit release evidence. Full release HOLD.

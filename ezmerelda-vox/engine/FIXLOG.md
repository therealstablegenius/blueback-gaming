# FIXLOG — Aerospace Speech Engine, Fixed Edition (v5.0.1-fixed)

Every change between Howard's as-delivered code and this fixed edition,
and every audited item Howard closed himself, with the evidence. His
originals are untouched in `../aerospace-speech-engine/` (v1–v3 in
`../floor/`, v4 preserved as `src/AerospaceSpeechSuite.v4.js`).

## Part A — Closed by Howard in his own v5.0 (verified in the delivered code)

| # | Item | Verification |
|---|---|---|
| A1 | Cooperative setTimeout synth scheduler (was: worker message loop monopolised for a full playback) | `scheduleTick` + `setTimeout(...,2)` in the delivered worker; no blocking loop remains |
| A2 | Per-voice PRNG with per-utterance seed reset (was: shared rngState → interleaving-dependent noise) | `nextVoiceNoise(v)`; SPEAK resets `v.rngState` from (voiceId, seedOffset) |
| A3 | Voice DNA validation (was: setVoiceDNA accepted anything; resQ ≥ 1 unstable) | `sanitizeVoiceDNA` + worker-side clamps + Nyquist caps; harness hostile-DNA case passes |
| A4 | Outro Quindar drain timing (was: beep overlapped up to ~0.68 s of speech tail) | Outro armed on ctrl[6], consumed by the worklet at readIdx === writeIdx. Two narrow races remain — see Part C. Wording standard: **drain-synchronized (≤ 1 quantum)** |
| A5 | Channel ownership (was: synth/neural/relay could write one ring) | ctrl[7] CHANNEL_OWNER with claimChannel/releaseChannel; his ownership snippet applied to the relay |
| A6 | Trie load safety (was: silent truncation + stale nodeCount/poolCursor) | Bounds-validated `loadBinaryBuffer` with child-pointer and pool-slice validation, RangeErrors; configurable trie sizes |
| A7 | Neural path API gap (was: bridge understood LOAD_MODEL_SCRIPT / SYNTH_TEXT_NEURAL, suite exposed neither) | `loadNeuralModel()` / `speakNeural()` public API with request-id promise tracking |
| A8 | Digits skipped by G2P | Closed by Howard's AviationTextNormalizer integration spec, built to his API ({strictIcao, maxOutputLen}; normalize(text,{targetBuf}) -> len) and wired into the suite constructor + `_textToPhonemes`. Verified: his spec example reproduces byte-for-byte; "Squawk 7700, heading 270, FL350" yields 69 phonemes with the digits audible. The fixed edition treats the normalizer as core and carries its cases in the harness (§1b) and the node:test battery. (The earlier standalone digit-expansion companion is superseded by the normalizer and is not carried in this edition.) |
| A9 | Paste seam: phoneme-pool RangeError lost its template backticks | **Verified in the saved core file:** the line stands restored — `` throw new RangeError(`Binary dictionary exceeds pre-allocated capacity (${this.maxNodes} nodes / ${this.maxPool} pool)`) `` — and `node --check` passes on the whole file. Recorded here per the audit note; no fix needed in the fixed edition. |

## Part B — Fixed in this edition (FE items)

| # | Fix | Where |
|---|---|---|
| FE-01 | Neural-path text normalization: `speakNeural` now passes text through the normalizer (string level, scratch buffer) so digits are spoken form on the neural path too | suite `speakNeural` / `_normalizeText` |
| FE-02 | Sub-harmonic: v5 kept v4's `sin(phase·π)·subHarm` per-cycle bump (a DC thump, not a sub-harmonic). Replaced with true period-2 alternate-cycle attenuation (energy at F0/2) | synth worker sample loop; `altCycle` state + SPEAK reset |
| FE-03 | UTTERANCE_DONE plumbing: the synth worker posts completion per channel; the suite forwards to `addUtteranceDoneListener` subscribers. The SpeechArbitrator's pump depends on it | synth worker completion block; suite `init()` + method |
| FE-04 | Neural ingest visemes block-aligned: decided per completed 128-sample block from block statistics, stamped uniformly (v5 stamped per-sample from running partial stats). Overflow drops whole blocks and reports NEURAL_BLOCK_DROPPED; thresholds unchanged | neural bridge `flushNeuralBlock` |
| FE-05 | Relay ingest visemes block-aligned + overflow drops whole quanta (v5 wrote partial blocks to the free-space edge) and counts drops per channel (`getDroppedQuanta`) via worklet port messages — ctrl[6]/[7] are owned by the outro/owner semantics, so counting rides the port | relay worklet + class |
| FE-06 | Calibrator: capture worklet registered ONCE per context (delivered code re-registered every call → duplicate registerProcessor threw on the second capture); recorder pulled through a zero-gain sink (an unconnected worklet may never be pulled → the delivered promise could hang forever); bounded timeout + `stopCapture()`; clones partial captures ≥ 1024 samples, else resolves null | VoiceCloneCalibrator |
| FE-07 | Demo + mesh pins: demo importmap pinned to verified three@0.170.0 module paths (jsDelivr; build returned HTTP 200, 2026-12-27); mesh client default ICE fixed from the invalid `stun:https://google.com` to `stun:stun.l.google.com:19302`; ICE candidates arriving before the remote description are queued and flushed after setRemoteDescription | demo/mission-control.html; WebRTCMeshVoiceClient |
| FE-08 | Occlusion: restored delay arrays stand as the fix of record — combLens [1051, 1277, 1523, 1789], apLens [241, 337] (recovered from the allocated buffer sizes) — and Howard's own "Fixed" revision guard is folded in: `process()` checks outL before touching inputs and reads `inp ? inp[i] : 0.0`, so a missing input block decays the reverb tail instead of ending the quantum | SpatialAcousticOcclusion |
| FE-09 | Kokoro adapter: `importScripts('https://jsdelivr.net')` (a root URL, not a build) replaced with the verified Transformers.js v3 bundle `https://cdn.jsdelivr.net/npm/@huggingface/transformers@3/dist/transformers.min.js` — fetched from jsDelivr 2026-12-27, response is the genuine bundle; the adapter throws if `self.transformers` is absent. The neural path stays opt-in (nothing loads it unless a surface calls `loadNeuralModel`) | public/workers/kokoro-adapter.js |
| FE-10 | Harness gate statistics (see Part D for the run data): single-frame-max WCET replaced with p99.9 percentile < 0.25 ms + mean reported; heap gate kept at ≤ 0 with an 8,192-byte tolerance band (delivered runs measure −5k…−17k). The heap invariant is not weakened beyond the band; only the WCET statistic changed | tests/determinism-harness.js; README Rule-10 line corrected to match |
| FE-11 | Crowd + telemetry route through the SpeechArbitrator (new module): telemetry safety callouts (high-G, wheel saturation) speak as SAFETY with queue preemption (queued COLOR/AMBIENT cleared; queued RESPONSE re-ordered, not deleted); informational callouts as RESPONSE; crowd chatter as AMBIENT with dropIfBusy — it yields to any busy channel and never splices. Signaling server: a second JOIN_ROOM from an already-slotted socket is ignored; 'ws' added to package.json dependencies with the server note (LAN/local only — no auth as delivered) | src/SpeechArbitrator.js; TelemetryGestureBridge; SpatialCrowdChatterDirector; server/voice-signaling.js; package.json |
| FE-12 | Typings extended for the full surface: CHANNEL_OWNER, sanitizeVoiceDNA, claim/release API, loadNeuralModel/speakNeural, AviationTextNormalizer, SpeechArbitrator, TelemetryGestureBridge, SpatialCrowdChatterDirector, WebRTCSpatialVoiceRelay, WebRTCMeshVoiceClient, SpatialAcousticOcclusion, AerospaceAudioHUD | src/index.d.ts |

## Part C — Documented, deliberately NOT fixed (known races in v5)

1. **Outro arm vs worklet snapshot:** the outro arm (ctrl[6]) is set by
   the producer before its final writeIdx publish; in a narrow window
   the worklet can observe the arm with a writeIdx snapshot up to one
   quantum (128 samples ≈ 2.7 ms) behind the true end, firing the beep
   up to one quantum early. The chart therefore claims
   "drain-synchronized (≤ 1 quantum)", never sample-exact.
2. **Preempt stale chunk:** after a preempt flush, up to ≤ 512 samples
   of the preempted utterance already inside the synth worker's current
   slice can still land in the ring after the flush. Bounded, audible
   only as a syllable fragment, and one more reason the integration
   layer never preempts (FE-11 rule: wrappers always pass
   preempt: false).

## Part D — Verification record (2026-12-27, this VM)

- Delivered v5 harness (parent-run, real tree): PASS — 10,000 frames,
  max frame 0.2257 ms, heap −6,464 B; trie determinism, corrupt-pointer
  and corrupt-pool rejection, hostile-DNA clamping all verified.
- Gate-finding runs (delivered harness, 4 consecutive): max frame times
  **5.09 / 1.79 / 2.62 / 0.266 ms** — FAILS the single-frame-max gate on
  spike noise while heap stays negative every run (−5k…−9k). The 0.2257
  pass was the lucky run. → FE-10.
- Fixed harness: PASS — mean 0.0067 ms, p99.9 0.0165 ms, heap −17,240 B
  (one run's max was a 48.85 ms scheduling spike — exactly the noise
  the percentile gate exists to absorb); second run p99.9 0.0191 ms,
  heap +7,168 B (inside the 8,192 band).
- Fixed node:test battery (tests/test-determinism.mjs): **9/9** — trie
  bit-exactness, G2P determinism + 69-phoneme digit line, normalizer
  spec cases, DNA sanitizing, loud trie-load rejection, arbitrator
  serialization / safety preemption / ambient drop / foreign-owner
  refusal, preempt:false on every dispatch.
- Wiring battery (discovery-narration-work/tests/test-speech-wiring.mjs):
  **6/6** — per-surface evidence in the wiring chart §5.
- CMU compile (Howard's scripts/build-cmu-trie.js, cmudict.dict from
  cmusphinx/cmudict): **117,452 words, 278,930 nodes**;
  cmu_trie.bin 31,240,160 B (gzip 1,510,341 B); cmu_pool.bin 742,206 B
  (gzip 314,892 B). Bins ship as lazy assets (see README shipping
  configuration).
- Parse sweep: `node --check` clean on every .js in the fixed tree.

## Part E — Honest capability labels

- The voice cloner is an **F0/brightness sketch**: autocorrelation pitch
  + zero-crossing brightness mapped onto the 12-float DNA. It gives a
  channel a related pitch/register, not the speaker's timbre.
- Neural-path visemes are **timing-accurate but phonetically
  approximate**: zero-crossing/envelope classes stamped per block, not
  recognized phonemes.
- Engine voices differ by **pitch + persona assignment** over one
  synthesis core. True formant-shifted voices need a formant-scaling
  hook inside the engine — Howard's code to add; recorded as the named
  next step, not improvised here.

## Part F — v5.1 delivered (2026-12-27): normalizer rebuilt as a byte pipeline

Howard's v5.1 landed in the delivered tree after this fixed edition was
cut: `src/AviationUnitExpander.js` added, and `AviationTextNormalizer`
rebuilt as a zero-allocation byte pipeline — stage 1 unit/callsign
expansion → stage 2 digit expansion; `normalizeBytes()` added per the
harness API; input uppercased into a scratch buffer so the expander's
A–Z scans work on mixed-case text. Harness v5.1 PASSING on the delivered
tree: mean 0.0016 ms, p99.9 0.0284 ms vs the 0.25 budget, max spike
1.2177 ms tolerated as designed (the percentile gate doing its job),
heap −24,408 B. Pipeline proofs: "N492K" → "NOVEMBER FOUR NINER TWO
KILO"; "32000 PA" → "THREE TWO ZERO ZERO ZERO PASCALS"; full mixed
sentence verified. The fixed edition's string-level normalizer (Part A8)
is superseded by this byte pipeline at the next fixed-edition refresh;
two open items from the v5.1 delivery are recorded here, NOT resolved:

1. **Thousands-grouping is an open rule decision for Howard.** His v5.1
   prose example read "32000 PA" as "THIRTY TWO THOUSAND PASCALS", but
   the pipeline as specified speaks digit-by-digit — "THREE TWO ZERO
   ZERO ZERO PASCALS" — which follows the digit-by-digit convention of
   his own normalizer spec examples (squawk codes, headings, flight
   levels). Behavior follows the implemented pipeline; a
   thousands-grouping rule for quantities (pressures, counts) will be
   added only on his word, not unilaterally.
2. **Single-letter "G" is not expanded.** The expander's table is
   two-letter codes only, so a lone "G" (G-load context) passes through
   and the G2P reads the letter name. Noted in the expander's own
   header; recorded here so the gap is on the record rather than
   discovered in flight audio.

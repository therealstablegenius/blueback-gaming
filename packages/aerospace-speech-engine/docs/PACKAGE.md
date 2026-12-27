# Package Document — aerospace-speech-engine, Fixed Edition

**Version:** 5.0.1-fixed (Howard's v5.0 core + integration fixes)
**Front document:** `README.md` (extended, not replaced, by this edition)
**Change record:** `FIXLOG.md` (Part A: closed by Howard in v5 · Part B: FE-01…FE-12 · Part C: documented races · Part D: verification record · Part E: honest capability labels)
**Wiring authority:** `docs/speech-wiring-chart.md` (HRM-SPEECH-WIRING-001 rev 1.0; copy also in the casino goal files)

## Contents

- `src/AerospaceSpeechSuite.js` — v5 core (fixed edition): 8-channel SAB broker, formant synth worker (cooperative scheduler, per-voice PRNG), neural bridge worker, CapCom worklet, trie + G2P, channel ownership, normalizer wired in.
- `src/AviationTextNormalizer.js` — Howard's integration module (core): digits → spoken aviation form before the letter-only G2P.
- `src/SpeechArbitrator.js` — NEW (fixed edition): the conversation-engine serialization/priority wrapper. All initiative speech routes through it; it always dispatches `preempt: false`.
- Companions: ARKitFacialRigDriver, VoiceCloneCalibrator, TelemetryGestureBridge, SpatialCrowdChatterDirector, WebRTCSpatialVoiceRelay, WebRTCMeshVoiceClient, SpatialAcousticOcclusion, AerospaceAudioHUD.
- `src/AerospaceSpeechSuite.v4.js` — v4 preserved as the record.
- `public/workers/kokoro-adapter.js` — neural adapter (opt-in; verified Transformers.js pin, FE-09).
- `public/assets/` — compiled CMU bins (lazy assets; see shipping configuration).
- `server/voice-signaling.js` — WebRTC slot broker ('ws' dependency declared; LAN/local only, no auth).
- `demo/mission-control.html` — demo with verified three@0.170.0 pins.
- `tests/` — determinism harness (smoke gate) + node:test battery (exact gates).
- `.github/workflows/ci-determinism.yml` — parse + battery + harness on every push.
- `scripts/` — CMU compiler + repo-sync deploy script (manifest reconciled to the 27-file tree).

## Integration contract (summary; the chart governs)

Recorded narration is primary everywhere it exists. The engine tier
activates only under cross-origin isolation and fails closed to the
surface's existing voice path. One producer per channel (ctrl[7]).
Arbitration through SpeechArbitrator with `preempt: false` always.
Quindar outro is drain-synchronized (≤ 1 quantum). Shipping dictionary:
seed lexicon in-code by default; full CMU (117,452 words, ~35 MB RAM
as a compiled trie) as lazy assets only where a surface opts in —
never site-wide.

## Deployment gating note (for the release pass)

Pages loading this package need `Cross-Origin-Opener-Policy:
same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. The live
host's header status is unverified; surfaces run their fallback tier
until it is confirmed. Nothing in this package is on sale; play credits
only; no campaign content.

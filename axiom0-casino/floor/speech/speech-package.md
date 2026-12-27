# Aerospace Speech Package — Discovery Flight

Assembled 2026-12-27 under Howard's orders: "use this" (his
AerospaceSpeechEngine), "develop this to fully accommodate what we need
and push it with the package, add multiple voices to this package"
(2026-12-27 00:39 CST). The core is Howard's own code, his authorship,
carried **byte-verbatim** (sha256
`5de9769706572fe85b44c43918600ccf8566ef5eaade3a7e8e218dbe4638b56f`).
All development lives in companion modules beside it; his file is never
edited in place.

## Contents (`floor/speech/`)

| file | role |
|---|---|
| `AerospaceSpeechEngine.v2.js` | Howard's v2.0 engine, verbatim: 41-entry ARPAbet LUT (40 phoneme rows published, ids 0–39), rule-based G2P (`textToPhonemes`/`speak`), synth worker with backpressure, sample-accurate viseme ring, 3-formant cascade with coarticulation glide, 6-DOF HRTF listener. |
| `speech-voices.js` | Voice-profile registry: five personas as engine configurations (base pitch) + role routing. |
| `aviation-digits.js` | Companion text pre-expansion: digits → spoken aviation form before text reaches `speak()`. |
| `pronunciation-overlay.js` | Companion dictionary: 52 flight-vocabulary words → explicit phoneme-ID sequences; G2P fallback otherwise. |
| `speech-wrapper.js` | Serialization wrapper + fail-closed gating + occupancy/busy state + viseme passthrough. |
| `speech-package.md` | This document. |

Tests: `tests/test-speech-package.mjs` — 14/14 (core byte-identity,
headless construction, G2P vocabulary smoke, digit cases, voice table,
overlay hits + G2P fallback, serialization integrity under rapid calls,
watchdog clear, phoneme determinism, fail-closed with and without init).

## Verification of his file as saved

- `node --check` — **parses clean**.
- Headless G2P smoke on the flight's core vocabulary: all phrases parse
  to non-empty sequences; "rotate" → R AA T AE T; "Wheeler Tower" →
  W IY L ER SIL T AW ER.
- **Paste seam (integration note, not an edit):** Howard's paste carried
  a stray "Use code with caution." line inside `synthesizePhoneme`;
  the saved file omits that artifact line and parses as coherent code.
  Recorded here so the record of what was received is exact.
- **Digits confirmed skipped:** `textToPhonemes('1234')` returns 0 —
  his parser's default case drops digits entirely, which is why the
  aviation-digits companion exists.

## Two summary-vs-code gaps (notes for Howard, his code untouched)

1. **Per-phoneme bandwidth is not implemented.** The LUT carries no
   bandwidth column in use; the synth worker's resonator radii are
   constants (r1 0.965, r2 0.950, r3 0.935) for every phoneme.
2. **The announced first-order lip-radiation difference does not appear
   in the pasted code.** A comment at the envelope step announces it
   ("Gentle high-pass lip radiation emphasis (first-order difference
   approximation)"), but `outSample` is computed from `y3` directly —
   no difference term is applied.

## Voices

| profile | pitch | persona | serves roles |
|---|---|---|---|
| INSTRUCTOR | ~110 Hz | The citizen pilot / instructor, default male | pilot, instructor |
| TOWER | ~185 Hz | Wheeler Tower controller, female, clipped ATC phraseology | tower, atc |
| GROUND | ~95 Hz | Wheeler Ground, deeper male, taxi-paced | ground |
| STUDENT | ~150 Hz | The first-lesson student, younger | student |
| CAPCOM | ~120 Hz | Radio persona, mission cadence (flagged radio) | capcom, radio |

**Honest mechanism note:** profiles differ by base pitch and by which
lines they are assigned. That is pitch variation of one synthesis core,
not distinct vocal tracts. True formant-shifted voices need a
formant-scaling hook inside the engine's LUT/DSP — Howard's code to
add, recorded here as the named next step.

**Tier order:** the recorded Ziggy narration clips remain the primary
voice tier. Engine voices are the deterministic tier beneath them —
they render lines with no recording, and they give the non-pilot
speakers (tower, ground, student, capcom) voices of their own. The
Conversation Engine routes lines to voices by speaker role and drives
this package exactly as it drives the Narrator: priority classes,
staleness, and continuity apply regardless of which voice renders.

## Integration contract

- **Serialization is a hard contract.** His shared `utteranceQueue` is
  not safe against overlapping `speak()` calls — a second call
  overwrites phonemes the worker is still reading (his ctrl[4]/[5]
  utterance indices are declared but unused). All speech goes through
  `speech-wrapper.js`: it composes each utterance's full phoneme
  sequence, holds a FIFO, and writes the shared queue + posts SPEAK
  only when the previous utterance's final sample has been published
  (ring write index reaches the expected end mark). Nothing calls his
  `speak()` directly.
- **Digit expansion happens before parsing.** Any text bound for the
  engine passes `expandAviationDigits` (inside the wrapper's
  `phonemesFor`): zero/five/niner, digit-by-digit headings and
  frequencies around "point", thousands-form altitudes.
- **Pronunciation overlay splices at word level.** Dictionary words
  ride their explicit sequences; all other words ride his G2P verbatim
  (run per word, read out of his queue, spliced with SIL joints).
- **Backpressure watchdog (designed escape).** His worker never
  overwrites unplayed audio *while the reader drains*; its bounded
  watchdog (500 × 4 ms ≈ 2 s) breaks the wait if the reader stalls
  permanently — e.g. a suspended audio context. Integration rule:
  dispatch only on a running context (the wrapper checks and resumes,
  and holds the queue if the context will not run). The wrapper's own
  watchdog force-clears a stale in-flight mark after playback time
  + 5 s and logs it, so a stall degrades to an event, never a wedge.
- **Spatial/viseme:** `syncFrame` telemetry (sample-accurate viseme +
  jawOpen from his viseme ring) is the lip-sync source for any 3D
  speaker mesh the operate view presents, and his HRTF panner is the
  spatial path when the engine speaks in a 3D scene. Where no mesh
  exists the telemetry is simply unused — no mesh is invented.

## Fail-closed gating (deployment note for the release pass)

SharedArrayBuffer requires a **cross-origin-isolated** serving context:
the pages that load this package must be served with
`Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp` (or credentialless).
Where isolation is absent, the wrapper reports the engine unavailable
and the existing SimKit AudioEngine robot fallback carries every line —
**the flight never breaks for the engine's absence.** Recorded clips
are unaffected either way; they are the primary tier.

## Defect history (for the record)

v1 (kept beside v2 in `floor/` for the record) carried two defects —
ring overrun on enqueue and viseme published at enqueue time rather
than playback time. Howard's v2 resolved both himself (worker-side
backpressure; per-sample viseme ring read at the worklet's read
position). The companions above address only what v2 leaves open:
digits, irregular pronunciation, utterance serialization, and gating.

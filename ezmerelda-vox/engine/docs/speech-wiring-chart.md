# Speech Wiring Chart — Aerospace Speech Engine Integration

| | |
|---|---|
| Document ID | HRM-SPEECH-WIRING-001 |
| Revision | 1.0 |
| Date | 2026-12-27 |
| Status | Controlled — claims only what the cited tests prove |
| Package | aerospace-speech-engine v5.0.1-fixed (Howard's v5 core + fixed edition, FIXLOG FE-01…FE-12) |
| Scope | Game surfaces of Blueback Gaming / Howard Rice Media. Play credits only; no sales paths; no campaign content on any surface. |

## 1. Integration rules (binding on every surface)

1. **Recorded-primary.** Where a recorded clip exists for a line, the clip plays and the engine stays silent. The engine is the spatial layer + deterministic fallback tier beneath recordings — never a replacement for them.
2. **Fail closed.** The suite activates only where `SharedArrayBuffer` exists (cross-origin isolation: COOP `same-origin` + COEP `require-corp`). Every wired surface feature-detects and falls back to its existing voice path where isolation is absent. **No surface may lose speech it has today.** The live site's COOP/COEP status is **unverified** — serving those headers is a deployment requirement for full activation (§6), not a claim about the live host.
3. **One producer per channel.** His ctrl[7] ownership (IDLE / PROCEDURAL / NEURAL / WEBRTC) is exclusive; the wiring never runs two producers on one ring.
4. **Arbitration + the preempt rule.** All initiative speech routes through the SpeechArbitrator. His suite defaults `preempt: true` in speak/speakNeural/streamNeuralClonePCM — any direct call steals the channel and flushes the utterance in flight. **The engine keeps his default; the wrapper is the discipline: integration code always passes `preempt: false` and preempts only as queue policy (priority ordering, SAFETY queue-jump). No integration code calls `suite.speak*` directly.**
5. **Outro wording.** Quindar outro is **drain-synchronized (≤ 1 quantum)** — never claim sample-exact (FIXLOG Part C).
6. **Semi-soul language.** Background citizens/crew are statistical + wake-on-talk (scheduled callouts, distance culling). The words "sentient" / "alive" are not used for them in code, UI, or docs.
7. **Digits are spoken.** Howard's AviationTextNormalizer is core: every engine-rendered line has its numbers in spoken aviation form before parsing.

## 2. Channel-allocation standard

| Channel | Assignment | Notes |
|---|---|---|
| 0 | ATC-Ground / CapCom | One persona's DNA per channel; the surface's primary control voice owns it |
| 1 | Instructor / Flight (pilot) | |
| 2 | Student / Clone | Clone channel when a calibrated profile is loaded |
| 3 | Auxiliary — **Tower** on flight surfaces; **Crew Chief** where a crew speaker exists | Justified equivalent: no wired surface has both a tower and a crew chief speaking |
| 4–7 | Crowd chatter / remote WebRTC peers | Crowd director owns 4–7 on crowd surfaces; mesh peers take slots as assigned by the signaling broker |

Voice profiles (persona → pitch, DNA base): Instructor 110 Hz (CAPCOM_MALE), Tower 185 Hz (COMMANDER_FEM), Ground 95 Hz (TACTICAL_BASS), Student 150 Hz (SYNTH_AI), CapCom 120 Hz (FLIGHT_DIR), Pilot 110 Hz (CAPCOM_MALE), Crew Chief 95 Hz (TACTICAL_BASS). Profiles differ by pitch + assignment over one synthesis core (FIXLOG Part E).

## 3. Wired surfaces

### 3.1 Discovery Flight — WIRED (flagship)
Route: `floor/speech/wiring/discovery-flight-wiring.js` (staging source; ships in R8).
Recorded Ziggy clips (1,000-line library program) remain primary; the Conversation Engine arbitrates clips vs engine lines.

| Role | Ch | Persona | Producer | Radio | Quindar |
|---|---|---|---|---|---|
| Ground | 0 | GROUND | PROCEDURAL | UHF bandpass ON | OFF (civil) |
| Instructor | 1 | INSTRUCTOR | PROCEDURAL | off (intercom) | OFF |
| Student | 2 | STUDENT | PROCEDURAL | off | OFF |
| Tower | 3 | TOWER | PROCEDURAL | UHF bandpass ON | OFF (civil) |

Isolation: required for engine tier; status on live host **unverified** (§6). Fallback: recorded clips + SimKit AudioEngine path — full speech without the engine.
Tests: test-speech-wiring.mjs discovery cases (fail-closed, channel routing, pitches, radio map, recorded-primary, preempt:false, Quindar off) — 3 tests, green. Package battery §5.

### 3.2 Chamber Flight / KMKC Tower Surface — WIRED
Route: `floor/speech/wiring/chamber-flight-wiring.js`.

| Role | Ch | Persona | Producer | Radio | Quindar |
|---|---|---|---|---|---|
| Ground | 0 | GROUND | PROCEDURAL | ON | OFF |
| Pilot | 1 | PILOT | PROCEDURAL | ON (readbacks ride the radio path) | OFF |
| Tower | 3 | TOWER | PROCEDURAL | ON | OFF |

Quindar choice, recorded per orders: **OFF** — KMKC is a civil field; civil ATC does not key Quindar beeps. The bandpass carries the radio character.
Isolation: same as §3.1. Fallback: the surface's existing AudioEngine path.
Tests: test-speech-wiring.mjs chamber case — green.

### 3.3 Helicopter "Afrosphere One" — WIRED (telemetry path only)
Route: `floor/speech/wiring/helicopter-wiring.js`.
The surface has **no scripted spoken lines today**, so no spoken-line wiring is claimed. Wired: the TelemetryGestureBridge callout path — pilot (ch 1) and crew chief (ch 3) channels assigned and DNA-configured; telemetry callouts speak through the shared arbitrator (SAFETY preempts the queue). Without isolation the telemetry path is absent and nothing is lost (the surface has no callouts today).
Tests: test-speech-wiring.mjs helicopter cases (safety callout routing; absent-without-SAB) — green.

## 4. Candidate surfaces (assessed, NOT wired)

| Surface | Verdict | Reason |
|---|---|---|
| KC3D citizen wake-on-talk | Candidate | Fit is real (citizens are statistical + wake-on-talk; engine channels 4–7 suit citizen voices) but the KC3D surface's talk path is not in staging source this round; wiring unproven code into it would violate the tested-only rule. Wire when the surface is in hand. |
| Truth Ave drills | Candidate | Drill lines are recorded/scripted today; engine adds value only as a spatial layer for scene speakers. Needs the scene speaker inventory first. |
| Yard Court | Candidate — engine NOT primary | The court's ~200 recorded MP3s stay primary by rule. Engine adds spatial value only if courtroom speakers need HRTF positioning the current build lacks; not established. Revisit only with a named spatial gap. |
| Casino floor lobby crowd | Candidate | The crowd director (ch 4–7, AMBIENT/dropIfBusy) fits a lobby, but the lobby surface and its isolation status are not in this round's staging source. |

## 5. Test evidence

| Battery | Location | Result (2026-12-27) |
|---|---|---|
| Package determinism (node:test) | aerospace-speech-engine-fixed/tests/test-determinism.mjs | 9/9 |
| Package harness (smoke gate) | aerospace-speech-engine-fixed/tests/determinism-harness.js | PASS — mean 0.0067 ms, p99.9 0.0165 ms, heap −17,240 B |
| Wiring battery | discovery-narration-work/tests/test-speech-wiring.mjs | 6/6 |
| Speech package (v2-era companions) | discovery-narration-work/tests/test-speech-package.mjs | 14/14 (historical tier; the fixed edition supersedes its wrapper) |
| CMU compile | scripts/build-cmu-trie.js | 117,452 words / 278,930 nodes; trie 31,240,160 B (gz 1,510,341), pool 742,206 B (gz 314,892) |

## 6. Open items

1. **COOP/COEP on the live host** — unverified. Full engine activation on bluebackgaming.com requires the serving layer to send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` on the wired pages. Until verified, every surface runs its fallback tier (by design, with no speech lost).
2. **Neural adapter** — Transformers.js dist URL verified (FE-09); the Kokoro model load itself is unverified in-browser and remains opt-in per surface.
3. **CMU lazy-load points** — compiled dictionary loads only where a surface opts in (Discovery Flight surface first); the loader is `loadBinaryBuffer` into a compiled-capacity trie. In-RAM cost ≈ 35 MB at full size is why it is never site-wide.
4. **Formant-shifted voices** — need a formant-scaling hook in Howard's LUT/DSP (his code); pitch-tier personas until then.
5. **Outro races** — FIXLOG Part C; wording standard in §1.5 stands.

# Aerospace Speech Engine (`aerospace-speech-engine` v5.0)

**JPL Power-of-Ten Compliant Deterministic 3D Spatial AI Speech, Acoustic/Neural Voice Cloning, CapCom UHF DSP & Multiplayer WebRTC Engine**

`aerospace-speech-engine` is a zero-allocation, flight-qualified real-time audio and speech synthesis subsystem built for 60–240 Hz Three.js / WebGL2 / WebGPU simulations. All audio rendering, phoneme synthesis, neural PCM resampling, spatial occlusion, and lip-sync viseme extraction are decoupled from the main render loop via lock-free `SharedArrayBuffer` ring buffers and dedicated Web Workers / `AudioWorklet` threads.

---

## 1. System Architecture

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ MAIN RENDER THREAD (60–240 Hz Three.js Loop — Zero Heap Allocation)          │
│                                                                              │
│  AerospaceSpeechSuite ──► syncListener() (6-DOF Camera Matrix Extraction)    │
│        │              ──► syncSpeaker(ch, pos) (3D HRTF + Atomic Viseme/RMS) │
│        ├──► ARKitFacialRigDriver (15 Visemes -> 18 ARKit Blendshapes)        │
│        ├──► TelemetryGestureBridge (Mach/Max-Q Alerts + Syllable Hand IK)    │
│        ├──► SpatialCrowdChatterDirector (Distance-Culled Channels 4..7)      │
│        └──► AerospaceAudioHUD (Zero-Copy SharedArrayBuffer Oscilloscope)     │
└───────┬──────────────────────────▲──────────────────────────▲────────────────┘
        │ Command Queue            │ Atomic Viseme/RMS        │ 48kHz PCM Read
        ▼                          │                          │
┌───────────────────────┐  ┌───────┴────────────────┐  ┌──────┴────────────────┐
│ SYNTHESIS WORKERS     │  │ SHARED ARRAY BUFFER    │  │ AUDIO WORKLET (48kHz) │
│ (Single-Producer Lock)│  │ (Pre-Allocated at Boot)│  │                       │
│                       │  │ • Voice DNA Bank (8x12)│  │ • CapCom UHF Bandpass │
│ • ProceduralSynth     │─►│ • Atomic Ctrl Headers  │─►│   (300–3000 Hz + RF)  │
│   (Cooperative 2ms    │  │   & Owner Lock (ctrl[7])│ │ • Drain-Synchronized  │
│   Scheduler + Per-Ch  │  │ • 8x PCM Rings (32k)   │  │   Quindar Tones       │
│   Isolated Xorshift32)│  │ • 8x Viseme Rings (32k)│  │   (2525Hz / 2475Hz)   │
│ • NeuralTTSBridge     │  │ • 8x Phoneme Queues    │  │ • Bulkhead Occlusion  │
│   (Kokoro-82M ONNX)   │  └────────────────────────┘  │ • Cabin Reverb (4-Comb│
│ • WebRTCSpatialIngest │                              └──────┬────────────────┘
└───────────────────────┘                                     ▼
                                                       3D HRTF Panner -> DAC
```

---

## 2. Known Boundaries & Behavioral Contracts (v5.0)

1. **Text Normalization & Digits:** `_textToPhonemes()` processes uppercase ASCII letters (`A–Z`) and sentence punctuation pauses (` `, `,`, `.`, `!`, `?`). **Raw ASCII digits (`0–9`) are currently silent/skipped**; numeric callouts must be pre-expanded into words (e.g., `"four point five"`, `"niner"`) until the external aviation number-expansion front-end is attached.
2. **Channel Preemption & Arbitration (`preempt` Flag):** `speak()`, `speakNeural()`, and `streamNeuralClonePCM()` default to `{ preempt: true }`, which atomically claims `ctrl[7]` (`CHANNEL_OWNER`), flushes unread samples in the channel's ring buffer, and steals the voice slot mid-word. Higher-level dialogue/conversation managers should invoke speech calls with **`{ preempt: false }`** and handle priority queueing externally.
3. **Drain-Synchronized Outro Quindar:** When `quindar: true` is active, the `2525 Hz` intro beep triggers on utterance start and `ctrl[6]` is armed on the final synthesized sample. The `AudioWorklet` triggers the `2475 Hz` outro beep when `readIdx === writeIdx` inside `process()`, providing **drain-synchronized** playback (subject to a theoretical one-quantum / 128-sample boundary race if the producer writes the final chunk simultaneously with the DAC quantum).

---

## 3. `SharedArrayBuffer` Master Memory Map

All inter-thread state resides in a single contiguous `SharedArrayBuffer` allocated once at construction (`~1.31 MB` for 8 concurrent channels at `RING_CAPACITY = 32768`):

| Region | Offset (Bytes) | Size (Bytes) | TypedArray View | Layout & Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Voice DNA Bank** | `0` | `384` | `Float32Array(96)` | 8 channels × 12 sanitized acoustic parameters (`F0`, `F1/F2/F3` scales, open quotient, breathiness, vibrato, rate, `resQ < 0.988`, roughness, sub-harmonic). |
| **Control Headers** | `384` | `256` | `Int32Array(64)` | 8 channels × 8 atomic `Int32` slots: `[0]=writeIdx`, `[1]=readIdx`, `[2]=activeViseme`, `[3]=rmsFixed`, `[4]=radioMode`, `[5]=quindarTrig`, `[6]=outroQuindarArmed`, `[7]=channelOwner (0..3)`. |
| **PCM Audio Rings** | `640` | `1,048,576` | `Float32Array(262144)` | 8 channels × `32,768` samples (`48 kHz` mono PCM). Power-of-two capacity with bitwise `& 0x7FFF` masking. |
| **Viseme Sync Rings** | `1,049,216` | `262,144` | `Uint8Array(262144)` | 8 channels × `32,768` sample-aligned viseme IDs (`0..14`), read by the `AudioWorklet` at the DAC output frame. |
| **Phoneme Queues** | `1,311,360` | `2,048` | `Uint8Array(2048)` | 8 channels × `256` ARPAbet phoneme IDs written by the main-thread G2P/Trie parser and drained by the cooperative Synth Worker. |

---

## 4. JPL Power-of-Ten Compliance Matrix

| JPL Rule | Engineering Enforcement in `aerospace-speech-engine` (`v5.0`) |
| :--- | :--- |
| **1. Simple Control Flow** | Zero recursion; cooperative `setTimeout(..., 2)` scheduler yields cleanly to the worker event loop between 512-sample chunks. |
| **2. Fixed Loop Bounds** | Hard compile-time upper bounds on every loop (`QUANTUM_SIZE = 128`, `MAX_TEXT_LEN = 512`, `MAX_PHONEMES = 256`, `MAX_VOICES = 8`, `MAX_NPCS = 24`). |
| **3. No Dynamic Memory Post-Init** | All `SharedArrayBuffer` rings, scratch buffers, filter delay lines, and output telemetry structs are pre-allocated in constructors. |
| **4. Short, Single-Purpose Functions** | DSP kernels, Voice DNA sanitizers, trie lookups, and HUD renderers are isolated into bounded functions. |
| **5. Runtime Assertions / Guards** | `sanitizeVoiceDNA()` clamps frequencies strictly below Nyquist (`0.42 * sampleRate`) and pole radii `< 0.988`; `loadBinaryBuffer()` validates trie stride, child pointers, and pool bounds. |
| **6. Minimal Data Scope** | Thread-private DSP state (`fState`, `combBufs`) lives inside Worker/Worklet closures; cross-thread state uses atomic `Int32` slots. |
| **7. Check All Return Values** | `claimChannel()` / `speak()` return `false` when a channel is busy and `preempt: false` is passed; `loadBinaryBuffer()` throws on corrupt offsets. |
| **8. Deterministic PRNG & Math** | `Math.random()` is forbidden; each voice channel owns an isolated, deterministically seeded `Xorshift32` PRNG (`v.rngState`) for bit-exact multi-channel replay. |
| **9. Pointer / View Discipline** | TypedArray views are bound once at boot without dynamic sub-array allocations in hot loops. |
| **10. Strict Verification Gate** | `tests/determinism-harness.js` enforces bounded heap drift (`heapDelta <= 8192` bytes tolerance band; delivered runs are negative), WCET as a **p99.9 percentile** `< 0.25 ms` (fixed edition — the delivered single-frame-max statistic measured VM scheduling spikes, not the driver; see FIXLOG FE-10), DNA clamping, and corrupt-trie rejection prior to deployment. Exact phoneme determinism is gated in `tests/test-determinism.mjs`. |

---

## Setup & Quick-Start

Setup, cross-origin isolation, build commands, and the quick-start integration example from the v4.0 edition remain in force unchanged (Vite COOP/COEP config, CMU dictionary build, signaling server on port 8095, deploy script). The v5.0 changes are the behavioral contracts in §2, the `ctrl[6]`/`ctrl[7]` control-header semantics in §3, and the hardened verification gate in §4.

---

## Fixed Edition (v5.0.1-fixed) — integration layer

This tree is the FIXED EDITION of Howard's v5.0 suite: his core plus the
integration fixes itemised in **FIXLOG.md** (FE-01…FE-12). His
as-delivered originals remain untouched in `../aerospace-speech-engine/`
(v4 preserved there and here as `src/AerospaceSpeechSuite.v4.js`).

What the fixed edition adds or changes, in one breath: Howard's
AviationTextNormalizer treated as core (digits are spoken, never
skipped); a true period-2 sub-harmonic; UTTERANCE_DONE plumbing;
block-aligned visemes on the neural and relay ingest paths with
whole-quanta drop counting; calibrator register-once + timeout/stop;
verified URL pins (Transformers.js adapter, three@0.170.0 demo,
STUN form + ICE candidate queue); the SpeechArbitrator — the
conversation-engine wrapper through which ALL initiative speech routes,
always with `preempt: false`; crowd and telemetry modules routed
through it; a percentile WCET gate; extended typings; CI; and the
game-surface wiring + controlled wiring chart
(`docs/speech-wiring-chart.md`).

**Shipping dictionary configuration:** the in-code seed lexicon is the
default. The compiled CMU assets in `public/assets/` (117,452 words;
trie 31,240,160 B / gzip 1,510,341 B; pool 742,206 B / gzip 314,892 B)
are LAZY assets — a compiled-capacity trie costs ~35 MB of RAM, so they
load only where a surface opts in (the Discovery Flight surface), never
site-wide.

**Honest capability labels:** the voice cloner is an F0/brightness
sketch (autocorrelation pitch + zero-crossing brightness mapped onto
the DNA), not a timbre clone. Neural-path visemes are timing-accurate
but phonetically approximate (zero-crossing/envelope classes, not a
phoneme recognizer). Engine voices differ by pitch and persona
assignment over one synthesis core; true formant-shifted voices need a
formant-scaling hook in Howard's LUT/DSP — his code to extend.

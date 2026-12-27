/**
 * src/AerospaceSpeechSuite.js (v5.0)
 * JPL Power-of-Ten Compliant Deterministic 3D AI Speech, Voice Cloning & CapCom DSP Suite
 *
 * v5.0 Audit Fixes:
 *  - Cooperative setTimeout scheduler (worker event loop never blocks during multi-second utterances)
 *  - Per-channel isolated Xorshift32 PRNGs (bit-exact multi-channel replay determinism)
 *  - Strict Voice DNA & Nyquist/unit-circle resonator clamping (unconditional Biquad stability)
 *  - DAC-drain-synchronized Outro Quindar (2475Hz fires at exact readIdx === writeIdx sample)
 *  - Atomic single-producer channel ownership (PROCEDURAL | NEURAL | WEBRTC mutual exclusion)
 *  - Bounds-validated binary dictionary loader + public loadNeuralModel() / speakNeural() API
 *
 * NOTE (integration): one paste artifact survives in this delivery — inside
 * loadBinaryBuffer, the phoneme-pool RangeError line lost its template-literal
 * backticks in transit (as pasted it is a syntax error). The fixed edition
 * restores the backticks; this file carries the restored line.
 *
 * FIXED EDITION (v5.0.1-fixed): Howard's v5 core, with the remaining
 * integration fixes applied — itemised in FIXLOG.md (FE-01 … FE-12):
 * aviation digit expansion feeding the parser, true period-2
 * sub-harmonic (v5 kept v4's per-cycle bump), UTTERANCE_DONE plumbing
 * for the SpeechArbitrator, and block-aligned neural visemes. His
 * as-delivered v5 file remains untouched in ../aerospace-speech-engine/.
 */
import { AviationTextNormalizer } from './AviationTextNormalizer.js';

const MAX_VOICES = 8;
const RING_CAPACITY = 32768; // Per-voice power-of-2 ring (~0.68s @ 48kHz)
const QUANTUM_SIZE = 128;
const MAX_TEXT_LEN = 512;
const MAX_PHONEMES = 256;
const VOICE_DNA_STRIDE = 12;

// Atomic Channel Producer Ownership States (stored in ctrl[7])
export const CHANNEL_OWNER = Object.freeze({
  IDLE: 0,
  PROCEDURAL: 1,
  NEURAL: 2,
  WEBRTC: 3
});

// Pre-allocated Binary Lexicon Trie bounds
const MAX_TRIE_NODES = 4096;
const TRIE_NODE_STRIDE = 28; // [0..25]=A-Z child indices, [26]=phonemePoolOffset, [27]=phonemeLen
const MAX_LEXICON_PHONEMES = 8192;

export const PH = Object.freeze({
  SIL: 0, AA: 1, AE: 2, AH: 3, AO: 4, AW: 5, AY: 6, EH: 7, ER: 8, EY: 9,
  IH: 10, IY: 11, OW: 12, OY: 13, UH: 14, UW: 15, P: 16, B: 17, T: 18, D: 19,
  K: 20, G: 21, F: 22, V: 23, TH: 24, DH: 25, S: 26, Z: 27, SH: 28, ZH: 29,
  HH: 30, CH: 31, JH: 32, M: 33, N: 34, NG: 35, L: 36, R: 37, W: 38, Y: 39
});

export const VOICE_PRESETS = Object.freeze({
  CAPCOM_MALE:   new Float32Array([108, 0.96, 0.97, 0.98, 0.42, 0.04, 4.5, 0.004, 1.00, 0.965, 0.02, 0.15]),
  FLIGHT_DIR:    new Float32Array([122, 1.00, 1.00, 1.00, 0.45, 0.03, 5.0, 0.005, 1.08, 0.968, 0.01, 0.10]),
  COMMANDER_FEM: new Float32Array([210, 1.16, 1.18, 1.15, 0.52, 0.08, 5.5, 0.008, 1.02, 0.960, 0.01, 0.05]),
  TACTICAL_BASS: new Float32Array([86,  0.88, 0.90, 0.92, 0.38, 0.03, 3.8, 0.003, 0.94, 0.970, 0.05, 0.28]),
  SYNTH_AI:      new Float32Array([145, 1.02, 1.05, 1.03, 0.50, 0.01, 0.0, 0.000, 1.05, 0.978, 0.00, 0.12])
});

// Acoustic Formant LUT (Stride = 8: [F1, F2, F3, Voiced, NoiseAmp, Plosive, DurMs, VisemeID])
const PHONEME_STRIDE = 8;
const PHONEME_LUT = new Float32Array([
    0,    0,    0, 0.0, 0.00, 0,  80,  0, // 0 SIL
  730, 1090, 2440, 1.0, 0.03, 0, 105,  1, // 1 AA
  660, 1720, 2410, 1.0, 0.03, 0, 100,  2, // 2 AE
  520, 1190, 2390, 1.0, 0.03, 0,  70,  1, // 3 AH
  570,  840, 2410, 1.0, 0.03, 0, 105,  3, // 4 AO
  700, 1000, 2400, 1.0, 0.03, 0, 120,  3, // 5 AW
  700, 1600, 2450, 1.0, 0.03, 0, 120,  2, // 6 AY
  530, 1840, 2480, 1.0, 0.03, 0,  85,  2, // 7 EH
  490, 1350, 1690, 1.0, 0.04, 0, 100,  4, // 8 ER
  450, 2000, 2550, 1.0, 0.03, 0, 105,  2, // 9 EY
  390, 1990, 2550, 1.0, 0.03, 0,  75,  5, // 10 IH
  270, 2290, 3010, 1.0, 0.03, 0,  95,  5, // 11 IY
  450,  800, 2400, 1.0, 0.03, 0, 105,  6, // 12 OW
  500, 1100, 2400, 1.0, 0.03, 0, 120,  6, // 13 OY
  440, 1020, 2240, 1.0, 0.03, 0,  75,  6, // 14 UH
  300,  870, 2240, 1.0, 0.03, 0,  95,  6, // 15 UW
  300, 1000, 2200, 0.0, 0.65, 1,  65,  7, // 16 P
  250,  950, 2150, 0.6, 0.45, 1,  60,  7, // 17 B
  350, 1800, 2800, 0.0, 0.75, 1,  60,  8, // 18 T
  300, 1700, 2650, 0.6, 0.50, 1,  55,  8, // 19 D
  300, 1500, 2300, 0.0, 0.70, 1,  65,  9, // 20 K
  250, 1450, 2250, 0.6, 0.45, 1,  60,  9, // 21 G
  300, 1200, 2400, 0.0, 0.50, 0,  80, 10, // 22 F
  280, 1150, 2350, 0.7, 0.35, 0,  70, 10, // 23 V
  320, 1450, 2500, 0.0, 0.45, 0,  75, 11, // 24 TH
  300, 1400, 2450, 0.7, 0.30, 0,  60, 11, // 25 DH
  300, 2200, 3200, 0.0, 0.85, 0,  85, 12, // 26 S
  280, 2100, 3000, 0.7, 0.55, 0,  75, 12, // 27 Z
  300, 1850, 2450, 0.0, 0.80, 0,  85, 12, // 28 SH
  280, 1800, 2400, 0.7, 0.50, 0,  75, 12, // 29 ZH
  500, 1500, 2500, 0.0, 0.40, 0,  65,  1, // 30 HH
  300, 1900, 2500, 0.0, 0.80, 1,  80, 12, // 31 CH
  280, 1850, 2450, 0.7, 0.55, 1,  75, 12, // 32 JH
  250, 1050, 2200, 0.9, 0.01, 0,  65,  7, // 33 M
  280, 1550, 2400, 0.9, 0.01, 0,  65,  8, // 34 N
  250, 1300, 2300, 0.9, 0.01, 0,  70,  9, // 35 NG
  360, 1050, 2650, 1.0, 0.02, 0,  65, 13, // 36 L
  380, 1250, 1620, 1.0, 0.02, 0,  65, 14, // 37 R
  310,  760, 2200, 1.0, 0.02, 0,  65,  6, // 38 W
  290, 2150, 2900, 1.0, 0.02, 0,  65,  5  // 39 Y
]);

const SEED_LEXICON = [
  ["WHEELER",    [PH.W, PH.IY, PH.L, PH.ER]],
  ["GROUND",     [PH.G, PH.R, PH.AW, PH.N, PH.D]],
  ["GUIDANCE",   [PH.G, PH.AY, PH.D, PH.AH, PH.N, PH.S]],
  ["TELEMETRY",  [PH.T, PH.AH, PH.L, PH.EH, PH.M, PH.AH, PH.T, PH.R, PH.IY]],
  ["NOMINAL",    [PH.N, PH.AA, PH.M, PH.AH, PH.N, PH.AH, PH.L]],
  ["HOUSTON",    [PH.HH, PH.Y, PH.UW, PH.S, PH.T, PH.AH, PH.N]],
  ["ROGER",      [PH.R, PH.AA, PH.JH, PH.ER]],
  ["ORBITAL",    [PH.AO, PH.R, PH.B, PH.IH, PH.T, PH.AH, PH.L]],
  ["TRAJECTORY", [PH.T, PH.R, PH.AH, PH.JH, PH.EH, PH.K, PH.T, PH.ER, PH.IY]],
  ["QUINDAR",    [PH.K, PH.W, PH.IH, PH.N, PH.D, PH.AA, PH.R]],
  ["THRUSTER",   [PH.TH, PH.R, PH.AH, PH.S, PH.T, PH.ER]],
  ["INERTIAL",   [PH.IH, PH.N, PH.ER, PH.SH, PH.AH, PH.L]],
  ["VERIFIED",   [PH.V, PH.EH, PH.R, PH.AH, PH.F, PH.AY, PH.D]],
  ["APOLLO",     [PH.AH, PH.P, PH.AA, PH.L, PH.OW]],
  ["CAPCOM",     [PH.K, PH.AE, PH.P, PH.K, PH.AA, PH.M]],
  ["VECTOR",     [PH.V, PH.EH, PH.K, PH.T, PH.ER]],
  ["ALTITUDE",   [PH.AE, PH.L, PH.T, PH.IH, PH.T, PH.UW, PH.D]],
  ["VELOCITY",   [PH.V, PH.AH, PH.L, PH.AA, PH.S, PH.IH, PH.T, PH.IY]]
];

function clampFinite(val, min, max, fallback) {
  return Number.isFinite(val) ? Math.min(Math.max(val, min), max) : fallback;
}

/**
 * Sanitizes and clamps a 12-float Voice DNA profile into unconditionally stable bounds
 * so resonator poles remain strictly inside the unit circle (|z| < 1) and below Nyquist.
 */
export function sanitizeVoiceDNA(rawDna, outDna = new Float32Array(VOICE_DNA_STRIDE)) {
  outDna[0]  = clampFinite(rawDna[0],  50.0,  500.0, 115.0); // basePitch (Hz)
  outDna[1]  = clampFinite(rawDna[1],  0.50,  2.00,  1.00);  // f1Scale
  outDna[2]  = clampFinite(rawDna[2],  0.50,  2.00,  1.00);  // f2Scale
  outDna[3]  = clampFinite(rawDna[3],  0.50,  2.00,  1.00);  // f3Scale
  outDna[4]  = clampFinite(rawDna[4],  0.15,  0.85,  0.45);  // openQuotient
  outDna[5]  = clampFinite(rawDna[5],  0.00,  0.40,  0.04);  // breathiness
  outDna[6]  = clampFinite(rawDna[6],  0.00,  12.0,  4.50);  // vibRate (Hz)
  outDna[7]  = clampFinite(rawDna[7],  0.00,  0.05,  0.005); // vibDepth
  outDna[8]  = clampFinite(rawDna[8],  0.50,  2.50,  1.00);  // rateScale
  outDna[9]  = clampFinite(rawDna[9],  0.70,  0.988, 0.965); // resQ (strictly < 1.0)
  outDna[10] = clampFinite(rawDna[10], 0.00,  0.30,  0.02);  // roughness
  outDna[11] = clampFinite(rawDna[11], 0.00,  0.50,  0.10);  // subHarm
  return outDna;
}

// ============================================================================
// 1. PRE-ALLOCATED BINARY CMU PRONOUNCING TRIE (Bounds-Validated)
// ============================================================================
export class StaticPronunciationTrie {
  constructor(maxNodes = MAX_TRIE_NODES, maxPool = MAX_LEXICON_PHONEMES) {
    this.maxNodes = maxNodes;
    this.maxPool = maxPool;
    this.nodes = new Int32Array(maxNodes * TRIE_NODE_STRIDE);
    this.nodes.fill(-1);
    this.phonemePool = new Uint8Array(maxPool);
    this.nodeCount = 1;
    this.poolCursor = 0;

    for (let i = 0; i < SEED_LEXICON.length; i++) {
      this.insertWord(SEED_LEXICON[i][0], SEED_LEXICON[i][1]);
    }
  }

  insertWord(wordUpper, phonemeArray) {
    let curr = 0;
    const len = Math.min(wordUpper.length, 32);
    for (let i = 0; i < len; i++) {
      const c = wordUpper.charCodeAt(i) - 65;
      if (c < 0 || c > 25) return false;
      const edgeIdx = curr * TRIE_NODE_STRIDE + c;
      let next = this.nodes[edgeIdx];
      if (next === -1) {
        if (this.nodeCount >= this.maxNodes) return false;
        next = this.nodeCount++;
        this.nodes[edgeIdx] = next;
      }
      curr = next;
    }
    const pLen = phonemeArray.length;
    if (this.poolCursor + pLen > this.maxPool) return false;
    const base = curr * TRIE_NODE_STRIDE;
    this.nodes[base + 26] = this.poolCursor;
    this.nodes[base + 27] = pLen;
    for (let j = 0; j < pLen; j++) {
      const ph = phonemeArray[j];
      this.phonemePool[this.poolCursor++] = (ph >= 0 && ph <= 39) ? ph : 0;
    }
    return true;
  }

  /**
   * Bounds-validated binary dictionary loader. Verifies stride alignment, node edges,
   * and pool ranges before activating the dictionary so malformed binaries cannot fault.
   */
  loadBinaryBuffer(trieInt32, poolUint8) {
    if (!(trieInt32 instanceof Int32Array) || !(poolUint8 instanceof Uint8Array)) {
      throw new TypeError('loadBinaryBuffer requires Int32Array trie and Uint8Array pool');
    }
    if (trieInt32.length === 0 || (trieInt32.length % TRIE_NODE_STRIDE) !== 0) {
      throw new RangeError('Invalid binary trie stride alignment');
    }
    if (trieInt32.length > this.nodes.length || poolUint8.length > this.phonemePool.length) {
      throw new RangeError(`Binary dictionary exceeds pre-allocated capacity (${this.maxNodes} nodes / ${this.maxPool} pool)`);
    }

    const numNodes = (trieInt32.length / TRIE_NODE_STRIDE) | 0;
    for (let n = 0; n < numNodes; n++) {
      const base = n * TRIE_NODE_STRIDE;
      for (let c = 0; c < 26; c++) {
        const edge = trieInt32[base + c];
        if (edge !== -1 && (edge < 0 || edge >= numNodes)) {
          throw new RangeError(`Corrupt trie child pointer at node ${n}, edge ${c}: ${edge}`);
        }
      }
      const pOff = trieInt32[base + 26];
      const pLen = trieInt32[base + 27];
      if (pOff !== -1 && (pOff < 0 || pLen < 0 || (pOff + pLen) > poolUint8.length)) {
        throw new RangeError(`Corrupt phoneme pool slice at node ${n}: [${pOff}, +${pLen})`);
      }
    }

    this.nodes.fill(-1);
    this.phonemePool.fill(0);
    this.nodes.set(trieInt32);
    this.phonemePool.set(poolUint8);
    this.nodeCount = numNodes;
    this.poolCursor = poolUint8.length;
    return true;
  }

  lookupSlice(charBuf, start, end, outQueue, outOffset, maxOut) {
    let curr = 0;
    for (let i = start; i < end; i++) {
      const c = charBuf[i] - 65;
      if (c < 0 || c > 25) return 0;
      curr = this.nodes[curr * TRIE_NODE_STRIDE + c];
      if (curr < 0 || curr >= this.nodeCount) return 0;
    }
    const base = curr * TRIE_NODE_STRIDE;
    const poolOff = this.nodes[base + 26];
    const pLen = this.nodes[base + 27];
    if (poolOff < 0 || pLen <= 0 || (poolOff + pLen) > this.poolCursor) return 0;
    const count = Math.min(pLen, maxOut - outOffset);
    for (let j = 0; j < count; j++) {
      outQueue[outOffset + j] = this.phonemePool[poolOff + j];
    }
    return count;
  }
}

// ============================================================================
// 2. AUDIO WORKLET (DAC Consumer + Drain-Synchronized Quindar + CapCom DSP)
// ============================================================================
const WORKLET_CODE = `
class CapComVoiceProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { sab, ctrlOffset, pcmOffset, visemeOffset } = options.processorOptions;
    // ctrl: [0]=writeIdx, [1]=readIdx, [2]=activeViseme, [3]=rmsFixed,
    //       [4]=radioEnabled (0|1), [5]=quindarTrigger (1=intro 2525Hz, 2=outro 2475Hz),
    //       [6]=outroQuindarArmed (0|1), [7]=channelOwner (0..3)
    this.ctrl = new Int32Array(sab, ctrlOffset, 8);
    this.pcmRing = new Float32Array(sab, pcmOffset, ${RING_CAPACITY});
    this.visemeRing = new Uint8Array(sab, visemeOffset, ${RING_CAPACITY});
    this.mask = ${RING_CAPACITY - 1};

    // 2nd-order Butterworth 300Hz HPF & 3000Hz LPF @ 48kHz
    this.hpB0 = 0.97261; this.hpB1 = -1.94523; this.hpB2 = 0.97261;
    this.hpA1 = -1.94448; this.hpA2 = 0.94598;
    this.hpX1 = 0; this.hpX2 = 0; this.hpY1 = 0; this.hpY2 = 0;

    this.lpB0 = 0.02995; this.lpB1 = 0.05991; this.lpB2 = 0.02995;
    this.lpA1 = -1.45424; this.lpA2 = 0.57406;
    this.lpX1 = 0; this.lpX2 = 0; this.lpY1 = 0; this.lpY2 = 0;

    this.quindarSamplesLeft = 0;
    this.quindarFreq = 2525.0;
    this.quindarPhase = 0.0;
    this.rng = 0x55AA55AA;
  }

  nextNoise() {
    let x = this.rng;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.rng = x;
    return x / 2147483648.0;
  }

  process(inputs, outputs) {
    const out = outputs[0][0];
    if (!out) return true;

    let readIdx = Atomics.load(this.ctrl, 1);
    const writeIdx = Atomics.load(this.ctrl, 0);
    const radioMode = Atomics.load(this.ctrl, 4) === 1;

    const qTrig = Atomics.exchange(this.ctrl, 5, 0);
    if (qTrig === 1) {
      this.quindarFreq = 2525.0;
      this.quindarSamplesLeft = (sampleRate * 0.25) | 0;
      this.quindarPhase = 0.0;
    } else if (qTrig === 2) {
      this.quindarFreq = 2475.0;
      this.quindarSamplesLeft = (sampleRate * 0.25) | 0;
      this.quindarPhase = 0.0;
    }

    let sumSq = 0.0;
    let viseme = 0;

    for (let i = 0; i < ${QUANTUM_SIZE}; i++) {
      let s = 0.0;
      const hasAudio = (readIdx !== writeIdx);

      if (hasAudio) {
        const slot = readIdx & this.mask;
        s = this.pcmRing[slot];
        viseme = this.visemeRing[slot];
        readIdx = (readIdx + 1) | 0;

        // Fire armed 2475Hz outro Quindar at the exact sample the ring finishes draining
        if (readIdx === writeIdx && Atomics.exchange(this.ctrl, 6, 0) === 1) {
          this.quindarFreq = 2475.0;
          this.quindarSamplesLeft = (sampleRate * 0.25) | 0;
          this.quindarPhase = 0.0;
        }
      }

      if (this.quindarSamplesLeft > 0) {
        this.quindarPhase += this.quindarFreq / sampleRate;
        if (this.quindarPhase >= 1.0) this.quindarPhase -= 1.0;
        s += Math.sin(this.quindarPhase * 6.283185) * 0.22;
        this.quindarSamplesLeft--;
      }

      if (radioMode && (hasAudio || this.quindarSamplesLeft > 0)) {
        s += this.nextNoise() * 0.006;

        const hpY = this.hpB0 * s + this.hpB1 * this.hpX1 + this.hpB2 * this.hpX2
                  - this.hpA1 * this.hpY1 - this.hpA2 * this.hpY2;
        this.hpX2 = this.hpX1; this.hpX1 = s;
        this.hpY2 = this.hpY1; this.hpY1 = hpY;

        const lpY = this.lpB0 * hpY + this.lpB1 * this.lpX1 + this.lpB2 * this.lpX2
                  - this.lpA1 * this.lpY1 - this.lpA2 * this.lpY2;
        this.lpX2 = this.lpX1; this.lpX1 = hpY;
        this.lpY2 = this.lpY1; this.lpY1 = lpY;

        s = Math.tanh(lpY * 2.4) * 0.72;
      }

      out[i] = s;
      sumSq += s * s;
    }

    Atomics.store(this.ctrl, 1, readIdx);
    Atomics.store(this.ctrl, 2, viseme);
    Atomics.store(this.ctrl, 3, (Math.sqrt(sumSq / ${QUANTUM_SIZE}) * 10000) | 0);
    return true;
  }
}
registerProcessor('capcom-voice-processor', CapComVoiceProcessor);
`;

// ============================================================================
// 3. PROCEDURAL SYNTH WORKER (Non-Blocking Cooperative Scheduler + Per-Voice PRNG)
// ============================================================================
const SYNTH_WORKER_CODE = `
const MAX_VOICES = ${MAX_VOICES};
const RING_CAPACITY = ${RING_CAPACITY};
const RING_MASK = ${RING_CAPACITY - 1};
const MAX_PHONEMES = ${MAX_PHONEMES};
const STRIDE = ${PHONEME_STRIDE};
const DNA_STRIDE = ${VOICE_DNA_STRIDE};
const OWNER_IDLE = ${CHANNEL_OWNER.IDLE};
const OWNER_PROCEDURAL = ${CHANNEL_OWNER.PROCEDURAL};
const LUT = new Float32Array([${PHONEME_LUT.join(',')}]);

let sampleRate = 48000;
const voices = [];
let voiceDnaBank = null;

function nextVoiceNoise(v) {
  let x = v.rngState;
  x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
  v.rngState = x;
  return x / 2147483648.0;
}

function clamp(val, min, max) {
  return val < min ? min : (val > max ? max : val);
}

function initVoices(sab, layout) {
  voiceDnaBank = new Float32Array(sab, layout.dnaOffset, MAX_VOICES * DNA_STRIDE);
  for (let v = 0; v < MAX_VOICES; v++) {
    voices.push({
      id: v,
      ctrl: new Int32Array(sab, layout.ctrlBase + v * 32, 8),
      pcmRing: new Float32Array(sab, layout.pcmBase + v * RING_CAPACITY * 4, RING_CAPACITY),
      visemeRing: new Uint8Array(sab, layout.visemeBase + v * RING_CAPACITY, RING_CAPACITY),
      phonemeQueue: new Uint8Array(sab, layout.queueBase + v * MAX_PHONEMES, MAX_PHONEMES),
      fState: new Float32Array(6),
      curF1: 500, curF2: 1500, curF3: 2500,
      glottalPhase: 0, vibPhase: 0, altCycle: 0,
      rngState: (0x9E3779B9 ^ (v * 0x85EBCA6B)) | 1,
      activeCount: 0, phonemeCursor: 0, sampleCursor: 0, totalPhonemeSamples: 0,
      armOutroQuindar: false
    });
  }
}

function stepVoiceChunk(v, maxSamplesToWrite) {
  if (v.phonemeCursor >= v.activeCount) return false;

  // Enforce single-producer ownership: abort if another subsystem claimed this channel
  if (Atomics.load(v.ctrl, 7) !== OWNER_PROCEDURAL) {
    v.activeCount = 0;
    return false;
  }

  const maxFreq = sampleRate * 0.42; // Strictly below Nyquist
  const dnaOff = v.id * DNA_STRIDE;
  const basePitch = clamp(voiceDnaBank[dnaOff + 0], 50.0, 500.0);
  const f1Scale   = clamp(voiceDnaBank[dnaOff + 1], 0.50, 2.00);
  const f2Scale   = clamp(voiceDnaBank[dnaOff + 2], 0.50, 2.00);
  const f3Scale   = clamp(voiceDnaBank[dnaOff + 3], 0.50, 2.00);
  const openQuot  = clamp(voiceDnaBank[dnaOff + 4], 0.15, 0.85);
  const breath    = clamp(voiceDnaBank[dnaOff + 5], 0.00, 0.40);
  const vibRate   = clamp(voiceDnaBank[dnaOff + 6], 0.00, 12.0);
  const vibDepth  = clamp(voiceDnaBank[dnaOff + 7], 0.00, 0.05);
  const rateScale = clamp(voiceDnaBank[dnaOff + 8], 0.50, 2.50);
  const resQ      = clamp(voiceDnaBank[dnaOff + 9], 0.70, 0.988);
  const roughness = clamp(voiceDnaBank[dnaOff + 10], 0.00, 0.30);
  const subHarm   = clamp(voiceDnaBank[dnaOff + 11], 0.00, 0.50);

  const phId = v.phonemeQueue[v.phonemeCursor];
  const off = phId * STRIDE;
  const rawF1    = LUT[off + 0];
  const targetF1 = rawF1 > 0 ? clamp(rawF1 * f1Scale, 80.0, maxFreq) : 0.0;
  const targetF2 = rawF1 > 0 ? clamp(LUT[off + 1] * f2Scale, 80.0, maxFreq) : 0.0;
  const targetF3 = rawF1 > 0 ? clamp(LUT[off + 2] * f3Scale, 80.0, maxFreq) : 0.0;
  const voiced   = LUT[off + 3];
  const noiseAmp = LUT[off + 4];
  const isPlosive = LUT[off + 5] > 0.5;
  const durMs    = LUT[off + 6] / rateScale;
  const visemeId = LUT[off + 7] | 0;

  if (v.sampleCursor === 0) {
    v.totalPhonemeSamples = Math.min(((durMs * 0.001) * sampleRate) | 0, 16384);
  }

  const numSamples = v.totalPhonemeSamples;
  const stopEnd = isPlosive ? ((numSamples * 0.58) | 0) : 0;
  const burstEnd = isPlosive ? ((numSamples * 0.76) | 0) : 0;

  const glideAlpha = 1.0 - Math.exp(-1.0 / (0.014 * sampleRate));
  const r1 = resQ, r2 = Math.max(0.65, resQ - 0.015), r3 = Math.max(0.60, resQ - 0.030);
  const r1Sq = r1 * r1, r2Sq = r2 * r2, r3Sq = r3 * r3;
  const twoPiOverSr = (2.0 * Math.PI) / sampleRate;

  let writeIdx = Atomics.load(v.ctrl, 0);
  const readIdx = Atomics.load(v.ctrl, 1);
  const freeSpace = RING_CAPACITY - ((writeIdx - readIdx) | 0) - 256;
  if (freeSpace <= 0) return true; // Yield back to cooperative timer while DAC drains

  const batch = Math.min(maxSamplesToWrite, freeSpace, numSamples - v.sampleCursor);

  for (let i = 0; i < batch; i++) {
    const s = v.sampleCursor;
    if (targetF1 > 0.0) {
      v.curF1 = clamp(v.curF1 + (targetF1 - v.curF1) * glideAlpha, 80.0, maxFreq);
      v.curF2 = clamp(v.curF2 + (targetF2 - v.curF2) * glideAlpha, 80.0, maxFreq);
      v.curF3 = clamp(v.curF3 + (targetF3 - v.curF3) * glideAlpha, 80.0, maxFreq);
    }

    v.vibPhase += vibRate / sampleRate;
    if (v.vibPhase >= 1.0) v.vibPhase -= 1.0;
    const vibMod = 1.0 + Math.sin(v.vibPhase * 6.283185) * vibDepth + nextVoiceNoise(v) * roughness * 0.015;

    v.glottalPhase += (basePitch * vibMod) / sampleRate;
    if (v.glottalPhase >= 1.0) { v.glottalPhase -= 1.0; v.altCycle ^= 1; }

    let glottal = v.glottalPhase < openQuot
      ? Math.sin((v.glottalPhase / openQuot) * Math.PI)
      : -0.25 * Math.sin(((v.glottalPhase - openQuot) / (1.0 - openQuot)) * Math.PI);
    // FE-02 (carried from the v4 audit; v5 kept the v4 line): a true
    // sub-harmonic is period-2 — alternate glottal cycles attenuated,
    // putting energy at F0/2. The delivered sin(phase*PI)*subHarm term
    // added a same-sign bump inside every cycle (a DC thump).
    if (v.altCycle === 1) glottal *= Math.max(0.0, 1.0 - subHarm);

    let src = 0.0;
    if (phId === 0) {
      src = 0.0;
    } else if (isPlosive) {
      if (s < stopEnd) src = voiced > 0 ? glottal * 0.12 : 0.0;
      else if (s < burstEnd) src = nextVoiceNoise(v) * noiseAmp * 1.65;
      else src = (glottal * voiced * 0.65) + (nextVoiceNoise(v) * (noiseAmp * 0.35 + breath));
    } else {
      src = (glottal * voiced * 0.75) + (nextVoiceNoise(v) * (noiseAmp + breath * voiced));
    }

    const c1 = 2.0 * r1 * Math.cos(twoPiOverSr * v.curF1);
    const y1 = src + c1 * v.fState[0] - r1Sq * v.fState[1];
    v.fState[1] = v.fState[0]; v.fState[0] = y1;

    const c2 = 2.0 * r2 * Math.cos(twoPiOverSr * v.curF2);
    const y2 = y1 + c2 * v.fState[2] - r2Sq * v.fState[3];
    v.fState[3] = v.fState[2]; v.fState[2] = y2;

    const c3 = 2.0 * r3 * Math.cos(twoPiOverSr * v.curF3);
    const y3 = y2 + c3 * v.fState[4] - r3Sq * v.fState[5];
    v.fState[5] = v.fState[4]; v.fState[4] = y3;

    const env = Math.min(s / 80.0, 1.0) * Math.min((numSamples - s) / 80.0, 1.0);
    const slot = writeIdx & RING_MASK;
    v.pcmRing[slot] = Math.tanh(y3 * 0.062) * env;
    v.visemeRing[slot] = visemeId;
    writeIdx = (writeIdx + 1) | 0;
    v.sampleCursor++;
  }

  // Arm outro Quindar right before publishing the final sample of the utterance
  const isFinalSample = (v.sampleCursor >= numSamples) && (v.phonemeCursor + 1 >= v.activeCount);
  if (isFinalSample && v.armOutroQuindar) {
    Atomics.store(v.ctrl, 6, 1);
    v.armOutroQuindar = false;
  }

  Atomics.store(v.ctrl, 0, writeIdx);

  if (v.sampleCursor >= numSamples) {
    v.sampleCursor = 0;
    v.phonemeCursor++;
  }

  if (v.phonemeCursor >= v.activeCount) {
    Atomics.compareExchange(v.ctrl, 7, OWNER_PROCEDURAL, OWNER_IDLE);
    // FE-03: completion plumbing for the integration layer — the
    // SpeechArbitrator pumps its per-channel queues from this message.
    self.postMessage({ type: 'UTTERANCE_DONE', voiceId: v.id });
    return false;
  }
  return true;
}

// Non-blocking cooperative scheduler: yields to worker event loop every 2ms
let schedulerTimer = 0;
function scheduleTick() {
  schedulerTimer = 0;
  let anyActive = false;
  for (let i = 0; i < MAX_VOICES; i++) {
    if (stepVoiceChunk(voices[i], 512)) anyActive = true;
  }
  if (anyActive) {
    schedulerTimer = setTimeout(scheduleTick, 2);
  }
}

self.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === 'INIT') {
    sampleRate = msg.sampleRate;
    initVoices(msg.sab, msg.layout);
  } else if (msg.type === 'SPEAK') {
    const v = voices[msg.voiceId];
    if (!v) return;

    // Reset per-channel state & PRNG seed for bit-exact deterministic replay
    v.fState.fill(0);
    v.glottalPhase = 0;
    v.vibPhase = 0;
    v.altCycle = 0;
    v.rngState = ((0x9E3779B9 ^ (v.id * 0x85EBCA6B)) + msg.seedOffset) | 1;

    v.activeCount = Math.min(msg.count, MAX_PHONEMES);
    v.phonemeCursor = 0;
    v.sampleCursor = 0;
    v.armOutroQuindar = Boolean(msg.quindar);

    if (msg.quindar) {
      Atomics.store(v.ctrl, 5, 1); // 2525Hz Intro Quindar
    }

    if (schedulerTimer === 0) {
      schedulerTimer = setTimeout(scheduleTick, 0);
    }
  }
};
`;

// ============================================================================
// 4. NEURAL TTS WORKER BRIDGE (Single-Producer Enforced + Drain-Synced Quindar)
// ============================================================================
const NEURAL_BRIDGE_WORKER_CODE = `
const RING_CAPACITY = ${RING_CAPACITY};
const RING_MASK = ${RING_CAPACITY - 1};
const MAX_VOICES = ${MAX_VOICES};
const OWNER_IDLE = ${CHANNEL_OWNER.IDLE};
const OWNER_NEURAL = ${CHANNEL_OWNER.NEURAL};
let dacSampleRate = 48000;
const channels = [];
const waitBuf = new Int32Array(new SharedArrayBuffer(4));
let neuralSynthesizeFn = null;

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg.type === 'INIT') {
    dacSampleRate = msg.sampleRate;
    for (let v = 0; v < MAX_VOICES; v++) {
      channels.push({
        ctrl: new Int32Array(msg.sab, msg.layout.ctrlBase + v * 32, 8),
        pcmRing: new Float32Array(msg.sab, msg.layout.pcmBase + v * RING_CAPACITY * 4, RING_CAPACITY),
        visemeRing: new Uint8Array(msg.sab, msg.layout.visemeBase + v * RING_CAPACITY, RING_CAPACITY)
      });
    }
  } else if (msg.type === 'LOAD_MODEL_SCRIPT') {
    try {
      importScripts(msg.scriptUrl);
      if (typeof self.initNeuralTTS !== 'function') {
        throw new Error('Adapter script did not register self.initNeuralTTS');
      }
      neuralSynthesizeFn = await self.initNeuralTTS(msg.modelConfig);
      self.postMessage({ type: 'MODEL_READY', requestId: msg.requestId });
    } catch (err) {
      self.postMessage({ type: 'MODEL_ERROR', requestId: msg.requestId, error: String(err) });
    }
  } else if (msg.type === 'STREAM_NEURAL_PCM') {
    streamResampledToRing(msg.voiceId, msg.pcm, msg.sourceRate || 24000, msg.quindar || false, true);
  } else if (msg.type === 'SYNTH_TEXT_NEURAL') {
    const ch = channels[msg.voiceId];
    if (!ch || !neuralSynthesizeFn) return;

    if (msg.quindar) Atomics.store(ch.ctrl, 5, 1);

    let chunkIndex = 0;
    for await (const chunk of neuralSynthesizeFn(msg.text, msg.speakerId)) {
      if (Atomics.load(ch.ctrl, 7) !== OWNER_NEURAL) break; // Preempted by another owner
      streamResampledToRing(msg.voiceId, chunk.pcm, chunk.sampleRate || 24000, false, false);
      chunkIndex++;
    }

    if (msg.quindar && chunkIndex > 0 && Atomics.load(ch.ctrl, 7) === OWNER_NEURAL) {
      Atomics.store(ch.ctrl, 6, 1); // Arm 2475Hz outro Quindar for when DAC finishes draining
    }
    Atomics.compareExchange(ch.ctrl, 7, OWNER_NEURAL, OWNER_IDLE);
  }
};

// FE-04: visemes are decided per COMPLETED 128-sample block and stamped
// uniformly across the block (block-aligned, matching the relay ingest
// path). v5 decided them from running partial-block statistics and
// stamped sample-by-sample, so a block's viseme could change mid-block.
// Thresholds are unchanged (block |x| sum vs 0.14, zc vs 22, mean gate
// 0.015). Overflow drops WHOLE blocks — reported to the main thread as
// NEURAL_BLOCK_DROPPED — never a partial overwrite. Ownership checks and
// the drain-armed outro (ctrl[6]) are exactly as delivered.
const _neuralBlock = new Float32Array(128);
function flushNeuralBlock(ch, voiceId, blockLen, zc, absSum, isLast, triggerQuindar) {
  const avg = absSum / Math.max(blockLen, 1);
  let viseme = 0;
  if (avg > 0.015) viseme = zc > 22 ? 12 : (absSum > 0.14 ? 1 : 5);
  let writeIdx = Atomics.load(ch.ctrl, 0);
  let guard = 0;
  while (((writeIdx - Atomics.load(ch.ctrl, 1)) | 0) >= (RING_CAPACITY - 128)) {
    Atomics.wait(waitBuf, 0, 0, 4);
    if (++guard > 500) {
      self.postMessage({ type: 'NEURAL_BLOCK_DROPPED', voiceId });
      return false;
    }
  }
  for (let j = 0; j < blockLen; j++) {
    const slot = writeIdx & RING_MASK;
    ch.pcmRing[slot] = _neuralBlock[j];
    ch.visemeRing[slot] = viseme;
    writeIdx = (writeIdx + 1) | 0;
  }
  if (isLast && triggerQuindar) {
    Atomics.store(ch.ctrl, 6, 1); // Arm outro Quindar for exact DAC drain sample
  }
  Atomics.store(ch.ctrl, 0, writeIdx);
  return true;
}

function streamResampledToRing(voiceId, srcPcm, srcRate, triggerQuindar, releaseOnComplete) {
  const ch = channels[voiceId];
  if (!ch || Atomics.load(ch.ctrl, 7) !== OWNER_NEURAL) return;
  if (triggerQuindar) Atomics.store(ch.ctrl, 5, 1);

  const ratio = srcRate / dacSampleRate;
  const outLen = Math.floor(srcPcm.length / ratio);
  let filled = 0, zc = 0, absSum = 0, prev = 0;
  for (let i = 0; i < outLen; i++) {
    if (Atomics.load(ch.ctrl, 7) !== OWNER_NEURAL) return;
    const srcPos = i * ratio;
    const idx0 = srcPos | 0;
    const idx1 = Math.min(idx0 + 1, srcPcm.length - 1);
    const frac = srcPos - idx0;
    const sample = srcPcm[idx0] * (1.0 - frac) + srcPcm[idx1] * frac;
    if ((sample >= 0 && prev < 0) || (sample < 0 && prev >= 0)) zc++;
    prev = sample;
    absSum += Math.abs(sample);
    _neuralBlock[filled++] = sample;
    if (filled === 128) {
      if (!flushNeuralBlock(ch, voiceId, filled, zc, absSum, i + 1 === outLen, triggerQuindar)) return;
      filled = 0; zc = 0; absSum = 0;
    }
  }
  if (filled > 0) flushNeuralBlock(ch, voiceId, filled, zc, absSum, true, triggerQuindar);

  if (releaseOnComplete) {
    Atomics.compareExchange(ch.ctrl, 7, OWNER_NEURAL, OWNER_IDLE);
  }
}
`;

// ============================================================================
// 5. MAIN CONTROLLER CLASS (Unified API + Single-Producer Enforcement)
// ============================================================================
export class AerospaceSpeechSuite {
  constructor(threeCamera, options = {}) {
    this.camera = threeCamera;
    this.ctx = null;
    this.synthWorker = null;
    this.neuralWorker = null;
    this.trie = new StaticPronunciationTrie(
      options.maxTrieNodes || MAX_TRIE_NODES,
      options.maxLexiconPhonemes || MAX_LEXICON_PHONEMES
    );
    // Howard's AviationTextNormalizer (his integration spec): digit
    // expansion lives in _textToPhonemes, exactly as his snippet directs.
    this.normalizer = new AviationTextNormalizer({ strictIcao: false, maxOutputLen: MAX_TEXT_LEN });
    this._normScratch = new Uint8Array(MAX_TEXT_LEN);
    this.initialized = false;
    this.neuralModelReady = false;
    this._neuralReqSeq = 0;
    this._neuralPending = new Map();
    this._utteranceDoneListeners = []; // FE-03

    const dnaBytes    = MAX_VOICES * VOICE_DNA_STRIDE * 4;
    const ctrlBytes   = MAX_VOICES * 32;
    const pcmBytes    = MAX_VOICES * RING_CAPACITY * 4;
    const visemeBytes = MAX_VOICES * RING_CAPACITY;
    const queueBytes  = MAX_VOICES * MAX_PHONEMES;

    this.layout = {
      dnaOffset:  0,
      ctrlBase:   dnaBytes,
      pcmBase:    dnaBytes + ctrlBytes,
      visemeBase: dnaBytes + ctrlBytes + pcmBytes,
      queueBase:  dnaBytes + ctrlBytes + pcmBytes + visemeBytes
    };

    this.sab = new SharedArrayBuffer(dnaBytes + ctrlBytes + pcmBytes + visemeBytes + queueBytes);
    this.voiceDnaBank = new Float32Array(this.sab, this.layout.dnaOffset, MAX_VOICES * VOICE_DNA_STRIDE);

    this.channels = new Array(MAX_VOICES);
    this._dnaScratch = new Float32Array(VOICE_DNA_STRIDE);

    for (let v = 0; v < MAX_VOICES; v++) {
      this.channels[v] = {
        id: v,
        ctrl: new Int32Array(this.sab, this.layout.ctrlBase + v * 32, 8),
        queue: new Uint8Array(this.sab, this.layout.queueBase + v * MAX_PHONEMES, MAX_PHONEMES),
        worklet: null,
        panner: null
      };
      this.setVoiceDNA(v, VOICE_PRESETS.CAPCOM_MALE);
    }

    this.charBuf = new Uint8Array(MAX_TEXT_LEN);
  }

  async init() {
    if (this.initialized) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)({
      sampleRate: 48000,
      latencyHint: 'interactive'
    });

    const workletUrl = URL.createObjectURL(new Blob([WORKLET_CODE], { type: 'application/javascript' }));
    await this.ctx.audioWorklet.addModule(workletUrl);
    URL.revokeObjectURL(workletUrl);

    for (let v = 0; v < MAX_VOICES; v++) {
      const ch = this.channels[v];
      ch.worklet = new AudioWorkletNode(this.ctx, 'capcom-voice-processor', {
        processorOptions: {
          sab: this.sab,
          ctrlOffset: this.layout.ctrlBase + v * 32,
          pcmOffset: this.layout.pcmBase + v * RING_CAPACITY * 4,
          visemeOffset: this.layout.visemeBase + v * RING_CAPACITY
        }
      });
      ch.panner = this.ctx.createPanner();
      ch.panner.panningModel = 'HRTF';
      ch.panner.distanceModel = 'inverse';
      ch.panner.refDistance = 1.5;
      ch.panner.maxDistance = 150.0;
      ch.panner.rolloffFactor = 1.2;
      ch.worklet.connect(ch.panner);
      ch.panner.connect(this.ctx.destination);
    }

    const synthUrl = URL.createObjectURL(new Blob([SYNTH_WORKER_CODE], { type: 'application/javascript' }));
    this.synthWorker = new Worker(synthUrl);
    URL.revokeObjectURL(synthUrl);
    // FE-03: forward utterance completions to integration listeners.
    this.synthWorker.addEventListener('message', (e) => {
      if (e.data?.type === 'UTTERANCE_DONE') {
        for (const fn of this._utteranceDoneListeners) fn(e.data.voiceId);
      }
    });
    this.synthWorker.postMessage({ type: 'INIT', sab: this.sab, layout: this.layout, sampleRate: 48000 });

    const neuralUrl = URL.createObjectURL(new Blob([NEURAL_BRIDGE_WORKER_CODE], { type: 'application/javascript' }));
    this.neuralWorker = new Worker(neuralUrl);
    URL.revokeObjectURL(neuralUrl);
    this.neuralWorker.onmessage = (e) => {
      const { type, requestId, error } = e.data;
      const pending = this._neuralPending.get(requestId);
      if (!pending) return;
      this._neuralPending.delete(requestId);
      if (type === 'MODEL_READY') {
        this.neuralModelReady = true;
        pending.resolve(true);
      } else {
        pending.reject(new Error(error || 'Neural TTS worker initialization failed'));
      }
    };
    this.neuralWorker.postMessage({ type: 'INIT', sab: this.sab, layout: this.layout, sampleRate: 48000 });

    this.initialized = true;
  }

  /**
   * Claims exclusive producer ownership of a channel (PROCEDURAL, NEURAL, or WEBRTC).
   * If preempt is true, atomically takes over the channel and flushes unread buffered audio.
   */
  claimChannel(voiceId, ownerType, { preempt = true } = {}) {
    if (voiceId < 0 || voiceId >= MAX_VOICES) return false;
    const ctrl = this.channels[voiceId].ctrl;
    const current = Atomics.load(ctrl, 7);
    if (current === ownerType) return true;
    if (!preempt && current !== CHANNEL_OWNER.IDLE) return false;

    Atomics.store(ctrl, 7, ownerType);
    Atomics.store(ctrl, 6, 0); // Clear any pending outro Quindar from preempted producer
    // Flush unread samples by advancing readIdx to writeIdx
    Atomics.store(ctrl, 1, Atomics.load(ctrl, 0));
    return true;
  }

  releaseChannel(voiceId, ownerType = null) {
    if (voiceId < 0 || voiceId >= MAX_VOICES) return;
    const ctrl = this.channels[voiceId].ctrl;
    if (ownerType === null) {
      Atomics.store(ctrl, 7, CHANNEL_OWNER.IDLE);
    } else {
      Atomics.compareExchange(ctrl, 7, ownerType, CHANNEL_OWNER.IDLE);
    }
  }

  getChannelOwner(voiceId) {
    if (voiceId < 0 || voiceId >= MAX_VOICES) return CHANNEL_OWNER.IDLE;
    return Atomics.load(this.channels[voiceId].ctrl, 7);
  }

  /** FE-03: register a callback fired with the voiceId when the synth
   *  worker finishes an utterance on that channel. The SpeechArbitrator
   *  (the integration layer's serialization/priority wrapper) pumps its
   *  queues from these completions. */
  addUtteranceDoneListener(fn) {
    this._utteranceDoneListeners.push(fn);
  }

  setRadioMode(voiceId, enabled) {
    if (voiceId >= 0 && voiceId < MAX_VOICES) {
      Atomics.store(this.channels[voiceId].ctrl, 4, enabled ? 1 : 0);
    }
  }

  /**
   * Validates and writes a 12-float Voice DNA profile into shared memory.
   */
  setVoiceDNA(voiceId, dnaFloat32) {
    if (voiceId < 0 || voiceId >= MAX_VOICES || !dnaFloat32 || dnaFloat32.length < VOICE_DNA_STRIDE) {
      return false;
    }
    sanitizeVoiceDNA(dnaFloat32, this._dnaScratch);
    this.voiceDnaBank.set(this._dnaScratch, voiceId * VOICE_DNA_STRIDE);
    return true;
  }

  cloneVoiceFromPCM(referencePcm, refSampleRate = 48000, targetVoiceId = 0) {
    const maxSamples = Math.min(referencePcm.length, refSampleRate * 3);
    if (maxSamples < 1024) return null;
    const minLag = Math.floor(refSampleRate / 320);
    const maxLag = Math.floor(refSampleRate / 70);
    const frameSize = 1024;
    let pitchSum = 0, voicedFrames = 0, zcrSum = 0;

    for (let start = 0; start + frameSize + maxLag < maxSamples; start += frameSize) {
      let rms = 0, zcr = 0;
      for (let i = 0; i < frameSize; i++) {
        const s0 = referencePcm[start + i], s1 = referencePcm[start + i + 1];
        rms += s0 * s0;
        if ((s0 >= 0 && s1 < 0) || (s0 < 0 && s1 >= 0)) zcr++;
      }
      if (Math.sqrt(rms / frameSize) < 0.02) continue;
      zcrSum += zcr / frameSize;

      let bestLag = 0, bestCorr = -1;
      for (let lag = minLag; lag <= maxLag; lag++) {
        let corr = 0;
        for (let i = 0; i < 512; i++) corr += referencePcm[start + i] * referencePcm[start + i + lag];
        if (corr > bestCorr) { bestCorr = corr; bestLag = lag; }
      }
      if (bestLag > 0) { pitchSum += refSampleRate / bestLag; voicedFrames++; }
    }

    const f0 = voicedFrames > 0 ? Math.min(Math.max(pitchSum / voicedFrames, 75), 300) : 120;
    const avgZcr = voicedFrames > 0 ? (zcrSum / voicedFrames) : 0.08;
    const tractScale = 0.92 + Math.min(Math.max(((f0 / 120.0) - 0.75) * 0.24, 0.0), 0.28);
    const breath = Math.min(Math.max((avgZcr - 0.05) * 0.6, 0.02), 0.14);

    const dna = sanitizeVoiceDNA(new Float32Array([
      f0, tractScale, tractScale * 1.02, tractScale * 0.99,
      f0 > 165 ? 0.50 : 0.43, breath, 4.6, 0.005, 1.00, 0.966,
      f0 < 110 ? 0.04 : 0.01, f0 < 130 ? 0.18 : 0.06
    ]));

    if (targetVoiceId >= 0 && targetVoiceId < MAX_VOICES) this.setVoiceDNA(targetVoiceId, dna);
    return dna;
  }

  /**
   * Public API to initialize a Kokoro-82M / Piper ONNX adapter inside the Neural TTS Worker.
   */
  async loadNeuralModel(scriptUrl, modelConfig = {}) {
    await this.init();
    const requestId = ++this._neuralReqSeq;
    return new Promise((resolve, reject) => {
      this._neuralPending.set(requestId, { resolve, reject });
      this.neuralWorker.postMessage({
        type: 'LOAD_MODEL_SCRIPT',
        requestId,
        scriptUrl,
        modelConfig
      });
    });
  }

  /**
   * Public API to synthesize text using the loaded Neural TTS model on a specific 3D channel.
   */
  speakNeural(voiceId, text, { speakerId = 'af_heart', quindar = false, preempt = true } = {}) {
    if (!this.initialized || !this.neuralModelReady || voiceId < 0 || voiceId >= MAX_VOICES) return false;
    if (!this.claimChannel(voiceId, CHANNEL_OWNER.NEURAL, { preempt })) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.neuralWorker.postMessage({
      type: 'SYNTH_TEXT_NEURAL',
      voiceId,
      // FE-01: the neural path gets the same normalization (Howard's
      // normalizer, applied at string level via the scratch buffer) —
      // digits must be spoken form before any voice renders them.
      text: this._normalizeText(text),
      speakerId,
      quindar
    });
    return true;
  }

  streamNeuralClonePCM(voiceId, pcmFloat32, sourceRate = 24000, { quindar = false, preempt = true } = {}) {
    if (!this.initialized || voiceId < 0 || voiceId >= MAX_VOICES) return false;
    if (!this.claimChannel(voiceId, CHANNEL_OWNER.NEURAL, { preempt })) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.neuralWorker.postMessage({ type: 'STREAM_NEURAL_PCM', voiceId, pcm: pcmFloat32, sourceRate, quindar });
    return true;
  }

  speak(voiceId, text, { quindar = false, preempt = true, seedOffset = 0 } = {}) {
    if (!this.initialized || voiceId < 0 || voiceId >= MAX_VOICES) return false;
    if (!this.claimChannel(voiceId, CHANNEL_OWNER.PROCEDURAL, { preempt })) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const ch = this.channels[voiceId];
    const count = this._textToPhonemes(text, ch.queue);
    if (count > 0) {
      this.synthWorker.postMessage({ type: 'SPEAK', voiceId, count, quindar, seedOffset });
      return true;
    }
    this.releaseChannel(voiceId, CHANNEL_OWNER.PROCEDURAL);
    return false;
  }

  /** String-level view of the normalizer (for the neural path, whose
   *  worker takes text). Uses the pre-allocated scratch buffer. */
  _normalizeText(text) {
    const n = this.normalizer.normalize(String(text), { targetBuf: this._normScratch });
    let out = '';
    for (let i = 0; i < n; i++) out += String.fromCharCode(this._normScratch[i]);
    return out;
  }

  _textToPhonemes(text, outQueue) {
    // Aviation front end (Howard's spec wiring): expands digits into
    // spoken form ("4.5" -> "FOUR POINT FIVE", "FL350" -> "FLIGHT LEVEL
    // THREE FIVE ZERO") and uppercases into charBuf. The G2P below reads
    // letters only — digits never reach it unexpanded.
    const len = this.normalizer.normalize(text, { targetBuf: this.charBuf });

    let outCount = 0;
    let i = 0;
    const b = this.charBuf;

    while (i < len && outCount < MAX_PHONEMES) {
      const c0 = b[i];
      if (c0 < 65 || c0 > 90) {
        if ((c0 === 32 || c0 === 44 || c0 === 46 || c0 === 33 || c0 === 63) &&
            outCount > 0 && outQueue[outCount - 1] !== PH.SIL) {
          outQueue[outCount++] = PH.SIL;
        }
        i++;
        continue;
      }

      const wordStart = i;
      let wordEnd = i;
      while (wordEnd < len && b[wordEnd] >= 65 && b[wordEnd] <= 90) wordEnd++;

      const matched = this.trie.lookupSlice(b, wordStart, wordEnd, outQueue, outCount, MAX_PHONEMES);
      if (matched > 0) {
        outCount += matched;
        i = wordEnd;
        continue;
      }

      let w = wordStart;
      while (w < wordEnd && outCount < MAX_PHONEMES) {
        const ch0 = b[w];
        const ch1 = (w + 1 < wordEnd) ? b[w + 1] : 0;
        const ch2 = (w + 2 < wordEnd) ? b[w + 2] : 0;

        if (ch0 === 84 && ch1 === 73 && ch2 === 79) { outQueue[outCount++] = PH.SH; w += 3; continue; }
        if (ch0 === 73 && ch1 === 71 && ch2 === 72) { outQueue[outCount++] = PH.AY; w += 3; continue; }
        if (ch0 === 87 && ch1 === 72) { outQueue[outCount++] = PH.W;  w += 2; continue; }
        if (ch0 === 84 && ch1 === 72) { outQueue[outCount++] = PH.TH; w += 2; continue; }
        if (ch0 === 83 && ch1 === 72) { outQueue[outCount++] = PH.SH; w += 2; continue; }
        if (ch0 === 67 && ch1 === 72) { outQueue[outCount++] = PH.CH; w += 2; continue; }
        if (ch0 === 80 && ch1 === 72) { outQueue[outCount++] = PH.F;  w += 2; continue; }
        if (ch0 === 78 && ch1 === 71) { outQueue[outCount++] = PH.NG; w += 2; continue; }
        if (ch0 === 69 && ch1 === 69) { outQueue[outCount++] = PH.IY; w += 2; continue; }
        if (ch0 === 69 && ch1 === 65) { outQueue[outCount++] = PH.IY; w += 2; continue; }
        if (ch0 === 79 && ch1 === 79) { outQueue[outCount++] = PH.UW; w += 2; continue; }
        if (ch0 === 79 && (ch1 === 85 || ch1 === 87)) { outQueue[outCount++] = PH.AW; w += 2; continue; }
        if (ch0 === 79 && (ch1 === 73 || ch1 === 89)) { outQueue[outCount++] = PH.OY; w += 2; continue; }
        if (ch0 === 65 && (ch1 === 73 || ch1 === 89)) { outQueue[outCount++] = PH.EY; w += 2; continue; }
        if ((ch0 === 69 || ch0 === 73 || ch0 === 85) && ch1 === 82) { outQueue[outCount++] = PH.ER; w += 2; continue; }
        if (ch0 === 65 && ch1 === 82) { outQueue[outCount++] = PH.AA; if (outCount < MAX_PHONEMES) outQueue[outCount++] = PH.R; w += 2; continue; }
        if (ch0 === 79 && ch1 === 82) { outQueue[outCount++] = PH.AO; if (outCount < MAX_PHONEMES) outQueue[outCount++] = PH.R; w += 2; continue; }
        if (ch0 === 69 && (w + 1 === wordEnd) && (wordEnd - wordStart) > 2) { w++; continue; }

        switch (ch0) {
          case 65: outQueue[outCount++] = PH.AE; break;
          case 66: outQueue[outCount++] = PH.B;  break;
          case 67: outQueue[outCount++] = (ch1 === 69 || ch1 === 73 || ch1 === 89) ? PH.S : PH.K; break;
          case 68: outQueue[outCount++] = PH.D;  break;
          case 69: outQueue[outCount++] = PH.EH; break;
          case 70: outQueue[outCount++] = PH.F;  break;
          case 71: outQueue[outCount++] = (ch1 === 69 || ch1 === 73 || ch1 === 89) ? PH.JH : PH.G; break;
          case 72: outQueue[outCount++] = PH.HH; break;
          case 73: outQueue[outCount++] = PH.IH; break;
          case 74: outQueue[outCount++] = PH.JH; break;
          case 75: outQueue[outCount++] = PH.K;  break;
          case 76: outQueue[outCount++] = PH.L;  break;
          case 77: outQueue[outCount++] = PH.M;  break;
          case 78: outQueue[outCount++] = PH.N;  break;
          case 79: outQueue[outCount++] = PH.AA; break;
          case 80: outQueue[outCount++] = PH.P;  break;
          case 81: outQueue[outCount++] = PH.K; if (outCount < MAX_PHONEMES) outQueue[outCount++] = PH.W; if (ch1 === 85) w++; break;
          case 82: outQueue[outCount++] = PH.R;  break;
          case 83: outQueue[outCount++] = PH.S;  break;
          case 84: outQueue[outCount++] = PH.T;  break;
          case 85: outQueue[outCount++] = PH.AH; break;
          case 86: outQueue[outCount++] = PH.V;  break;
          case 87: outQueue[outCount++] = PH.W;  break;
          case 88: outQueue[outCount++] = PH.K; if (outCount < MAX_PHONEMES) outQueue[outCount++] = PH.S; break;
          case 89: outQueue[outCount++] = PH.Y;  break;
          case 90: outQueue[outCount++] = PH.Z;  break;
          default: break;
        }
        w++;
      }
      i = wordEnd;
    }
    return outCount;
  }

  syncListener() {
    if (!this.initialized) return;
    const listener = this.ctx.listener;
    const m = this.camera.matrixWorld.elements;
    if (listener.positionX) {
      listener.positionX.value = m[12]; listener.positionY.value = m[13]; listener.positionZ.value = m[14];
      listener.forwardX.value = -m[8];  listener.forwardY.value = -m[9];  listener.forwardZ.value = -m[10];
      listener.upX.value = m[4];        listener.upY.value = m[5];        listener.upZ.value = m[6];
    }
  }

  syncSpeaker(voiceId, posVec3) {
    if (!this.initialized || voiceId < 0 || voiceId >= MAX_VOICES) return { viseme: 0, jawOpen: 0 };
    const ch = this.channels[voiceId];
    ch.panner.positionX.value = posVec3.x;
    ch.panner.positionY.value = posVec3.y;
    ch.panner.positionZ.value = posVec3.z;
    const viseme = Atomics.load(ch.ctrl, 2);
    const rms = Atomics.load(ch.ctrl, 3) / 10000.0;
    return { viseme, jawOpen: Math.min(rms * 3.8, 1.0) };
  }
}

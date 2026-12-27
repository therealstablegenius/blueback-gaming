/**
 * SpatialCrowdChatterDirector.js — FIXED EDITION (FE-11)
 * JPL Power-of-Ten Compliant Background Crew & Crowd Chatter Scheduler
 * - Zero runtime heap allocations (fixed NPC slot table in Float32Array)
 * - Distance culling against Three.js camera before triggering TTS synthesis
 * - Deterministic Xorshift32 PRNG for staggered multi-channel callouts across channels 4..7
 *
 * FE-11: chatter routes through the SpeechArbitrator as AMBIENT priority
 * with dropIfBusy — it yields to any busy channel and never splices an
 * utterance. The scheduled NPCs are statistical background crew on
 * timers (semi-soul scheduling), not conversational agents.
 */
import { VOICE_PRESETS } from './AerospaceSpeechSuite.js';
import { SpeechArbitrator, SPEECH_PRIORITY } from './SpeechArbitrator.js';

const START_CHANNEL = 4;
const NUM_CROWD_CHANNELS = 4; // Uses channels 4, 5, 6, 7
const MAX_NPCS = 24;

// Pre-allocated static phrase bank (zero runtime string construction)
const CREW_CHATTER_BANK = [
  'Guidance loop verified.',
  'Propellant manifold pressure nominal.',
  'Tracking station lock confirmed.',
  'Cabin oxygen loop steady.',
  'Inertial platform aligned.',
  'Radar altimeter active.',
  'Auxiliary power unit online.',
  'Telemetry downlink clear.',
  'Thruster valve check complete.',
  'Orbital vector within tolerance.',
  'Avionics bus voltage nominal.',
  'Communications check, loud and clear.'
];

const DNA_POOL = [
  VOICE_PRESETS.CAPCOM_MALE,
  VOICE_PRESETS.FLIGHT_DIR,
  VOICE_PRESETS.COMMANDER_FEM,
  VOICE_PRESETS.TACTICAL_BASS
];

export class SpatialCrowdChatterDirector {
  constructor(speechSuite, threeCamera, options = {}) {
    this.suite = speechSuite;
    this.speech = options.arbitrator || new SpeechArbitrator(speechSuite);
    this.camera = threeCamera;
    this.maxAudibleDistSq = (options.maxAudibleDist || 28.0) ** 2;
    this.minIntervalSec = options.minIntervalSec || 2.8;
    this.maxIntervalSec = options.maxIntervalSec || 6.5;

    // Pre-allocated NPC table (Stride = 6 floats per NPC):
    // [x, y, z, dnaIndex, radioFlag, activeFlag]
    this.npcTable = new Float32Array(MAX_NPCS * 6);
    this.npcCount = 0;

    // Channel assignment & cooldown timers for channels 4..7
    this.channelTimers = new Float32Array(NUM_CROWD_CHANNELS);
    this.channelAssignedNpc = new Int16Array(NUM_CROWD_CHANNELS).fill(-1);

    // Reusable vector struct for zero-alloc syncSpeaker calls
    this.tmpPos = { x: 0, y: 0, z: 0 };
    this.rngState = options.seed || 0xA511E9B3;

    // Initialize staggered channel timers
    for (let c = 0; c < NUM_CROWD_CHANNELS; c++) {
      this.channelTimers[c] = 1.0 + c * 1.4;
    }
  }

  // Deterministic Xorshift32 PRNG [0.0 .. 1.0)
  nextRand() {
    let x = this.rngState;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x;
    return ((x >>> 0) / 4294967296.0);
  }

  /**
   * Registers a 3D crew/crowd NPC position into the fixed slot table.
   */
  registerNPC(x, y, z, dnaIndex = 0, useRadio = false) {
    if (this.npcCount >= MAX_NPCS) return -1;
    const idx = this.npcCount++;
    const base = idx * 6;
    this.npcTable[base + 0] = x;
    this.npcTable[base + 1] = y;
    this.npcTable[base + 2] = z;
    this.npcTable[base + 3] = dnaIndex % DNA_POOL.length;
    this.npcTable[base + 4] = useRadio ? 1.0 : 0.0;
    this.npcTable[base + 5] = 1.0;
    return idx;
  }

  /**
   * Updates an NPC's 3D world position (e.g., if walking along a deck path).
   */
  updateNPCPosition(npcId, x, y, z) {
    if (npcId < 0 || npcId >= this.npcCount) return;
    const base = npcId * 6;
    this.npcTable[base + 0] = x;
    this.npcTable[base + 1] = y;
    this.npcTable[base + 2] = z;
  }

  /**
   * Call once per render frame to cull distant speakers, trigger staggered callouts,
   * and update 3D HRTF emitter coordinates for active crowd channels 4..7.
   */
  update(dtSeconds = 0.016) {
    if (this.npcCount === 0) return;

    const m = this.camera.matrixWorld.elements;
    const camX = m[12], camY = m[13], camZ = m[14];

    for (let c = 0; c < NUM_CROWD_CHANNELS; c++) {
      const voiceId = START_CHANNEL + c;
      this.channelTimers[c] -= dtSeconds;

      // Keep active 3D panner locked to assigned NPC's position
      const assignedNpc = this.channelAssignedNpc[c];
      if (assignedNpc >= 0) {
        const nBase = assignedNpc * 6;
        this.tmpPos.x = this.npcTable[nBase + 0];
        this.tmpPos.y = this.npcTable[nBase + 1];
        this.tmpPos.z = this.npcTable[nBase + 2];
        this.suite.syncSpeaker(voiceId, this.tmpPos);
      }

      if (this.channelTimers[c] > 0) continue;

      // Reset timer deterministically
      this.channelTimers[c] = this.minIntervalSec +
        this.nextRand() * (this.maxIntervalSec - this.minIntervalSec);

      // Select a deterministic candidate NPC and verify distance culling
      const startProbe = (this.nextRand() * this.npcCount) | 0;
      let chosenNpc = -1;

      for (let attempt = 0; attempt < this.npcCount; attempt++) {
        const candidate = (startProbe + attempt) % this.npcCount;
        const base = candidate * 6;
        if (this.npcTable[base + 5] < 0.5) continue;

        const dx = this.npcTable[base + 0] - camX;
        const dy = this.npcTable[base + 1] - camY;
        const dz = this.npcTable[base + 2] - camZ;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq <= this.maxAudibleDistSq) {
          chosenNpc = candidate;
          break;
        }
      }

      if (chosenNpc === -1) continue; // All NPCs out of audible range

      const base = chosenNpc * 6;
      const dnaIdx = this.npcTable[base + 3] | 0;
      const useRadio = this.npcTable[base + 4] > 0.5;
      const phraseIdx = (this.nextRand() * CREW_CHATTER_BANK.length) | 0;

      this.channelAssignedNpc[c] = chosenNpc;
      this.suite.setVoiceDNA(voiceId, DNA_POOL[dnaIdx]);
      this.suite.setRadioMode(voiceId, useRadio);

      this.tmpPos.x = this.npcTable[base + 0];
      this.tmpPos.y = this.npcTable[base + 1];
      this.tmpPos.z = this.npcTable[base + 2];
      this.suite.syncSpeaker(voiceId, this.tmpPos);

      this.speech.speak(voiceId, CREW_CHATTER_BANK[phraseIdx], {
        quindar: useRadio, priority: SPEECH_PRIORITY.AMBIENT, dropIfBusy: true
      });
    }
  }
}

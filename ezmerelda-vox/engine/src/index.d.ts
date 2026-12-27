import type { Camera, Vector3, SkinnedMesh } from 'three';

export interface SpeakerTelemetry {
  viseme: number;
  jawOpen: number;
}

export interface SpeakOptions {
  quindar?: boolean;
  /** Engine default is TRUE (a direct call steals the channel and flushes
   *  the utterance in flight). Integration code routes through
   *  SpeechArbitrator, which always passes preempt: false. */
  preempt?: boolean;
  seedOffset?: number;
}

export interface CaptureOptions {
  targetVoiceId?: number;
  profileId?: string | null;
  onProgress?: (status: { progress: number; inputLevel: number }) => void;
  timeoutMs?: number | null;
}

export const VOICE_PRESETS: {
  readonly CAPCOM_MALE: Float32Array;
  readonly FLIGHT_DIR: Float32Array;
  readonly COMMANDER_FEM: Float32Array;
  readonly TACTICAL_BASS: Float32Array;
  readonly SYNTH_AI: Float32Array;
};

export const PH: Readonly<Record<string, number>>;

/** Atomic channel producer ownership (ctrl[7]). */
export const CHANNEL_OWNER: Readonly<{
  IDLE: 0;
  PROCEDURAL: 1;
  NEURAL: 2;
  WEBRTC: 3;
}>;

/** Clamp a raw 12-float Voice DNA into the unconditional stability envelope. */
export function sanitizeVoiceDNA(rawDna: Float32Array, outDna?: Float32Array): Float32Array;

export class StaticPronunciationTrie {
  constructor(maxNodes?: number, maxPool?: number);
  insertWord(wordUpper: string, phonemeArray: readonly number[]): boolean;
  loadBinaryBuffer(trieInt32: Int32Array, poolUint8: Uint8Array): void;
  lookupSlice(
    charBuf: Uint8Array,
    start: number,
    end: number,
    outQueue: Uint8Array,
    outOffset: number,
    maxOut: number
  ): number;
}

export class AviationTextNormalizer {
  constructor(options?: { strictIcao?: boolean; maxOutputLen?: number });
  normalize(text: string, opts?: { targetBuf?: Uint8Array }): number;
}

export class AerospaceSpeechSuite {
  readonly trie: StaticPronunciationTrie;
  readonly normalizer: AviationTextNormalizer;
  readonly sab: SharedArrayBuffer;
  readonly layout: { dnaOffset: number; ctrlBase: number; pcmBase: number; visemeBase: number; queueBase: number };
  readonly channels: ReadonlyArray<{ id: number; ctrl: Int32Array; queue: Uint8Array }>;
  readonly voiceDnaBank: Float32Array;
  initialized: boolean;
  neuralModelReady: boolean;
  constructor(threeCamera: Camera, options?: { maxTrieNodes?: number; maxLexiconPhonemes?: number; sessionSeed?: number });
  init(): Promise<void>;
  setRadioMode(voiceId: number, enabled: boolean): void;
  setVoiceDNA(voiceId: number, dnaFloat32: Float32Array): void;
  cloneVoiceFromPCM(referencePcm: Float32Array, refSampleRate?: number, targetVoiceId?: number): Float32Array | null;
  claimChannel(voiceId: number, ownerType: number, options?: { preempt?: boolean }): boolean;
  releaseChannel(voiceId: number, ownerType?: number | null): void;
  getChannelOwner(voiceId: number): number;
  addUtteranceDoneListener(fn: (voiceId: number) => void): void;
  loadNeuralModel(scriptUrl: string, modelConfig?: Record<string, unknown>): Promise<boolean>;
  speakNeural(voiceId: number, text: string, options?: SpeakOptions & { speakerId?: string }): boolean;
  speak(voiceId: number, text: string, options?: SpeakOptions): boolean;
  streamNeuralClonePCM(voiceId: number, pcmFloat32: Float32Array, sourceRate?: number, options?: SpeakOptions): boolean;
  syncListener(): void;
  syncSpeaker(voiceId: number, posVec3: Vector3): SpeakerTelemetry;
}

export const SPEECH_PRIORITY: Readonly<{ SAFETY: 0; RESPONSE: 1; COLOR: 2; AMBIENT: 3 }>;

export interface ArbitratedSpeakOptions {
  priority?: number;
  quindar?: boolean;
  dropIfBusy?: boolean;
  preempt?: boolean;
}

export class SpeechArbitrator {
  constructor(suite: AerospaceSpeechSuite, options?: { maxQueuePerChannel?: number });
  readonly stats: { spoken: number; queued: number; dropped: number; preemptedDrops: number; refusedProducer: number };
  busy(voiceId: number): boolean;
  speak(voiceId: number, text: string, options?: ArbitratedSpeakOptions): 'spoken' | 'queued' | 'dropped';
  markIdle(voiceId: number): void;
}

export class ARKitFacialRigDriver {
  constructor(skinnedMesh: SkinnedMesh);
  update(telemetry: SpeakerTelemetry, dtSeconds?: number): void;
}

export class VoiceCloneCalibrator {
  constructor(speechSuite: AerospaceSpeechSuite, maxDurationSec?: number);
  openVault(): Promise<IDBDatabase>;
  captureAndClone(options?: CaptureOptions): Promise<Float32Array | null>;
  stopCapture(): void;
  saveProfile(profileId: string, voiceDnaFloat32: Float32Array, neuralStyleFloat32?: Float32Array | null): Promise<boolean>;
  loadProfileIntoChannel(profileId: string, targetVoiceId: number): Promise<{ dna: Float32Array; neuralStyle: Float32Array | null } | null>;
}

export const TELEM_ALERT: Readonly<{ NONE: 0; MAX_Q: 1; MACH_1: 2; HIGH_G: 4; WHEEL_SAT: 8; SLOSH_WARN: 16 }>;

export interface TelemetrySnapshot {
  mach: number;
  dynamicPressurePa: number;
  gLoad: number;
  wheelSaturation: number;
}

export interface VocalGesture {
  handOffsetX: number;
  handOffsetY: number;
  handOffsetZ: number;
  headPitchRad: number;
  gestureEnergy: number;
}

export class TelemetryGestureBridge {
  constructor(speechSuite: AerospaceSpeechSuite, arbitrator?: SpeechArbitrator | null);
  readonly speech: SpeechArbitrator;
  evaluateTelemetry(snapshot: TelemetrySnapshot, dtSeconds?: number, capcomVoiceId?: number, flightVoiceId?: number): void;
  computeVocalGesture(voiceId: number, telemetry: SpeakerTelemetry, dtSeconds?: number): VocalGesture;
}

export class SpatialCrowdChatterDirector {
  constructor(speechSuite: AerospaceSpeechSuite, threeCamera: Camera, options?: {
    maxAudibleDist?: number; minIntervalSec?: number; maxIntervalSec?: number;
    seed?: number; arbitrator?: SpeechArbitrator;
  });
  readonly speech: SpeechArbitrator;
  registerNPC(x: number, y: number, z: number, dnaIndex?: number, useRadio?: boolean): number;
  updateNPCPosition(npcId: number, x: number, y: number, z: number): void;
  update(dtSeconds?: number): void;
}

export class WebRTCSpatialVoiceRelay {
  constructor(speechSuite: AerospaceSpeechSuite);
  readonly droppedQuanta: Int32Array;
  init(): Promise<void>;
  attachRemotePeerStream(voiceId: number, mediaStream: MediaStream, options?: { radioMode?: boolean }): Promise<boolean | void>;
  setPeerPTT(voiceId: number, isTransmitting: boolean): void;
  detachPeer(voiceId: number): void;
  getDroppedQuanta(voiceId: number): number;
}

export class WebRTCMeshVoiceClient {
  constructor(spatialRelay: WebRTCSpatialVoiceRelay, options?: {
    iceServers?: RTCIceServer[];
    radioMode?: boolean;
    onSlotAssigned?: ((slot: number, roomId: string) => void) | null;
    onPeerStateChange?: ((slot: number, state: string, callsign: string) => void) | null;
  });
  connect(options?: {
    signalingUrl?: string; roomId?: string; callsign?: string; openMic?: boolean;
  }): Promise<{ voiceSlot: number; roomId: string }>;
  setPTT(active: boolean, broadcast?: boolean): void;
  disconnect(): void;
}

export class SpatialAcousticOcclusion {
  constructor(speechSuite: AerospaceSpeechSuite);
  init(options?: { cabinWetLevel?: number }): Promise<void>;
  setChannelOcclusion(voiceId: number, occlusionFactor: number): void;
  update(dtSeconds?: number): void;
}

export class AerospaceAudioHUD {
  constructor(speechSuite: AerospaceSpeechSuite, canvasElement: HTMLCanvasElement);
  render(): void;
}

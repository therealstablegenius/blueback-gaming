/**
 * src/WebRTCSpatialVoiceRelay.js
 * JPL Power-of-Ten Compliant WebRTC Spatial Voice Relay
 * - Routes remote peer MediaStreams into AerospaceSpeechSuite lock-free SharedArrayBuffer rings
 * - Supports live PTT (Push-to-Talk) Quindar 2525Hz/2475Hz tones & CapCom UHF bandpass DSP
 * - Real-time zero-crossing + RMS acoustic viseme extraction for remote player 3D avatars
 */

import { CHANNEL_OWNER } from './AerospaceSpeechSuite.js';

const RING_CAPACITY = 32768;
const MAX_VOICES = 8;

const WEBRTC_INGEST_WORKLET = `
class WebRTCSpatialIngestProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { sab, ctrlOffset, pcmOffset, visemeOffset } = options.processorOptions;
    this.ctrl = new Int32Array(sab, ctrlOffset, 8);
    this.pcmRing = new Float32Array(sab, pcmOffset, ${RING_CAPACITY});
    this.visemeRing = new Uint8Array(sab, visemeOffset, ${RING_CAPACITY});
    this.mask = ${RING_CAPACITY - 1};
    this.prevSample = 0.0;
    this.zcCount = 0;
    this.envSum = 0.0;
    this.sampleCounter = 0;
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;

    // Abort writes immediately if channel owner is no longer WEBRTC (3)
    if (Atomics.load(this.ctrl, 7) !== 3) return true;

    // FE-05 (block-aligned ingest): the viseme is decided once from the
    // completed 128-sample block's own statistics and stamped uniformly
    // across the block — as delivered, it was recomputed per sample from
    // running partial-block statistics. Overflow drops the WHOLE quantum
    // (never a torn partial write) and reports the drop on the port;
    // the relay counts drops per channel. Thresholds unchanged.
    let writeIdx = Atomics.load(this.ctrl, 0);
    const readIdx = Atomics.load(this.ctrl, 1);
    const freeSpace = ${RING_CAPACITY} - ((writeIdx - readIdx) | 0);
    if (freeSpace < input.length) {
      this.port.postMessage({ type: 'INGEST_QUANTUM_DROPPED' });
      return true;
    }

    let zc = 0, absSum = 0.0, prev = this.prevSample;
    for (let i = 0; i < input.length; i++) {
      const s = input[i];
      absSum += Math.abs(s);
      if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) zc++;
      prev = s;
    }
    this.prevSample = prev;
    const avgEnv = absSum / input.length;
    let viseme = 0;
    if (avgEnv > 0.015) {
      viseme = zc > 24 ? 12 : (absSum > 0.14 ? 1 : 5);
    }

    for (let i = 0; i < input.length; i++) {
      const slot = writeIdx & this.mask;
      this.pcmRing[slot] = input[i];
      this.visemeRing[slot] = viseme;
      writeIdx = (writeIdx + 1) | 0;
    }

    Atomics.store(this.ctrl, 0, writeIdx);
    return true;
  }
}
registerProcessor('webrtc-spatial-ingest', WebRTCSpatialIngestProcessor);
`;

export class WebRTCSpatialVoiceRelay {
  constructor(speechSuite) {
    this.suite = speechSuite;
    this.workletLoaded = false;
    this.peerBindings = new Array(MAX_VOICES).fill(null);
    // FE-05: whole-quanta overflow drops reported by the ingest worklets.
    this.droppedQuanta = new Int32Array(MAX_VOICES);
    // Silent sink gain (0.0) so Web Audio pulls the MediaStream graph without double-playing raw audio
    this.muteSink = null;
  }

  async init() {
    await this.suite.init();
    if (this.workletLoaded) return;

    const url = URL.createObjectURL(new Blob([WEBRTC_INGEST_WORKLET], { type: 'application/javascript' }));
    await this.suite.ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);

    this.muteSink = this.suite.ctx.createGain();
    this.muteSink.gain.value = 0.0;
    this.muteSink.connect(this.suite.ctx.destination);
    this.workletLoaded = true;
  }

  /**
   * Binds an incoming WebRTC remote peer MediaStream to a 3D spatial voice channel [0..7].
   */
  async attachRemotePeerStream(voiceId, mediaStream, { radioMode = true } = {}) {
    if (voiceId < 0 || voiceId >= MAX_VOICES) return;
    await this.init();
    // Claim exclusive channel ownership (single-producer enforcement vs PROCEDURAL/NEURAL)
    if (!this.suite.claimChannel(voiceId, CHANNEL_OWNER.WEBRTC, { preempt: true })) return false;
    this.detachPeer(voiceId);

    const ctx = this.suite.ctx;
    if (ctx.state === 'suspended') await ctx.resume();

    this.suite.setRadioMode(voiceId, radioMode);

    const source = ctx.createMediaStreamSource(mediaStream);
    const ingestNode = new AudioWorkletNode(ctx, 'webrtc-spatial-ingest', {
      processorOptions: {
        sab: this.suite.sab,
        ctrlOffset: this.suite.layout.ctrlBase + voiceId * 32,
        pcmOffset: this.suite.layout.pcmBase + voiceId * RING_CAPACITY * 4,
        visemeOffset: this.suite.layout.visemeBase + voiceId * RING_CAPACITY
      }
    });

    ingestNode.port.onmessage = (e) => {
      if (e.data?.type === 'INGEST_QUANTUM_DROPPED') this.droppedQuanta[voiceId]++;
    };

    source.connect(ingestNode);
    ingestNode.connect(this.muteSink);

    this.peerBindings[voiceId] = { source, ingestNode, mediaStream };
  }

  /** FE-05: whole 128-sample quanta dropped on this channel because the
   *  ring was full when they arrived. */
  getDroppedQuanta(voiceId) {
    return (voiceId >= 0 && voiceId < MAX_VOICES) ? this.droppedQuanta[voiceId] : 0;
  }

  /**
   * Triggers NASA CapCom PTT (Push-to-Talk) Quindar tones on a peer channel.
   * Call with `true` on PTT key-down (2525Hz) and `false` on key-up (2475Hz).
   */
  setPeerPTT(voiceId, isTransmitting) {
    if (voiceId < 0 || voiceId >= MAX_VOICES) return;
    Atomics.store(this.suite.channels[voiceId].ctrl, 5, isTransmitting ? 1 : 2);
  }

  /**
   * Cleanly disconnects a remote peer stream and frees Web Audio graph nodes.
   */
  detachPeer(voiceId) {
    const binding = this.peerBindings[voiceId];
    if (!binding) return;
    binding.source.disconnect();
    binding.ingestNode.disconnect();
    this.peerBindings[voiceId] = null;
    this.suite.releaseChannel(voiceId, CHANNEL_OWNER.WEBRTC);
  }
}

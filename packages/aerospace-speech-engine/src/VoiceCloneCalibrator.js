/**
 * VoiceCloneCalibrator.js
 * Bounded 3-Second Web Audio Microphone Capture & IndexedDB Voice Profile Store
 * - Zero dynamic buffer resizing during capture (pre-allocated 48kHz * 3s Float32Array)
 * - Persists 12-float procedural Voice DNA and 256-float neural speaker embeddings in IndexedDB
 */

const CAPTURE_WORKLET_CODE = `
class BoundedMicCaptureProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { sab, maxSamples } = options.processorOptions;
    // ctrl: [0]=writeOffset, [1]=isRecording (0|1), [2]=peakRmsFixed
    this.ctrl = new Int32Array(sab, 0, 4);
    this.pcm = new Float32Array(sab, 16, maxSamples);
    this.maxSamples = maxSamples;
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input || Atomics.load(this.ctrl, 1) === 0) return true;

    let offset = Atomics.load(this.ctrl, 0);
    let sumSq = 0.0;

    for (let i = 0; i < input.length; i++) {
      const s = input[i];
      sumSq += s * s;
      if (offset < this.maxSamples) {
        this.pcm[offset++] = s;
      }
    }

    Atomics.store(this.ctrl, 0, offset);
    Atomics.store(this.ctrl, 2, (Math.sqrt(sumSq / input.length) * 10000) | 0);

    if (offset >= this.maxSamples) {
      Atomics.store(this.ctrl, 1, 0);
      this.port.postMessage({ type: 'CAPTURE_COMPLETE', samples: offset });
    }
    return true;
  }
}
registerProcessor('bounded-mic-capture', BoundedMicCaptureProcessor);
`;

// FE-06: contexts on which the capture processor is already registered.
// The delivered captureAndClone re-ran audioWorklet.addModule with the
// same processor name on EVERY call; registerProcessor throws on the
// duplicate, so the second capture always failed.
const captureRegisteredCtx = new WeakSet();

export class VoiceCloneCalibrator {
  constructor(speechSuite, maxDurationSec = 3.0) {
    this.suite = speechSuite;
    this.sampleRate = 48000;
    this.maxDurationSec = maxDurationSec;
    this.maxSamples = Math.floor(this.sampleRate * maxDurationSec);

    // Pre-allocated capture SharedArrayBuffer (16B header + 576KB PCM for 3s @ 48kHz)
    this.sab = new SharedArrayBuffer(16 + this.maxSamples * 4);
    this.ctrl = new Int32Array(this.sab, 0, 4);
    this.captureBuffer = new Float32Array(this.sab, 16, this.maxSamples);

    this.dbName = 'AerospaceVoiceVault';
    this.storeName = 'voiceProfiles';
    this.db = null;
    this._activeCapture = null; // { stop } while a capture is running
  }

  async openVault() {
    if (this.db) return this.db;
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: 'profileId' });
        }
      };
      req.onsuccess = () => {
        this.db = req.result;
        resolve(this.db);
      };
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * Captures up to `durationSec` from the user's microphone, clones the acoustic Voice DNA
   * into `targetVoiceId`, and optionally saves the profile to IndexedDB.
   */
  /**
   * FE-06: the delivered promise could hang forever — it resolved only
   * on the worklet's CAPTURE_COMPLETE, and the recorder node was never
   * connected toward the destination, so a browser that only pulls
   * connected graphs never ran the processor at all. This version:
   * registers the processor once per context, pulls the recorder through
   * a zero-gain sink (inaudible, but the graph runs), and races
   * completion against a bounded timeout; stopCapture() ends a capture
   * early and clones whatever was recorded (>= 1024 samples, else null).
   */
  async captureAndClone({ targetVoiceId = 0, profileId = null, onProgress = null, timeoutMs = null } = {}) {
    await this.suite.init();
    const ctx = this.suite.ctx;

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: this.sampleRate,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false
      }
    });

    if (!captureRegisteredCtx.has(ctx)) {
      const workletUrl = URL.createObjectURL(new Blob([CAPTURE_WORKLET_CODE], { type: 'application/javascript' }));
      await ctx.audioWorklet.addModule(workletUrl);
      URL.revokeObjectURL(workletUrl);
      captureRegisteredCtx.add(ctx);
    }

    const source = ctx.createMediaStreamSource(stream);
    const recorderNode = new AudioWorkletNode(ctx, 'bounded-mic-capture', {
      processorOptions: { sab: this.sab, maxSamples: this.maxSamples }
    });
    const sink = ctx.createGain();
    sink.gain.value = 0.0;

    // Reset capture state
    this.captureBuffer.fill(0);
    Atomics.store(this.ctrl, 0, 0);
    Atomics.store(this.ctrl, 1, 1);

    source.connect(recorderNode);
    recorderNode.connect(sink);
    sink.connect(ctx.destination);

    const budget = timeoutMs ?? ((this.maxDurationSec + 8) * 1000);
    return new Promise((resolve) => {
      let rafId = 0;
      let settled = false;
      const finish = async (reason) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        this._activeCapture = null;
        cancelAnimationFrame(rafId);
        Atomics.store(this.ctrl, 1, 0);
        source.disconnect();
        recorderNode.disconnect();
        sink.disconnect();
        stream.getTracks().forEach((t) => t.stop());
        const recorded = Atomics.load(this.ctrl, 0);
        const clonedDna = recorded >= 1024
          ? this.suite.cloneVoiceFromPCM(this.captureBuffer, this.sampleRate, targetVoiceId)
          : null;
        if (profileId && clonedDna) {
          await this.saveProfile(profileId, clonedDna);
        }
        if (reason === 'timeout' && !clonedDna) {
          console.warn('[VoiceCloneCalibrator] capture timed out with insufficient audio; returning null.');
        }
        resolve(clonedDna);
      };
      const timer = setTimeout(() => finish('timeout'), budget);
      this._activeCapture = { stop: () => finish('stopped') };

      const pollProgress = () => {
        const recorded = Atomics.load(this.ctrl, 0);
        const level = Atomics.load(this.ctrl, 2) / 10000.0;
        if (onProgress) {
          onProgress({ progress: Math.min(recorded / this.maxSamples, 1.0), inputLevel: level });
        }
        if (Atomics.load(this.ctrl, 1) === 1 && !settled) {
          rafId = requestAnimationFrame(pollProgress);
        }
      };
      rafId = requestAnimationFrame(pollProgress);

      recorderNode.port.onmessage = (e) => {
        if (e.data?.type === 'CAPTURE_COMPLETE') finish('complete');
      };
    });
  }

  /** Ends the active capture early (cloning what was recorded). Safe to
   *  call when no capture is running. */
  stopCapture() {
    if (this._activeCapture) this._activeCapture.stop();
  }

  /**
   * Saves a 12-float Voice DNA array and/or 256-float Kokoro neural style embedding to IndexedDB.
   */
  async saveProfile(profileId, voiceDnaFloat32, neuralStyleFloat32 = null) {
    const db = await this.openVault();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readwrite');
      tx.objectStore(this.storeName).put({
        profileId,
        updatedAt: Date.now(),
        dna: Array.from(voiceDnaFloat32),
        neuralStyle: neuralStyleFloat32 ? Array.from(neuralStyleFloat32) : null
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  /**
   * Restores a saved Voice DNA profile from IndexedDB directly into a speech channel.
   */
  async loadProfileIntoChannel(profileId, targetVoiceId) {
    const db = await this.openVault();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readonly');
      const req = tx.objectStore(this.storeName).get(profileId);
      req.onsuccess = () => {
        const record = req.result;
        if (!record) return resolve(null);
        const dna = new Float32Array(record.dna);
        this.suite.setVoiceDNA(targetVoiceId, dna);
        resolve({
          dna,
          neuralStyle: record.neuralStyle ? new Float32Array(record.neuralStyle) : null
        });
      };
      req.onerror = () => reject(req.error);
    });
  }
}

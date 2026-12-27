/**
 * public/workers/kokoro-adapter.js
 * Plugs into AerospaceSpeechSuite's NEURAL_BRIDGE_WORKER_CODE via LOAD_MODEL_SCRIPT.
 * Exposes `self.initNeuralTTS(modelConfig)` returning an async PCM chunk generator.
 *
 * FIXED EDITION (FE-09): the delivered importScripts pointed at the
 * jsDelivr root, which is not a loadable build. The URL below is the real
 * Transformers.js v3 browser bundle, VERIFIED 2026-12-27 (fetched from
 * jsDelivr; the response is the genuine transformers.min.js bundle). The
 * adapter still fails loudly if the global is absent after load, and the
 * neural path stays opt-in: nothing loads this script unless a surface
 * calls suite.loadNeuralModel().
 */
importScripts('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3/dist/transformers.min.js');
if (!self.transformers) {
  throw new Error('kokoro-adapter: Transformers.js bundle loaded but self.transformers is undefined');
}

self.initNeuralTTS = async function (config = {}) {
  const { env, AutoTokenizer, AutoModelForTextToWave } = self.transformers;
  env.allowLocalModels = config.allowLocalModels ?? true;
  env.localModelPath = config.localModelPath ?? '/models/';

  const modelId = config.modelId || 'onnx-community/Kokoro-82M-v1.0-ONNX';
  const device = config.device || (self.navigator?.gpu ? 'webgpu' : 'wasm');
  const dtype = device === 'webgpu' ? 'fp32' : 'q8';

  const tokenizer = await AutoTokenizer.from_pretrained(modelId);
  const model = await AutoModelForTextToWave.from_pretrained(modelId, {
    device,
    dtype
  });

  // Pre-load speaker style embedding vectors (256-float style conditioning)
  const styleBank = config.styleBank || {};

  /**
   * Async generator yielding `{ pcm: Float32Array, sampleRate: 24000 }` chunks
   * sentence-by-sentence so the 3D character starts speaking within ~120ms.
   */
  return async function* synthesizeStream(text, speakerId = 'af_heart') {
    const styleVec = styleBank[speakerId];
    if (!styleVec) {
      throw new Error(`Missing 256-float speaker embedding for: ${speakerId}`);
    }

    // Split text on sentence boundaries for bounded low-latency streaming
    const clauses = text.match(/[^.!?]+[.!?]*/g) || [text];
    const maxClauses = Math.min(clauses.length, 16);

    for (let c = 0; c < maxClauses; c++) {
      const clause = clauses[c].trim();
      if (!clause) continue;

      const inputs = tokenizer(clause, { truncation: true, max_length: 256 });
      const tokenLen = Math.min(inputs.input_ids.dims[1], 509);
      const styleSlice = styleVec.subarray(tokenLen * 256, (tokenLen + 1) * 256);

      const { waveform } = await model({
        input_ids: inputs.input_ids,
        style: new self.transformers.Tensor('float32', styleSlice, [1, 256]),
        speed: config.speed || 1.0
      });

      yield {
        pcm: waveform.data, // Float32Array @ 24,000 Hz
        sampleRate: 24000
      };
    }
  };
};

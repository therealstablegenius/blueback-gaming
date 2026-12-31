// One compiled AXIOM0 DSP instance per path. The audio thread never touches the DOM.
class BluebackProcessor extends AudioWorkletProcessor {
  constructor({processorOptions: {module, input}}) {
    super();
    const dsp = this.dsp = new WebAssembly.Instance(module, {}).exports;
    dsp._initialize();
    if (!dsp.start(sampleRate)) throw new Error('Unsupported sample rate');
    this.buf = [0, 1].map(i => new Float32Array(dsp.memory.buffer, dsp.channel(i), 512));
    this.input = input;
    this.frames = this.peak = this.repaired = 0;
    this.active = true;
    this.port.onmessage = ({data}) => {
      if (data === 'close' && this.active) {
        this.active = false;
        dsp.stop();
        this.port.close();
      }
    };
  }
  process(inputs, outputs) {
    if (!this.active) return false;
    const audio = inputs[0], out = outputs[0];
    if (!audio.length || !out.length) return true;
    const n = out[0].length, channels = Math.min(out.length, 2);
    for (let from = 0; from < n; from += 512) {
      const frames = Math.min(n - from, 512);
      for (let c = 0; c < channels; c++) {
        const source = audio[c] || audio[0];
        const buffer = this.buf[c];
        for (let i = 0; i < frames; i++) buffer[i] = source[from + i];
      }
      this.repaired += this.dsp.process(frames, channels);
      for (let c = 0; c < channels; c++) {
        const buffer = this.buf[c], dest = out[c];
        for (let i = 0; i < frames; i++) {
          const x = buffer[i];
          const value = Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0;
          this.peak = Math.max(this.peak, Math.abs(value));
          dest[from + i] = value;
        }
      }
    }
    this.frames += n;
    if (this.frames >= sampleRate / 10) {
      if (this.input || this.peak > 0.00001 || this.repaired)
        this.port.postMessage({peak: this.peak, frames: this.frames, repaired: this.repaired});
      this.frames = this.repaired = this.peak = 0;
    }
    return true;
  }
}
registerProcessor('blueback-axiom0', BluebackProcessor);

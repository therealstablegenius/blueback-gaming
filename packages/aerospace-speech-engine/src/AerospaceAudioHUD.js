/**
 * src/AerospaceAudioHUD.js
 * JPL Power-of-Ten Compliant Real-Time Cockpit & CapCom Audio Telemetry HUD
 * - Zero per-frame heap allocations (reads SharedArrayBuffer rings directly via Int32/Float32 views)
 * - Displays 8-channel waveforms, ring buffer occupancy bars, active viseme IDs, and UHF PTT lock
 */

const MAX_VOICES = 8;
const RING_CAPACITY = 32768;
const RING_MASK = RING_CAPACITY - 1;

const CHANNEL_LABELS = [
  'CH0 CAPCOM',
  'CH1 FLIGHT',
  'CH2 CLONE ',
  'CH3 CREW-A',
  'CH4 CROWD1',
  'CH5 CROWD2',
  'CH6 CROWD3',
  'CH7 CROWD4'
];

export class AerospaceAudioHUD {
  constructor(speechSuite, canvasElement) {
    this.suite = speechSuite;
    this.canvas = canvasElement;
    this.ctx2d = canvasElement.getContext('2d');

    // Direct zero-copy views into AerospaceSpeechSuite's SharedArrayBuffer
    this.channelViews = new Array(MAX_VOICES);
    for (let v = 0; v < MAX_VOICES; v++) {
      this.channelViews[v] = {
        ctrl: this.suite.channels[v].ctrl,
        pcmRing: new Float32Array(
          this.suite.sab,
          this.suite.layout.pcmBase + v * RING_CAPACITY * 4,
          RING_CAPACITY
        )
      };
    }
  }

  /**
   * Renders all 8 spatial audio telemetry strips onto the target canvas.
   * Call once per animation frame.
   */
  render() {
    const g = this.ctx2d;
    const w = this.canvas.width;
    const h = this.canvas.height;

    g.fillStyle = '#060b14';
    g.fillRect(0, 0, w, h);

    const rowH = Math.floor(h / MAX_VOICES);
    const waveX = 115;
    const waveW = Math.max(w - 225, 60);
    const barX = waveX + waveW + 10;
    const barW = 90;

    g.font = '11px monospace';
    g.textBaseline = 'middle';

    for (let v = 0; v < MAX_VOICES; v++) {
      const view = this.channelViews[v];
      const writeIdx = Atomics.load(view.ctrl, 0);
      const readIdx = Atomics.load(view.ctrl, 1);
      const viseme = Atomics.load(view.ctrl, 2);
      const rms = Atomics.load(view.ctrl, 3) / 10000.0;
      const radioMode = Atomics.load(view.ctrl, 4) === 1;

      const bufferedSamples = Math.max(0, (writeIdx - readIdx) | 0);
      const fillRatio = Math.min(bufferedSamples / RING_CAPACITY, 1.0);
      const isSpeaking = bufferedSamples > 0 || rms > 0.005;

      const yTop = v * rowH;
      const yMid = yTop + rowH * 0.5;

      // Row divider
      g.strokeStyle = '#13233b';
      g.beginPath();
      g.moveTo(0, yTop + rowH);
      g.lineTo(w, yTop + rowH);
      g.stroke();

      // 1. Channel Callsign & UHF Radio Badge
      g.fillStyle = isSpeaking ? '#58b4ff' : '#4a658a';
      g.fillText(CHANNEL_LABELS[v], 8, yMid - 6);

      g.fillStyle = radioMode ? '#ffb74d' : '#3a5273';
      g.fillText(radioMode ? 'UHF 300-3K' : 'DIRECT PCM', 8, yMid + 7);

      // 2. Oscilloscope Waveform (reads last 256 samples from readIdx)
      g.strokeStyle = isSpeaking ? (radioMode ? '#ffca28' : '#4ade80') : '#1c3152';
      g.lineWidth = 1.25;
      g.beginPath();
      const startSample = (readIdx - 256) | 0;
      for (let px = 0; px < waveW; px += 2) {
        const sampleOffset = ((px / waveW) * 256) | 0;
        const s = isSpeaking ? view.pcmRing[(startSample + sampleOffset) & RING_MASK] : 0.0;
        const py = yMid - Math.max(-1.0, Math.min(1.0, s * 2.2)) * (rowH * 0.42);
        if (px === 0) g.moveTo(waveX + px, py);
        else g.lineTo(waveX + px, py);
      }
      g.stroke();

      // 3. Ring Buffer Occupancy Bar & Active Viseme Readout
      g.fillStyle = '#0e1a2b';
      g.fillRect(barX, yMid - 9, barW, 7);
      g.fillStyle = fillRatio > 0.85 ? '#ff4d6d' : '#38bdf8';
      g.fillRect(barX, yMid - 9, barW * fillRatio, 7);

      g.fillStyle = isSpeaking ? '#e2e8f0' : '#475569';
      g.fillText(`VIS:${viseme < 10 ? '0' + viseme : viseme} ${(rms * 100).toFixed(0)}%`, barX, yMid + 7);
    }
  }
}

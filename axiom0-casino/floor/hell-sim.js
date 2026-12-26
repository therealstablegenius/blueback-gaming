/**
 * Howard's merged hell engine (hell-sim.js, 2026-12-24): the grid that sags, ARC_LOCK, two oscillators beating against each other when it
 * sags far enough, and a Sovereign who remembers twelve things and holds your contradictions against you. Runs on his pack.
 * Changed from what he sent: it can be saved and put back, keeps no clock times, SatanLedger and computeBrownoutProfile live in
 * satan-ledger.js, and the ARC_LOCK line is in the pack and the defiance count is shown, because every spoken line is a recording.
 */
import { SatanLedger, computeBrownoutProfile } from './satan-ledger.js';
export { SatanLedger, computeBrownoutProfile };
export class HellDCSimulation {
  constructor(pack, { canvas, audioCtx, onTelemetry, ledger, saved } = {}) {
    this.pack = pack;
    this.canvas = canvas || null;
    this.ctx = this.canvas?.getContext ? this.canvas.getContext("2d") : null;
    this.audioCtx = audioCtx || null;
    this.onTelemetry = onTelemetry || (() => {});
    this.ledger = ledger || new SatanLedger();

    const metrics = pack.simulation.worldMetrics;
    this.world = {
      abyssalDepth: metrics.abyssalDepth.initial,
      gridVoltageSag: metrics.gridVoltageSag.initial,
      desecrationIndex: metrics.desecrationIndex.initial,
      sanctuaryIntegrity: metrics.sanctuaryIntegrity.initial
    };

    const satanCfg = pack.entities.satan_sovereign;
    this.satan = {
      state: satanCfg.initialState,
      rage: 0.25,
      memory: [],
      memoryCap: satanCfg.memoryCapacity,
      lastLine: satanCfg.states[satanCfg.initialState].lines[0]
    };

    this.embers = this.ctx ? Array.from({ length: 140 }, () => this._spawnEmber()) : [];
    this.pointer = { x: 0.5, y: 0.5, active: false };
    this.audioNodes = null;
    this._raf = null;
    this._lastTs = 0;
    if (saved) this.restore(saved);
  }

  /** What a save keeps, and putting it back. Twelve memories at most. */
  pack4save() {
    const { state, rage, memory } = this.satan;
    return { world: { ...this.world }, satan: { state, rage, memory: memory.slice(-this.satan.memoryCap) } };
  }

  restore(saved) {
    const cfg = this.pack.entities.satan_sovereign, num = (v, d) => (Number.isFinite(v) ? v : d);
    for (const k of Object.keys(this.world)) { const m = this.pack.simulation.worldMetrics[k]; this.world[k] = Math.max(m.min, Math.min(m.max, num(saved.world?.[k], m.initial))); }
    if (cfg.states[saved.satan?.state]) this.satan.state = saved.satan.state;
    this.satan.rage = Math.max(0, Math.min(1, num(saved.satan?.rage, 0.25)));
    this.satan.memory = (Array.isArray(saved.satan?.memory) ? saved.satan.memory : []).slice(-this.satan.memoryCap);
  }

  /** The way down is open: the grid is failing, or he has bargained his way to the bottom. */
  get descent() { return this.world.gridVoltageSag >= 85 || this.world.abyssalDepth === 9; }
  get defiances() { return this.satan.memory.filter((m) => m.actionType === "defy").length; }
  get arcLocked() { return !this.getBrownout().purgeAvailable; }

  _spawnEmber() {
    return {
      x: Math.random(),
      y: Math.random(),
      vy: 0.04 + Math.random() * 0.14,
      vx: (Math.random() - 0.5) * 0.04,
      size: 1 + Math.random() * 2.5,
      alpha: 0.2 + Math.random() * 0.8
    };
  }

  getBrownout() {
    return computeBrownoutProfile(this.world.gridVoltageSag);
  }

  initAudio() {
    if (!this.audioCtx || this.audioNodes) return;
    const ctx = this.audioCtx;
    const master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);

    const hum = ctx.createOscillator();
    hum.type = "sawtooth";
    hum.frequency.value = 60;

    const beatOsc = ctx.createOscillator();
    beatOsc.type = "sine";
    beatOsc.frequency.value = 60.35;

    const humFilter = ctx.createBiquadFilter();
    humFilter.type = "lowpass";
    humFilter.frequency.value = 180;

    const humGain = ctx.createGain();
    humGain.gain.value = 0.22;

    const beatGain = ctx.createGain();
    beatGain.gain.value = 0.0;

    hum.connect(humFilter).connect(humGain).connect(master);
    beatOsc.connect(humFilter);
    beatOsc.connect(beatGain).connect(master);

    hum.start();
    beatOsc.start();

    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const furnaceFilter = ctx.createBiquadFilter();
    furnaceFilter.type = "bandpass";
    furnaceFilter.frequency.value = 145;
    furnaceFilter.Q.value = 3.2;
    const furnaceGain = ctx.createGain();
    furnaceGain.gain.value = 0.12;
    noise.connect(furnaceFilter).connect(furnaceGain).connect(master);
    noise.start();

    this.audioNodes = {
      master,
      hum,
      beatOsc,
      beatGain,
      humFilter,
      humGain,
      furnaceFilter,
      furnaceGain
    };
  }

  triggerRiftToll() {
    if (!this.audioCtx) return;
    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 2.1);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.25);
  }

  recordPlayerAction(actionType, { episodeId = "HELL", weight = 0.15 } = {}) {
    const brownout = this.getBrownout();
    if (actionType === "purge" && !brownout.purgeAvailable) {
      this.satan.lastLine = this.pack.entities.satan_sovereign.arcLockLine;
      this.onTelemetry(this.getSnapshot());
      return { blocked: true, reason: "ARC_LOCK", isContradiction: false };
    }

    const ledgerRes = this.ledger.record({
      episodeId,
      action: actionType,
      sag: this.world.gridVoltageSag
    });

    this.satan.memory.push({ actionType, weight });
    if (this.satan.memory.length > this.satan.memoryCap) {
      this.satan.memory.shift();
    }

    if (actionType === "defy") {
      this.world.gridVoltageSag = Math.min(100, this.world.gridVoltageSag + 18);
      this.world.sanctuaryIntegrity = Math.max(0, this.world.sanctuaryIntegrity - 14);
      this.satan.rage = Math.min(1, this.satan.rage + 0.22);
    } else if (actionType === "bargain") {
      this.world.desecrationIndex = Math.min(100, this.world.desecrationIndex + 20);
      this.world.abyssalDepth = Math.min(9, this.world.abyssalDepth + 1);
      this.satan.rage = Math.min(1, this.satan.rage + 0.12);
    } else if (actionType === "purge") {
      this.world.gridVoltageSag = Math.max(0, this.world.gridVoltageSag - 12);
      this.world.sanctuaryIntegrity = Math.min(100, this.world.sanctuaryIntegrity + 6);
      this.satan.rage = Math.max(0, this.satan.rage - 0.14);
    }

    this._evaluateSatanState(ledgerRes.isContradiction);
    this.triggerRiftToll();
    const snap = this.getSnapshot();
    this.onTelemetry(snap);
    return { blocked: false, isContradiction: ledgerRes.isContradiction, snapshot: snap };
  }

  shatterRift() {
    this.world.gridVoltageSag = Math.max(0, this.world.gridVoltageSag - 22);
    this.satan.rage = Math.min(1, this.satan.rage + 0.08);
    this.triggerRiftToll();
    const snap = this.getSnapshot();
    this.onTelemetry(snap);
    return snap;
  }

  sealCircleVerdict(circleIndex, verdict) {
    this.ledger.sealScar(circleIndex, verdict);
    const snap = this.getSnapshot();
    this.onTelemetry(snap);
    return snap;
  }

  _evaluateSatanState(isContradiction = false) {
    const cfg = this.pack.entities.satan_sovereign;
    const allowed = cfg.states[this.satan.state]?.next || ["OBSERVING"];
    let nextState = this.satan.state;

    const effectiveRage = Math.min(1, this.satan.rage + this.ledger.state.contradictions * 0.05);

    if (this.world.sanctuaryIntegrity <= 15 && allowed.includes("DORMANT_ECHO")) {
      nextState = "DORMANT_ECHO";
    } else if (effectiveRage >= 0.78 && allowed.includes("SUNDERING")) {
      nextState = "SUNDERING";
    } else if (this.world.desecrationIndex >= 60 && allowed.includes("JUDGING")) {
      nextState = "JUDGING";
    } else if (allowed.includes("BARGAINING")) {
      nextState = "BARGAINING";
    } else {
      nextState = allowed[0];
    }

    this.satan.state = nextState;

    if (isContradiction && cfg.contradictionLines?.length) {
      const idx = (this.ledger.state.contradictions - 1) % cfg.contradictionLines.length;
      this.satan.lastLine = cfg.contradictionLines[idx];
      return;
    }

    const pool = cfg.states[nextState].lines;
    const recentDefies = this.satan.memory.filter((m) => m.actionType === "defy").length;
    const pick = pool[(recentDefies + this.satan.memory.length) % pool.length];
    this.satan.lastLine = pick; // the count of defiances is shown beside it, not read out
  }

  step(dt) {
    this.world.gridVoltageSag = Math.min(
      100,
      Math.max(0, this.world.gridVoltageSag + (this.satan.rage - 0.4) * dt * 2.5)
    );

    for (const e of this.embers) {
      e.y -= e.vy * dt * (0.6 + this.world.gridVoltageSag / 60);
      e.x += (e.vx + (this.pointer.x - 0.5) * 0.08) * dt;
      if (e.y < -0.05) Object.assign(e, this._spawnEmber(), { y: 1.05 });
      if (e.x < 0) e.x += 1;
      if (e.x > 1) e.x -= 1;
    }

    const brownout = this.getBrownout();
    const threshold = this.pack.audioAssets?.beatLock?.thresholdSag ?? 40;

    if (this.audioNodes && this.audioCtx) {
      const t = this.audioCtx.currentTime;
      this.audioNodes.hum.frequency.setTargetAtTime(brownout.carrierHz, t, 0.15);
      this.audioNodes.beatOsc.frequency.setTargetAtTime(
        brownout.carrierHz + brownout.beatOffsetHz,
        t,
        0.15
      );
      this.audioNodes.beatGain.gain.setTargetAtTime(
        this.world.gridVoltageSag >= threshold ? 0.18 : 0.0,
        t,
        0.2
      );
      this.audioNodes.furnaceFilter.frequency.setTargetAtTime(
        145 + brownout.sag * 520,
        t,
        0.15
      );
    }
  }

  render() {
    if (!this.ctx || !this.canvas) return;
    const { width: w, height: h } = this.canvas;
    const ctx = this.ctx;
    const brownout = this.getBrownout();

    ctx.fillStyle = "#040203";
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5 + (this.pointer.x - 0.5) * 24;
    const cy = h * 0.46 + (this.pointer.y - 0.5) * 16;
    const radius = Math.min(w, h) * (0.14 + this.satan.rage * 0.05);

    const grad = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 2.4);
    grad.addColorStop(0, `rgba(168, 13, 30, ${0.35 + brownout.sag * 0.4})`);
    grad.addColorStop(0.5, `rgba(255, 90, 31, ${0.12 + this.satan.rage * 0.18})`);
    grad.addColorStop(1, "rgba(4, 2, 3, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#080305";
    ctx.fill();
    ctx.lineWidth = 2 + brownout.sag * 3;
    ctx.strokeStyle = brownout.purgeAvailable ? "#a80d1e" : "#ff5a1f";
    ctx.stroke();

    for (const e of this.embers) {
      ctx.fillStyle = `rgba(255, 90, 31, ${e.alpha})`;
      ctx.fillRect(e.x * w, e.y * h, e.size, e.size);
    }
  }

  start() {
    if (this._raf || typeof requestAnimationFrame !== "function") return;
    const loop = (ts) => {
      const dt = Math.min(0.05, (ts - (this._lastTs || ts)) / 1000);
      this._lastTs = ts;
      this.step(dt);
      this.render();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() {
    if (this._raf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(this._raf);
    }
    this._raf = null;
  }

  getSnapshot() {
    return {
      state: this.satan.state,
      rage: Number(this.satan.rage.toFixed(2)),
      lastLine: this.satan.lastLine,
      world: { ...this.world },
      brownout: this.getBrownout(),
      ledger: structuredClone(this.ledger.state),
      memoryCount: this.satan.memory.length
    };
  }
}

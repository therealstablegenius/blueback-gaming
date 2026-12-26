/**
 * Howard's capstone (2026-12-24): one way in to the pack, the engine, the ledger and the sigils, and a verdict you can carry out.
 * Changed from what he sent: the pack can be handed in (the page already holds it), a save goes in and comes out, the sound uses the
 * page's own audio when there is one, it can be put to sleep, and the verdict can be drawn as a picture.
 */
import { validateHellPack } from './validate-hell-pack.js';
import { HellDCSimulation, SatanLedger } from './hell-sim.js';
import { SERIES_SIGILS, CIRCLE_SIGILS } from './blueback-sigils.js';
export class BluebackCapstoneEngine {
  constructor({ pack = null, packUrl = './assets/packs/blueback_hell_dc_pack.json', canvas = null, onHudUpdate, ledger, saved, audioCtx = null } = {}) { this.pack = pack; this.packUrl = packUrl; this.canvas = canvas; this.onHudUpdate = onHudUpdate || (() => {}); this.audioCtx = audioCtx; this.ledger = ledger || new SatanLedger('blueback_wc_satan_ledger_v1'); this.saved = saved; this.sim = null; this.activeSeries = 'S1'; this.activeCircle = 1; }
  async boot() {
    if (!this.pack) { const res = await fetch(this.packUrl); if (!res.ok) throw new Error(`Failed to load Hell DC pack (${res.status})`); this.pack = await res.json(); }
    const check = validateHellPack(this.pack); if (!check.valid) throw new Error(`Hell DC Pack validation failed:\n- ${check.errors.join('\n- ')}`);
    this.sim = new HellDCSimulation(this.pack, { canvas: this.canvas, ledger: this.ledger, saved: this.saved, onTelemetry: (snap) => this._emitHud(snap) }); this._move = (e) => { this.sim.pointer.x = e.clientX / Math.max(1, innerWidth); this.sim.pointer.y = e.clientY / Math.max(1, innerHeight); }; this._emitHud(this.sim.getSnapshot()); return this;
  }
  /** Only after somebody has pressed something: browsers insist, and so do we. */
  async unlockAudio() { if (!this.audioCtx) { const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return; this.audioCtx = new AC(); } this.sim.audioCtx = this.audioCtx; if (this.audioCtx.state === 'suspended') await this.audioCtx.resume(); this.sim.initAudio(); this.level(0.16); }
  level(v) { const n = this.sim?.audioNodes; if (n) n.master.gain.setTargetAtTime(v, this.audioCtx.currentTime, 0.3); }
  wake(still = false) { if (still) { this.sim.step(0); this.sim.render(); return; } this.sim._lastTs = 0; this.sim.start(); addEventListener('pointermove', this._move); }
  sleep() { this.sim?.stop(); this.level(0); if (this._move) globalThis.removeEventListener?.('pointermove', this._move); }
  /** A sermon's answer, carried down to the grid. */
  async commitEpisodeAction({ seriesId = 'S1', episodeId = 'S01E01', action = 'defy', sound = true } = {}) { if (sound) await this.unlockAudio(); this.activeSeries = seriesId; return this.sim.recordPlayerAction(action, { episodeId }); }
  /** Clears ARC_LOCK when the sag is 75 or worse. */
  async shatterRift({ sound = true } = {}) { if (sound) await this.unlockAudio(); return this.sim.shatterRift(); }
  enterCircle(n) { const i = Math.max(1, Math.min(9, n)); this.activeCircle = i; return { ...(this.pack?.simulation?.circles?.[i - 1] || { id: `C${i}`, rule: 'default' }), sigilSvg: CIRCLE_SIGILS[`C${i}`], seriesSigilSvg: SERIES_SIGILS[this.activeSeries] }; }
  finalizeRun(verdict = 'TWISTED_SOVEREIGN') { return verdictOf(this.sim.sealCircleVerdict(this.activeCircle, verdict), { verdict, circle: this.activeCircle }); }
  _emitHud(snap) { this.onHudUpdate({ ...snap, activeSeries: this.activeSeries, activeCircle: this.activeCircle, activeSeriesSigil: SERIES_SIGILS[this.activeSeries], activeCircleSigil: CIRCLE_SIGILS[`C${this.activeCircle}`], arcLocked: !snap.brownout.purgeAvailable }); }
}
/** The verdict, as plain facts. */
export const verdictOf = (snap, { verdict, circle, line = '' }) => ({ title: 'WICKED CRICKET: THE TWISTED ONE', network: 'Blueback Media // Blueback Gaming', verdict, line, circle: circle ? `C${circle}` : null, ngPlusDepth: snap.ledger.ngPlusDepth, contradictions: snap.ledger.contradictions, debtBalance: snap.ledger.debtBalance, finalState: snap.state, rage: snap.rage, sagPercent: Math.round(snap.world.gridVoltageSag), desecrationIndex: snap.world.desecrationIndex, sanctuaryIntegrity: snap.world.sanctuaryIntegrity, scars: [...snap.ledger.scars], timestamp: new Date().toISOString() });
/** And as a picture to keep or send, 1080 by 1350. */
export async function verdictCard(v, svg) {
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d'), serif = 'Georgia, "Times New Roman", serif', wrap = (t, y, size, max, font, color, gap = 1.22) => { x.font = font(size); x.fillStyle = color; let row = ''; for (const w of t.split(' ')) { if (x.measureText(row + w).width > max && row) { x.fillText(row.trim(), 84, y); y += size * gap; row = ''; } row += w + ' '; } x.fillText(row.trim(), 84, y); return y + size * gap; };
  x.fillStyle = '#040203'; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W * 0.72, 360, 40, W * 0.72, 360, 760); g.addColorStop(0, 'rgba(168,13,30,.62)'); g.addColorStop(0.5, 'rgba(90,12,18,.3)'); g.addColorStop(1, 'rgba(4,2,3,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (svg) { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" ').replaceAll('currentColor', '#ff5a1f')); try { await i.decode(); x.globalAlpha = 0.75; x.drawImage(i, 470, 90, 560, 560); x.globalAlpha = 1; } catch { /* the card stands without it */ } }
  let y = wrap('Wicked Cricket', 640, 124, 940, (s) => `700 ${s}px ${serif}`, '#f4ebe0', 1); y = wrap('The Twisted One', y - 36, 46, 940, (s) => `italic ${s}px ${serif}`, '#ff7a5c'); y = wrap(v.verdict, y + 40, 60, 920, (s) => `700 ${s}px ${serif}`, '#f4ebe0', 1.12); if (v.line) y = wrap(v.line, y + 2, 34, 900, (s) => `${s}px ${serif}`, '#d8cfc6', 1.35);
  const facts = [['Sovereign', v.finalState.toLowerCase().replace('_', ' ')], ['Grid sag', v.sagPercent + '%'], ['Contradictions', v.contradictions], ['Debt', v.debtBalance]]; x.fillStyle = '#a80d1e'; x.fillRect(84, 1130, 912, 3); facts.forEach(([k, n], i) => { const X = 84 + i * 234; x.font = `700 38px ${serif}`; x.fillStyle = '#f4ebe0'; x.fillText(String(n), X, 1196, 222); x.font = `26px ${serif}`; x.fillStyle = '#c9b4a8'; x.fillText(k, X, 1236); }); x.font = `26px ${serif}`; x.fillStyle = '#c9b4a8'; x.fillText('Adults only. bluebackgaming.com/wicked-cricket', 84, 1300); return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

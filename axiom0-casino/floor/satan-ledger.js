/**
 * Howard's contradiction ledger and grid brownouts (2026-12-24). It remembers what you said next to what you did, across runs, and
 * scars stay through New Game Plus. Changed from what he sent: no clock times are kept, and a damaged save starts clean.
 */
const blank = () => ({ ngPlusDepth: 0, scars: [], stanceHistory: [], contradictions: 0, debtBalance: 0 });
export class SatanLedger {
  constructor(storageKey = "blueback_wc_satan_ledger_v1", memoryFallback = null) {
    this.storageKey = storageKey;
    this._mem = memoryFallback;
    this.state = this._load();
  }

  _load() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.storageKey) || "null");
      if (raw && Array.isArray(raw.scars) && Array.isArray(raw.stanceHistory)) return { ...blank(), ...raw };
    } catch { /* private window, or not ours */ }
    return this._mem ? { ...blank(), ...structuredClone(this._mem) } : blank();
  }

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.state)); } catch { if (this._mem) Object.assign(this._mem, structuredClone(this.state)); }
  }

  record({ episodeId = "HELL", action, sag = 0 }) {
    const prev = this.state.stanceHistory.at(-1);
    const isContradiction = !!prev && ((prev.action === "bargain" && action === "purge") || (prev.action === "defy" && action === "bargain"));

    if (isContradiction) {
      this.state.contradictions += 1;
      this.state.debtBalance += 15;
    } else if (action === "bargain") {
      this.state.debtBalance += 10;
    } else if (action === "purge") {
      this.state.debtBalance = Math.max(0, this.state.debtBalance - 5);
    }

    this.state.stanceHistory.push({ episodeId, action, sag: Math.round(sag) });
    if (this.state.stanceHistory.length > 24) this.state.stanceHistory.shift();
    this.save();
    return { isContradiction, contradictions: this.state.contradictions };
  }

  /** Finish a whole series up here, and you go down owing less. Once for each. */
  bridge(series) { const token = `S${series}:THORN`; if (this.state.scars.includes(token)) return false; this.state.scars.push(token); this.state.debtBalance = Math.max(0, this.state.debtBalance - 20); this.save(); return true; }

  sealScar(circleIndex, verdict) {
    const token = `C${circleIndex}:${verdict}`;
    if (!this.state.scars.includes(token)) {
      this.state.scars.push(token);
      this.state.ngPlusDepth += circleIndex === 9 ? 1 : 0;
      this.save();
    }
  }
}
export function computeBrownoutProfile(sagPercent) {
  const sag = Math.max(0, Math.min(100, sagPercent)) / 100;
  return {
    sag,
    carrierHz: 60 - sag * 14,
    beatOffsetHz: 0.35 + sag * 4.6,
    inputWindowMs: Math.round(260 - sag * 110),
    purgeAvailable: sag < 0.75,
    chromaticJitterPx: Number((1 + sag * 6.5).toFixed(2)),
    telemetryDropoutRate: Number((sag * 0.28).toFixed(2))
  };
}

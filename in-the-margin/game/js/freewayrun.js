// ============================================================================
// IN THE MARGIN — the FREEWAY RUN (game code, mission layer).
// Howard's directive (2026-12-23): the Mandingo Freeway drive "is definitely
// going to be a mission." The mission: drive the full 500-mile figure-8.
// Checkpoint splits at every village interchange, in loop order; the run
// starts and finishes at Exit 1 (Bassa Foothold). Total time + splits persist
// as top-5 personal records under their own labeled localStorage key —
// the same store pattern as the 3-Peak Traverse (js/timetrial.js), whose
// formatTime this module reuses. A run only counts while driving the loop:
// leaving the Freeway for a ramp or spur pauses nothing — the clock is the
// mission — but checkpoints only register at the interchanges themselves.
// ============================================================================
import { formatTime } from "./timetrial.js";

export const FREEWAY_RUN_KEY = "inTheMargin.freewayrun.v1";
export { formatTime };

export function loadFreewayRecords(storage) {
  try {
    const raw = (storage || localStorage).getItem(FREEWAY_RUN_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter(r => r && Number.isFinite(r.total)) : [];
  } catch { return []; }
}

export function saveFreewayRecord(record, storage) {
  const records = loadFreewayRecords(storage);
  records.push(record);
  records.sort((a, b) => a.total - b.total);
  const top = records.slice(0, 5);
  try { (storage || localStorage).setItem(FREEWAY_RUN_KEY, JSON.stringify(top)); } catch {}
  return top;
}

// checkpoints: [{nodeId, name}] in loop order; checkpoints[0] is start/finish.
export class FreewayRun {
  constructor(checkpoints, nowFn) {
    this.checkpoints = checkpoints;
    this._now = nowFn || (() => performance.now() / 1000);
    this.active = false;
    this.finished = false;
    this.startedAt = null;
    this.splits = {}; // nodeId -> seconds from start
    this.nextIdx = 0; // index into checkpoints of the next expected split
  }

  elapsed() { return this.startedAt === null ? 0 : this._now() - this.startedAt; }
  elapsedString() { return formatTime(this.elapsed()); }
  nextCheckpoint() { return this.active && !this.finished ? this.checkpoints[this.nextIdx] : null; }

  // Called with the id of the interchange the driver is currently at
  // (or null). Returns an event object when something happens:
  // {type:'start'|'split'|'finish', ...} — otherwise null.
  visit(nodeId, storage) {
    if (!nodeId || this.finished) return null;
    const start = this.checkpoints[0];
    if (!this.active) {
      if (nodeId === start.nodeId) {
        this.active = true;
        this.startedAt = this._now();
        this.splits = { [start.nodeId]: 0 };
        this.nextIdx = 1 % this.checkpoints.length;
        return { type: "start", name: start.name };
      }
      return null;
    }
    const expected = this.checkpoints[this.nextIdx];
    if (!expected || nodeId !== expected.nodeId) return null;
    const t = this.elapsed();
    if (this.nextIdx === 0) {
      // back at start with every other checkpoint split: finished
      this.finished = true;
      this.active = false;
      const record = { total: t, splits: { ...this.splits }, date: new Date().toISOString() };
      const records = saveFreewayRecord(record, storage);
      return { type: "finish", total: t, record, records };
    }
    this.splits[nodeId] = t;
    const done = { type: "split", name: expected.name, split: t, index: this.nextIdx, of: this.checkpoints.length - 1 };
    this.nextIdx = (this.nextIdx + 1) % this.checkpoints.length;
    return done;
  }

  reset() {
    this.active = false; this.finished = false;
    this.startedAt = null; this.splits = {}; this.nextIdx = 0;
  }
}

// IN THE MARGIN — 3-Peak Traverse Time-Trial & Leaderboard.
// IMPLEMENTED FROM HOWARD'S WRITTEN SPEC (the unified build's HUD scaffolding
// specified #ui-timer, #ui-records and a leaderboard box; the unified file
// itself had not arrived in the workspace when this was built — see
// BUILD-REPORT.md). Game code, written for this project.
// Rules: the expedition timer starts on launch; each beacon capture records a
// split; capturing all three peaks finishes the run; top-5 personal records
// persist in localStorage under their own labeled key.
export const TRIAL_KEY = "inTheMargin.timetrial.v1";

export function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${String(m).padStart(2, "0")}:${s.toFixed(1).padStart(4, "0")}`;
}

export function loadRecords(storage) {
  try {
    const raw = (storage || localStorage).getItem(TRIAL_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter(r => r && Number.isFinite(r.total)) : [];
  } catch { return []; }
}

export function saveRecord(record, storage) {
  const records = loadRecords(storage);
  records.push(record);
  records.sort((a, b) => a.total - b.total);
  const top = records.slice(0, 5);
  try { (storage || localStorage).setItem(TRIAL_KEY, JSON.stringify(top)); } catch {}
  return top;
}

export class TimeTrial {
  constructor(nowFn) {
    this._now = nowFn || (() => performance.now() / 1000);
    this.startedAt = null;
    this.splits = {}; // peakId -> seconds from start
    this.finished = false;
  }
  start() { this.startedAt = this._now(); this.splits = {}; this.finished = false; }
  elapsed() { return this.startedAt === null ? 0 : this._now() - this.startedAt; }
  elapsedString() { return formatTime(this.elapsed()); }
  // Records a split for a peak. Returns {split, finished, total} — finished
  // when all three peaks (FOUTA, NIMBA, LOMA) have splits.
  split(peakId, storage) {
    if (this.startedAt === null || this.finished) return null;
    if (this.splits[peakId] !== undefined) return null;
    const t = this.elapsed();
    this.splits[peakId] = t;
    const done = ["FOUTA", "NIMBA", "LOMA"].every(id => this.splits[id] !== undefined);
    if (done) {
      this.finished = true;
      const record = { total: t, splits: { ...this.splits }, date: new Date().toISOString() };
      const records = saveRecord(record, storage);
      return { split: t, finished: true, total: t, record, records };
    }
    return { split: t, finished: false, total: null };
  }
}

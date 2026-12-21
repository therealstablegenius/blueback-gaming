/**
 * BLUEBACK ESTATES · FARM LIFE — the animals need you twice a day, and the field needs a tractor.
 *
 *  CHECKS  Every estate's animals get a MORNING check (before noon, Missouri time) and an EVENING check
 *          (noon on). A check is three stops: feed & water the horses at the trough, feed the chickens and
 *          collect the eggs, look over the flock. Do all three and the animals are content (+15 AFK, play credits).
 *          Miss checks and they get hungry and grumpy — fewer eggs, a sad flock. Nothing ever dies, nothing is
 *          taken from you, and one good check brings them right back.
 *  FIELD   West of the house: plow it, plant it, wait (crops grow for six real hours), harvest it. Drive the
 *          tractor over the rows; each pass works the strip under the implement. Harvest sells at the co-op.
 *
 * Pure logic (testable) plus the tractor and field meshes. State lives in the Truth Ave save (save.farm).
 */

export const TZ = 'America/Chicago';
export const CHECKS = Object.freeze(['horses', 'chickens', 'sheep']);
export const CHECK_LABEL = Object.freeze({ horses: 'Feed & water the horses', chickens: 'Feed the chickens, collect eggs', sheep: 'Look over the flock' });
export const CHECK_ICON = Object.freeze({ horses: '🐴', chickens: '🐔', sheep: '🐑' });
export const CHECK_REWARD = 15;
export const GROW_MS = 6 * 3600 * 1000;
export const CELL_PAY = 3; // AFK per harvested cell
/** The field, in estate-local metres (west of the lawn, on the level pad). */
export const FIELD = Object.freeze({ x0: -420, x1: -280, z0: -60, z1: 160, cols: 7, rows: 11 });
export const STAGES = Object.freeze(['fallow', 'plowed', 'planted', 'ready']);
const NEXT_WORK = { fallow: 'plow', plowed: 'plant', planted: null, ready: 'harvest' };

/** Which half-day it is in Missouri: { day: 'YYYY-MM-DD', half: 'am'|'pm', key } */
export function farmHalf(now = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`, half = Number(p.hour) < 12 ? 'am' : 'pm';
  return { day, half, key: `${day}-${half}`, label: half === 'am' ? 'MORNING CHECK' : 'EVENING CHECK' };
}
/** Half-days between two keys ('2026-12-20-am' → '2026-12-21-pm' = 3). */
export function halvesBetween(a, b) {
  const n = (k) => { const [y, m, d, h] = k.split('-'); return Math.round(Date.UTC(+y, +m - 1, +d) / 864e5) * 2 + (h === 'pm' ? 1 : 0); };
  return n(b) - n(a);
}

/** The farm record for one estate (created on first use). */
export function farmOf(save, id, now = Date.now()) {
  save.farm = save.farm || {};
  const k = farmHalf(now).key;
  const f = save.farm[id] = Object.assign({ content: 80, done: {}, last: k, checks: 0, field: { stage: 'fallow', cells: [], plantedAt: 0 } }, save.farm[id] || {});
  // halves that passed without a full check make the animals hungry (never below 20)
  const missed = Math.max(0, halvesBetween(f.last, k) - 1);
  if (f.last !== k) { f.content = Math.max(20, f.content - 12 * missed - (f.done.key === f.last && CHECKS.every((c) => f.done[c]) ? 0 : 12)); f.last = k; f.done = { key: k }; }
  if (f.done.key !== k) f.done = { key: k };
  if (f.field.stage === 'planted' && now - f.field.plantedAt >= GROW_MS) { f.field.stage = 'ready'; f.field.cells = []; }
  return f;
}

/** Do one stop of the check. Returns { already, complete, reward, missing } */
export function doCheck(save, id, what, now = Date.now()) {
  const f = farmOf(save, id, now);
  if (!CHECKS.includes(what)) return { already: false, complete: false, reward: 0, missing: CHECKS.filter((c) => !f.done[c]) };
  if (f.done[what]) return { already: true, complete: CHECKS.every((c) => f.done[c]), reward: 0, missing: CHECKS.filter((c) => !f.done[c]) };
  f.done[what] = true;
  const missing = CHECKS.filter((c) => !f.done[c]), complete = !missing.length;
  let reward = 0;
  if (complete) { f.content = Math.min(100, f.content + 25); f.checks += 1; reward = CHECK_REWARD; save.afk = (save.afk ?? 250) + reward; }
  else f.content = Math.min(100, f.content + 5);
  return { already: false, complete, reward, missing };
}

/** Eggs from the coop depend on how the hens have been kept. */
export function eggsFor(content, r = Math.random()) { return Math.max(1, Math.round((1 + content / 100 * 7) * (0.7 + r * 0.5))); }
export function mood(content) { return content >= 80 ? 'content' : content >= 55 ? 'fine' : content >= 35 ? 'hungry' : 'grumpy'; }

/**
 * What a member should hear about when they log in: animals due this half-day on every owned estate,
 * crops ready to harvest. [{ estate, kind: 'check'|'crop', text }]
 */
export function farmAlerts(save, owned, names = {}, now = Date.now()) {
  const h = farmHalf(now), out = [];
  for (const id of owned || []) {
    const copy = JSON.parse(JSON.stringify(save)), f = farmOf(copy, id, now), nm = names[id] || id;
    const missing = CHECKS.filter((c) => !f.done[c]);
    if (missing.length) out.push({ estate: id, kind: 'check', text: `${h.label[0]}${h.label.slice(1).toLowerCase()} at ${nm}: ${missing.map((c) => CHECK_ICON[c]).join(' ')} ${f.content < 55 ? 'the animals are hungry' : 'the animals are waiting on you'}.` });
    if (f.field.stage === 'ready') out.push({ estate: id, kind: 'crop', text: `The corn at ${nm} is ready to harvest. Take the tractor out.` });
  }
  return out;
}

/* ---------------- the field ---------------- */
export function cellAt(lx, lz) {
  if (lx < FIELD.x0 || lx > FIELD.x1 || lz < FIELD.z0 || lz > FIELD.z1) return -1;
  const c = Math.min(FIELD.cols - 1, Math.floor((lx - FIELD.x0) / ((FIELD.x1 - FIELD.x0) / FIELD.cols)));
  const r = Math.min(FIELD.rows - 1, Math.floor((lz - FIELD.z0) / ((FIELD.z1 - FIELD.z0) / FIELD.rows)));
  return r * FIELD.cols + c;
}
export function nextWork(field) { return NEXT_WORK[field.stage]; }
/** Work one cell with the implement for this stage. Returns { worked, finished, stage, pay } */
export function workCell(save, id, cell, now = Date.now()) {
  const f = farmOf(save, id, now), fd = f.field, job = NEXT_WORK[fd.stage];
  if (cell < 0 || !job || fd.cells.includes(cell)) return { worked: false, finished: false, stage: fd.stage, pay: 0 };
  fd.cells.push(cell);
  if (fd.cells.length < FIELD.cols * FIELD.rows) return { worked: true, finished: false, stage: fd.stage, pay: 0 };
  let pay = 0;
  if (fd.stage === 'fallow') fd.stage = 'plowed';
  else if (fd.stage === 'plowed') { fd.stage = 'planted'; fd.plantedAt = now; }
  else if (fd.stage === 'ready') { fd.stage = 'fallow'; pay = FIELD.cols * FIELD.rows * CELL_PAY; save.afk = (save.afk ?? 250) + pay; save.harvests = (save.harvests || 0) + 1; }
  fd.cells = [];
  return { worked: true, finished: true, stage: fd.stage, pay };
}

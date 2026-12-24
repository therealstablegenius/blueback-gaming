/**
 * PROSPECT — Kansas City, MO. The rules, the garage, the jobs, the ranks (no drawing; testable in Node).
 *  You live alone in a warehouse on Prospect Avenue, decked out: the garage with your cars and the crew vans, the
 *  studio, the TV lounge, the mission board, the armory locker, the loft. You take a car out on jobs around KCMO
 *  (played in the Truth Ave streets with your own ride, KCPD and all) and the jobs that run through every other
 *  Blueback game: the Heist, I-70, Estates, River Run, the Show-Me Bullet, Ozark Deep. Rep moves you up from
 *  PROSPECT to BOSS and opens bigger jobs. Crews of up to five share the warehouse under a code.
 *  AFK are Blueback test tokens: no real money.
 */
import { AERO } from './aero-models.js';
import { EPISODE_JOB as episode1 } from '../../truth-ave-episodes/episode-001-the-last-intake.js';
import { EPISODE_JOB as episode2 } from '../../truth-ave-episodes/episode-002-the-closed-loop.js';
import { EPISODE_JOB as episode3 } from '../../truth-ave-episodes/episode-003-the-dead-wire.js';
import { EPISODE_JOB as episode4 } from '../../truth-ave-episodes/episode-004-the-unlit-mile.js';
import { EPISODE_JOB as episode5 } from '../../truth-ave-episodes/episode-005-the-uncollected.js';
import { EPISODE_JOB as episode6 } from '../../truth-ave-episodes/episode-006-the-uncovered.js';
import { EPISODE_JOB as episode7 } from '../../truth-ave-episodes/episode-007-the-undelivered.js';
export const SAVE_KEY = 'bb-truth-ave-v1';
/** The garage. Howard's own cars, then the crew vans. */
export const CARS = Object.freeze([
  { id: 'transam', name: '1981 Pontiac Trans Am', note: 'Arizona barn find, custom Chevy 350 — the show car', kind: 'coupe', color: 0x0b0b0e, trim: 0xd4a54a, drive: 'car' },
  { id: '280zx', name: '1983 Datsun 280ZX', note: 'L28 build, turbo and nitrous', kind: 'fastback', color: 0xb91c1c, trim: 0xe5e7eb, drive: 'car' },
  { id: 'escalade', name: '2007 Cadillac Escalade ESV', note: 'The mobile broadcast rig', kind: 'suv', color: 0x111114, trim: 0xc0c6cc, drive: 'car' },
  { id: 'van1', name: 'Crew Van 1 · Sprinter', note: 'PROSPECT livery, room for the whole crew', kind: 'van', color: 0x16181d, trim: 0xd4a54a, drive: 'car' },
  { id: 'van2', name: 'Crew Van 2 · Sprinter', note: 'The equipment van', kind: 'van', color: 0xe5e7eb, trim: 0x16181d, drive: 'car' },
  ...['orbiter', 'dually', 'valkyrie'].map((id) => ({ id, name: AERO[id].name, note: AERO[id].note, kind: 'aero', model: id, color: AERO[id].color, trim: AERO[id].trim, drive: AERO[id].family })),
]);
export const RANKS = Object.freeze([
  { name: 'PROSPECT', rep: 0 }, { name: 'RUNNER', rep: 300 }, { name: 'ASSOCIATE', rep: 900 }, { name: 'LIEUTENANT', rep: 2000 }, { name: 'BOSS', rep: 4000 },
]);
export function rankOf(rep = 0) { let r = RANKS[0]; for (const k of RANKS) if (rep >= k.rep) r = k; const i = RANKS.indexOf(r), next = RANKS[i + 1]; return { ...r, index: i, next: next ? next.name : null, toNext: next ? next.rep - rep : 0 }; }

// Kansas City points inside the Truth Ave streets (all real places)
const P = {
  vine: { lat: 39.091232, lon: -94.563359, label: '18th & Vine' }, prospect18: { lat: 39.090807, lon: -94.551811, label: 'Prospect & 18th' },
  truman: { lat: 39.094790, lon: -94.551611, label: 'Prospect & Truman' }, paseo12: { lat: 39.099255, lon: -94.563540, label: 'The Paseo & 12th · the fountain' },
  indep: { lat: 39.106769, lon: -94.563426, label: 'Independence Ave & The Paseo' }, cliff: { lat: 39.114343, lon: -94.557939, label: 'Cliff Drive overlook' },
  ne: { lat: 39.1082, lon: -94.55232, label: 'The Northeast' }, prospect9: { lat: 39.102471, lon: -94.551213, label: 'Prospect & 9th' }, prospect16: { lat: 39.093574, lon: -94.551672, label: 'Prospect & 16th' },
};
/** Street jobs, played in the Truth Ave streets with the car you took. step: reach a point, raise heat, or lose it. */
export const STREET_JOBS = Object.freeze([
  { id: 'drop', name: 'THE PROSPECT DROP', rank: 0, time: 240, pay: 150, rep: 60, brief: 'Pick up the package at 18th & Vine and get it to Independence & The Paseo before the clock runs out.',
    steps: [{ type: 'reach', ...P.vine, say: 'Package in the trunk.' }, { type: 'reach', ...P.indep, say: 'Delivered.' }] },
  { id: 'collect', name: 'THE COLLECTION', rank: 0, time: 360, pay: 220, rep: 90, brief: 'Three stops to collect from: the Paseo fountain, Prospect & Truman, the Cliff Drive overlook.',
    steps: [{ type: 'reach', ...P.paseo12 }, { type: 'reach', ...P.truman }, { type: 'reach', ...P.cliff }] },
  { id: 'sprint', name: 'PROSPECT SPRINT', rank: 1, time: 150, pay: 260, rep: 110, brief: 'A street race up the Prospect corridor: 18th, 16th, Truman, 9th, then Independence Ave. Every checkpoint, no excuses.',
    steps: [{ type: 'reach', ...P.prospect18 }, { type: 'reach', ...P.prospect16 }, { type: 'reach', ...P.truman }, { type: 'reach', ...P.prospect9 }, { type: 'reach', ...P.indep }] },
  { id: 'getaway', name: 'THE GETAWAY', rank: 1, time: 360, pay: 400, rep: 160, brief: 'Grab the bag at Prospect & 18th. KCPD will be on you the second you do. Lose every star, then bring it to the Northeast.',
    steps: [{ type: 'reach', ...P.prospect18, say: 'Got the bag — here they come.' }, { type: 'heat', stars: 3 }, { type: 'lose' }, { type: 'reach', ...P.ne }] },
  { id: 'cliff', name: 'CLIFF DRIVE AFTER DARK', rank: 2, time: 200, pay: 380, rep: 150, brief: 'Meet the buyer at the Cliff Drive overlook by way of the fountain and the Northeast. Two stars on you from the start.',
    steps: [{ type: 'heat', stars: 2 }, { type: 'reach', ...P.paseo12 }, { type: 'reach', ...P.ne }, { type: 'reach', ...P.cliff }] },
  { id: 'kingpin', name: 'THE KINGPIN RUN', rank: 3, time: 420, pay: 900, rep: 400, brief: 'The whole corridor in one night: every stop on Prospect, the fountain, the overlook, with four stars on you, then lose them.',
    steps: [{ type: 'heat', stars: 4 }, { type: 'reach', ...P.prospect18 }, { type: 'reach', ...P.truman }, { type: 'reach', ...P.paseo12 }, { type: 'reach', ...P.cliff }, { type: 'lose' }, { type: 'reach', ...P.ne }] },
  // Crew messages take short alphanumeric codes. Keep the full IDs for saved jobs.
  ...[episode1, episode2, episode3, episode4, episode5, episode6, episode7]
    .map(job => Object.freeze({...job, crewCode:job.id.slice(0,5)})),
]);
/** Jobs that run through the other Blueback games (each game reports back when you finish). */
export const WORLD_JOBS = Object.freeze([
  { id: 'heist', name: 'THE VAULT UNDER 18TH & VINE', game: 'Blueback Heist', href: '/heist', rank: 2, pay: 0, rep: 500, brief: 'Take Howard\u2019s ledger vault with your crew. Your share of the gold is the pay.' },
  { id: 'driver', name: 'THE I-70 RUN', game: 'I-70', href: '/i70', rank: 0, pay: 0, rep: 120, brief: 'Take a run down I-70 and bring the car home.' },
  { id: 'pilot', name: 'WHEELS UP', game: 'Blueback Estates', href: '/estates', rank: 0, pay: 0, rep: 120, brief: 'Fly into Bluff House outside Kansas City and land it.' },
  { id: 'captain', name: 'THE RIVER', game: 'River Run', href: '/river-run', rank: 1, pay: 0, rep: 150, brief: 'Run the Missouri to St. Louis under budget.' },
  { id: 'courier', name: 'THE COURIER', game: 'Show-Me Bullet', href: '/train', rank: 1, pay: 0, rep: 150, brief: 'Bring the 600 mph train in with everybody alive.' },
  { id: 'date', name: 'DATE NIGHT ON THE PASEO', game: 'Paseo', href: '/paseo', rank: 0, pay: 0, rep: 160, brief: 'Get her from the Paseo fountain to Power & Light without Howard stealing her.' },
  { id: 'shedevil', name: 'THE KANSAS CITY SHUFFLE', game: 'She Devil', href: '/she-devil', rank: 1, pay: 0, rep: 220, brief: 'Get everything Delilah took back before her hex takes the house.' },
  { id: 'diver', name: 'THE CIPHERS', game: 'Ozark Deep', href: '/dive', rank: 2, pay: 0, rep: 200, brief: 'Bring all eight golden ciphers out of the cave.' },
]);
export function jobById(id) { return STREET_JOBS.find((j) => j.id === id) || WORLD_JOBS.find((j) => j.id === id) || null; }
export function unlocked(job, rep) { return rankOf(rep).index >= job.rank; }

/** The Prospect record in a save (created on first use). */
export function prospectOf(save) { save.prospect = Object.assign({ rep: 0, done: {}, car: 'transam', crew: '', mission: null, runs: 0 }, save.prospect || {}); return save.prospect; }
/** Start a street job: it waits in the save for the Truth Ave streets to pick it up. */
export function startStreetJob(save, id, car, now = Date.now()) {
  const job = STREET_JOBS.find((j) => j.id === id), p = prospectOf(save); if (!job) return null;
  if (!unlocked(job, p.rep)) return null;
  p.mission = { id, car, step: 0, started: now, deadline: null }; p.car = car; return p.mission;
}
/** A street job in progress (null if none or stale: over an hour old). */
export function pendingStreetJob(save, now = Date.now()) { const m = save.prospect && save.prospect.mission; return m && now - m.started < 3600000 ? m : null; }
/** Finish a street job: pay and rep on success. Returns { pay, rep, rank } or null. */
export function finishStreetJob(save, ok) {
  const p = prospectOf(save), m = p.mission; if (!m) return null; const job = STREET_JOBS.find((j) => j.id === m.id); p.mission = null; p.runs++;
  if (!ok || !job) return { pay: 0, rep: 0, rank: rankOf(p.rep) };
  const before = rankOf(p.rep).index; save.afk = (save.afk ?? 250) + job.pay; p.rep += job.rep; p.done[job.id] = (p.done[job.id] || 0) + 1;
  const rank = rankOf(p.rep); return { pay: job.pay, rep: job.rep, rank, promoted: rank.index > before };
}
/** Another game reports a world job done: rep, once per completion. */
export function creditWorldJob(save, id) { const job = WORLD_JOBS.find((j) => j.id === id); if (!job) return null; const p = prospectOf(save), before = rankOf(p.rep).index; p.rep += job.rep; p.done[id] = (p.done[id] || 0) + 1; const rank = rankOf(p.rep); return { rep: job.rep, rank, promoted: rank.index > before }; }

/** The warehouse on Prospect Ave (metres; +z is the street side with the roll-up doors). */
// the TVs: MF DOOM and Eric B. & Rakim, official uploads only (each checked against YouTube oEmbed)
export const TV_VIDEOS = Object.freeze([
  { id: 'gQtKJbptcns', artist: 'MF DOOM', title: 'Rapp Snitch Knishes', by: 'MF Doom - Topic' },
  { id: 'E7t8eoA_1jQ', artist: 'ERIC B. & RAKIM', title: 'Paid In Full', by: 'EricBAndRakimVEVO' },
  { id: 'okYZpiuvQi4', artist: 'MF DOOM', title: 'Madvillain — Money Folder', by: 'Stones Throw' },
  { id: '95gP3m-uBHA', artist: 'ERIC B. & RAKIM', title: 'Follow The Leader', by: 'EricBAndRakimVEVO' },
  { id: 'x8Ru8d0l_fU', artist: 'MF DOOM', title: 'Madvillain — Meat Grinder', by: 'Stones Throw' },
  { id: 'uPfIIn5V_LQ', artist: 'ERIC B. & RAKIM', title: 'Microphone Fiend', by: 'EricBAndRakimVEVO' },
  { id: 'jytxkJUM_7U', artist: 'MF DOOM', title: "Madvillain — America's Most Blunted", by: 'Stones Throw' },
  { id: '2TN-kDEKxF0', artist: 'ERIC B. & RAKIM', title: "I Ain't No Joke", by: 'EricBAndRakimVEVO' },
  { id: 'RHiXmzqfeEk', artist: 'BLUEBACK GAMING', title: '2027 Lineup', by: 'Howard Rice Media' },
]);
// the security cameras outside the warehouse (positions in warehouse metres; the street side is +z)
export const SECURITY_CAMS = Object.freeze([
  { id: 'front', name: 'CAM 1 · FRONT DOORS', pos: [-31, 7.4, 18.9], look: [-12, 0, 27] },
  { id: 'street', name: 'CAM 2 · PROSPECT AVE', pos: [31, 7.4, 18.9], look: [2, 0, 32] },
  { id: 'alley', name: 'CAM 3 · THE ALLEY', pos: [-32.9, 7, -16], look: [-40, 0, 10] },
  { id: 'lot', name: 'CAM 4 · THE BACK LOT', pos: [30, 7, -18.9], look: [-6, 0, -32] },
]);
// Kansas City clock time (America/Chicago) as hours 0–24, and how much daylight there is (0 night … 1 noon)
export function kcHours(date = new Date()) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(date).map((q) => [q.type, q.value])); return (+p.hour % 24) + (+p.minute) / 60; }
export function daylight(h) { return Math.max(0, Math.min(1, Math.sin((h - 6.2) / 13 * Math.PI) * 1.4)); }

export const WAREHOUSE = Object.freeze({
  w: 64, d: 36, h: 9,
  rooms: [
    { id: 'garage', name: 'THE GARAGE', x0: -32, x1: -8, z0: -18, z1: 18 },
    { id: 'lounge', name: 'THE TV LOUNGE', x0: -8, x1: 12, z0: -18, z1: 4 },
    { id: 'board', name: 'THE MISSION BOARD', x0: -8, x1: 12, z0: 4, z1: 18 },
    { id: 'studio', name: 'THE VAULT · STUDIO', x0: 12, x1: 32, z0: -18, z1: 0 },
    { id: 'loft', name: 'THE LOFT · KITCHEN · ARMORY', x0: 12, x1: 32, z0: 0, z1: 18 },
  ],
  // interior walls [x0, z0, x1, z1] with doorway gaps
  walls: [[12, -18, 12, -9], [12, -5, 12, 9], [12, 13, 12, 18], [12, 0, 18, 0], [22, 0, 32, 0], [-8, 4, -4, 4], [4, 4, 12, 4]],
  carSlots: [{ x: -27, z: -12 }, { x: -27, z: -2 }, { x: -27, z: 8 }, { x: -15, z: -12 }, { x: -15, z: 2 }, { x: -21, z: -12 }, { x: -21, z: 8 }, { x: -15, z: 12 }],
  spawn: { x: -4, z: 9 },
});
export function roomAt(x, z) { return WAREHOUSE.rooms.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || null; }
export function walkable(x, z, r = 0.35) {
  const W = WAREHOUSE; if (Math.abs(x) > W.w / 2 - r - 0.3 || Math.abs(z) > W.d / 2 - r - 0.3) return false;
  for (const [x0, z0, x1, z1] of W.walls) { if (x > Math.min(x0, x1) - 0.2 - r && x < Math.max(x0, x1) + 0.2 + r && z > Math.min(z0, z1) - 0.2 - r && z < Math.max(z0, z1) + 0.2 + r) return false; }
  for (const s of W.carSlots) if (Math.abs(x - s.x) < 1.3 + r && Math.abs(z - s.z) < 3.1 + r) return false;
  return true;
}

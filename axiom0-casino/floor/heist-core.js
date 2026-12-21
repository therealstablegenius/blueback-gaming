/**
 * BLUEBACK HEIST — the plan, the jobs, the take (no drawing; testable in Node).
 *  Howard keeps his ledger vault under the 18th & Vine casino. A crew of up to five takes it. Before the job, the
 *  crew runs prep work in the other Blueback games: each job finished makes the finale easier. Three of the five
 *  unlock the vault. Then everybody goes in together: guards in the security hall, the vault door, Howard in the
 *  vault, the gold, and the clock to get out before it seals.
 *  AFK are Blueback test tokens: no real money.
 */
export const SAVE_KEY = 'bb-truth-ave-v1';
export const JOBS = Object.freeze([
  { id: 'driver', role: 'THE DRIVER', game: 'I-70', href: '/i70', task: 'Finish an I-70 run and get the car home.', perk: 'A getaway car at the vault exit: +60 seconds on the escape clock.' },
  { id: 'pilot', role: 'THE PILOT', game: 'Blueback Estates', href: '/estates', task: 'Fly a jet into Bluff House outside Kansas City and land it.', perk: 'Air cover over 18th & Vine: two fewer guards in the security hall.' },
  { id: 'captain', role: 'THE CAPTAIN', game: 'River Run', href: '/river-run', task: 'Bring the speedboat into St. Louis under budget.', perk: 'A boat waiting on the Missouri: +25% on the take.' },
  { id: 'diver', role: 'THE DIVER', game: 'Ozark Deep', href: '/dive', task: 'Bring all eight golden ciphers out of the cave alive.', perk: 'The master cipher: the vault door opens without the hack.' },
  { id: 'courier', role: 'THE COURIER', game: 'Show-Me Bullet', href: '/train', task: 'Bring the Show-Me Bullet into a station with everybody alive.', perk: "Bearer bonds in the briefcase: Howard's ledger shield starts 25% weaker." },
]);
export const NEED_JOBS = 3, MAX_CREW = 5, BASE_GUARDS = 8, BASE_ESCAPE_S = 240, HOWARD_HP = 2400, GOLD_STACKS = 12, GOLD_EACH = 150;

/** A fresh heist on this device. */
export function newHeist(name = 'The Ledger Job', now = Date.now()) { return { active: true, name, started: now, jobs: {}, crew: '', runs: 0, best: 0 }; }
/** Mark a prep job done in a save (no-op without an active heist). Returns true the first time. */
export function markJob(save, id, now = Date.now()) {
  const h = save && save.heist; if (!h || !h.active || !JOBS.some((j) => j.id === id)) return false;
  h.jobs = h.jobs || {}; if (h.jobs[id]) return false; h.jobs[id] = now; return true;
}
/** Jobs done by this device plus the ones the crew reported. */
export function readiness(heist, crewJobs = []) { const done = JOBS.filter((j) => (heist && heist.jobs && heist.jobs[j.id]) || crewJobs.includes(j.id)).map((j) => j.id); return { done, ready: done.length >= NEED_JOBS, need: Math.max(0, NEED_JOBS - done.length) }; }
/** What the prep buys in the finale. */
export function finaleSetup(done, crewSize = 1) {
  const has = (id) => done.includes(id);
  return {
    guards: Math.max(3, BASE_GUARDS - (has('pilot') ? 2 : 0) + Math.max(0, crewSize - 1) * 2),
    doorHack: !has('diver'),
    takeMult: has('captain') ? 1.25 : 1,
    escapeSec: BASE_ESCAPE_S + (has('driver') ? 60 : 0),
    howardHp: Math.round(HOWARD_HP * (has('courier') ? 0.75 : 1) * (1 + 0.5 * Math.max(0, crewSize - 1))),
  };
}
/** Each crew member's share of the take. */
export function share(totalLoot, crewSize, takeMult = 1) { return Math.floor(Math.max(0, totalLoot) * takeMult / Math.max(1, Math.min(MAX_CREW, crewSize))); }
/** A crew code: four letters, no lookalikes. */
export function crewCode(rnd = Math.random) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(rnd() * A.length)]; return s; }
export const CREW_RE = /^[A-HJ-NP-Z]{4}$/;

/** The vault door hack: repeat the cipher sequence, one symbol longer each round; three rounds opens it. */
export const GLYPHS = ['◆', '▲', '●', '■', '✚'];
export class DoorHack {
  constructor(rnd = Math.random, rounds = 3) { this.rnd = rnd; this.rounds = rounds; this.round = 0; this.seq = []; this.pos = 0; this.open = false; this.next(); }
  next() { this.round++; this.seq = Array.from({ length: 2 + this.round }, () => Math.floor(this.rnd() * GLYPHS.length)); this.pos = 0; }
  /** Press a glyph. Returns 'ok' | 'round' | 'open' | 'wrong'. */
  press(g) {
    if (this.open) return 'open';
    if (g !== this.seq[this.pos]) { this.pos = 0; return 'wrong'; }
    this.pos++; if (this.pos < this.seq.length) return 'ok';
    if (this.round >= this.rounds) { this.open = true; return 'open'; }
    this.next(); return 'round';
  }
}

/** The vault under 18th & Vine (metres; +z runs from the stairs to the vault). */
export const VAULT = Object.freeze({
  stairs: { x: 0, z: 0 }, hall: { x0: -14, x1: 14, z0: 6, z1: 46 }, door: { x: 0, z: 50, r: 3.2 }, vault: { x0: -12, x1: 12, z0: 52, z1: 80 },
  exit: { x: 0, z: 2, r: 3 },
  pillars: [[-7, 16], [7, 16], [-7, 28], [7, 28], [-7, 40], [7, 40]],
});
/** Is (x, z) inside the walls (hall, doorway, vault, stair landing)? */
export function walkable(x, z, doorOpen) {
  const V = VAULT, r = 0.4;
  if (z >= -2 && z <= 6 + r && Math.abs(x) <= 3.5) return true;                                   // the stair landing
  if (x > V.hall.x0 + r && x < V.hall.x1 - r && z > V.hall.z0 - r && z < V.hall.z1 + r) { for (const [px, pz] of V.pillars) if (Math.abs(x - px) < 1.1 && Math.abs(z - pz) < 1.1) return false; return true; }
  if (Math.abs(x) < 2.6 && z >= V.hall.z1 && z <= V.vault.z0 + r) return doorOpen || z < V.door.z - 0.6; // the door
  if (x > V.vault.x0 + r && x < V.vault.x1 - r && z > V.vault.z0 - r && z < V.vault.z1 - r) return true;
  return false;
}
export const HOWARD_LINES = ['You came into my ledger to rob it?', 'Every name in that vault, I wrote.', 'Your crew is already on my page.', 'Gold is just a promise. I keep promises.', 'Put it back.'];

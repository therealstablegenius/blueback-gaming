/** GULF FLEET — rules. Ten by ten, five cruise ships a side, one shot a turn. Everybody makes the lifeboats. */
export const SIZE = 10, SHIPS = Object.freeze([{ name: 'Empress of the Vine', len: 5 }, { name: 'Paseo Princess', len: 4 }, { name: 'Midnight Buffet', len: 3 }, { name: 'Second Seating', len: 3 }, { name: 'Lido Deck', len: 2 }]);
export const cell = (r, c) => r * SIZE + c, label = (i) => 'ABCDEFGHIJ'[Math.floor(i / SIZE)] + (i % SIZE + 1);
export const FACTS = Object.freeze(['The Mississippi, which the Missouri feeds, empties into the Gulf after draining all or part of 31 states.', 'The Loop Current carries warm Caribbean water up into the Gulf and out past Florida. Storms that cross it can strengthen.', 'Kemp\u2019s ridley sea turtles nest almost entirely on beaches of the western Gulf.', 'Coral reefs grow at the Flower Garden Banks, roughly 100 miles off the Texas and Louisiana coast.', 'The deepest part of the Gulf, the Sigsbee Deep, is more than two miles down.']);
export function span(start, len, down) { const r = Math.floor(start / SIZE), c = start % SIZE; if (start < 0 || start >= SIZE * SIZE || (down ? r : c) + len > SIZE) return null; return Array.from({ length: len }, (_, k) => start + k * (down ? SIZE : 1)); }
export class Board {
  constructor() { this.ships = []; this.shots = new Map(); }
  fits(cells) { return !!cells && cells.every((i) => !this.ships.some((s) => s.cells.includes(i))); }
  put(k, start, down) { const cells = span(start, SHIPS[k].len, down); if (!this.fits(cells)) return false; this.ships.push({ k, cells, down, name: SHIPS[k].name }); return true; }
  random(rnd = Math.random) { this.ships = []; SHIPS.forEach((_, k) => { for (let n = 0; n < 2000; n++) if (this.put(k, Math.floor(rnd() * 100), rnd() < 0.5)) return; throw Error('no room'); }); return this; }
  fire(i) { if (!Number.isInteger(i) || i < 0 || i >= 100 || this.shots.has(i)) return null; const ship = this.ships.find((s) => s.cells.includes(i)); this.shots.set(i, !!ship); const sunk = ship && ship.cells.every((c) => this.shots.has(c)); if (sunk) ship.sunk = true; return { i, hit: !!ship, sunk: sunk ? ship : null, over: this.lost }; }
  get lost() { return this.ships.length === SHIPS.length && this.ships.every((s) => s.sunk); }
  get afloat() { return this.ships.filter((s) => !s.sunk).map((s) => SHIPS[s.k].len); }
}
/** Howard plays fair: he sees only his own shots, and works out where a ship could still be. */
export function howardAims(b, rnd = Math.random) {
  const open = [...b.shots].filter(([i, h]) => h && !b.ships.find((s) => s.sunk && s.cells.includes(i))).map(([i]) => i), sunk = new Set(b.ships.filter((s) => s.sunk).flatMap((s) => s.cells)), score = new Array(100).fill(0);
  for (const len of b.afloat) for (const down of [false, true]) for (let i = 0; i < 100; i++) { const cs = span(i, len, down); if (!cs || cs.some((c) => sunk.has(c) || b.shots.get(c) === false)) continue; const on = cs.filter((c) => open.includes(c)).length; if (open.length && !on) continue; for (const c of cs) if (!b.shots.has(c)) score[c] += on ? 50 ** on : 1; }
  const top = Math.max(...score), best = score.map((v, i) => [v, i]).filter(([v, i]) => v === top && !b.shots.has(i)); return best[Math.floor(rnd() * best.length)][1];
}

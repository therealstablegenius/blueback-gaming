/** KEEPER OF THE RAGE: the nine corridors, each with its own trouble, laid out again for every series. Longer and tighter as the series go on. */
import { STAGES } from './keeper-book.js';
const rng = (n) => () => ((n = (n * 48271) % 2147483647) / 2147483647);
/** k: series 0 to 8. n: stage 0 to 8. */
export function level(k, n) {
  const R = rng(9176 + k * 977 + n * 131), r = (a, b) => a + (b - a) * R(), pick = (l) => l[Math.floor(R() * l.length)];
  const L = { name: STAGES[n][0], floors: [], plats: [], gates: [], crowds: [], eyes: [], foes: [], throwers: [], rocks: [], recs: [], wits: [], water: null, hot: 0, dark: k === 7 || n === 7, bench: null, boss: null, need: 3 };
  let x = 0, a = 0; const go = (w) => (x += w), gap = (w) => { L.floors.push([a, x]); x += w; a = x; }, plat = (px, y, w, m = {}) => L.plats.push({ x: px, y, w, per: 4, ...m }), rec = (px, y = 0, order = 0) => L.recs.push({ x: Math.round(px), y, order });
  go(230); const more = k > 5 ? 2 : k > 2 ? 1 : 0;
  BUILD[n]({ L, k, r, R, pick, go, gap, plat, rec, more, at: () => x });
  go(260); L.floors.push([a, x]); L.len = x;
  // what the series adds
  if (k === 1 && n !== 4) { const f = L.floors.filter(([p, q]) => q - p > 170); for (let j = 0; j < 2; j++) { const [p, q] = f[Math.floor((j + 0.5) * f.length / 2)]; let c = p + (q - p) * (0.35 + 0.3 * j); if (L.gates.some((g) => Math.abs(g.x - c) < 80)) c -= 100; rec(Math.max(p + 40, c)); } L.need += 2; }
  if (k === 3) for (const f of [0.28, 0.52, 0.76]) L.wits.push({ x: ground(L, L.len * f), y: 0 });
  if (k === 4) L.bench = ground(L, L.len * 0.55);
  if (k === 7 && n !== 7) for (let q = 420; q < L.len - 260; q += r(260, 380)) if (L.floors.some(([p, z]) => q > p + 30 && q < z - 30)) L.rocks.push({ x: q, y: 330 });
  return L;
}
/** The nearest standing ground to x that has nothing on it. */
function ground(L, x) { for (let d = 0; d < 900; d += 20) for (const q of [x + d, x - d]) if (q > 200 && L.floors.some(([p, z]) => q > p + 40 && q < z - 40) && !L.gates.some((g) => Math.abs(g.x - q) < 75) && !L.recs.some((c) => Math.abs(c.x - q) < 75)) return Math.round(q); return Math.round(x); }
const BUILD = [
  // I-70 Overpass Gridlock: the road burns, so stay up on the cars. They creep. The deck has holes in it.
  ({ L, k, r, go, gap, plat, rec, more, at }) => { L.hot = 2.2 + 0.2 * k; const n = 6 + more * 2; for (let j = 0; j < n; j++) { const truck = j % 3 === 2, w = truck ? 190 : 120, y = truck ? 82 : 42; if (truck) { plat(at() - 62, 40, 50, { car: 'hood' }); } plat(at(), y, w, { ax: truck ? 0 : 8 + 2 * k, per: r(3.4, 5), ph: r(0, 1), car: truck ? 'truck' : 'car' }); if (j === 1 || j === 3 || j === n - 1) rec(at() + w / 2, truck ? y : 0); go(w + (truck ? 60 : r(85, 105))); if (j === 2 || j === 4 || (more && j === 6)) { gap(80 + 4 * k); go(90); } } L.recs.forEach((q) => { if (!q.y) q.x += 130; }); },
  // Prospect & 31st: price tags fly off the register, and the card reader says no twice before it says yes.
  ({ L, k, r, go, plat, rec, more, at }) => { const words = ['400%', 'NO REFUND', 'CASH ONLY']; for (let j = 0; j < 3; j++) { go(130); plat(at(), 58, 100, { shelf: 1 }); plat(at() + 130, 112, 110, { shelf: 1 }); rec(j === 1 ? at() + 50 : at() + 185, j === 1 ? 0 : 112); go(330); L.throwers.push({ x: at() + 90, per: r(2.1, 2.5) - 0.09 * k, ph: r(0, 2), v: 200 + 9 * k, word: words[j], low: j === 1 }); L.gates.push({ kind: 'reader', x: at() }); go(150); } if (more) { L.foes.push({ kind: 'guard', x: 700, x0: 480, x1: 800, v: 60 + 6 * k, w: 13, h: 52 }); if (more > 1) L.foes.push({ kind: 'guard', x: 1200, x0: 1090, x1: 1420, v: 70 + 6 * k, w: 13, h: 52 }); } },
  // Troost: glass between him and his own things. A black mark breaks it. So does patience: feed the slot and wait.
  ({ L, k, r, go, rec, plat, more, at }) => { const words = ['PENNIES', 'TEN BUCKS', 'AS IS', 'FINAL OFFER']; for (let j = 0; j < 3 + (more > 1 ? 1 : 0); j++) { go(150); plat(at(), 60, 90, { shelf: 1 }); if (j < 3) rec(at() + (j % 2 ? 45 : 170), j % 2 ? 60 : 0); go(230); L.gates.push({ kind: 'glass', x: at() }); go(120); L.throwers.push({ x: at() + 160, per: r(1.9, 2.4) - 0.08 * k, ph: r(0, 2), v: 210 + 10 * k, word: words[j], low: j % 2 === 0 }); go(190); } if (more) L.foes.push({ kind: 'guard', x: 900, x0: 800, x1: 940, v: 55 + 5 * k, w: 13, h: 52 }); },
  // Brush Creek: the water comes up and goes down. Get on something before it does.
  ({ L, k, r, go, gap, plat, rec, more, at }) => { L.water = { base: 2, amp: 40 + 1.5 * k, per: 9 - 0.25 * k }; for (let j = 0; j < 5 + more; j++) { go(60); plat(at(), 62, 90, { wall: 1 }); if (j % 2) { plat(at() + 150, 118, 90, { wall: 1 }); if (j < 5) rec(at() + 195, 118); go(150); } else if (j === 0) rec(at() + 200); go(200 + 6 * k); if (j === 1 || j === 3 || j === 5) { gap(150); plat(at() - 105, 20, 60, { ax: 24, per: 4.4, ph: r(0, 1), log: 1 }); } } go(40); },
  // 12th & Oak: three stamps, in order, and the order doubles back. The shutters keep their own hours.
  ({ L, k, r, go, plat, rec, more, at }) => { const up = 3.4 - 0.12 * k, per = 6 - 0.1 * k, s = (ph) => L.gates.push({ kind: 'shutter', x: at(), per, up, ph }); go(170); plat(at() - 40, 60, 90, { shelf: 1 }); rec(at() + 10, 60, 2); go(170); s(r(0, per)); go(190); rec(at(), 0, 1); go(200); s(r(0, per)); go(200); plat(at(), 60, 80, { shelf: 1 }); plat(at() + 110, 116, 100, { shelf: 1 }); rec(at() + 160, 116, 3); go(300); if (more) { s(r(0, per)); go(140); } L.foes.push({ kind: 'guard', x: 760, x0: 640, x1: 860, v: 48 + 5 * k, w: 13, h: 52 }); if (more > 1) L.foes.push({ kind: 'guard', x: 1200, x0: 1060, x1: 1240, v: 70, w: 13, h: 52 }); },
  // Crossroads Freight Alley: forklifts don't stop for anybody. The lifts go up to the docks.
  ({ L, k, r, go, gap, plat, rec, more, at }) => { for (let j = 0; j < 3 + (more ? 1 : 0); j++) { go(80); const x0 = at(); go(330 + 8 * k); L.foes.push({ kind: 'lift', x: x0 + 150, x0: x0 + 20, x1: at() - 20, v: 105 + 9 * k, w: 27, h: 44 }); plat(x0 + 120, 74, 90, { crate: 1 }); if (j < 3) { if (j === 1) rec(x0 + 165, 74); else { plat(at() + 30, 62, 74, { ay: 56, per: 5 - 0.15 * k, ph: r(0, 1), lift: 1 }); plat(at() + 130, 118, 110, { crate: 1 }); rec(at() + 185, 118); go(240); } } if (j < 3) gap(84 + 4 * k); } },
  // Union Station: the crowd walks the way the announcements tell it, and the baggage carts cross the pit.
  ({ L, k, r, go, gap, plat, rec, more, at }) => { for (let j = 0; j < 3 + (more ? 1 : 0); j++) { go(50); const x0 = at(); go(360); L.crowds.push({ x0, x1: at(), v: 105 + 7 * k, per: 7 - 0.2 * k, ph: r(0, 6) }); plat(x0 + 140, 50, 80, { bench: 1 }); if (j < 3) rec(j === 1 ? x0 + 180 : x0 + 270, j === 1 ? 50 : 0); go(40); if (j < 3) { gap(215); plat(at() - 150, 6, 86, { ax: 52, per: 5.2 - 0.12 * k, ph: r(0, 1), cart: 1 }); } } if (more) L.throwers.push({ x: at() + 60, per: 2.6, ph: 0.5, v: 210, word: 'DEPARTED' }); },
  // SubTropolis: no light but his own. The ceiling comes down behind a crack. Headlamps look for him.
  ({ L, k, r, go, gap, plat, rec, more, at }) => { for (let j = 0; j < 4 + (more ? 1 : 0); j++) { go(70); L.rocks.push({ x: at() + 60, y: 330 }, { x: at() + 200 + 5 * k, y: 330 }); if (j % 2) { plat(at() + 90, 64, 80, { rock: 1 }); if (j === 1) rec(at() + 130, 64); } else if (j < 4) rec(at() + 250); go(330); if (j === 1 || j === 3) gap(88 + 3 * k); if (j === 2 || (more && j === 3)) L.eyes.push({ x: at() - 40, r: 120, w: 48, per: 6 - 0.15 * k, ph: r(0, 1) }); } },
  // City Hall Plaza: the lights sweep the steps, and the Collector is waiting with his stamp.
  ({ L, k, r, go, plat, rec, more, at }) => { for (let j = 0; j < 3; j++) { go(90); const x0 = at(); L.eyes.push({ x: x0 + 150, r: 130, w: 46 + k, per: 6.4 - 0.18 * k, ph: r(0, 1) }); plat(x0 + 130, 56, 100, { step: 1 }); rec(j === 1 ? x0 + 180 : x0 + 250, j === 1 ? 56 : 0); go(300); } if (more) L.foes.push({ kind: 'guard', x: 700, x0: 640, x1: 900, v: 60 + 5 * k, w: 13, h: 52 }); go(680); L.wall = at(); L.boss = { x: at() - 200 }; },
];

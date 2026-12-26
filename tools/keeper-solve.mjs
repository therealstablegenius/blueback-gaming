/** Finds a way through every Keeper of the Rage run and saves the buttons it pressed. node tools/keeper-solve.mjs [series.stage ...] */
import { build } from 'esbuild'; import { readFileSync, writeFileSync, existsSync } from 'node:fs';
export const load = async (f) => { const o = await build({ entryPoints: [f], bundle: true, format: 'esm', write: false }); return import('data:text/javascript;base64,' + Buffer.from(o.outputFiles[0].text).toString('base64')); };
export const KEYS = ['l', 'r', 'j', 'h', 'f', 'm'], MACRO = 9, WORST = { rage: 60, composure: 55, heat: 30 };
export const pad = (c) => Object.fromEntries(KEYS.map((k, i) => [k, !!(c >> i & 1)]));
const code = (s) => [...s].reduce((a, k) => a | 1 << KEYS.indexOf(k), 0), MOVES = ['r', 'rj', '', 'j', 'l', 'lj', 'h', 'rh', 'f', 'm', 'rm'].map(code);
function copy(r) { const c = Object.create(Object.getPrototypeOf(r)); Object.assign(c, r); c.ev = []; c.p = { ...r.p }; for (const k of ['recs', 'gates', 'wits', 'foes', 'rocks', 'shots']) c[k] = r[k].map((q) => ({ ...q })); c.trail = r.trail.slice(); if (r.boss) c.boss = { ...r.boss }; if (r.patrol) c.patrol = { ...r.patrol }; return c; }
/** Where he has to go next. */
function aim(r) { const L = r.L, p = r.p; if (r.got < L.need) { const o = r.recs.filter((q) => !q.got && (!q.order || q.order === r.got + 1)); return o.reduce((a, b) => Math.abs(b.x - p.x) + Math.abs(b.y - p.y) < Math.abs(a.x - p.x) + Math.abs(a.y - p.y) ? b : a); } return { x: L.len - 30, y: 0 }; }
function score(r) {
  const p = r.p, a = aim(r), d = Math.abs(a.x - p.x), bar = r.gates.filter((g) => !g.open && g.kind !== 'shutter' && (g.x - p.x) * (g.x - a.x) < 0); let s = r.got * 2600 - d - (d < 260 ? Math.abs(a.y - p.y) * 1.2 : 0) + r.composure * 7 - r.heat * 4 - bar.length * 320 + p.act * 260; for (const g of r.gates) if (g.open) s += 380; else s += (g.tries || 0) * 110;
  s += Math.min(r.rage, 60) * 0.8 - (r.rage > 85 ? (r.rage - 85) * 15 : 0); if (r.boss) s += (3 - r.boss.hp) * 500 + (5 - r.boss.patience) * 320 + (r.boss.hp <= 0 || r.boss.patience <= 0 ? 900 : 0); if (r.weight && r.series === 4) s -= r.weight * 25; if (p.y < -20) s -= 300; return s;
}
export function solve(Run, k, n, o, width = 260, limit = 700) {
  let beam = [{ r: new Run(k, n, o), s: 0, up: null, m: 0 }]; let end = null;
  for (let t = 0; t < limit && !end; t++) { const next = new Map(); for (const b of beam) for (const m of MOVES) { const r = copy(b.r), i = pad(m); for (let q = 0; q < MACRO; q++) r.step(i); if (r.lost) continue; const e = { r, s: score(r), up: b, m }; if (r.done) { if (!end || e.s > end.s) end = e; continue; } const p = r.p, key = [Math.round(p.x / 14), Math.round(p.y / 14), Math.sign(Math.round(p.vy / 150)), r.got, r.gates.map((g) => g.open ? 9 : g.tries).join(''), p.held | 0, p.act > 0 ? Math.round(p.act * 7) : 0, r.boss ? r.boss.hp + '' + r.boss.patience : '', r.winded | 0].join(), was = next.get(key); if (!was || was.s < e.s) next.set(key, e); } beam = [...next.values()].sort((a, b) => b.s - a.s).slice(0, width); if (!beam.length) return null; }
  if (!end) return { fail: beam[0].r }; const tape = []; for (let e = end; e.up; e = e.up) tape.push(e.m); return { tape: tape.reverse(), r: end.r };
}
export const zip = (t) => { const o = []; for (const c of t) { const z = o.at(-1); if (z && z[0] === c) z[1]++; else o.push([c, 1]); } return o.map((z) => z.join('x')).join(' '); };
export const unzip = (s) => s.split(' ').flatMap((z) => { const [c, n] = z.split('x').map(Number); return Array(n).fill(c); });
if (process.argv[1]?.endsWith('keeper-solve.mjs')) {
  const { Run } = await load('axiom0-casino/floor/keeper-core.js'), F = 'keeper-tapes.json', all = existsSync(F) ? JSON.parse(readFileSync(F)) : {}, only = process.argv.slice(2); let bad = 0;
  for (let k = 0; k < 9; k++) for (let n = 0; n < 9; n++) { const id = `S${k + 1}E${n + 1}`; if (only.length && !only.some((o) => id.startsWith(o))) continue; const s = []; for (const scars of k === 8 ? [0, 5] : [0]) { const t0 = Date.now(), v = solve(Run, k, n, { carry: WORST, scars }) ; if (!v?.tape) { bad++; const q = v?.fail; console.log(id, scars, 'NO WAY THROUGH', q ? `x ${Math.round(q.p.x)}/${Math.round(q.L.len)} y ${Math.round(q.p.y)} got ${q.got}/${q.L.need} rage ${q.rage | 0} comp ${q.composure | 0} heat ${q.heat | 0}` : 'all lost'); } else { s.push(zip(v.tape)); console.log(id, scars, `${v.r.t.toFixed(0)}s comp ${v.r.composure | 0} rage ${v.r.rage | 0} heat ${v.r.heat | 0} (${((Date.now() - t0) / 1000).toFixed(0)}s)`); } } if (s.length === (k === 8 ? 2 : 1)) all[id] = s; }
  writeFileSync(process.env.OUT || F, JSON.stringify(all, null, 1) + '\n'); if (bad) process.exitCode = 1;
}

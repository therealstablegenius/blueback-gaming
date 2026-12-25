#!/usr/bin/env node
// The Things We Keep: plays every house to the end and saves the buttons it pressed (keep-tapes.json), so
// test-things-we-keep.mjs can prove each house can be finished, from the easiest and the hardest state a player arrives in.
//   node tools/keep-solve.mjs          solve all thirteen and write keep-tapes.json
//   node tools/keep-solve.mjs 5        solve one and print how it went
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), F = join(root, 'axiom0-casino/floor');
const inline = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
const read = (f) => readFileSync(join(F, f), 'utf8');
/** Loads a floor module with its keep-* imports inlined (the floor folder is not an ES module package). */
export async function load(file) {
  const deep = (f) => read(f).replace(/'\.\/(keep-[\w-]+\.js)'/g, (_, g) => `'${inline(deep(g))}'`);
  return import(inline(deep(file)));
}
/** The two ways a player can arrive: fresh, and carrying everything (kept all, fled three). */
export const STARTS = [{ kept: 0, fled: 0 }, { kept: 12, fled: 3 }];
export const zip = (frames) => { const o = []; let last = null, n = 0; for (const f of frames) { const k = (f.l ? 'l' : '') + (f.r ? 'r' : '') + (f.j ? 'j' : '') + (f.h ? 'h' : '') + (f.f ? 'f' : ''); if (k === last) n++; else { if (last !== null) o.push([last, n]); last = k; n = 1; } } if (last !== null) o.push([last, n]); return o; };
export const unzip = (z) => z.flatMap(([k, n]) => Array.from({ length: n }, () => ({ l: k.includes('l'), r: k.includes('r'), j: k.includes('j'), h: k.includes('h'), f: k.includes('f') })));

/** A careful worker: one job at a time, left to right; stands still when the thing gets loud, waits out the water. */
export function solve(C, n, start) {
  const r = new C.Run(n, start), frames = [], L = r.L, MAX = 60 * 60 * 12;
  let jumpCool = 0;
  while (!r.done && !r.lost && frames.length < MAX) {
    const p = r.p, i = {}, b = r.thing;
    const jobs = [...r.stains.filter((s) => s.done < s.work), ...r.truths.filter((q) => !q.got)].sort((a, z) => a.x - z.x);
    const T = jobs[0] || { x: L.climax + 30, y: 0, end: true };
    const wet = r.water > 6, dx = T.x - p.x, danger = b && ['TELL', 'LUNGE'].includes(b.state) && Math.abs(b.x - p.x) < 320;
    const calm = b && b.state === 'STALK' && Math.abs(b.x - p.x) < 260 && r.attention > 70;
    const plat = (x) => L.plats.map((q, k) => ({ q: r.plat(q), k })).find(({ q }) => x > q.x - 4 && x < q.x + q.w + 4);
    if (danger || calm) { if (p.ground) i.h = true; }
    else if (wet && p.y < 5 && p.ground) { // get up on something
      const up = L.plats.map((q) => r.plat(q)).sort((a, z) => Math.abs(a.x + a.w / 2 - p.x) - Math.abs(z.x + z.w / 2 - p.x))[0];
      if (up) { const c = up.x + up.w / 2; if (Math.abs(c - p.x) > up.w / 2 - 10) { i[c > p.x ? 'r' : 'l'] = true; if (Math.abs(c - p.x) < up.w / 2 + 70) i.j = jumpCool <= 0; } else i.j = jumpCool <= 0; }
    } else if (wet && p.y > 5 && Math.abs(dx) > 30 && T.y === 0) { if (p.ground) i.h = true; } // wait it out up here
    else {
      const there = Math.abs(dx) < (T.end ? 30 : 22) && Math.abs(T.y - p.y) < 30;
      if (there && !T.end) i.f = true;
      else if (there && T.end) i.f = true;
      else {
        if (T.y > 5 && p.y < T.y - 5) { // climb to it
          const pl = plat(T.x); if (pl) { const from = pl.q.x - 36; if (p.x < from - 6) i.r = true; else if (p.x > pl.q.x + pl.q.w) i.l = true; else { i.r = true; i.j = jumpCool <= 0 && p.ground; } }
        } else { i[dx > 0 ? 'r' : 'l'] = true; }
        // a hole ahead
        if (p.ground && p.on === -1) for (const [a, z] of L.floors) if ((i.r && z < L.len - 1 && p.x > z - 34 && p.x < z) || (i.l && a > 0 && p.x < a + 34 && p.x > a)) i.j = jumpCool <= 0;
        // something small coming
        if (p.ground) for (const f of r.foes) { const ahead = (f.x - p.x) * (i.r ? 1 : i.l ? -1 : 0); if (ahead > 0 && ahead < 46) i.j = jumpCool <= 0; }
      }
    }
    // a small one coming at him, even mid-job: hop it
    if (p.ground && !i.h) for (const f of r.foes) { const toward = Math.sign(p.x - f.x) === f.dir || f.v === 0; const gap = Math.abs(f.x - p.x); if (toward && gap < 44 && gap > 10 && jumpCool <= 0) { i.j = true; i.f = false; } }
    if (i.j) jumpCool = 0.9; jumpCool -= C.DT;
    if (!p.ground) i.j = true; // full jumps
    frames.push(i); r.step(i); r.ev.length = 0;
  }
  return { r, frames };
}

const main = async () => {
  const C = await load('keep-core.js'), only = Number(process.argv[2]) || 0, tapes = {};
  for (let n = 1; n <= 13; n++) {
    if (only && n !== only) continue; tapes[n] = [];
    for (const s of STARTS) {
      const { r, frames } = solve(C, n, s), res = r.results();
      console.log(`house ${n} ${JSON.stringify(s)}: ${r.done || r.lost || 'timeout'} in ${Math.round(r.t)}s, clean ${res.clean}%, truths ${res.truths}, nerve ${res.nerve}, struck ${res.struck}, dodged ${res.dodged}`);
      tapes[n].push(zip(frames));
    }
  }
  if (!only) writeFileSync(join(root, 'keep-tapes.json'), JSON.stringify(tapes));
};
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();

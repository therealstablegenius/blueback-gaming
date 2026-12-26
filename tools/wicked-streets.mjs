// Real Kansas City and St. Louis blocks for Wicked Cricket, cut from the repo's own maps (maps/streets/, © OpenStreetMap contributors, ODbL).
//   node tools/wicked-streets.mjs --list kc-18th-and-vine     what could be used
//   node tools/wicked-streets.mjs > axiom0-casino/floor/wicked-streets.js
// A route is a straight run of one named street: x across, -z ahead, metres, with every named cross street where it really is, and the
// streets around it. Nothing about lane widths, buildings or levels comes from the map.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const cache = {}, tile = (id) => (cache[id] ||= JSON.parse(readFileSync(new URL(`../maps/streets/${id}.json`, import.meta.url), 'utf8')));
const flat = (T) => { const [a, b] = T.center, lat0 = Math.abs(a) > Math.abs(b) ? b : a, lon0 = Math.abs(a) > Math.abs(b) ? a : b, k = Math.cos(lat0 * Math.PI / 180) * 111320; return ([lon, lat]) => [(lon - lon0) * k, -(lat - lat0) * 111132]; };
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Every way with this name, joined end to end. */
function chains(ways) { const left = ways.map((w) => w.pts.slice()), out = []; while (left.length) { let c = left.pop(), more = true; while (more) { more = false; for (let i = 0; i < left.length; i++) { const q = left[i]; let j = null; if (hyp(c.at(-1), q[0]) < 1) j = [...c, ...q.slice(1)]; else if (hyp(c.at(-1), q.at(-1)) < 1) j = [...c, ...q.slice(0, -1).reverse()]; else if (hyp(c[0], q.at(-1)) < 1) j = [...q, ...c.slice(1)]; else if (hyp(c[0], q[0]) < 1) j = [...q.slice(1).reverse(), ...c]; if (j) { c = j; left.splice(i, 1); more = true; break; } } } out.push(c); } return out; }
const cross = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], q = r[0] * s[1] - r[1] * s[0]; if (Math.abs(q) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / q, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / q; return t >= -0.02 && t <= 1.02 && u >= -0.02 && u <= 1.02 ? t : null; };
export function street(id, name) {
  const T = tile(id), to = flat(T), all = T.ways.filter((w) => w.name).map((w) => ({...w, pts: w.line.map(to)})), mine = all.filter((w) => w.name === name), runs = [];
  for (const c of chains(mine)) { let at = 0; const marks = [], cum = [0]; for (let i = 1; i < c.length; i++) { const L = hyp(c[i - 1], c[i]); for (const w of all) if (w.name !== name) for (let j = 1; j < w.pts.length; j++) { const t = cross(c[i - 1], c[i], w.pts[j - 1], w.pts[j]); if (t !== null) marks.push([w.name, at + t * L]); } at += L; cum.push(at); }
    const m = []; for (const [n, d] of marks.sort((a, b) => a[1] - b[1])) if (!m.some(([p, e]) => p === n && Math.abs(e - d) < 25)) m.push([n, d]); runs.push({c, cum, len: at, marks: m}); }
  return {T, all, runs: runs.sort((a, b) => b.len - a.len)};
}
const on = (r, d) => { let i = 1; while (i < r.c.length - 1 && r.cum[i] < d) i++; const t = (d - r.cum[i - 1]) / Math.max(1e-9, r.cum[i] - r.cum[i - 1]); return [0, 1].map((k) => r.c[i - 1][k] + (r.c[i][k] - r.c[i - 1][k]) * t); };
/** from: the cross street to start at. len: metres. back: walk it the other way. */
export function route([id, name, from, len, back]) {
  const {T, all, runs} = street(id, name); for (const r of runs) for (const [n, d] of r.marks) { if (n !== from) continue; const e = back ? d - len : d + len; if (e < 0 || e > r.len) continue; const A = on(r, d), Z = on(r, e), L = hyp(A, Z), f = [(Z[0] - A[0]) / L, (Z[1] - A[1]) / L], local = (p) => { const x = p[0] - A[0], z = p[1] - A[1]; return [-(x * f[1] - z * f[0]), -(x * f[0] + z * f[1])]; }; let bend = 0; for (let k = 0; k <= 20; k++) bend = Math.max(bend, Math.abs(local(on(r, d + (e - d) * k / 20))[0])); if (bend > 6) continue;
      const marks = r.marks.map(([q, s]) => [q, back ? d - s : s - d]).filter(([, s]) => s >= -1 && s <= len + 1).map(([q, s]) => [q, Math.round(Math.abs(s) * 10) / 10]).sort((a, b) => a[1] - b[1]);
      const near = []; for (const w of all) { if (w.name === name) continue; const p = w.pts.map(local); let run = []; for (const q of p) { if (Math.abs(q[0]) < 230 && q[1] > -len - 200 && q[1] < 170) run.push(q.map((v) => Math.round(v))); else { if (run.length > 1) near.push(run); run = []; } } if (run.length > 1) near.push(run); }
      return {street: name, city: T.city.split(',')[0], map: id, place: T.name, len, bend: Math.round(bend * 10) / 10, heading: Math.round((Math.atan2(f[0], -f[1]) * 180 / Math.PI + 360) % 360), marks, near}; }
  throw Error(`No straight ${len} m of ${name} from ${from} in ${id}`);
}
/** Series, episode: which block. Kansas City unless it says stl. */
export const PICK = JSON.parse(readFileSync(new URL('./wicked-streets.json', import.meta.url), 'utf8'));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--list') { const T = tile(process.argv[3]), names = [...new Set(T.ways.map((w) => w.name).filter(Boolean))]; for (const n of names) for (const r of street(process.argv[3], n).runs.slice(0, 1)) if (r.len > 170) console.log(n, Math.round(r.len), r.marks.map(([a, b]) => `${a}@${Math.round(b)}`).join(' | ')); }
  else console.log(`// Made by tools/wicked-streets.mjs from maps/streets/. Street data © OpenStreetMap contributors, Open Database License: https://www.openstreetmap.org/copyright\n// x across, -z ahead, metres. marks: named cross streets and how far along they really are. near: the streets around it.\nexport const STREETS = Object.freeze({\n${Object.entries(PICK).map(([k, p]) => `  '${k}': ${JSON.stringify(route(p))},`).join('\n')}\n});`);
}

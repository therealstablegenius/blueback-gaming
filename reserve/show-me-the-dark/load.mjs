// Loads the live St. Louis rules with every reserve night wired in, in memory. Used by the reserve test and by reserve/lines.mjs.
import {readFileSync, readdirSync} from 'node:fs';
import {read, wire} from './wire.mjs';
export const ROOT = new URL('../../', import.meta.url), text = (f) => readFileSync(new URL(f, ROOT), 'utf8'), floor = (f) => text('axiom0-casino/floor/' + f), two = (n) => String(n).padStart(2, '0');
export const BUILT = readdirSync(new URL('./', import.meta.url)).map((f) => +/^stl-night-(\d+)\.js$/.exec(f)?.[1]).filter(Boolean).sort((a, b) => a - b);
const url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'), queen = url(floor('queen-core.js')), core = url(floor('heavell-core.js').replace("'./queen-core.js'", `'${queen}'`)), link = (s) => s.replace("'./queen-core.js'", `'${queen}'`).replace("'./heavell-core.js'", `'${core}'`), rules = url(link(floor('stl-core.js'))), full = (s) => link(s).replace("'./stl-core.js'", `'${rules}'`);
const night = (n) => url(full(text(`reserve/show-me-the-dark/stl-night-${two(n)}.js`)));
/** The live nights module, from these sources. */
export const nights = (src) => { let s = src.nights.replace(/^export \{ StlZone.*$/m, ''); for (const n of BUILT) s = s.replace(`'./stl-night-${two(n)}.js'`, `'${night(n)}'`); return import(url(full(s))); };
export const live = read(ROOT), after = BUILT.reduce(wire, live), C = await import(core), N = await nights(after), {clip} = await import(url(floor('kc-tour-lines.js'))), MODS = Object.fromEntries(await Promise.all(BUILT.map(async (n) => [n, await import(night(n))])));
/** What each reserve night says that nothing before it said: { night: { file name: { text, voice, speed, fire } } }. */
export async function lines() {
  const out = {}; let src = live, last = await nights(live), old = new Set(last.LINES.map(([, t]) => clip(t))); for (const n of BUILT) { if (src.nights.includes(`stl-night-${two(n)}`)) continue; src = wire(src, n); const M = await nights(src); out[n] = Object.fromEntries(M.LINES.filter(([, t]) => !old.has(clip(t))).map(([who, t]) => { if (!M.CAST[who]) throw Error('No voice for ' + who); return [clip(t), {text: t, ...M.CAST[who]}]; })); for (const k of Object.keys(out[n])) old.add(k); } return out;
}

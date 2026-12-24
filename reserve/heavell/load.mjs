// Loads the live HEAVELL rules with every reserve side chapter wired in, in memory. Used by the reserve test and by reserve/lines.mjs.
import {readFileSync} from 'node:fs';
import {BUILT, read, wire} from './wire.mjs';
export {BUILT};
export const ROOT = new URL('../../', import.meta.url), text = (f) => readFileSync(new URL(f, ROOT), 'utf8'), floor = (f) => text('axiom0-casino/floor/' + f), two = (n) => String(n).padStart(2, '0');
const url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'), queen = url(floor('queen-core.js')), core = url(floor('heavell-core.js').replace("'./queen-core.js'", `'${queen}'`)), ending = url(floor('heavell-ending.js'));
const side = (n) => url(text(`reserve/heavell/heavell-side-${two(n)}.js`).replace("'./queen-core.js'", `'${queen}'`).replace("'./heavell-core.js'", `'${core}'`));
/** heavell-lines.js, from these sources. */
export const words = (src) => { let s = src.sides; for (const n of BUILT) s = s.replace(`'./heavell-side-${two(n)}.js'`, `'${side(n)}'`); return import(url(src.lines.replace("'./heavell-core.js'", `'${core}'`).replace("'./heavell-ending.js'", `'${ending}'`).replace("'./heavell-sides.js'", `'${url(s)}'`))); };
export const live = read(ROOT), after = BUILT.reduce(wire, live), C = await import(core), L = await words(after), {clip} = await import(url(floor('kc-tour-lines.js'))), MODS = Object.fromEntries(await Promise.all(BUILT.map(async (n) => [n, await import(side(n))])));
/** What each side chapter says that nothing before it said: { chapter: { file name: { text, voice, speed, fire } } }. */
export async function lines() {
  const out = {}; let src = live; const old = new Set((await words(live)).LINES.map(([, t]) => clip(t))); for (const n of BUILT) { if (live.sides.includes(`heavell-side-${two(n)}.js`)) continue; src = wire(src, n); const M = await words(src); out[n] = Object.fromEntries(M.LINES.filter(([, t]) => !old.has(clip(t))).map(([who, t]) => { if (!M.CAST[who]) throw Error('No voice for ' + who); return [clip(t), {text: t, ...M.CAST[who], kbps: 48}]; })); for (const k of Object.keys(out[n])) old.add(k); } return out;
}

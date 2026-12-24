// The live Badly Broken words with every reserve side job wired in, in memory. Used by the reserve test and by reserve/lines.mjs.
import {readFileSync} from 'node:fs';
import {BUILT, read, released, wire} from './wire.mjs';
export {BUILT};
export const ROOT = new URL('../../', import.meta.url), text = (f) => readFileSync(new URL(f, ROOT), 'utf8'), floor = (f) => text('axiom0-casino/floor/' + f), two = (n) => String(n).padStart(2, '0'), url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
export const live = read(ROOT), after = BUILT.reduce(wire, live), CORE = url(floor('badly-core.js')), MODS = Object.fromEntries(await Promise.all(BUILT.map(async (n) => [n, await import(new URL(`./badly-job-${two(n)}.js`, import.meta.url))]))), {clip} = await import(url(floor('kc-tour-lines.js')));
/** badly-lines.js, from these sources. */
export const words = (src) => import(url(src.lines.replace("'./badly-core.js'", `'${CORE}'`).replace("'./badly-jobs.js'", () => `'${url(src.jobs.replace(/'\.\/(badly-job-\d+\.js)'/g, (_, f) => `'${url(text('reserve/badly-broken/' + f))}'`))}'`)));
/** What each job says that nothing before it said: { job: { file name: { text, voice, speed, fire } } }. */
export async function lines() {
  const out = {}; let src = live; const old = new Set((await words(live)).LINES.map(([, t]) => clip(t))); for (const n of BUILT) { if (released(live).includes(n)) continue; src = wire(src, n); const V = await words(src); out[n] = Object.fromEntries(V.LINES.filter(([, t]) => !old.has(clip(t))).map(([who, t, spoken]) => { if (!V.CAST[who]) throw Error('No voice for ' + who); return [clip(t), {text: spoken || t, ...V.CAST[who], kbps: 48}]; })); for (const k of Object.keys(out[n])) old.add(k); } return out;
}

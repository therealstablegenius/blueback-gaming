// The reserve Ales Circle tapes, and what each one says. Used by the reserve test and by reserve/lines.mjs.
import {readFileSync} from 'node:fs';
import {BUILT, read, released, wire} from './wire.mjs';
export {BUILT};
export const ROOT = new URL('../../', import.meta.url), text = (f) => readFileSync(new URL(f, ROOT), 'utf8'), two = (n) => String(n).padStart(2, '0'), live = read(ROOT), after = BUILT.reduce(wire, live);
export const MODS = Object.fromEntries(await Promise.all(BUILT.map(async (n) => [n, await import(new URL(`./ales-tape-${two(n)}.js`, import.meta.url))])));
/** { tape: { file name: { text, voice, speed, fire } } }, named the way the narrator looks them up. */
export async function lines() {
  const {name, aloud, castOf} = await import('../../deploy/narrate-lines.mjs'), out = {}, old = new Set(JSON.parse(text('axiom0-casino/floor/said.json')).said.split(' ')); for (const n of BUILT) { if (released(live).includes(n)) continue; /* released: voice/lines.json keeps its list */ out[n] = Object.fromEntries(MODS[n].LINES.filter(([, t]) => !old.has(name(t))).map(([who, t]) => [name(t), {text: aloud(t), ...castOf(who)}])); for (const k of Object.keys(out[n])) old.add(k); } return out;
}

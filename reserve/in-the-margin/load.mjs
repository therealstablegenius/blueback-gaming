// The reserve In the Margin expeditions, and what each one says. Used by the reserve test and by reserve/lines.mjs.
import {readFileSync} from 'node:fs';
import {BUILT, read, wire} from './wire.mjs';
export {BUILT};
/** Voices that belong to one page of the Ledger: never anybody real. */
const CAST = {LAMPLIGHTER: {voice: 'am_puck', speed: 0.9, fire: 1.2}, COLLECTOR: {voice: 'bm_fable', speed: 0.86, fire: 1.3}, SURVEYOR: {voice: 'bm_daniel', speed: 0.92, fire: 1.2}, CHAINMAN: {voice: 'am_echo', speed: 0.84, fire: 1.15}, WAYSIDE: {voice: 'bf_emma', speed: 0.88, fire: 1.25}};
export const ROOT = new URL('../../', import.meta.url), text = (f) => readFileSync(new URL(f, ROOT), 'utf8'), two = (n) => String(n).padStart(2, '0'), live = read(ROOT), after = BUILT.reduce(wire, live);
export const MODS = Object.fromEntries(await Promise.all(BUILT.map(async (n) => [n, await import(new URL(`./margin-exp-${two(n)}.js`, import.meta.url))])));
/** { expedition: { file name: { text, voice, speed, fire } } }, named the way margin-side.js looks them up. */
export async function lines() {
  const {name, aloud, castOf} = await import('../../deploy/narrate-lines.mjs'), out = {}, old = new Set(); for (const n of BUILT) { out[n] = Object.fromEntries(MODS[n].LINES.filter(([, t]) => !old.has(name(t))).map(([who, t]) => [name(t), {text: aloud(t), ...(CAST[who] || castOf(who))}])); for (const k of Object.keys(out[n])) old.add(k); } return out;
}

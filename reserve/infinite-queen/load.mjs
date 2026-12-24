// Loads the live Queen rules with every reserve challenge added, in memory. Used by the reserve test, by reserve/lines.mjs and by wire.mjs.
import {readFileSync} from 'node:fs';
import {BUILT, read, wire} from './wire.mjs';
export const ROOT = new URL('../../', import.meta.url), text = (f) => readFileSync(new URL(f, ROOT), 'utf8'), live = read(ROOT), after = BUILT.reduce(wire, live);
const url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'); export const Q = await import(url(after.core)), {clip} = await import(url(text('axiom0-casino/floor/kc-tour-lines.js')));
export const MODS = Object.fromEntries(await Promise.all(BUILT.map(async (n) => [n, await import(new URL(`./queen-level-${n}.js`, import.meta.url))]))); for (const n of BUILT) Q.addLevel(MODS[n]);
export const level = (n) => Q.LEVELS.find((l) => l.id === n);
/** Her two recorded speeches, which live in queen-voice/ under their own kind of name. */
export const own = (n) => [level(n).intro, level(n).outro].map(clip);
/** Everything each challenge says: her speeches, and the short words that come up while it is played. */
export async function lines() {
  const {name, aloud, castOf, harvest} = await import('../../deploy/narrate-lines.mjs'), her = castOf('ARRION'), out = {}; let src = live; const said = new Set(harvest('queen.js', live.page).map((l) => name(l.text)));
  for (const n of BUILT) { if (live.page.includes(`queen-level-${n}.js`)) continue; /* released: voice/lines.json keeps its list */ const next = wire(src, n), l = level(n), mine = [...harvest(`queen-level-${n}.js`, text(`reserve/infinite-queen/queen-level-${n}.js`)), ...harvest('queen.js', next.page)].map((q) => q.text).filter((t) => t !== l.intro && t !== l.outro && !said.has(name(t))); src = next; out[n] = Object.fromEntries([...[l.intro, l.outro].map((t) => [clip(t), {text: t, ...her}]), ...mine.map((t) => { said.add(name(t)); return [name(t), {text: aloud(t), ...her}]; })]); } return out;
}

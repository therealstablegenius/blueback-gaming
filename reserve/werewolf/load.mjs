// Loads the live werewolf engine with every reserve night wired in, from a scratch folder. Used by the reserve test and by reserve/lines.mjs.
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs'; import {tmpdir} from 'node:os'; import {join} from 'node:path'; import {pathToFileURL} from 'node:url';
import {NIGHTS, file, read, wire} from './wire.mjs';
export const ROOT = new URL('../../', import.meta.url), text = (f) => readFileSync(new URL(f, ROOT), 'utf8'), live = read(ROOT), after = NIGHTS.reduce((s, [c, n]) => wire(s, c, n), live);
export const MODS = Object.fromEntries(await Promise.all(NIGHTS.map(async ([c, n]) => [`${c}-${n}`, await import(new URL('./' + file(c, n), import.meta.url))])));
const dir = mkdtempSync(join(tmpdir(), 'wolf-')), three = new URL('node_modules/three/build/three.module.js', ROOT).href, done = new Set();
/** A floor module and everything it imports, as .mjs files (the floor folder is a CommonJS package to Node). */
function put(f) {
  if (done.has(f)) return; done.add(f); const own = {'truth-ave-city.js': after.city, 'werewolf-tour.js': after.tour, 'truth-ave-atlas.js': after.atlas}[f], night = /^werewolf-[a-z]{3}-night-\d+\.js$/.test(f);
  const src = own ?? text((night ? 'reserve/werewolf/' : 'axiom0-casino/floor/') + f); for (const m of src.matchAll(/(?:from |import\(|: )'\.\/([\w-]+)\.js'/g)) if (m[1] !== 'three.module') put(m[1] + '.js');
  writeFileSync(join(dir, f.replace(/\.js$/, '.mjs')), src.replaceAll("'./three.module.js'", `'${three}'`).replace(/'\.\/([\w-]+)\.js'/g, "'./$1.mjs'"));
}
export const floor = (f, q = '') => { put(f); return import(pathToFileURL(join(dir, f.replace(/\.js$/, '.mjs'))).href + q); };
/** The city the page would get at this address. */
let turn = Promise.resolve(); // one at a time: they share one globalThis.location
export const cityAt = (search) => (turn = turn.catch(() => {}).then(() => cityNow(search)));
async function cityNow(search) { const was = globalThis.location; globalThis.location = {search}; try { return (await floor('truth-ave-city.js', '?at=' + encodeURIComponent(search))).CITY; } finally { if (was === undefined) delete globalThis.location; else globalThis.location = was; } }
/** What each night says: { 'ldn-2': { file name: { text, voice, speed, fire } } }. */
export async function lines() {
  const {name, aloud, castOf} = await import('../../deploy/narrate-lines.mjs'), out = {}; for (const [k, m] of Object.entries(MODS)) { const [c, n] = k.split('-'), made = await cityAt(`?city=${c}&night=${n}`); out[k] = Object.fromEntries(m.lines(made.story.scripts).map((t) => [name(t), {text: aloud(t), ...castOf('HOWARD'), kbps: 40}])); } return out;
}

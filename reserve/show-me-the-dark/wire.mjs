// Puts reserve St. Louis nights into the live game's own files. Used three ways:
//   the reserve test wires a copy in memory and plays it;  a preview wires a copy of the repository;  the weekly release worker runs
//     node reserve/show-me-the-dark/wire.mjs 8 --write
// which edits axiom0-casino/floor/ and deploy/build-casino.mjs, and copies the night, its look and its recordings into place.
// After that the worker runs every test and the build. Nights have to go in in order, and from night 9 on each one also adds its name to the menu. Running it twice changes nothing.
import {copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('./', import.meta.url), two = (n) => String(n).padStart(2, '0');
export const FILES = Object.freeze({nights: 'axiom0-casino/floor/stl-nights.js', kit: 'axiom0-casino/floor/stl-kit.js', page: 'axiom0-casino/floor/heavell.js', build: 'deploy/build-casino.mjs', lines: 'deploy/stl-lines.mjs', test: 'test-stl-nights.mjs'});
const swap = (src, from, to, what) => { const n = src.split(from).length - 1; if (n !== 1) throw Error(`${what}: found ${n} places, expected 1. The live file has changed; update wire.mjs.`); return src.replace(from, () => to); };
/** The live sources, with night n in them. */
export function wire(src, n) {
  const N = two(n), out = {...src}, mod = `./stl-night-${N}.js`; if (src.nights.includes(mod)) return out;
  let s = swap(out.nights, "import { TOLLS, KNIT, LIT, SPARED } from './heavell-core.js';\n", `import { TOLLS, KNIT, LIT, SPARED } from './heavell-core.js';\nimport * as night${N} from '${mod}';\n`, 'nights import');
  s = swap(s, '\n]);\nexport const NAMES = [', `\n  night${N}.NIGHT,\n]);\nexport const NAMES = [`, 'end of NIGHTS'); s = swap(s, 'export const CAST = Object.freeze({ ', `export const CAST = Object.freeze({ ...night${N}.CAST, `, 'CAST'); s = swap(s, 'export const SHOUTS = Object.freeze([', `export const SHOUTS = Object.freeze([...night${N}.SHOUTS, `, 'SHOUTS');
  s = /export const EVENTS = Object\.freeze\(\{ /.test(s) ? swap(s, 'export const EVENTS = Object.freeze({ ', `export const EVENTS = Object.freeze({ ...night${N}.EVENTS, `, 'EVENTS') : swap(s, 'export const PROLOGUE = ', `export const EVENTS = Object.freeze({ ...night${N}.EVENTS });\nexport const PROLOGUE = `, 'PROLOGUE');
  /* after season one the menu needs each new name too; the first eight were there from the start */ if (n > 8) s = swap(s, "], KEY = 'stl-nights-v1'", `, night${N}.NIGHT.name], KEY = 'stl-nights-v1'`, 'NAMES'); out.nights = s;
  out.kit = swap(out.kit, "import { archGeometry } from './stl-landmarks.js';\n", `import { archGeometry } from './stl-landmarks.js';\nimport { look as look${N} } from './stl-look-${N}.js';\n`, 'kit import').trimEnd() + `\nlook${N}(StlZone, SETS, { THREE, M, O, lit, Bx, paint, words, rand, facade, tower, fuse, at4, wax, worldPBR });\n`;
  const hook = 'for (const [n, e] of Object.entries(STL?.EVENTS || {}))'; if (!out.page.includes(hook)) out.page = swap(out.page, '\nconst bump = (n) => {', `\n${hook} { EV[n] = () => { if (e.cue) cue(e.cue, 2.4); if (e.bump) bump(e.bump); if (e.sting) sting = e.sting; }; SOUND[n] = () => e.sound?.(snd); }\nconst bump = (n) => {`, 'page events');
  out.build = swap(out.build, "'stl-nights.js',", `'stl-nights.js','stl-night-${N}.js','stl-look-${N}.js',`, 'build list');
  /* the recorder and the live test load the nights from text, so they need the night's file put in the same way */ if (!out.lines.includes('stl-night-')) { out.lines = swap(out.lines, "\nexport const C = await import(core)", `\nconst night = (s) => s.replace(/'\\.\\/(stl-night-\\d+\\.js)'/g, (_, f) => \`'\${url(src(f).replace("'./queen-core.js'", \`'\${q}'\`).replace("'./stl-core.js'", \`'\${rules}'\`))}'\`);\nexport const C = await import(core)`, 'line loader'); out.lines = swap(out.lines, "N = await import(url(src('stl-nights.js')", "N = await import(url(night(src('stl-nights.js'))", 'line loader'); }
  /* its self-playing Howard doesn't know the reserve nights' rules. reserve/test plays those, with one who does. */ const all = 'for (const c of N.NIGHTS) for (const pick of [0, 1, 2])'; if (out.test.includes(all)) out.test = out.test.replace(all, 'for (const c of N.NIGHTS.slice(0, 7)) /* 8 on: reserve/test/show-me-the-dark.test.mjs */ for (const pick of [0, 1, 2])');
  return out;
}
export const read = (root) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, readFileSync(new URL(f, root), 'utf8')]));
/** Write night n into the repository at root. */
export function install(n, root = new URL('../../', HERE)) {
  const out = wire(read(root), n), floor = new URL('axiom0-casino/floor/', root), voice = new URL('stl-voice/', floor); mkdirSync(voice, {recursive: true});
  for (const f of [`stl-night-${two(n)}.js`, `stl-look-${two(n)}.js`]) copyFileSync(new URL(f, HERE), new URL(f, floor)); for (const f of readdirSync(new URL('voice/', HERE)).filter((x) => x.endsWith('.mp3'))) if (JSON.parse(readFileSync(new URL('voice/lines.json', HERE), 'utf8'))[n]?.includes(f.slice(0, -4))) copyFileSync(new URL('voice/' + f, HERE), new URL(f, voice));
  for (const [k, f] of Object.entries(FILES)) writeFileSync(new URL(f, root), out[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const n = +process.argv[2]; if (!(n > 0) || process.argv[3] !== '--write') { console.error('node reserve/show-me-the-dark/wire.mjs <night> --write'); process.exit(1); } install(n); console.log(`Night ${n} is in the live files. Now run the build and every test.`); }

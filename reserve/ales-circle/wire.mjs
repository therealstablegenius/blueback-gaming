// Puts reserve Ales Circle tapes into the live game's own files. Used three ways:
//   the reserve test wires a copy in memory;  a preview wires a copy of the repository;  the weekly release worker runs
//     node reserve/ales-circle/wire.mjs 1 --write
// The first release adds axiom0-casino/floor/ales-tapes.js (the list of tapes) and teaches the page ?tape=1. The eight chapters stay as they
// are: a tape has its own save. Release in order. Running it twice changes nothing. It fits beside reserve/black-salt/wire.mjs in either order.
import {copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('./', import.meta.url), two = (n) => String(n).padStart(2, '0');
export const FILES = Object.freeze({tapes: 'axiom0-casino/floor/ales-tapes.js', page: 'axiom0-casino/floor/ales-circle.js', html: 'axiom0-casino/floor/ales-circle.html', build: 'deploy/build-casino.mjs', voices: 'deploy/narrate-lines.mjs'});
const swap = (src, from, to, what) => { const n = src.split(from).length - 1; if (n !== 1) throw Error(`${what}: found ${n} places, expected 1. The live file has changed; update wire.mjs.`); return src.replace(from, () => to); };
const list = (ns) => `/** The tapes Marcus mailed, beside the eight chapters. Written by reserve/ales-circle/wire.mjs. */\n${ns.map((n) => `import { TAPE as t${n} } from './ales-tape-${two(n)}.js';\nimport { scenes as s${n} } from './ales-tape-scene-${two(n)}.js';`).join('\n')}\nexport const TAPES = Object.freeze([${ns.map((n) => `{ ...t${n}, scenes: s${n} }`).join(', ')}]);\n`;
export const released = (src) => [...src.tapes.matchAll(/ales-tape-(\d+)\.js/g)].map((m) => +m[1]);
/** The live sources, with tape n in them. */
export function wire(src, n) {
  const out = {...src}, have = released(src), N = two(n); if (have.includes(n)) return out; if (!have.length) first(out); out.tapes = list([...have, n]);
  out.build = swap(out.build, "'ales-core.js',", `'ales-core.js','ales-tape-${N}.js','ales-tape-scene-${N}.js',`, 'build list');
  out.voices = out.voices.replace(/const ALES_TAPES = \[(.*)\];/, (_, a) => `const ALES_TAPES = [${a ? a + ', ' : ''}await import('data:text/javascript;base64,' + Buffer.from(read('ales-tape-${N}.js')).toString('base64'))];`); return out;
}
/** Once only: room for tapes. */
function first(o) {
  let s = swap(o.page, "import * as O from './ales-models.js';\n", "import * as O from './ales-models.js';\nimport { TAPES } from './ales-tapes.js';\n", 'page import');
  s = swap(s, 'const act = (i, sub) => {', "const TAPE = TAPES.find((t) => t.id === +new URLSearchParams(location.search).get('tape')) || null;\nconst act = (i, sub) => { if (TAPE) { $('act').textContent = TAPE.titles[i]; return goal(sub); }", 'act');
  s = swap(s, "const G = start({ key: 'ales.chapter', chapters: CH, names: C.CHAPTERS,", "const PLAYS = TAPE ? TAPE.scenes({ THREE, LOW, STILL, O, C, W, eye, keys, g, rnd, lerp, NIGHT, DAWN, RIVER, UNDER, ROAD, HIGH, PLAY, weather, snd, say, goal, until, pause, extra, fade, drv, stage, at, road, woods, grass, beside, posts, chase, stand, walkable, touch, ground, water, rain, animateHuman, talk, ask, act, hint: (t) => { $('hint').textContent = t; }, end: (k) => { g.how = k; ending(TAPE.endings[k], G.memo); } }) : CH;\nif (TAPE) { $('intro').querySelector('h1').textContent = TAPE.name; const p = $('intro').querySelectorAll('p'); p[0].textContent = TAPE.blurb; p[1].textContent = TAPE.series + '. It has its own ending and its own save, and it changes nothing in the eight chapters.'; p[2].textContent = p[2].textContent.replace('20 minutes', '10 minutes'); $('enter').textContent = 'Play the tape'; document.title = TAPE.name + ' | Ales Circle | Blueback Gaming'; }\n$('intro').querySelector('.row').append(...(TAPE ? [Object.assign(document.createElement('a'), { className: 'b', href: '/ales-circle', textContent: 'The eight chapters' })] : []), ...TAPES.filter((t) => t !== TAPE).map((t) => Object.assign(document.createElement('a'), { className: 'b', href: '/casino-floor/ales-circle.html?tape=' + t.id, textContent: 'A tape: ' + t.name })));\nconst G = start({ key: TAPE ? 'ales.tape' + TAPE.id : 'ales.chapter', chapters: PLAYS, names: TAPE?.titles || C.CHAPTERS,", 'start'); o.page = s;
  o.html = swap(o.html, '<a class="fine" href="/privacy/ales-circle">Privacy</a>', '<span class="fine">Streets on the tapes \u00a9 <a class="fine" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></span> <a class="fine" href="/privacy/ales-circle">Privacy</a>', 'credit');
  o.build = swap(o.build, "'ales-core.js',", "'ales-core.js','ales-tapes.js',", 'build list');
  let v = swap(o.voices, '/** Everything the narrator can say: name', '/** Ales Circle tapes released from the reserve: each exports its LINES, [who, words]. */\nconst ALES_TAPES = [];\n/** Everything the narrator can say: name', 'narrator'); v = swap(v, "  return all;\n}\n/** How it's written", "  for (const e of ALES_TAPES) for (const [who, t] of e.LINES) put(t, who, 'ales-core.js');\n  return all;\n}\n/** How it's written", 'said()'); o.voices = swap(v, 'const LEAVE = /^(three|', 'const LEAVE = /^(three|ales-tape|', 'leave');
}
export const read = (root) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, existsSync(new URL(f, root)) ? readFileSync(new URL(f, root), 'utf8') : '']));
export const BUILT = readdirSync(HERE).map((f) => +/^ales-tape-(\d+)\.js$/.exec(f)?.[1]).filter(Boolean).sort((a, b) => a - b);
/** Write tape n into the repository at root. */
export function install(n, root = new URL('../../', HERE)) {
  const out = wire(read(root), n), floor = new URL('axiom0-casino/floor/', root), names = JSON.parse(readFileSync(new URL('voice/lines.json', HERE), 'utf8'))[n] || []; for (const f of [`ales-tape-${two(n)}.js`, `ales-tape-scene-${two(n)}.js`]) copyFileSync(new URL(f, HERE), new URL(f, floor));
  for (const x of names) copyFileSync(new URL(`voice/${x}.mp3`, HERE), new URL(`said-voice/${x}.mp3`, floor)); const said = new URL('said.json', floor), have = new Set(JSON.parse(readFileSync(said, 'utf8')).said.split(' ')); for (const x of names) have.add(x); writeFileSync(said, JSON.stringify({said: [...have].sort().join(' ')})); for (const [k, f] of Object.entries(FILES)) writeFileSync(new URL(f, root), out[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const n = +process.argv[2]; if (!BUILT.includes(n) || process.argv[3] !== '--write') { console.error('node reserve/ales-circle/wire.mjs <tape> --write'); process.exit(1); } install(n); console.log(`Tape ${n} is in the live files. Now run the build and every test.`); }

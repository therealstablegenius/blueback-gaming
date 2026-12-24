// Puts reserve Black Salt nights into the live game's own files. Used three ways:
//   the reserve test wires a copy in memory;  a preview wires a copy of the repository;  the weekly release worker runs
//     node reserve/black-salt/wire.mjs 1 --write
// The first release adds axiom0-casino/floor/salt-nights.js (the list of nights) and teaches the page ?night=1. The trilogy stays as it is:
// a night has its own save and never writes the trilogy's debt. Release in order. Running it twice changes nothing.
import {copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('./', import.meta.url), two = (n) => String(n).padStart(2, '0');
export const FILES = Object.freeze({nights: 'axiom0-casino/floor/salt-nights.js', page: 'axiom0-casino/floor/black-salt.js', html: 'axiom0-casino/floor/black-salt.html', build: 'deploy/build-casino.mjs', voices: 'deploy/narrate-lines.mjs'});
const swap = (src, from, to, what) => { const n = src.split(from).length - 1; if (n !== 1) throw Error(`${what}: found ${n} places, expected 1. The live file has changed; update wire.mjs.`); return src.replace(from, () => to); };
const list = (ns) => `/** Black Salt's nights of the drive, beside the trilogy. Written by reserve/black-salt/wire.mjs. */\n${ns.map((n) => `import { NIGHT as n${n} } from './salt-night-${two(n)}.js';\nimport { scenes as s${n} } from './salt-scene-${two(n)}.js';`).join('\n')}\nexport const NIGHTS = Object.freeze([${ns.map((n) => `{ ...n${n}, scenes: s${n} }`).join(', ')}]);\n`;
export const released = (src) => [...src.nights.matchAll(/salt-night-(\d+)\.js/g)].map((m) => +m[1]);
/** The live sources, with night n in them. */
export function wire(src, n) {
  const out = {...src}, have = released(src), N = two(n); if (have.includes(n)) return out; if (!have.length) first(out); out.nights = list([...have, n]);
  out.build = swap(out.build, "'salt-core.js',", `'salt-core.js','salt-night-${N}.js','salt-scene-${N}.js',`, 'build list');
  out.voices = out.voices.replace(/const SALT_NIGHTS = \[(.*)\];/, (_, a) => `const SALT_NIGHTS = [${a ? a + ', ' : ''}await import('data:text/javascript;base64,' + Buffer.from(read('salt-night-${N}.js')).toString('base64'))];`); return out;
}
/** Once only: room for nights. */
function first(o) {
  let s = swap(o.page, "import * as N from './noir-models.js';\n", "import * as N from './noir-models.js';\nimport { NIGHTS } from './salt-nights.js';\n", 'page import');
  s = swap(s, "KEY = 'salt.debt',", "DRIVE = NIGHTS.find((n) => n.id === +params.get('night')) || null, KEY = DRIVE ? 'salt.debt.night' + DRIVE.id : 'salt.debt',", 'save');
  s = swap(s, "let debt = new C.Debt(load());", "let debt = new C.Debt(load()); if (DRIVE) debt = new C.Debt();", 'debt');
  s = swap(s, "$('act').textContent = C.TITLES[PART][i];", "$('act').textContent = (DRIVE?.titles || C.TITLES[PART])[i];", 'act'); s = swap(s, 'const done = C.ENDINGS[k];', 'const done = (DRIVE?.endings || C.ENDINGS)[k];', 'endings'); s = swap(s, "$('onward').replaceChildren(...(PART < 3 ?", "$('onward').replaceChildren(...(DRIVE ? [Object.assign(document.createElement('a'), { className: 'b go', href: '/black-salt', textContent: 'The trilogy: Black Salt' })] : PART < 3 ?", 'onward');
  s = swap(s, 'const CH = [A, B, D][PART - 1];', "const CH = DRIVE ? DRIVE.scenes({ THREE, LOW, STILL, N, W, eye, g, rnd, lerp, turnTo, weather, NIGHT, ROAD, snd, goal, until, pause, extra, fade, stage, at, road, woods, grass, beside, stand, walkable, animateHuman, sedan, cabin, sitIn, ride, figures, plain, it, talk, ask, act, near, lookTo, show: SHOW, debt: () => debt, end }) : [A, B, D][PART - 1];", 'chapters');
  s = swap(s, "textContent: 'Part ' + n }))); void btn;", "textContent: 'Part ' + n })), ...NIGHTS.filter((n) => n !== DRIVE).map((n) => Object.assign(document.createElement('a'), { className: 'b', href: '/casino-floor/black-salt.html?night=' + n.id, textContent: 'A night of the drive: ' + n.name }))); if (DRIVE) { $('series').textContent = DRIVE.series; $('title').textContent = DRIVE.name; $('blurb').textContent = DRIVE.blurb; document.title = 'Black Salt: ' + DRIVE.name + ' | Blueback Gaming'; } void btn;", 'menu');
  s = swap(s, '[1, 2, 3].filter((n) => n !== PART)', '[1, 2, 3].filter((n) => DRIVE || n !== PART)', 'parts');
  s = swap(s, "key: 'salt.part' + PART, chapters: CH, names: C.TITLES[PART],", "key: DRIVE ? 'salt.night' + DRIVE.id : 'salt.part' + PART, chapters: CH, names: DRIVE?.titles || C.TITLES[PART],", 'start'); s = swap(s, 'if (!i && PART === 1) debt = new C.Debt();', 'if (!i && (DRIVE || PART === 1)) debt = new C.Debt();', 'each'); o.page = s;
  o.html = swap(o.html, '<a class="fine" href="/privacy/black-salt">Privacy</a>', '<span class="fine">Streets of the drive \u00a9 <a class="fine" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></span> <a class="fine" href="/privacy/black-salt">Privacy</a>', 'credit');
  o.build = swap(o.build, "'salt-core.js',", "'salt-core.js','salt-nights.js',", 'build list');
  let v = swap(o.voices, '/** Everything the narrator can say: name', '/** Black Salt nights released from the reserve: each exports its LINES, [who, words]. */\nconst SALT_NIGHTS = [];\n/** Everything the narrator can say: name', 'narrator'); v = swap(v, "  return all;\n}\n/** How it's written", "  for (const e of SALT_NIGHTS) for (const [who, t] of e.LINES) put(t, who, 'salt-core.js');\n  return all;\n}\n/** How it's written", 'said()'); v = swap(v, 'const LEAVE = /^(three|', 'const LEAVE = /^(three|salt-n|salt-scene|', 'leave'); o.voices = swap(v, "aloud = (t) => t.replace(", "aloud = (t) => t.replace(/Vide Poche/g, 'Veed Posh').replace(", 'aloud');
}
export const read = (root) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, existsSync(new URL(f, root)) ? readFileSync(new URL(f, root), 'utf8') : '']));
export const BUILT = readdirSync(HERE).map((f) => +/^salt-night-(\d+)\.js$/.exec(f)?.[1]).filter(Boolean).sort((a, b) => a - b);
/** Write night n into the repository at root. */
export function install(n, root = new URL('../../', HERE)) {
  const out = wire(read(root), n), floor = new URL('axiom0-casino/floor/', root), names = JSON.parse(readFileSync(new URL('voice/lines.json', HERE), 'utf8'))[n] || []; for (const f of [`salt-night-${two(n)}.js`, `salt-scene-${two(n)}.js`]) copyFileSync(new URL(f, HERE), new URL(f, floor));
  for (const x of names) copyFileSync(new URL(`voice/${x}.mp3`, HERE), new URL(`said-voice/${x}.mp3`, floor)); const said = new URL('said.json', floor), have = new Set(JSON.parse(readFileSync(said, 'utf8')).said.split(' ')); for (const x of names) have.add(x); writeFileSync(said, JSON.stringify({said: [...have].sort().join(' ')})); for (const [k, f] of Object.entries(FILES)) writeFileSync(new URL(f, root), out[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const n = +process.argv[2]; if (!BUILT.includes(n) || process.argv[3] !== '--write') { console.error('node reserve/black-salt/wire.mjs <night> --write'); process.exit(1); } install(n); console.log(`Night ${n} is in the live files. Now run the build and every test.`); }

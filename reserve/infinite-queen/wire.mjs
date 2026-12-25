// Puts reserve Queen challenges into the live game's own files. The reserve test wires a copy in memory; the weekly release worker runs
//   node reserve/infinite-queen/wire.mjs 10 --write
// queen-core.js only learns to take a challenge (addLevel): everything else that borrows its rules still sees nine. queen.js adds them.
// Challenges go in in order. Running it twice changes nothing.
import {copyFileSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('./', import.meta.url), F = 'axiom0-casino/floor/';
export const FILES = Object.freeze({core: F + 'queen-core.js', page: F + 'queen.js', html: F + 'queen.html', build: 'deploy/build-casino.mjs', lines: 'deploy/queen-lines.mjs', voices: 'deploy/narrate-lines.mjs', test: 'test-queen.mjs'});
export const BUILT = readdirSync(HERE).map((f) => +/^queen-level-(\d+)\.js$/.exec(f)?.[1]).filter(Boolean).sort((a, b) => a - b);
const swap = (src, from, to, what) => { const n = src.split(from).length - 1; if (n !== 1) throw Error(`${what}: found ${n} places, expected 1. The live file has changed; update wire.mjs.`); return src.replace(from, () => to); };
function engine(o) {
  if (o.core.includes('export const addLevel')) return o; o = {...o};
  let c = swap(o.core, 'export const LEVELS = Object.freeze([', 'export const LEVELS = [', 'LEVELS'); c = swap(c, '\n]);\nconst MODES = {', "\n];\n/** A challenge released later (queen-level-NN.js): it gets the parts it builds with, and may bring its own way to play a stage (stage.Play). */\nexport const addLevel = ({ level }) => { const l = level({ Foot, Drop, Lane, B, clear, seeded }); if (l.id !== LEVELS.length + 1) throw Error('Challenge ' + l.id + ' is out of order'); LEVELS.push(l); return l; };\nconst MODES = {", 'end of LEVELS');
  if (c.split('new MODES[s.mode](s, this)').length !== 3) throw Error('Game has changed; update wire.mjs.'); o.core = c.replaceAll('new MODES[s.mode](s, this)', 'new (s.Play || MODES[s.mode])(s, this)');
  let p = swap(o.page, "import { LEVELS, Game } from './queen-core.js';", "import { LEVELS, Game, addLevel } from './queen-core.js';", 'core import'); p = swap(p, "import { Zone, Hazards, foeMesh, foeMove, rideMesh } from './queen-kit.js';", "import { Zone, SETS, torch, Hazards, foeMesh, foeMove, rideMesh } from './queen-kit.js';", 'kit import');
  p = swap(p, "\nconst $ = (id) => document.getElementById(id), KEY = 'bb-queen-v1'", "\n/* challenges after the ninth */\nconst $ = (id) => document.getElementById(id), KEY = 'bb-queen-v1'", 'top');
  p = swap(p, "} catch { /* private window */ } const keep = ()", "} catch { /* private window */ } if (save.done && save.open < LEVELS.length) { save.open++; save.done = false; } /* a new challenge is out */ const keep = ()", 'save');
  p = swap(p, 'const last = l.id === LEVELS.length; $(\'end-e\').textContent = last ? \'End of Episode I\' : l.name; $(\'end-t\').textContent = last ? \'The city is hers tonight\'', 'const last = l.id === LEVELS.length, nine = l.id === 9; $(\'end-e\').textContent = nine ? \'End of Episode I\' : l.name; $(\'end-t\').textContent = nine ? \'The city is hers tonight\'', 'ending');
  p = swap(p, "last ? 'The Herald is down, but Malakor heard every bit of it. Episodes II and III are next.'", "last ? 'Malakor is still down there, and he is counting. More of the city is coming.' : nine ? `The Herald is down, but Malakor heard every bit of it. Next: ${LEVELS[l.id].name}, ${LEVELS[l.id].place}.`", 'ending words');
  p = swap(p, 'wave: ({ n }) => cue(`Wave ${n}`)', "herd: ({ warn }) => { if (warn) cue('The bricks are shaking. Get up high.', 2.2); else { cam.rumble(0.3); snd.hiss?.(1.6, 0.5, 260); } }, whistle: () => cue('He\\u2019s calling them. Make him come to you.', 2.4), wave: ({ n }) => cue(`Wave ${n}`)", 'events'); o.page = p;
  o.html = swap(o.html, 'Story by Howard Rice. <a href="/privacy/infinite-queen">Privacy</a>', 'Story by Howard Rice. Street maps \u00a9 OpenStreetMap contributors. <a href="/privacy/infinite-queen">Privacy</a>', 'credit');
  o.lines = swap(o.lines, "Q = await load('queen-core.js');", "Q = await load('queen-core.js'); /* released from the reserve */ for (const n of []) Q.addLevel(await load(`queen-level-${n}.js`));", 'queen lines');
  let v = swap(o.voices, "const skip = f === 'queen-core.js' ?", "const skip = /^queen-(core|level-\\d+)\\.js$/.test(f) ?", 'narrator skip'); o.voices = swap(v, "'queen-core.js': 'ARRION',", "'queen-core.js': 'ARRION', /* later challenges */", 'narrator voice'); return o;
}
/** Words and sounds the page needs for one challenge's own rule. */
const MORE = {11: (o) => { o.page = swap(o.page, "wave: ({ n }) => cue(`Wave ${n}`)", "dark: () => { cue('Get in the light', 1.6); snd.tone?.(58, 1.4, 0.4, 'sawtooth', 34); }, lampout: () => snd.hiss?.(0.25, 0.16, 2400), snuff: () => snd.tone?.(420, 0.5, 0.14, 'triangle', 90), blackout: () => { cam.rumble(0.25); snd.hiss?.(1.1, 0.5, 700); }, wave: ({ n }) => cue(`Wave ${n}`)", 'events 11'); },
  12: (o) => { o.page = swap(o.page, "wave: ({ n }) => cue(`Wave ${n}`)", "phone: () => cue('It\\u2019s ringing', 1.4), liar: () => cue('Two of them. Only one is real.', 1.8), bell: ({ d }) => { const v = Math.max(0.05, 0.3 - d * 0.009); snd.tone?.(1180, 0.34, v, 'triangle', 1160); snd.tone?.(940, 0.4, v * 0.8, 'triangle', 930); }, pickup: () => { cue('I\\u2019m here. Go on.', 1.4); snd.tone?.(440, 0.3, 0.16, 'sine', 660); }, wrongline: () => { cue('That wasn\\u2019t her.', 1.8); snd.tone?.(72, 1.3, 0.4, 'sawtooth', 40); cam.rumble(0.2); }, rangout: () => { cue('He put it through to something else.', 2); snd.tone?.(180, 0.9, 0.3, 'square', 60); }, patched: () => { snd.hiss?.(0.7, 0.35, 1900); cam.rumble(0.12); }, wave: ({ n }) => cue(`Wave ${n}`)", 'events 12'); }};
export function wire(src, n) {
  if (src.page.includes(`queen-level-${n}.js`)) return {...src}; const o = {...engine(src)}; MORE[n]?.(o);
  o.page = o.page.replace(/\n\/\* challenges after the ninth \*\/(.*)\n/, (_, a) => `\nimport * as level${n} from './queen-level-${n}.js';\nimport { look as look${n} } from './queen-look-${n}.js';\n/* challenges after the ninth */${a} addLevel(level${n}); look${n}(Zone, SETS, { THREE, torch, ...level${n} });\n`);
  o.build = swap(o.build, "'queen-core.js',", `'queen-core.js','queen-level-${n}.js','queen-look-${n}.js',`, 'build list');
  o.lines = o.lines.replace(/for \(const n of \[(.*?)\]\)/, (_, a) => `for (const n of [${a ? a + ', ' : ''}${n}])`);
  o.voices = o.voices.replace(' /* later challenges */', ` 'queen-level-${n}.js': 'ARRION', /* later challenges */`);
  o.test = o.test.replace(/(Object\.keys\(lines\)\.length, )(\d+)/, (_, a, b) => a + (+b + 2)); return o;
}
export const read = (root) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, readFileSync(new URL(f, root), 'utf8')]));
export async function install(n, root = new URL('../../', HERE)) {
  const {own: speeches} = await import('./load.mjs'), hers = speeches(n), out = wire(read(root), n), floor = new URL(F, root), kept = JSON.parse(readFileSync(new URL('voice/lines.json', HERE), 'utf8')); for (const f of [`queen-level-${n}.js`, `queen-look-${n}.js`]) copyFileSync(new URL(f, HERE), new URL(f, floor));
  const said = new URL('said.json', floor), have = new Set(JSON.parse(readFileSync(said, 'utf8')).said.split(' ')); for (const x of kept[n]) { const own = hers.includes(x); copyFileSync(new URL(`voice/${x}.mp3`, HERE), new URL(`${own ? 'queen' : 'said'}-voice/${x}.mp3`, floor)); if (!own) have.add(x); } writeFileSync(said, JSON.stringify({said: [...have].sort().join(' ')}));
  for (const [k, f] of Object.entries(FILES)) writeFileSync(new URL(f, root), out[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const n = +process.argv[2]; if (!BUILT.includes(n) || process.argv[3] !== '--write') { console.error('node reserve/infinite-queen/wire.mjs <challenge> --write'); process.exit(1); } install(n).then(() => console.log(`Challenge ${n} is in the live files. Now run the build and every test.`)); }

// Puts reserve Truth Ave episodes into the live game's own files. The reserve test wires a copy in memory; the weekly release worker runs
//   node reserve/truth-ave/wire.mjs 11 --write
// which adds the episode to the end of the mission list, tells the narrator about its lines, and copies the file and its recordings
// into place. Then the worker runs every test and the build. Running it twice changes nothing.
import {copyFileSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('./', import.meta.url);
export const FILES = Object.freeze({jobs: 'axiom0-casino/floor/prospect-core.js', voices: 'deploy/narrate-lines.mjs'});
export const file = (n) => readdirSync(HERE).find((f) => f.startsWith(`episode-${String(n).padStart(3, '0')}-`) && f.endsWith('.js'));
const swap = (src, from, to, what) => { const n = src.split(from).length - 1; if (n !== 1) throw Error(`${what}: found ${n} places, expected 1. The live file has changed; update wire.mjs.`); return src.replace(from, () => to); };
export function wire(src, n) {
  const f = file(n), out = {...src}; if (!f) throw Error('No reserve episode ' + n); if (src.jobs.includes(f)) return out;
  let s = swap(out.jobs, "\nexport const SAVE_KEY = ", `\nimport { EPISODE_JOB as episode${n} } from '../../truth-ave-episodes/${f}';\nexport const SAVE_KEY = `, 'import');
  const list = /\.\.\.\[(episode1, [^\]]*)\]/.exec(s); if (!list) throw Error('The episode list has moved; update wire.mjs.'); out.jobs = swap(s, list[0], `...[${list[1]}, episode${n}]`, 'episode list');
  let v = out.voices; const mark = '/** Truth Ave episodes released from the reserve: each exports its LINES. */'; if (!v.includes(mark)) { v = swap(v, '/** Everything the narrator can say: name', `${mark}\nconst EPISODES = [];\n/** Everything the narrator can say: name`, 'narrator'); v = swap(v, "  return all;\n}\n/** How it's written", "  for (const e of EPISODES) for (const t of e.LINES) put(t, '', 'prospect-core.js');\n  return all;\n}\n/** How it's written", 'said()'); }
  out.voices = v.replace(/const EPISODES = \[(.*)\];/, (_, a) => `const EPISODES = [${a ? a + ', ' : ''}await import('../truth-ave-episodes/${f}')];`); return out;
}
export const read = (root) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, readFileSync(new URL(f, root), 'utf8')]));
export function install(n, root = new URL('../../', HERE)) {
  const out = wire(read(root), n), floor = new URL('axiom0-casino/floor/', root), names = JSON.parse(readFileSync(new URL('voice/lines.json', HERE), 'utf8'))[n] || []; copyFileSync(new URL(file(n), HERE), new URL('truth-ave-episodes/' + file(n), root));
  for (const x of names) copyFileSync(new URL(`voice/${x}.mp3`, HERE), new URL(`said-voice/${x}.mp3`, floor)); const said = new URL('said.json', floor), have = new Set(JSON.parse(readFileSync(said, 'utf8')).said.split(' ')); for (const x of names) have.add(x); writeFileSync(said, JSON.stringify({said: [...have].sort().join(' ')}));
  for (const [k, f] of Object.entries(FILES)) writeFileSync(new URL(f, root), out[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const n = +process.argv[2]; if (!(n > 0) || process.argv[3] !== '--write') { console.error('node reserve/truth-ave/wire.mjs <episode> --write'); process.exit(1); } install(n); console.log(`Episode ${n} is in the live files. Now run the build and every test.`); }

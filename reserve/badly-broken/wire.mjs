// Puts reserve Badly Broken side jobs into the live game's own files. Used three ways:
//   the reserve test wires a copy in memory;  a preview wires a copy of the repository;  the weekly release worker runs
//     node reserve/badly-broken/wire.mjs 1 --write
// The first release adds badly-jobs.js (rules and words) and badly-job-scenes.js, and teaches the page ?job=1. The six chapters stay as they are:
// a job has its own save. Release in order. Running it twice changes nothing.
import {copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('./', import.meta.url), two = (n) => String(n).padStart(2, '0');
export const FILES = Object.freeze({jobs: 'axiom0-casino/floor/badly-jobs.js', scenes: 'axiom0-casino/floor/badly-job-scenes.js', page: 'axiom0-casino/floor/badly-broken.js', html: 'axiom0-casino/floor/badly-broken.html', lines: 'axiom0-casino/floor/badly-lines.js', build: 'deploy/build-casino.mjs', loader: 'deploy/badly-lines.mjs'});
const swap = (src, from, to, what) => { const n = src.split(from).length - 1; if (n !== 1) throw Error(`${what}: found ${n} places, expected 1. The live file has changed; update wire.mjs.`); return src.replace(from, () => to); };
const jobs = (ns) => `/** Badly Broken's side jobs, from before chapter one. Written by reserve/badly-broken/wire.mjs. */\n${ns.map((n) => `import * as j${n} from './badly-job-${two(n)}.js';`).join('\n')}\nexport const JOBS = Object.freeze([${ns.map((n) => `{ ...j${n}.JOB, lines: j${n}.LINES, cast: j${n}.CAST }`).join(', ')}]);\n`;
const scenes = (ns) => `/** How each side job is drawn. Written by reserve/badly-broken/wire.mjs. */\n${ns.map((n) => `import { scenes as s${n} } from './badly-scene-${two(n)}.js';`).join('\n')}\nexport const JOB_SCENES = Object.freeze({ ${ns.map((n) => `${n}: s${n}`).join(', ')} });\n`;
export const released = (src) => [...src.jobs.matchAll(/badly-job-(\d+)\.js/g)].map((m) => +m[1]);
/** The live sources, with job n in them. */
export function wire(src, n) {
  const out = {...src}, have = released(src), N = two(n); if (have.includes(n)) return out; if (!have.length) first(out); out.jobs = jobs([...have, n]); out.scenes = scenes([...have, n]);
  out.build = swap(out.build, "'badly-core.js',", `'badly-core.js','badly-job-${N}.js','badly-scene-${N}.js',`, 'build list'); return out;
}
/** Once only: room for side jobs. */
function first(o) {
  let s = swap(o.page, "beside, posts, chase, stand, inTruck, start,", "beside, posts, chase, stand, walkable, touch, inTruck, start,", 'kit import');
  s = swap(s, "import * as N from './noir-models.js';\n", "import * as N from './noir-models.js';\nimport { JOBS } from './badly-jobs.js';\nimport { JOB_SCENES } from './badly-job-scenes.js';\nconst JOB = JOBS.find((j) => j.id === +new URLSearchParams(location.search).get('job')) || null;\n", 'page import');
  s = swap(s, "KEY = 'badly.run';", "KEY = JOB ? 'badly.run.job' + JOB.id : 'badly.run';", 'save');
  s = swap(s, "$('act').textContent = C.CHAPTERS[i];", "$('act').textContent = (JOB?.titles || C.CHAPTERS)[i];", 'act'); s = swap(s, 'vo.aside(chapterLine(i));', "vo.aside(JOB ? JOB.titles[i] + '.' : chapterLine(i));", 'chapter name');
  s = swap(s, "const G = start({ key: 'badly.chapter', chapters: CH, names: C.CHAPTERS,", "const endJob = (k) => { try { localStorage.removeItem(KEY); } catch { /* private window */ } $('cue').textContent = ''; g.how = k; ending(JOB.endings[k], G.memo); };\nconst PLAYS = JOB ? JOB_SCENES[JOB.id]({ THREE, LOW, STILL, N, W, eye, g, rnd, lerp, weather, NIGHT, DAWN, ROAD, snd, say, goal, until, pause, extra, fade, drv, stage, at, road, woods, grass, beside, posts, chase, stand, walkable, touch, water, animateHuman, Wheels, sedan, pickup, talk, ask, act, cues: (m) => { mods = m; }, fire, hint: (t) => { $('hint').textContent = t; }, run: () => run, end: endJob }) : CH;\nif (JOB) { $('intro').querySelector('h1').textContent = JOB.name; const p = $('intro').querySelectorAll('p'); p[0].textContent = JOB.blurb; p[1].textContent = JOB.series + '. It has its own ending and its own save, and it changes nothing in the six chapters.'; p[2].textContent = p[2].textContent.replace('30 minutes', '10 minutes'); document.title = JOB.name + ' | Badly Broken | Blueback Gaming'; }\n$('intro').querySelector('.row').append(...(JOB ? [Object.assign(document.createElement('a'), { className: 'b', href: '/badly-broken', textContent: 'The six chapters' })] : []), ...JOBS.filter((j) => j !== JOB).map((j) => Object.assign(document.createElement('a'), { className: 'b', href: '/casino-floor/badly-broken.html?job=' + j.id, textContent: 'The time before that: ' + j.name })));\nconst G = start({ key: JOB ? 'badly.job' + JOB.id : 'badly.chapter', chapters: PLAYS, names: JOB?.titles || C.CHAPTERS,", 'start'); o.page = s;
  o.html = swap(o.html, '<a class="fine" href="/privacy/badly-broken">Privacy</a>', '<span class="fine">Streets of the side jobs \u00a9 <a class="fine" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></span> <a class="fine" href="/privacy/badly-broken">Privacy</a>', 'credit');
  let l = swap(o.lines, "ENDINGS, CHAPTERS, cue } from './badly-core.js';\n", "ENDINGS, CHAPTERS, cue } from './badly-core.js';\nimport { JOBS } from './badly-jobs.js';\n", 'lines import'); l = swap(l, 'export const CAST = Object.freeze({ ', 'export const CAST = Object.freeze({ ...Object.assign({}, ...JOBS.map((j) => j.cast)), ', 'cast');
  l = swap(l, "['', endLine(e)]),\n]);", "['', endLine(e)]),\n  ...JOBS.flatMap((j) => [...j.lines, ...j.asks.flatMap(([who, text, picks]) => [[who, text], ['', choiceLine(picks)]]), ...j.titles.map((t) => ['', t + '.']), ...Object.values(j.endings).map((e) => ['', endLine(e)])]),\n]);", 'lines'); o.lines = l;
  o.build = swap(o.build, "'badly-core.js',", "'badly-core.js','badly-jobs.js','badly-job-scenes.js',", 'build list');
  /* the recorder and the live test load the words from text */ o.loader = swap(o.loader, "`'${url(src('badly-core.js'))}'`)", "`'${url(src('badly-core.js'))}'`).replace(\"'./badly-jobs.js'\", `'${url(src('badly-jobs.js').replace(/'\\.\\/(badly-job-\\d+\\.js)'/g, (_, f) => `'${url(src(f))}'`))}'`)", 'loader');
}
export const read = (root) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, existsSync(new URL(f, root)) ? readFileSync(new URL(f, root), 'utf8') : '']));
export const BUILT = readdirSync(HERE).map((f) => +/^badly-job-(\d+)\.js$/.exec(f)?.[1]).filter(Boolean).sort((a, b) => a - b);
/** Write job n into the repository at root. */
export function install(n, root = new URL('../../', HERE)) {
  const out = wire(read(root), n), floor = new URL('axiom0-casino/floor/', root); for (const f of [`badly-job-${two(n)}.js`, `badly-scene-${two(n)}.js`]) copyFileSync(new URL(f, HERE), new URL(f, floor));
  for (const x of JSON.parse(readFileSync(new URL('voice/lines.json', HERE), 'utf8'))[n] || []) copyFileSync(new URL(`voice/${x}.mp3`, HERE), new URL(`badly-voice/${x}.mp3`, floor)); for (const [k, f] of Object.entries(FILES)) writeFileSync(new URL(f, root), out[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const n = +process.argv[2]; if (!BUILT.includes(n) || process.argv[3] !== '--write') { console.error('node reserve/badly-broken/wire.mjs <job> --write'); process.exit(1); } install(n); console.log(`Job ${n} is in the live files. Now run the build and every test.`); }

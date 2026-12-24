// Puts reserve In the Margin expeditions into the live game's own files. Used three ways:
//   the reserve test wires a copy in memory;  reserve/in-the-margin/play.mjs plays a wired copy in a browser;  the weekly release worker runs
//     node reserve/in-the-margin/wire.mjs 1 --write
// The first release adds js/expeditions.js (the list) and js/margin-side.js, and a shelf of side expeditions under the nine mountains. The
// mountains stay as they are: a side expedition has its own save and stamps nothing. Release in order. Running it twice changes nothing.
// In the Margin has its own site and its own worker (.github/workflows/in-the-margin.yml): a push that touches in-the-margin/ plays it, then deploys it.
import {copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const HERE = new URL('./', import.meta.url), two = (n) => String(n).padStart(2, '0');
export const FILES = Object.freeze({list: 'in-the-margin/game/js/expeditions.js', main: 'in-the-margin/game/js/main.js', climb: 'in-the-margin/game/js/expedition.js', html: 'in-the-margin/game/index.html'});
const swap = (src, from, to, what) => { const n = src.split(from).length - 1; if (n !== 1) throw Error(`${what}: found ${n} places, expected 1. The live file has changed; update wire.mjs.`); return src.replace(from, () => to); };
const list = (ns) => `/** The side expeditions, from the back of the Ledger. Written by reserve/in-the-margin/wire.mjs. */\n${ns.map((n) => `import { EXPEDITION as e${n} } from './margin-exp-${two(n)}.js';\nimport { scene as s${n} } from './margin-exp-scene-${two(n)}.js';`).join('\n')}\nexport const EXPEDITIONS = Object.freeze([${ns.map((n) => `{ ...e${n}, scene: s${n} }`).join(', ')}]);\n`;
export const released = (src) => [...src.list.matchAll(/margin-exp-(\d+)\.js/g)].map((m) => +m[1]);
/** The live sources, with expedition n in them. */
export function wire(src, n) { const out = {...src}, have = released(src); if (have.includes(n)) return out; if (!have.length) first(out); out.list = list([...have, n]); return out; }
/** Once only: room for side expeditions. */
function first(o) {
  let m = swap(o.main, 'import { initMusic } from "./music.js";\n', 'import { initMusic } from "./music.js";\nimport { EXPEDITIONS } from "./expeditions.js";\nimport { sideBoard } from "./margin-side.js";\n', 'main import');
  o.main = swap(m, '  const mb = document.getElementById("btn-mute");\n', '  sideBoard(EXPEDITIONS, (side) => {\n    showScreen("game"); audio.ensure(); if (window.__stopNarrate) window.__stopNarrate();\n    if (mission) mission.dispose();\n    mission = startExpedition({ audio, startSector: side.sector, side });\n  });\n  const mb = document.getElementById("btn-mute");\n', 'side board');
  let s = swap(o.climb, 'import { Minds } from "./minds.js";\n', 'import { Minds } from "./minds.js";\nimport { begin } from "./margin-side.js";\n', 'climb import');
  s = swap(s, 'startExpedition({ audio, startSector = 1, onExit, onSummit })', 'startExpedition({ audio, startSector = 1, onExit, onSummit, side = null })', 'signature');
  s = swap(s, '  scene.add(new THREE.AmbientLight(0x8899bb, 0.55));\n', '  const ambient = new THREE.AmbientLight(0x8899bb, 0.55); scene.add(ambient);\n', 'ambient light');
  s = swap(s, 'if (p.captured && !thisRun.has(no)) {', 'if (!side && p.captured && !thisRun.has(no)) {', 'stamps');
  s = swap(s, '    if (draw) renderer.render(scene, camera);\n', '    if (sideRun) sideRun.step(dt, { input, foot: !vehicles.driving && !paraglider.deployed && !traversal.isClimbing && traversal.grappleState === "IDLE" && !rappel.isRappelling });\n    if (draw) renderer.render(scene, camera);\n', 'step');
  s = swap(s, '  frame();\n\n  return {\n', '  const sideRun = side ? begin(side, { THREE, scene, camera, field, player, audio, sun, ambient, terrain: terrainMat, weather, beacons: beaconsModule, ecosystem }) : null; hook.side = sideRun;\n  frame();\n\n  return {\n', 'begin');
  o.climb = swap(s, '      disposed = true; window.InTheMargin = null; minds.save();\n', '      disposed = true; window.InTheMargin = null; minds.save(); if (sideRun) sideRun.dispose();\n', 'dispose');
  o.html = swap(o.html, '  <div id="mission-board" class="board"></div>\n', '  <div id="mission-board" class="board"></div>\n\n  <h2 class="board-title">FROM THE BACK OF THE LEDGER: SIDE EXPEDITIONS</h2>\n  <div id="side-board" class="board"></div>\n  <p class="mono fine center">They stamp no mountain. Streets \u00a9 <a style="color:inherit" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p>\n', 'shelf');
}
export const read = (root) => Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, existsSync(new URL(f, root)) ? readFileSync(new URL(f, root), 'utf8') : '']));
export const BUILT = readdirSync(HERE).map((f) => +/^margin-exp-(\d+)\.js$/.exec(f)?.[1]).filter(Boolean).sort((a, b) => a - b);
/** Write expedition n into the repository (or a copy of in-the-margin/) at root. */
export function install(n, root = new URL('../../', HERE)) {
  const out = wire(read(root), n), game = new URL('in-the-margin/game/', root), voices = new URL('assets/side-voice/', game), names = JSON.parse(readFileSync(new URL('voice/lines.json', HERE), 'utf8'))[n] || []; for (const f of ['margin-side.js', `margin-exp-${two(n)}.js`, `margin-exp-scene-${two(n)}.js`]) copyFileSync(new URL(f, HERE), new URL('js/' + f, game));
  mkdirSync(voices, {recursive: true}); for (const x of names) copyFileSync(new URL(`voice/${x}.mp3`, HERE), new URL(x + '.mp3', voices)); for (const [k, f] of Object.entries(FILES)) writeFileSync(new URL(f, root), out[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const n = +process.argv[2]; if (!BUILT.includes(n) || process.argv[3] !== '--write') { console.error('node reserve/in-the-margin/wire.mjs <expedition> --write'); process.exit(1); } install(n); console.log(`Expedition ${n} is in the live files. Now run reserve/in-the-margin/play.mjs, in-the-margin/tests and every other test.`); }

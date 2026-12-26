// Prints { file name: words } for every line Queen Arrion says. Record: node deploy/queen-lines.mjs > lines.json && python3 deploy/tour-voice.py lines.json <models> queen-voice af_bella
import {readFileSync} from 'node:fs';
const load = (f) => import('data:text/javascript;base64,' + readFileSync(new URL('../axiom0-casino/floor/' + f, import.meta.url)).toString('base64'));
const L = await load('kc-tour-lines.js'), Q = await load('queen-core.js'); /* released from the reserve */ for (const n of [10, 11, 12]) Q.addLevel(await load(`queen-level-${n}.js`));
export const lines = Object.fromEntries(Q.LEVELS.flatMap((l) => [l.intro, l.outro]).map((t) => [L.clip(t), t]));
if (process.argv[1]?.endsWith('queen-lines.mjs')) console.log(JSON.stringify(lines, null, 1));

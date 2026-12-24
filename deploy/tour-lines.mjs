// Prints { file name: words } for every line Ezmerelda says on the tour. See deploy/tour-voice.py.
import {readFileSync} from 'node:fs';
const load = (f) => import('data:text/javascript;base64,' + readFileSync(new URL('../axiom0-casino/floor/' + f, import.meta.url)).toString('base64'));
const L = await load('kc-tour-lines.js'), D = await load('kc-tour-data.js');
export const lines = Object.fromEntries(L.allLines([...D.HISTORY, ...D.GUIDE].filter((p) => p.at)).map((t) => [L.clip(t), t]));
if (process.argv[1]?.endsWith('tour-lines.mjs')) console.log(JSON.stringify(lines, null, 1));

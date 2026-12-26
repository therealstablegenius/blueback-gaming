// Prints { file name: { text, voice, speed, radio } } for everything HEAVELL says. node deploy/heavell-lines.mjs > lines.json && python3 deploy/tour-voice.py lines.json <models> heavell-voice am_onyx
import {readFileSync, writeFileSync} from 'node:fs';
const src = (f) => readFileSync(new URL('../axiom0-casino/floor/' + f, import.meta.url), 'utf8'), url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'), q = url(src('queen-core.js')), core = url(src('heavell-core.js').replace("'./queen-core.js'", `'${q}'`));
const side = (s) => s.replace(/'\.\/(heavell-side-\d+\.js)'/g, (_, f) => `'${url(src(f).replace("'./queen-core.js'", `'${q}'`).replace("'./heavell-core.js'", `'${core}'`))}'`);
const {clip} = await import(url(src('kc-tour-lines.js'))), L = await import(url(src('heavell-lines.js').replace("'./heavell-sides.js'", `'${url(side(src('heavell-sides.js')))}'`).replace("'./heavell-ending.js'", `'${url(src('heavell-ending.js'))}'`).replace("'./heavell-core.js'", `'${core}'`)));
export const C = await import(core), {LINES, CAST, VOICED} = L, files = Object.fromEntries(LINES.map(([who, text]) => [clip(text), {text, ...CAST[who]}]));
export const E = await import(url(src('heavell-ending.js')));
if (process.argv[1]?.endsWith('heavell-lines.mjs')) writeFileSync(1, JSON.stringify(files, null, 1));

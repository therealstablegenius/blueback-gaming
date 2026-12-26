// Prints { file name: { text, voice, speed, radio } } for everything the St. Louis nights say. node deploy/stl-lines.mjs > lines.json && python3 deploy/tour-voice.py lines.json <models> stl-voice am_onyx
import {readFileSync, writeFileSync} from 'node:fs';
const src = (f) => readFileSync(new URL('../axiom0-casino/floor/' + f, import.meta.url), 'utf8'), url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'), q = url(src('queen-core.js')), core = url(src('heavell-core.js').replace("'./queen-core.js'", `'${q}'`)), rules = url(src('stl-core.js').replace("'./heavell-core.js'", `'${core}'`).replace("'./queen-core.js'", `'${q}'`));
const {clip} = await import(url(src('kc-tour-lines.js')));
const night = (s) => s.replace(/'\.\/(stl-night-\d+\.js)'/g, (_, f) => `'${url(src(f).replace("'./queen-core.js'", `'${q}'`).replace("'./stl-core.js'", `'${rules}'`))}'`);
export const C = await import(core), N = await import(url(night(src('stl-nights.js')).replace(/^export \{ StlZone.*$/m, '').replace("'./queen-core.js'", `'${q}'`).replace("'./stl-core.js'", `'${rules}'`).replace("'./heavell-core.js'", `'${core}'`))), files = Object.fromEntries(N.LINES.map(([who, text]) => [clip(text), {text, ...N.CAST[who]}]));
export const W = (await import(url(src('local-city-streets.js')))).localCityWays.stl;
if (process.argv[1]?.endsWith('stl-lines.mjs')) writeFileSync(1, JSON.stringify(files, null, 1));

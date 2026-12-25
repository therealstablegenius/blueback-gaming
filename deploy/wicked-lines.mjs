// Prints { file name: { text, voice, speed, fire, radio, kbps, hz } } for everything Wicked Cricket says.
//   node deploy/wicked-lines.mjs > lines.json && python3 deploy/tour-voice.py lines.json <Kokoro models> wicked-voice am_onyx
import {readFileSync, writeFileSync} from 'node:fs';
const src = (f) => readFileSync(new URL('../axiom0-casino/floor/' + f, import.meta.url), 'utf8'), url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64'), use = (s, m) => Object.entries(m).reduce((t, [k, v]) => t.split(`'./${k}'`).join(`'${v}'`), s);
const m = {}; m['queen-core.js'] = url(src('queen-core.js')); m['heavell-core.js'] = url(use(src('heavell-core.js'), m)); m['stl-core.js'] = url(use(src('stl-core.js'), m)); m['wicked-core.js'] = url(use(src('wicked-core.js'), m)); m['wicked-streets.js'] = url(src('wicked-streets.js')); m['wicked-levels.js'] = url(use(src('wicked-levels.js'), m)); m['wicked-book.js'] = url(src('wicked-book.js'));
const {clip} = await import(url(src('kc-tour-lines.js')));
export const Q = await import(m['queen-core.js']), C = await import(m['heavell-core.js']), W = await import(m['wicked-core.js']), N = await import(url(use(src('wicked.js').replace(/^export \{ WickedZone.*$/m, ''), m))), files = Object.fromEntries(N.LINES.map(([who, text]) => [clip(text), {text, ...N.CAST[who]}]));
if (process.argv[1]?.endsWith('wicked-lines.mjs')) writeFileSync(1, JSON.stringify(files, null, 1));

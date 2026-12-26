// Prints { file name: { text, voice, speed, radio, kbps } } for everything Badly Broken says. See axiom0-casino/floor/badly-lines.js.
import {readFileSync, writeFileSync} from 'node:fs';
const src = (f) => readFileSync(new URL('../axiom0-casino/floor/' + f, import.meta.url), 'utf8'), url = (s) => 'data:text/javascript;base64,' + Buffer.from(s).toString('base64');
const {clip} = await import(url(src('kc-tour-lines.js'))), B = await import(url(src('badly-lines.js').replace("'./badly-core.js'", `'${url(src('badly-core.js'))}'`).replace("'./badly-jobs.js'", `'${url(src('badly-jobs.js').replace(/'\.\/(badly-job-\d+\.js)'/g, (_, f) => `'${url(src(f))}'`))}'`)));
export const {LINES, CAST, VOICED, ASKS, choiceLine} = B, files = Object.fromEntries(LINES.map(([who, text, spoken, small]) => [clip(text), {text: spoken || text, ...CAST[who], kbps: small ? 40 : 64}]));
if (process.argv[1]?.endsWith('badly-lines.mjs')) writeFileSync(1, JSON.stringify(files, null, 1));

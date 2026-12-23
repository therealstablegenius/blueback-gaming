// What Sexchun 8 says, for recording: node deploy/radio-lines.mjs > lines.json && python3 deploy/tour-voice.py lines.json <models> sexchun8-voice am_fenrir
import {readFileSync} from 'node:fs';
const src = readFileSync(new URL('../axiom0-casino/floor/sexchun8-lines.js', import.meta.url)); // the floor folder isn't marked as modules, so load it as one
export const {clips, LINES} = await import('data:text/javascript;base64,' + src.toString('base64'));
export const spoken = (t) => t.replace(/Sexchun 8/g, 'Section Eight').replace(/Tech N9ne/g, 'Tech Nine').replace(/\bCES Cru/g, 'Sess Crew').replace(/E-40/g, 'E Forty').replace(/UGK/g, 'U G K').replace(/KC /g, 'K C ').replace(/Krizz Kaliko/g, 'Kriss Kaliko').replace(/Monáe/g, 'Monay').replace(/Boosie/g, 'Boozy').replace(/27th/g, 'Twenty-seventh').replace(/\bDJ\b/g, 'D J');
if (process.argv[1]?.endsWith('radio-lines.mjs')) console.log(JSON.stringify(Object.fromEntries(Object.entries(clips()).map(([k, t]) => [k, {text: spoken(t), speed: 1.02}])), null, 1));

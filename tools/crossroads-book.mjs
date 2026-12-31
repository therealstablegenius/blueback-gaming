// Turns Howard's CROSSROADS script (markdown) into game data, word for word.
import { readFileSync, writeFileSync } from 'node:fs';
const md = readFileSync(new URL('../docs/scripts/crossroads/', import.meta.url).pathname + 'CROSSROADS-The-Ninth-Frequency.md', 'utf8').split('\n');
const csv = readFileSync(new URL('../docs/scripts/crossroads/', import.meta.url).pathname + 'Scene-Camera-Breakdown.csv', 'utf8').trim().split('\n').slice(1).map((l) => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; });
const book = { title: '', subtitle: '', note: '', genre: '', setting: '', tagline: '', cast: [], acts: [], finale: [], footer: '' };
let act = null, list = null, mode = 'head';
const clean = (s) => s.trim();
for (let i = 0; i < md.length; i++) {
  const L = md[i].trim(); if (!L) continue;
  let m;
  if ((m = /^# (CROSSROADS: .*)$/.exec(L))) { book.title = m[1]; continue; }
  if ((m = /^## (A Blueback.*)$/.exec(L))) { book.subtitle = m[1]; continue; }
  if (mode === 'head' && /^Written for/.test(L)) { book.note = L; continue; }
  if ((m = /^\*\*Genre:\*\* (.*)$/.exec(L))) { book.genre = m[1]; continue; }
  if ((m = /^\*\*Setting:\*\* (.*)$/.exec(L))) { book.setting = m[1]; continue; }
  if ((m = /^\*\*Tagline:\*\* (.*)$/.exec(L))) { book.tagline = m[1]; continue; }
  if (L === '## Principal cast') { mode = 'cast'; continue; }
  if (mode === 'cast' && (m = /^- ([^:]+): (.*)$/.exec(L))) { book.cast.push({ name: m[1], about: m[2] }); continue; }
  if ((m = /^# ACT ([IVX]+) — (.*)$/.exec(L))) { mode = 'act'; act = { roman: m[1], title: m[2], beats: [] }; book.acts.push(act); list = null; continue; }
  if (L === '# CROSSROADS') { mode = 'finale'; act = null; continue; }
  if (L === '---') { mode = 'footer'; continue; }
  if (mode === 'footer') { book.footer = L; continue; }
  const into = mode === 'finale' ? book.finale : act?.beats; if (!into) continue;
  if ((m = /^## (.*)$/.exec(L))) { into.push({ k: 'title', text: m[1] }); continue; }
  if ((m = /^\*\*((?:INT|EXT)\..*)\*\*$/.exec(L))) { into.push({ k: 'place', text: m[1] }); continue; }
  if ((m = /^\*\*CAMERA:\*\* (.*)$/.exec(L))) { into.push({ k: 'camera', text: m[1] }); continue; }
  if (/^\*\*NARRATOR:\*\*$/.test(L)) { const n = md[++i].trim(); while (!md[i].trim().startsWith('>')) i++; into.push({ k: 'line', who: 'NARRATOR', text: md[i].trim().replace(/^>\s*/, '') }); continue; }
  if ((m = /^\*\*(PLAYER CONTROL ENABLED(?: — .*)?|ACTION SEQUENCE|CUT TO:|CUT TO BLACK\.|END CREDITS SCENE|TITLE REVEAL: .*)\*\*$/.exec(L))) { into.push({ k: 'cue', text: m[1] }); list = null; continue; }
  if ((m = /^\*\*([A-Z][A-Z .,'"’]+(?:, [A-Z ]+)?):\*\* (.*)$/.exec(L))) { into.push({ k: 'line', who: m[1], text: m[2] }); continue; }
  if ((m = /^- \*\*([^*]+):\*\* (.*)$/.exec(L))) { into.push({ k: 'choice', name: m[1], text: m[2] }); continue; }
  if ((m = /^- (.*)$/.exec(L))) { if (!list) { list = { k: 'list', items: [] }; into.push(list); } list.items.push(m[1]); continue; }
  list = null; into.push({ k: 'stage', text: L });
}
book.acts.forEach((a, i) => { const r = csv[i]; a.anchor = r[2]; a.camera = r[3]; a.play = r[4]; a.leadsTo = r[5]; if (r[0] !== a.roman || r[1] !== a.title) throw Error('csv mismatch ' + a.roman); });
const js = `/** CROSSROADS: The Ninth Frequency, by Howard Rice: his game script, word for word, as data.
 * Made by tools from CROSSROADS-The-Ninth-Frequency.md and Scene-Camera-Breakdown.csv. Do not retype; regenerate.
 * k: place (scene heading), stage (what happens), camera (his camera note), line (who says it), cue (PLAYER CONTROL, ACTION SEQUENCE, CUT TO),
 * list (what the player must do), choice (Remember, Forget, Cross), title. */
export const BOOK = ${JSON.stringify(book, null, 1)};
export const ACTS = BOOK.acts;
`;
writeFileSync(new URL('../axiom0-casino/floor/crossroads-book.js', import.meta.url), js);
console.log(book.acts.length, 'acts;', book.acts.map((a) => a.roman + ':' + a.beats.length).join(' '), '| finale', book.finale.length, '| cast', book.cast.length);
for (const a of book.acts) console.log(a.roman, a.beats.map((b) => b.k[0] + (b.k === 'line' ? '(' + b.who + ')' : '')).join(' '));
console.log('finale', book.finale.map((b) => b.k + (b.who ? '(' + b.who + ')' : '')).join(' '));

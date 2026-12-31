// Any Misfits Theater game script (markdown, Howard's layout) → game data, word for word.
// node tools/script-book.mjs <id> <script.md> [breakdown.csv]  → axiom0-casino/floor/<id>-book.js
// Layout it reads: "# TITLE", "## subtitle", "### line", **Tagline:**/**Genre:**/**Setting:**, a cast list, "# ACT n — TITLE",
// optional "## LEVEL n — TITLE", **INT./EXT. ...** scene headings, **CAMERA:** notes, **NARRATOR:** with > quotes, **NAME:** lines,
// bold all-caps cues (PLAYER CONTROL, ACTION SEQUENCE, PLAYABLE SEQUENCE, CUT TO BLACK.), bullet lists, and **Name:** choices.
import { readFileSync, writeFileSync } from 'node:fs';
export function parse(md, csvText = '') {
  const L = md.split('\n'), book = { title: '', subtitle: '', lines: [], about: {}, cast: [], notes: [], chapters: [], finale: [], after: [] };
  const rows = csvText.trim() ? csvText.trim().split('\n') : [], head = rows.length ? cells(rows[0]) : [], csv = rows.slice(1).map((r) => Object.fromEntries(cells(r).map((v, i) => [head[i], v])));
  let mode = 'head', act = null, ch = null, list = null, castOn = false, section = '';
  const into = () => (mode === 'finale' ? book.finale : ch?.beats);
  for (let i = 0; i < L.length; i++) {
    const raw = L[i], s = raw.trim(); if (!s) { list = null; continue; } let m;
    if (mode === 'notes') { book.notes.push(s); continue; }
    if ((m = /^# ACT ([IVX]+) — (.+)$/.exec(s))) { mode = 'act'; act = { roman: m[1], title: m[2] }; castOn = false; const nx = L.slice(i + 1).find((q) => q.trim()); if (!/^## LEVEL /.test(nx?.trim() || '')) { ch = { act: act.roman, actTitle: act.title, level: null, title: act.title, beats: [] }; book.chapters.push(ch); } list = null; continue; }
    if ((m = /^## LEVEL (\d+) — (.+)$/.exec(s))) { ch = { act: act?.roman, actTitle: act?.title, level: +m[1], title: m[2], beats: [] }; book.chapters.push(ch); list = null; continue; }
    if ((m = /^# (.+)$/.exec(s))) { if (!book.title) { book.title = m[1]; continue; } if (book.chapters.length) { mode = 'finale'; book.finale.push({ k: 'title', text: m[1] }); continue; } }
    if (mode !== 'head' && /^## (Production|Continuity)/i.test(s)) { mode = 'notes'; book.notes.push(s); continue; }
    if (mode === 'head') {
      if ((m = /^## (.+)$/.exec(s))) { section = m[1]; castOn = /cast/i.test(m[1]); if (!book.subtitle && !castOn && !/foundation|continuity|gameplay|story/i.test(m[1])) book.subtitle = m[1]; continue; }
      if ((m = /^### (.+)$/.exec(s))) { book.lines.push(m[1]); continue; }
      if ((m = /^\*\*([A-Za-z ]+):\*\* ?(.*)$/.exec(s))) { book.about[m[1].toLowerCase()] = m[2]; continue; }
      if (castOn && (m = /^- ([^—:]+?)(?:,? \d+)?\s*(?:—|:)\s*(.+)$/.exec(s))) { book.cast.push({ name: m[1].replace(/\*\*/g, '').trim(), about: m[2] }); continue; }
      (book.about.intro ||= []).push(s); continue;
    }
    const to = into(); if (!to) continue;
    if ((m = /^## (.+)$/.exec(s))) { to.push({ k: 'title', text: m[1] }); continue; }
    if ((m = /^\*\*((?:INT|EXT)\.?[^*]*)\*\*$/.exec(s))) { to.push({ k: 'place', text: m[1] }); list = null; continue; }
    if ((m = /^\*\*CAMERA:\*\* ?(.*)$/.exec(s))) { to.push({ k: 'camera', text: m[1] }); continue; }
    if (/^\*\*NARRATOR:\*\*\s*$/.test(s)) { const q = []; let j = i + 1; while (j < L.length && !L[j].trim()) j++; while (j < L.length && L[j].trim().startsWith('>')) { q.push(L[j].trim().replace(/^>\s?/, '')); j++; } i = j - 1; to.push({ k: 'line', who: 'NARRATOR', text: q.join(' ') }); continue; }
    if ((m = /^\*\*([^*:]+)\*\*$/.exec(s)) && m[1] === m[1].toUpperCase()) { to.push({ k: 'cue', text: m[1] }); list = null; continue; }
    if ((m = /^\*\*([A-Z][A-Z0-9 .,'"’()\-&]*(?:, [A-Z ]+)?):\*\* (.+)$/.exec(s))) { to.push({ k: 'line', who: m[1], text: m[2] }); continue; }
    if ((m = /^- \*\*([^*]+?):?\*\*:? ?(.*)$/.exec(s))) { to.push({ k: 'choice', name: m[1].replace(/:$/, ''), text: m[2] }); list = null; continue; }
    if ((m = /^(?:- |\d+\. )(.+)$/.exec(s))) { if (!list) { list = { k: 'list', items: [] }; to.push(list); } list.items.push(m[1]); continue; }
    list = null; to.push({ k: 'stage', text: s });
  }
  book.chapters.forEach((c, i) => { c.csv = csv[i] || null; });
  return book;
}
function cells(l) { const out = []; let cur = '', q = false; for (const c of l) { if (c === '"') q = !q; else if (c === ',' && !q) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; }
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const [id, mdPath, csvPath] = process.argv.slice(2); if (!id || !mdPath) { console.error('usage: node tools/script-book.mjs <id> <script.md> [breakdown.csv]'); process.exit(1); }
  const book = parse(readFileSync(mdPath, 'utf8'), csvPath ? readFileSync(csvPath, 'utf8') : '');
  writeFileSync(new URL(`../axiom0-casino/floor/${id}-book.js`, import.meta.url), `/** ${book.title} — Howard Rice's script, word for word, as game data. Made by tools/script-book.mjs from docs/scripts/${id}/. Regenerate; do not retype. */\nexport const BOOK = ${JSON.stringify(book, null, 1)};\n`);
  console.log(book.title, '|', book.chapters.length, 'chapters |', book.chapters.map((c) => (c.level ?? c.act) + ':' + c.beats.length).join(' '), '| finale', book.finale.length, '| cast', book.cast.length);
}

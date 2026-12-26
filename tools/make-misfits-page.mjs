// One Misfits Theater game page per script: <id>.html and <id>.js on the story engine, from GAMES below.
// node tools/make-misfits-page.mjs            → writes every game's page
import { writeFileSync, readFileSync } from 'node:fs';
const F = new URL('../axiom0-casino/floor/', import.meta.url);
export const GAMES = [
  { id: 'slaughterhaus-8', kicker: 'GAME III OF THE ANTHOLOGY · FOLLOWS CROSSROADS', enter: 'Open the first door', reads: 'crossroads', next: 'slaughterhouse-9', home: [39.0888, -94.5818], warn: 'Psychological horror and survival. Frightening sights and animal distress; no gore. Saves your place on this device.' },
  { id: 'alone', kicker: 'MISFITS THEATER · A PSYCHOLOGICAL THRILLER', enter: 'Begin', home: [39.0771, -94.5525], warn: 'Family betrayal, disability and death, handled seriously. No gore. Saves your place on this device.' },
  { id: 'magic-girl-black', kicker: 'MISFITS THEATER · A NARRATIVE EXPERIENCE', enter: 'Begin', home: [39.0998, -94.5783], warn: 'Drama about work, care and community. Saves your place on this device.' },
  { id: 'doobeflunkin', kicker: 'BLUEBACK UNIVERSITY · AN EDUCATIONAL COMEDY', enter: 'Ring the bell', home: [39.0998, -94.5783], warn: 'For kids and families: stop and think, show your work. Saves your place on this device.' },
];
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function page(G, book) {
  const intro = (book.about.intro || []).filter((p) => !/^\*\*/.test(p)).slice(0, 2), tag = book.about.tagline || '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(book.title)} | Blueback Gaming</title>
<meta name="description" content="${esc((tag + ' ' + (book.about.genre || '')).trim())} A Misfits Theater game by Howard Rice, set in Kansas City.">
<meta name="theme-color" content="#07060c">
<link rel="stylesheet" href="./walk-kit.css"><link rel="stylesheet" href="./misfits.css">
</head>
<body>
<canvas id="view" aria-label="${esc(book.title)}, 3D view"></canvas><div id="veil"></div>
<div id="hud" hidden><b id="act"></b><span id="goal" role="status"></span></div>
<ol id="tasks" hidden aria-label="What to do"></ol>
<div id="tools" hidden><button id="sound" aria-pressed="false">Sound off</button><a class="b" href="/causeway">Leave</a></div>
<section id="intro" class="card mid">
  <p class="kick">${esc(G.kicker)}</p>
  <h1>${esc(book.title.split(':')[0])}${book.title.includes(':') ? `<small>${esc(book.title.split(':').slice(1).join(':').trim())}</small>` : book.subtitle ? `<small>${esc(book.subtitle)}</small>` : ''}</h1>
  ${tag ? `<p class="tag">${esc(tag)}</p>` : ''}
  ${intro.map((p) => `<p>${esc(p.replace(/\*\*/g, ''))}</p>`).join('\n  ')}
  <p id="carried" class="fine"></p><p id="today" class="fine"></p>
  <p class="fine">${esc(G.warn)}</p>
  <div class="row"><button id="enter" class="go">${esc(G.enter)}</button><button id="resume" hidden></button><a class="b" href="/causeway">Causeway</a></div>
  <details><summary>The cast</summary><ul id="cast"></ul></details>
  <p class="keys">WASD to move, mouse or drag to look, E to use. On a phone: the pad and USE.</p>
</section>
<section id="talk" class="card low" hidden aria-live="polite"><p id="who"></p><p id="line"></p><div class="row" id="picks"></div></section>
<p id="slug" aria-live="polite"></p><p id="cue"></p><p id="camnote" aria-hidden="true"></p>
<div id="meter" hidden><i></i><span></span></div>
<section id="title-card" hidden><h2></h2><p></p></section>
<section id="end" class="card mid" hidden><h2 id="end-t"></h2><p id="end-b"></p>
  <nav class="row" id="shelf" aria-label="More from Misfits Theater"></nav>
  <div class="row"><button id="again">Start over</button><a class="b" href="/causeway">Causeway</a></div>
  <p class="keys">Story by Howard Rice. Misfits Theater. An all-Black cast, set in Kansas City, Missouri. <span id="credit"></span></p></section>
<div id="pad"><button data-k="KeyW" aria-label="Forward">▲</button><button data-k="KeyA" aria-label="Left">◀</button><button data-k="KeyS" aria-label="Back">▼</button><button data-k="KeyD" aria-label="Right">▶</button></div>
<button id="use">USE</button><div id="extra"></div>
<p id="say" role="status"></p><p id="hint"></p>
<script type="module" src="./${G.id}.js"></script>
</body>
</html>
`;
}
export const script = (G) => `/** ${G.id} — a Misfits Theater game: Howard Rice's script (./${G.id}-book.js) played by the story engine. */
import { run } from './story-engine.js';
import { BOOK } from './${G.id}-book.js';
run({ id: '${G.id}', book: BOOK, home: ${JSON.stringify(G.home)}${G.reads ? `, reads: '${G.reads}'` : ''}${G.next ? `, next: '${G.next}'` : ''} });
`;
if (process.argv[1]?.endsWith('make-misfits-page.mjs')) {
  for (const G of GAMES) { const src = readFileSync(new URL(`${G.id}-book.js`, F), 'utf8'), book = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1)); writeFileSync(new URL(`${G.id}.html`, F), page(G, book)); writeFileSync(new URL(`${G.id}.js`, F), script(G)); console.log('page', G.id, '·', book.title); }
}

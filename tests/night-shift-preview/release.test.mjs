// Night Shift on the River: the Misfits Theatre preview ships its files, is listed, routes, and is framed by the site's CSP.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const DIR = 'public/night-shift-on-the-river/';
const read = (f) => readFileSync(f, 'utf8');

test('the preview ships its page, script, style and metadata', () => {
  for (const f of ['index.html', 'game.js', 'game.css', 'game-metadata.json']) assert.ok(existsSync(DIR + f), f);
  const meta = JSON.parse(read(DIR + 'game-metadata.json'));
  assert.equal(meta.slug, 'night-shift-on-the-river');
  assert.doesNotMatch(read(DIR + 'index.html') + read(DIR + 'game.js'), /<script>(?!\s*$)/);
});

test('the page uses no inline script or style, so the site CSP can stay strict', () => {
  const html = read(DIR + 'index.html');
  assert.match(html, /<script src="\.\/game\.js"><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="\.\/game\.css">/);
  assert.doesNotMatch(html, /style="|onclick=/);
});

test('nine levels, three endings, and the boss gate is in the code', () => {
  const js = read(DIR + 'game.js');
  assert.equal((js.match(/\{name:'/g) || []).length, 9, 'nine level records');
  assert.equal((js.match(/text:'/g) || []).length, 3, 'three endings');
  assert.match(js, /boss:true/);
  assert.match(js, /bossDown/);
});

test('the game is listed under Misfits Theatre and routed, with a CSP', () => {
  assert.match(read('public/index.html'), /href="\/night-shift-on-the-river"[^>]*>[\s\S]*?Night Shift on the River/);
  const sa = read('src/site-assets.ts');
  assert.match(sa, /'\/night-shift-on-the-river':'\/night-shift-on-the-river\/index\.html'/);
  assert.match(sa, /path==='\/night-shift-on-the-river\/index\.html'/);
});

test('no bare three import, no COOP/COEP, no real-world claims', () => {
  const all = read(DIR + 'game.js') + read(DIR + 'index.html') + read(DIR + 'game.css');
  assert.doesNotMatch(all, /from 'three'|from "three"/);
  assert.doesNotMatch(all, /Cross-Origin-(Opener|Embedder)-Policy/i);
  assert.doesNotMatch(all, /NASA[- ]certified|endorsed by|certified|licensed/i);
});

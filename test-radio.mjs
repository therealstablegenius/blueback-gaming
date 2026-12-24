// Sexchun 8 Radio: one station by the clock, on every game, off when you say off, and honest about what it plays.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, writeFileSync, mkdtempSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {clips, spoken} from './deploy/radio-lines.mjs';
import {siteAssetPath, sitePagePolicy, assetType} from './src/site-assets.ts';
const F = 'axiom0-casino/floor/', dir = mkdtempSync(join(tmpdir(), 'sx8-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}'); for (const f of ['sexchun8.js', 'sexchun8-lines.js', 'bb-music.js']) writeFileSync(join(dir, f), readFileSync(F + f));
const S = await import(pathToFileURL(join(dir, 'sexchun8.js')).href), M = await import(pathToFileURL(join(dir, 'bb-music.js')).href), T0 = Date.parse('2026-12-23T22:00:00Z');

test('everyone hears the same song at the same place, and it never stops', () => {
  const a = S.onAir(T0 + 61000), b = S.onAir(T0 + 61000); assert.deepEqual(a, b); assert.equal(S.onAir(T0 + 62000).songAt - a.songAt, 1); assert.equal(a.songAt, a.at - S.INTRO);
  for (let i = 0; i < 400; i++) { const x = S.onAir(T0 + i * S.SLOT * 1000 + 5), y = S.onAir(T0 + (i + 1) * S.SLOT * 1000 + 5); assert.equal(y.n, x.n + 1); assert.ok(x.song.id && x.name && x.say.length === 2, String(i)); }
});
test('a trip plays every song once, Kansas City most, no artist twice running', () => {
  for (const n of [0, 1, 77, 9001]) { const r = S.rotation(n), ids = r.map((s) => s.id); assert.equal(new Set(ids).size, ids.length); let twice = 0; r.forEach((s, i) => { if (i && s.artist === r[i - 1].artist) twice++; assert.ok(M.ARTISTS[s.artist].ids.includes(s.id)); }); assert.ok(twice <= 1, `${n}: ${twice}`); }
  assert.notDeepEqual(S.rotation(1), S.rotation(2));
});
test('he only mentions weather the city is really having', () => {
  const says = (today) => { const out = new Set(); for (let i = 0; i < 200; i++) out.add(S.onAir(T0 + i * S.SLOT * 1000, today).say[0].split('-')[0]); return out; }, w = (kind, ground, feels) => ({weather: {ok: true, kind, feels, ground: {kind: ground}}});
  for (const k of ['snow', 'ice', 'rain', 'hot', 'cold']) assert.ok(!says(null).has(k), k); assert.ok(says(w('clear', 'snow', 20)).has('snow')); assert.ok(says(w('rain', 'wet', 50)).has('rain')); const mild = says(w('clear', 'dry', 60)); for (const k of ['snow', 'ice', 'rain', 'hot', 'cold']) assert.ok(!mild.has(k));
  assert.ok(!says(null).has('gap'));
});
test('every line is recorded, short enough for the break, and every artist has an introduction', {skip: !!process.env.RECORDING}, () => {
  const all = clips(), have = new Set(readdirSync(F + 'sexchun8-voice').map((f) => f.slice(0, -4))); assert.deepEqual([...have].sort(), Object.keys(all).sort());
  for (const s of S.rotation(0)) assert.ok(all['next-' + s.artist], s.artist); assert.match(spoken('Sexchun 8 Radio'), /^Section Eight Radio/); assert.doesNotMatch(Object.values(all).map(spoken).join(' '), /Sexchun|N9ne/);
});
test('the switch: on every game page, never on store editions, and Black Salt loads nothing from outside', async () => {
  const {addRadio} = await import('./deploy/build-casino.mjs'); assert.equal(typeof addRadio, 'function');
  if (!existsSync('dist-casino/casino-floor/sexchun8.js')) return; const at = 'dist-casino/casino-floor/', has = (f) => readFileSync(f, 'utf8').split('data-sexchun8').length - 1;
  for (const f of readdirSync(at).filter((x) => x.endsWith('.html'))) { const n = has(at + f), quiet = /store|privacy|terms|manual|npc-reactions|book-tour|truthave|^werewolf\.html/.test(f); assert.equal(n, quiet ? 0 : 1, f); if (n && f !== 'black-salt.html') assert.match(sitePagePolicy('/casino-floor/' + f) || '', /frame-src https:\/\/www\.youtube-nocookie\.com/, f + ' must be allowed to show the player'); }
  assert.equal(has('dist-casino/room.html'), 1); assert.match(sitePagePolicy(siteAssetPath('/room')), /youtube-nocookie/); assert.match(readFileSync(at + 'black-salt.html', 'utf8'), /data-youtube="no"/); assert.doesNotMatch(sitePagePolicy('/casino-floor/black-salt.html'), /youtube/);
});
test("Truth's car radio goes quiet while the station is on, and comes back when it's off", () => {
  const src = readFileSync(F + 'truth-ave-radio.js', 'utf8'); for (const m of ['update(dt, dist, muted) {', 'updateInCar(dt, speed, muted) {']) assert.ok(src.slice(src.indexOf(m), src.indexOf(m) + 420).includes('if (this.station88) return this.hush();'), m); assert.match(readFileSync(F + 'bb-music.js', 'utf8'), /BBStation\?\.on/); assert.match(readFileSync(F + 'bb-player.js', 'utf8'), /BBStation\?\.power\(false\)/);
});
test('a page is always sent as a page, even if a deploy loses the file types', () => {
  for (const none of [null, '', 'application/octet-stream', 'application/null']) assert.match(assetType(siteAssetPath('/'), none), /^text\/html/); assert.equal(assetType('/a.js', null), 'text/javascript; charset=utf-8'); assert.equal(assetType('/a.js', 'text/javascript'), null); assert.equal(assetType('/pose-lite.task', null), null);
  assert.ok(readFileSync('src/machine.ts', 'utf8').split('\n').length > 300, 'the casino engine is really there'); assert.doesNotMatch(readFileSync('src/index.ts', 'utf8'), /path==='\/health'\)return/, 'health must ask the game server, not just say yes');
});

test('featured artist links are listed but never inserted into the automatic clock rotation',()=>{
  assert.deepEqual(M.FEATURED_ARTIST_LINKS.map(({name,url})=>({name,url})),[
    {name:'Miss Kush',url:'https://youtu.be/w1e8d_0iUpU'},
    {name:'Roblo Raster',url:'https://youtu.be/MBeSTAKVa0Q'},
  ]);
  for(const a of M.FEATURED_ARTIST_LINKS){
    assert.equal(a.trackStatus,'awaiting-authorized-audio');
    assert.equal(M.ARTISTS[a.key],undefined);
    assert.ok(!S.rotation(0).some(s=>s.artist===a.key));
  }
});

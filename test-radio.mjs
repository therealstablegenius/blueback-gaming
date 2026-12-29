// Sexchun 8 Radio: one station by the clock, on every game, off when you say off, and honest about what it plays.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, writeFileSync, mkdtempSync, existsSync, mkdirSync, rmSync} from 'node:fs';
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
// Explicit independently reviewed exemptions added by origin commits
// 1d214685 (Level Zero), 1ab9c5f2 (Mystery Reels), 08de59d4 (Vanity Shop).
// Do not derive these expected names from the build's QUIET set: this is a
// regression contract, not a second implementation of the production logic.
const SELF_MANAGED_OR_SHOP = ['level-zero.html','mystery-reels.html','cosmetic-shop.html'];
const expectQuiet = f => SELF_MANAGED_OR_SHOP.includes(f) || /store|privacy|terms|manual|^homes\.html|npc-reactions|book-tour|truthave|^werewolf\.html/.test(f);
test('shared mix injection preserves the three explicit quiet exemptions and normal KC map controls', async t => {
  const {addRadio, addNarrator} = await import('./deploy/build-casino.mjs');
  const root=mkdtempSync(join(tmpdir(),'bb-radio-page-contract-')); t.after(()=>rmSync(root,{recursive:true,force:true}));
  const floor=join(root,'casino-floor'); mkdirSync(floor);
  const names=[...SELF_MANAGED_OR_SHOP,'kc-3d.html','black-salt.html'];
  for(const f of names) writeFileSync(join(floor,f),readFileSync(F+f));
  writeFileSync(join(root,'room.html'),readFileSync('public/room.html'));
  addRadio(root); addNarrator(root);
  for(const f of SELF_MANAGED_OR_SHOP) {
    assert.deepEqual(readFileSync(join(floor,f)),readFileSync(F+f),f+' must retain its own exact page bytes');
  }
  for(const f of ['kc-3d.html','black-salt.html']) {
    const html=readFileSync(join(floor,f),'utf8');
    assert.equal(html.split('data-sexchun8').length-1,1,f+' one shared radio switch');
    assert.equal(html.split('data-narrator').length-1,1,f+' one shared narrator');
  }
  assert.match(readFileSync(join(floor,'black-salt.html'),'utf8'),/data-youtube="no"/);
  assert.equal(readFileSync(join(root,'room.html'),'utf8').split('data-sexchun8').length-1,1);
});
test('the switch: on every game page, never on store editions, and Black Salt loads nothing from outside', async () => {
  const {addRadio} = await import('./deploy/build-casino.mjs'); assert.equal(typeof addRadio, 'function');
  if (!existsSync('dist-casino/casino-floor/sexchun8.js')) return; const at = 'dist-casino/casino-floor/', has = (f) => readFileSync(f, 'utf8').split('data-sexchun8').length - 1;
  for (const f of readdirSync(at).filter((x) => x.endsWith('.html'))) { const n = has(at + f), quiet = expectQuiet(f); assert.equal(n, quiet ? 0 : 1, f); if (n && f !== 'black-salt.html') assert.match(sitePagePolicy('/casino-floor/' + f) || '', /frame-src https:\/\/www\.youtube-nocookie\.com/, f + ' must be allowed to show the player'); }
  for(const f of SELF_MANAGED_OR_SHOP) { assert.ok(existsSync(at+f),f+' must ship'); assert.equal(has(at+f),0,f+' no shared radio'); assert.doesNotMatch(readFileSync(at+f,'utf8'),/data-narrator/,f+' no shared narrator'); }
  assert.equal(has('dist-casino/room.html'), 1); assert.match(sitePagePolicy(siteAssetPath('/room')), /youtube-nocookie/); assert.match(readFileSync(at + 'black-salt.html', 'utf8'), /data-youtube="no"/); assert.doesNotMatch(sitePagePolicy('/casino-floor/black-salt.html'), /youtube/);
});
test("Truth's car radio goes quiet while the station is on, and comes back when it's off", () => {
  const src = readFileSync(F + 'truth-ave-radio.js', 'utf8'); for (const m of ['update(dt, dist, muted) {', 'updateInCar(dt, speed, muted) {']) assert.ok(src.slice(src.indexOf(m), src.indexOf(m) + 420).includes('if (this.station88) return this.hush();'), m); assert.match(readFileSync(F + 'bb-music.js', 'utf8'), /BBStation\?\.on/); assert.match(readFileSync(F + 'bb-player.js', 'utf8'), /BBStation\?\.power\(false\)/);
});
test('a page is always sent as a page, even if a deploy loses the file types', () => {
  for (const none of [null, '', 'application/octet-stream', 'application/null']) assert.match(assetType(siteAssetPath('/'), none), /^text\/html/); assert.equal(assetType('/a.js', null), 'text/javascript; charset=utf-8'); assert.equal(assetType('/a.js', 'text/javascript'), null); assert.equal(assetType('/pose-lite.task', null), null);
  assert.ok(readFileSync('src/machine.ts', 'utf8').split('\n').length > 300, 'the casino engine is really there'); assert.doesNotMatch(readFileSync('src/index.ts', 'utf8'), /path==='\/health'\)return/, 'health must ask the game server, not just say yes');
});

test('the shared artist directory has the current roster and 32 non-airplay spotlights', () => {
  assert.equal(S.STATION_ARTIST_NAMES.length, 18);
  assert.equal(new Set(S.STATION_ARTIST_NAMES).size, 18);
  assert.ok(S.STATION_ARTIST_NAMES.includes('Tech N9ne'));
  assert.ok(S.STATION_ARTIST_NAMES.includes('Amy Winehouse'));
  assert.equal(M.FEATURED_ARTIST_LINKS.length, 32);
  assert.equal(new Set(M.FEATURED_ARTIST_LINKS.map(a=>a.key)).size, 32);
  assert.equal(new Set(M.FEATURED_ARTIST_LINKS.map(a=>a.name)).size, 32);
  assert.deepEqual(M.FEATURED_ARTIST_LINKS.filter(a=>a.region==='Kansas City, MO').map(a=>a.name), ["Solé","Shay Lyriq","SleazyWorld Skyy","Sundae","Miss Kush","Cashé",".Ori da B.O. LADY","Mz Certified","Sleazyworld Stormyy","Yung Chawn"]);
  assert.deepEqual(M.FEATURED_ARTIST_LINKS.filter(a=>a.region==='St. Louis, MO').map(a=>a.name), ["Chingy","Smino","Huey","Murphy Lee","Sylk Smoov","Tiffany Foxx","J-Kwon","St. Lunatics","Jibbs"]);
  assert.deepEqual(M.FEATURED_ARTIST_LINKS.filter(a=>['Oklahoma City, OK','Tulsa, OK','Oklahoma'].includes(a.region)).map(a=>a.name), ["Jabee","Gang51e June","PWAP & N7","Josh Sallee","Blake Fades","Juke 21K","B. Lou","Bash The Rappa","Nayborhood Barbie","Original Flow"]);
  assert.deepEqual(M.FEATURED_ARTIST_LINKS.find(a=>a.key==='pwapN7').suggestedTitles, ['Spazzin','Uber','Narcos']);
  const era = M.FEATURED_ARTIST_LINKS.filter(a=>a.feature==='Swing Mob & Timbaland era');
  assert.deepEqual(era.map(a=>a.name), ['Missy Elliott','Ginuwine']);
  assert.equal(new Set(era.flatMap(a=>a.suggestedTitles)).size, 10);
  assert.ok(era.every(a=>!a.url));
  assert.ok(S.STATION_ARTIST_NAMES.includes('Nelly'));
  assert.ok(!M.FEATURED_ARTIST_LINKS.some(a=>a.name==='Nelly'));
  assert.deepEqual(M.FEATURED_ARTIST_LINKS.filter(a=>a.url).map(({name,url})=>({name,url})), [
    {name:'Miss Kush',url:'https://youtu.be/w1e8d_0iUpU'},
    {name:'Roblo Dastar',url:'https://youtu.be/MBeSTAKVa0Q'},
  ]);
  for (const a of M.FEATURED_ARTIST_LINKS) {
    assert.equal(a.trackStatus,'awaiting-authorized-audio');
    assert.equal(M.ARTISTS[a.key],undefined);
    assert.ok(!S.STATION_ARTIST_NAMES.includes(a.name));
    assert.ok(!S.rotation(0).some(s=>s.artist===a.key));
  }
});

test('the artist directory opens and closes without media and respects private-channel links', () => {
  const previousDocument = globalThis.document;
  const previousRAF = globalThis.requestAnimationFrame;
  class FakeElement {
    constructor(tag) { this.tag = tag; this.children = []; this.events = {}; this.attributes = {}; this.open = false; }
    append(...nodes) { this.children.push(...nodes); }
    setAttribute(key, value) { this.attributes[key] = value; }
    addEventListener(key, handler) { (this.events[key] ||= []).push(handler); }
    fire(key) { for (const handler of this.events[key] || []) handler({stopPropagation() {}}); }
    showModal() { this.open = true; }
    close() { this.open = false; this.fire('close'); }
    focus() { this.focused = true; }
  }
  const flatten = (n) => [n, ...n.children.flatMap(flatten)];
  try {
    globalThis.document = {body: new FakeElement('body'), createElement: tag => new FakeElement(tag)};
    globalThis.requestAnimationFrame = fn => fn();
    for (const allowArtistLinks of [true, false]) {
      const station = {allowArtistLinks, name: new FakeElement('button'), place() { this.placed = true; }};
      S.Station.prototype.openArtists.call(station);
      const dialog = station.artistDialog, nodes = flatten(dialog);
      assert.equal(dialog.open, true);
      assert.equal(nodes.find(n => n.className === 'sx8-roster').children.length, 18);
      assert.equal(nodes.find(n => n.className === 'sx8-spotlights').children.length, 32);
      assert.ok(!nodes.some(n => ['iframe', 'audio', 'video', 'img', 'script'].includes(n.tag)));
      assert.deepEqual(nodes.filter(n => n.tag === 'a' && n.href.startsWith('https://')).map(n => n.href), allowArtistLinks ? M.FEATURED_ARTIST_LINKS.filter(a => a.url).map(a => a.url) : []);
      nodes.find(n => n.tag === 'button').fire('click');
      assert.equal(dialog.open, false);
      assert.equal(station.name.focused, true);
      assert.equal(station.placed, true);
      S.Station.prototype.openArtists.call(station);
      assert.equal(station.artistDialog, dialog);
      assert.equal(dialog.open, true);
      dialog.close();
    }
    assert.equal(globalThis.document.body.children.length, 2);
  } finally {
    if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument;
    if (previousRAF === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = previousRAF;
  }
});

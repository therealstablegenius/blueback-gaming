// Real Kansas City weather and news in the games: the reading, the ground, the day's job, and what is kept out.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import * as THREE from 'three';
import * as T from './src/kc-today.ts';
const F = 'axiom0-casino/floor/', dir = mkdtempSync(join(tmpdir(), 'kct-')); writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
for (const f of ['kc-ground', 'kc-today', 'i70-snow', 'truth-ave-core']) writeFileSync(join(dir, f + '.js'), readFileSync(F + f + '.js', 'utf8'));
const floor = (f) => import(pathToFileURL(join(dir, f + '.js')).href), G = await floor('kc-ground'), J = await floor('kc-today'), C = await floor('truth-ave-core');
const NOW = Date.parse('2026-12-23T21:00:00Z'), item = (t, d = '', days = 0) => `<item><title><![CDATA[${t}]]></title><link>https://news.test/${t.length}</link><description>${d}</description><pubDate>${new Date(NOW - days * 864e5).toUTCString()}</pubDate></item>`;
const times = Array.from({length: 72}, (_, i) => new Date(Date.UTC(2026, 11, 21, i)).toISOString().slice(0, 16));
const OM = {current: {time: '2026-12-23T15:00', temperature_2m: -3, apparent_temperature: -9, weather_code: 3, cloud_cover: 100, wind_speed_10m: 30, wind_gusts_10m: 60, precipitation: 0, snow_depth: 0}, hourly: {time: times, temperature_2m: times.map(() => -3), snowfall: times.map((_, i) => (i > 54 && i < 60 ? 0.7 : 0)), rain: times.map(() => 0)}, daily: {time: ['2026-12-21', '2026-12-22', '2026-12-23'], sunrise: ['a', 'b', '2026-12-23T07:34'], sunset: ['a', 'b', '2026-12-23T16:59']}};
const OBS = {properties: {timestamp: '2026-12-23T20:54:00Z', textDescription: 'Light Snow', temperature: {value: -2.8}, windChill: {value: -9}, windSpeed: {value: 29}, windGust: {value: 61}, visibility: {value: 3000}}};
const ALERTS = {features: [{properties: {status: 'Actual', event: 'Winter Weather Advisory', ends: '2026-12-23T21:00:00Z'}}, {properties: {status: 'Actual', event: 'Child Abduction Emergency'}}]};
const RSS = `<rss>${item('Man killed in crash')}${item('City opens a new park', 'Two were shot nearby')}${item('Library adds Sunday hours')}${item('Old story about trees', '', 9)}</rss>`;
const web = (down = []) => async (u, i) => { web.agent = i.headers['User-Agent']; for (const [k, v] of Object.entries({'open-meteo': OM, observations: OBS, alerts: ALERTS})) if (u.includes(k)) return down.includes(k) ? new Response('', {status: 503}) : new Response(JSON.stringify(v)); return down.includes('news') ? new Response('', {status: 503}) : new Response(RSS); };

test('downtown reading, estimated snow on the ground, alerts and a snow job', async () => {
  const d = await T.today(web(), NOW), w = d.weather;
  assert.equal(w.kind, 'snow'); assert.equal(w.tempF, 27); assert.equal(w.feels, 16); assert.equal(w.gust, 38); assert.match(w.source, /National Weather Service/); assert.ok(Math.abs(w.rise - 7.57) < 0.01);
  assert.equal(w.ground.kind, 'snow'); assert.ok(w.ground.inches > 1 && w.ground.inches < 1.8, String(w.ground.inches)); assert.equal(w.ground.grip, G.GRIP.snow);
  assert.deepEqual(d.alerts.map((a) => a.event), ['Winter Weather Advisory']); assert.equal(d.job.id, 'snow'); assert.match(d.job.why, /by estimate/); assert.deepEqual(d.missing, []); assert.ok(!web.agent.includes('@'), 'no personal address goes out');
});
test('crime, deaths, politics and stale stories never become play', async () => {
  assert.equal(T.headlines(item('New library opens', '', -1), 'X', NOW).length, 0, 'future-dated reports are not current');
  const h = T.headlines(RSS, 'X', NOW); assert.deepEqual(h.map((n) => n.title), ['Library adds Sunday hours']);
  for (const t of ['Police investigate fire', 'Missing boy found', 'Senator visits KC', 'Homicides fall', 'A new crime lab opens', 'County arson task force']) assert.equal(T.headlines(item(t), 'X', NOW).length, 0, t);
  assert.equal(T.headlines(item('Royals &amp; Chiefs &#38; more').replace('https:', 'javascript:'), 'X', NOW).length, 0);
  assert.equal(T.job({ok: true, kind: 'clear', tempF: 60, feels: 60, gust: 5, ground: {kind: 'dry'}}, [], h).id, 'school');
});
test('sources go down one at a time, and weather is never made up', async () => {
  let d = await T.today(web(['observations']), NOW); assert.equal(d.weather.source, 'Open-Meteo'); assert.equal(d.weather.kind, 'cloudy');
  d = await T.today(web(['open-meteo', 'news']), NOW); assert.equal(d.weather.tempF, 27); assert.equal(d.news.length, 0);
  T.forget(); const r = await T.kcToday(new Request('https://x.test/api/kc-today'), {fetch: web(['open-meteo', 'observations']), now: NOW}); assert.equal(r.status, 502);
  T.forget(); assert.equal((await T.kcToday(new Request('https://x.test/api/kc-today'), {fetch: web(), now: NOW})).status, 200);
  assert.equal((await T.kcToday(new Request('https://x.test/api/kc-today'), {fetch: web(['open-meteo', 'observations']), now: NOW + 6e5})).status, 200, 'a ten-minute-old reading still stands');
  assert.equal((await T.kcToday(new Request('https://x.test/api/kc-today', {method: 'POST'}), {fetch: web()})).status, 405);
});
test('snow melts, rain freezes, dry stays dry', () => {
  const h = (n, t, snow = 0, rain = 0) => Array.from({length: n}, () => ({t, snow, rain}));
  assert.equal(T.lying(h(48, 12)).kind, 'dry'); assert.equal(T.lying([...h(4, 5, 0, 3), ...h(3, -4)]).kind, 'ice'); assert.equal(T.lying([...h(6, -2, 1), ...h(5, 3)]).kind, 'slush');
  assert.equal(T.lying([...h(4, -2, 1), ...h(30, 8)]).cover, 0); assert.equal(T.lying(h(3, 10, 0, 2), 0, 'rain').kind, 'wet');
});
test('ground: snow lies on big still things only, and server and page agree on grip', () => {
  const m = {isMeshStandardMaterial: true, name: ''}, o = {isMesh: true, name: 'roof', userData: {}};
  assert.ok(G.takesSnow(o, m, 40)); assert.ok(!G.takesSnow(o, m, 3)); assert.ok(G.takesSnow(o, m, 3, true)); assert.ok(!G.takesSnow({...o, name: 'Missouri River'}, m, 400)); assert.ok(!G.takesSnow({...o, isSkinnedMesh: true}, m, 40)); assert.ok(!G.takesSnow(o, {...m, transparent: true}, 40));
  for (const [k, v] of Object.entries({wet: T.lying([{t: 9, snow: 0, rain: 3}]), snow: T.lying([{t: -4, snow: 5, rain: 0}])})) { assert.equal(v.kind, k); assert.equal(v.grip, G.GRIP[k]); }
});
test("the day's job: five spots, stand still, paid once a day", () => {
  const all = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) all.push({x: i * 40, z: j * 40}); const s = J.pickSpots(all, {x: 0, z: 0}, '2026-12-23');
  assert.equal(s.length, 5); assert.deepEqual(s, J.pickSpots(all, {x: 0, z: 0}, '2026-12-23')); assert.ok(s.every((p) => Math.hypot(p.x, p.z) > 18));
  const mem = new Map(), store = {getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v)}; let paid = 0; const make = () => new J.DayJob(THREE, {scene: new THREE.Scene(), job: {id: 'snow', title: 'Dig', act: 'Shovel', unit: 'walks'}, spots: s, store, done: () => paid++});
  const j = make(); for (const p of s) { j.update(1, p); j.update(1, {x: 9e3, z: 0}); assert.ok(!j.finished); } assert.equal(j.n, 0, 'passing by is not enough');
  for (const p of s) for (let i = 0; i < 30; i++) j.update(0.1, p); assert.ok(j.finished); assert.equal(paid, 1); const again = make(); assert.ok(again.finished); for (let i = 0; i < 50; i++) again.update(0.1, s[0]); assert.equal(paid, 1);
});
test('running on ice: slower to start and slower to stop than dry', () => {
  const run = (grip) => {
    const c = new C.AxiomHyperGeodesicCore(), away = {pos: {x: 1e4, z: 1e4}, active: false}, go = (n, input) => { const x = c.x, z = c.z; for (let i = 0; i < n; i++) c.step(1 / 60, input, away); return Math.hypot(c.x - x, c.z - z); };
    c.grip = grip; go(60, {}); const start = go(12, {forward: 1}); go(90, {forward: 1}); return [start, go(90, {})];
  };
  const dry = run(1), ice = run(0.28); assert.ok(ice[0] < dry[0] * 0.8, `${ice[0]} < ${dry[0]}`); assert.ok(ice[1] > dry[1] * 1.5, `${ice[1]} > ${dry[1]}`);
});
test('when the server object is down the site says why, and only in Cloudflare\'s own words', async () => {
  const {whyDown, outage, untilReset} = await import('./src/outage.ts'), log = console.error; console.error = () => {};
  assert.equal(whyDown(Error('Exceeded allowed duration in Durable Objects free tier.')).reason, 'daily-limit'); assert.equal(whyDown(Object.assign(Error('x'), {overloaded: true})).reason, 'overloaded');
  const u = whyDown(Error('secret key abc is wrong')); assert.equal(u.reason, 'unknown'); assert.ok(!JSON.stringify(u).includes('abc')); const r = outage(Error('Exceeded allowed rows written in Durable Objects free tier.'), Date.parse('2026-12-23T23:00:00Z')); console.error = log;
  assert.equal(r.status, 503); assert.equal(r.headers.get('Retry-After'), '3600'); assert.equal(untilReset(Date.parse('2026-12-23T18:00:00Z')), 21600);
});
test('polling the stage and balance writes nothing to the database, and is still limited', async () => {
  const {MachineCore} = await import('./src/machine.ts'), {openStore} = await import('./local.mjs'), store = openStore(), writes = [], spy = {...store, exec: (q, ...a) => { if (/^\s*(INSERT|UPDATE|DELETE)/i.test(q)) writes.push(q); return store.exec(q, ...a); }, tx: (f) => store.tx(f)};
  const core = new MachineCore(spy, 'k'.repeat(32)), get = () => core.fetch(new Request('https://x.test/api/stage/queue', {headers: {'CF-Connecting-IP': '192.0.2.7'}})); writes.length = 0;
  for (let i = 0; i < 90; i++) assert.equal((await get()).status, 200); assert.deepEqual(writes, []); assert.equal((await get()).status, 429);
  core.limit('arcade-auth-name:a', 6); assert.ok(writes.length, 'sign-in limits still go in the database');
});

test('Episode 7 keeps five sourced shared street vertices and the original job contract', async () => {
  const E = await import('./truth-ave-episodes/episode-007-the-undelivered.js');
  const evidence = JSON.parse(readFileSync('truth-ave-episodes/sources/episode-007-tiger2026.json', 'utf8'));
  assert.equal(E.EPISODE_JOB.steps.length, 5);
  assert.equal(E.EPISODE_JOB.time, 600); assert.equal(E.EPISODE_JOB.pay, 300); assert.equal(E.EPISODE_JOB.rep, 150);
  for (const [i, step] of E.EPISODE_JOB.steps.entries()) {
    const p = evidence.points[i];
    assert.equal(step.label, p.label); assert.equal(step.lat, p.lat); assert.equal(step.lon, p.lon);
    assert.equal(p.ways.length, 2); assert.notEqual(p.ways[0].linearId, p.ways[1].linearId);
    for (const way of p.ways) {
      assert.ok(way.coordinates.some(([x, y]) => x === p.lon && y === p.lat), way.name);
      assert.match(way.linearId, /^\d+$/);
    }
    assert.ok(step.say.includes('fictional'), 'NPC dialogue must not impersonate an actual resident');
  }
  assert.ok(E.EPISODE_JOB.steps.some(s => s.label === 'Cherry St & E 20th St'));
  assert.ok(E.EPISODE.newsHook.sources.length >= 2);
  assert.equal(E.registerEpisode(E.registerEpisode([])).length, 1);
});
test('news in both KC games shows dates and source gaps, and separates reporting from invented jobs', async () => {
  const d = await T.today(web(['news']), NOW);
  d.news = [
    {title: 'Local library extends hours', source: 'Example local paper', url: 'https://news.test/library', at: new Date(NOW - 3600000).toISOString()},
    {title: 'Future report', source: 'Example', url: 'https://news.test/future', at: new Date(NOW + 1).toISOString()},
    {title: 'Unsafe link', source: 'Example', url: 'javascript:alert(1)', at: new Date(NOW).toISOString()},
  ];
  const make = (tag, text = '') => ({tag, textContent: text, children: [], append(...children) { this.children.push(...children); }});
  const saved = globalThis.document;
  globalThis.document = {createElement: tag => make(tag), createTextNode: s => s};
  const walk = x => typeof x === 'string' ? [x] : [x.textContent, ...x.children.flatMap(walk)];
  try {
    const card = J.todayCard(d, {now: NOW + 600000});
    const text = walk(card).join(' ');
    assert.match(text, /fictional game job/); assert.match(text, /Recent local headlines/);
    assert.match(text, /Local library extends hours/); assert.match(text, /Example local paper/);
    assert.match(text, /cached/); assert.match(text, /Unavailable sources/);
    assert.doesNotMatch(text, /Future report|Unsafe link/);
    assert.doesNotMatch(walk(J.todayCard(d, {now: NOW, showJob: false})).join(' '), /fictional game job/);
    assert.match(walk(J.todayCard(d, {now: NOW + 3600000})).join(' '), /reports unavailable/);
    assert.match(walk(J.todayCard(null, {now: NOW})).join(' '), /reports unavailable/);
  } finally { globalThis.document = saved; }
  const html = readFileSync(F + 'kc-3d.html', 'utf8'), code = readFileSync(F + 'kc-3d.js', 'utf8');
  assert.match(html, /id="city-news-btn"/); assert.match(html, /<dialog id="city-news"/);
  assert.match(code, /todayCard\(reading, { showJob: false }\)/);
  assert.match(code, /city-news'\)\.open \|\| Inside.active/);
});

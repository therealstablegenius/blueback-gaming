import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import {buildCasino} from './deploy/build-casino.mjs';
import {createAzureApp} from './azure/server.mjs';
import {siteRedirect} from './src/site-assets.ts';
const A = 'alpha.example.test', B = 'beta.example.test', registry = JSON.stringify({[A]: 'alpha', [B]: 'beta'});
const {out} = buildCasino();
const boot = async (dataDir) => { const app = createAzureApp({registry, dataDir, assetsDir: out, deployment: 'azure-dev', autoSettle: false}); await new Promise((r) => app.server.listen(0, '127.0.0.1', r)); return app; };
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'blueback-azure-'));
/** A player: real network socket, message log, wait-for-message. */
function player(app, url, host = A, origin = 'https://' + host) {
 const ws = new WebSocket(`ws://127.0.0.1:${app.server.address().port}${url}`, {headers: {Host: host}, origin}), log = [], waits = [];
 ws.on('message', (d) => { const m = JSON.parse(d); log.push(m); for (const w of [...waits]) if (w.f(m)) { waits.splice(waits.indexOf(w), 1); w.r(m); } });
 return {ws, log, send: (m) => ws.send(JSON.stringify(m)), bye: () => new Promise((r) => { ws.once('close', r); ws.close(); }),
  until: (f, ms = 4000) => log.find(f) ?? new Promise((r, j) => { const w = {f, r}; waits.push(w); setTimeout(() => j(Error('timed out; saw ' + JSON.stringify(log).slice(0, 500))), ms).unref(); })};
}
const refused = (p) => new Promise((r) => { p.ws.on('unexpected-response', (_q, res) => { r(res.statusCode); p.ws.terminate(); }); p.ws.on('open', () => r('opened')); p.ws.on('error', () => {}); });
const get = (app, url, host = A, method = 'GET') => new Promise((r, j) => { const q = http.request({hostname: '127.0.0.1', port: app.server.address().port, path: url, method, headers: {Host: host}}, (res) => { let n = 0, text = ''; res.on('data', (d) => { n += d.length; if (n < 5000) text += d; }); res.on('end', () => r({status: res.statusCode, n, text})); }); q.on('error', j); q.end(); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('Oracle world: two visitors see each other move, chat and leave; tenants never mix', async () => {
 const dir = temp(), app = await boot(dir);
 try {
  const a = player(app, '/world/ws'), wa = await a.until((m) => m.t === 'welcome');
  const b = player(app, '/world/ws'), wb = await b.until((m) => m.t === 'welcome');
  assert.deepEqual(wb.peers.map((p) => p.id), [wa.id]);
  await a.until((m) => m.t === 'join' && m.p.id === wb.id);
  const other = player(app, '/world/ws', B); assert.deepEqual((await other.until((m) => m.t === 'welcome')).peers, []);
  b.send({t: 'pos', x: 5, y: 1.7, z: -3, yaw: 1, m: 'walk'}); assert.equal((await a.until((m) => m.t === 'pos')).x, 5);
  b.send({t: 'chat', text: 'hello KC'}); assert.equal((await a.until((m) => m.t === 'chat')).text, 'hello KC');
  await b.bye(); await a.until((m) => m.t === 'leave' && m.id === wb.id);
  assert.equal(other.log.length, 1, 'the other tenant heard nothing');
  await a.bye(); await other.bye();
 } finally { await app.close(); fs.rmSync(dir, {recursive: true, force: true}); }
});
test('Truth Ave: runners meet on the grid and the ledger survives a restart', async () => {
 const dir = temp(); let app = await boot(dir); const rid = 'a1'.repeat(12);
 try {
  const a = player(app, '/truth-ave/ws'), b = player(app, '/truth-ave/ws'); await a.until((m) => m.t === 'welcome'); await b.until((m) => m.t === 'welcome');
  a.send({t: 'hello', name: 'Qriket', char: 'marcus', rid}); await b.until((m) => JSON.stringify(m).includes('Qriket'));
  await a.bye(); await b.bye(); await app.close(); app = await boot(dir);
  assert.equal(app.live.get('alpha').hubs['/truth-ave/ws'].row(rid).name, 'Qriket');
  assert.equal(app.live.get('beta').hubs['/truth-ave/ws'].row(rid), undefined);
 } finally { await app.close(); fs.rmSync(dir, {recursive: true, force: true}); }
});
test('Killa City Arena: the server runs waves at about 20 steps a second and stops when empty', async () => {
 const dir = temp(), app = await boot(dir), hub = app.live.get('alpha').hubs['/arena/ws'];
 try {
  const a = player(app, '/arena/ws'); await a.until((m) => m.type === 'WORLD_STATE');
  const n = a.log.filter((m) => m.type === 'WORLD_STATE').length; await sleep(1000);
  const rate = a.log.filter((m) => m.type === 'WORLD_STATE').length - n; assert.ok(rate >= 14 && rate <= 23, `${rate} a second`);
  assert.ok(hub.bots.size > 0); await a.bye(); await sleep(100); assert.equal(hub.timer, null); assert.equal(app.live.get('alpha').count(), 0);
 } finally { await app.close(); fs.rmSync(dir, {recursive: true, force: true}); }
});
test('a full arena turns the next runner away without disturbing the rest', async () => {
 const dir = temp(), app = await boot(dir), crew = [];
 try {
  for (let i = 0; i < 16; i++) { const p = player(app, '/arena/ws'); await p.until((m) => m.type); crew.push(p); }
  const late = player(app, '/arena/ws'); await late.until((m) => m.type === 'FULL'); await new Promise((r) => (late.ws.readyState === 3 ? r() : late.ws.once('close', r)));
  await sleep(50); assert.equal(app.live.get('alpha').count(), 16); assert.ok(crew.every((p) => p.ws.readyState === 1));
 } finally { await app.close(); fs.rmSync(dir, {recursive: true, force: true}); }
});
test('foreign origins, unknown hosts and unknown paths are refused; oversized and junk frames do no harm', async () => {
 const dir = temp(), app = await boot(dir);
 try {
  assert.equal(await refused(player(app, '/world/ws', A, 'https://evil.test')), 403);
  assert.equal(await refused(player(app, '/world/ws', 'nope.example.test')), 421);
  assert.equal(await refused(player(app, '/balance')), 404);
  assert.equal(app.live.get('alpha').count(), 0);
  const a = player(app, '/world/ws'), big = player(app, '/world/ws'); await a.until((m) => m.t === 'welcome'); await big.until((m) => m.t === 'welcome');
  a.ws.send('not json'); a.ws.send(Buffer.from([1, 2, 3]));
  const gone = new Promise((r) => big.ws.once('close', r)); big.ws.send('x'.repeat(20000)); assert.equal(await gone, 1009);
  a.send({t: 'emote', e: 'wave'}); await a.until((m) => m.t === 'leave'); assert.equal(a.ws.readyState, 1); await a.bye();
 } finally { await app.close(); fs.rmSync(dir, {recursive: true, force: true}); }
});
test('every built game file is served, London 3D included; missing AI is reported, not faked', async () => {
 const dir = temp(), app = await boot(dir), missing = [];
 try {
  const files = fs.readdirSync(path.join(out, 'casino-floor'), {recursive: true, withFileTypes: true}).filter((f) => f.isFile()).map((f) => '/casino-floor/' + path.relative(path.join(out, 'casino-floor'), path.join(f.parentPath, f.name)));
  assert.ok(files.some((f) => f.includes('london3d/models/')));
  for (const f of files) { if (siteRedirect(f, '')) continue; const r = await get(app, encodeURI(f), A, 'HEAD'); if (r.status !== 200) missing.push(f + ' ' + r.status); }
  assert.deepEqual(missing, []);
  const talk = await get(app, '/api/street-talk', A, 'POST'); assert.equal(talk.status, 503); assert.equal(JSON.parse(talk.text).ok, false);
  assert.equal((await get(app, '/health')).status, 200); assert.equal((await get(app, '/_ready', '10.0.0.4')).status, 200);
 } finally { await app.close(); fs.rmSync(dir, {recursive: true, force: true}); }
});
test('Azure template: ledger disk outlives the server, no SSH, config from the vault, blank disks only', () => {
 const b = fs.readFileSync('azure/main.bicep', 'utf8'), c = fs.readFileSync('azure/cloud-init.yaml', 'utf8');
 assert.match(b, /dataDisks: \[\{[^\n]*deleteOption: 'Detach'/); assert.match(b, /destinationPortRanges: \['80', '443'\]/); assert.doesNotMatch(b, /'22'/);
 assert.match(c, /blkid \$D \|\| mkfs/); assert.match(c, /mountpoint -q \/mnt\/blueback \|\|/); assert.doesNotMatch(c, /unless-stopped/);
 for (const t of new Set(c.match(/__[A-Z]+__/g))) assert.ok(b.includes(`'${t}'`), t);
});

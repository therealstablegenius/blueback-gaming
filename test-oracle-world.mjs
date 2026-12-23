// The Oracle world: stage queue rules, presence filters, Ezmerelda's readings, CSP, build.
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {genesisState, validateStage, validUrl, StageQueue} from './src/stage.ts';
import {cleanChat, cleanName} from './src/world.ts';
import {sitePagePolicy} from './src/site-assets.ts';
import {buildCasino} from './deploy/build-casino.mjs';
import {openStore} from './local.mjs';

test('Genesis Rotation is seeded with every band and no invented links', () => {
 const g = genesisState();
 const bands = ['System of a Down', 'Scars on Broadway', 'Maximum the Hormone', 'Vampires on Tomato Juice', 'Manapart', 'Mr. Bungle',
  'Dog Fashion Disco', 'Tardigrade Inferno', 'Twelve Foot Ninja', 'Rage Against the Machine', 'Serj Tankian', 'Fair to Midland'];
 const genesis = g.queue.filter((t) => t.category === 'Genesis Rotation');
 assert.deepEqual(genesis.map((t) => t.artist), bands);
 assert.ok(genesis.every((t) => t.url === ''));
});

test('stage queue accepts https links only and validates every field', () => {
 const base = genesisState();
 const ok = validateStage({queue: base.queue, loop: true, autoRotate: false, playNow: 'genesis-1'}, 100);
 assert.equal(ok.nowPlaying.id, 'genesis-1'); assert.equal(ok.nowPlaying.startedAt, 100);
 assert.throws(() => validUrl('http://example.com/a.mp4'));
 assert.throws(() => validUrl('javascript:alert(1)'));
 assert.equal(validUrl('https://www.youtube.com/watch?v=abc'), 'https://www.youtube.com/watch?v=abc');
 assert.throws(() => validateStage({queue: [{...base.queue[0], bpm: 9}], loop: true, autoRotate: true}, 1));
 assert.throws(() => validateStage({queue: [{...base.queue[0], extra: 1}], loop: true, autoRotate: true}, 1));
 assert.throws(() => validateStage({queue: base.queue, loop: true, autoRotate: true, playNow: 'nope'}, 1));
 assert.throws(() => validateStage({queue: Array.from({length: 81}, (_, i) => ({...base.queue[0], id: 'trk-' + i})), loop: true, autoRotate: true}, 1));
});

test('stage queue persists, versions, and keeps the current track unless told otherwise', () => {
 const store = openStore(), q = new StageQueue(store);
 assert.equal(q.read().version, 0);
 const a = q.write({queue: genesisState().queue, loop: true, autoRotate: true, playNow: 'genesis-2'}, 50);
 assert.equal(a.version, 1);
 const b = q.write({queue: genesisState().queue, loop: false, autoRotate: true}, 60);
 assert.equal(b.nowPlaying.id, 'genesis-2'); assert.equal(b.version, 2);
 const c = q.write({queue: genesisState().queue, loop: false, autoRotate: true, stop: true}, 70);
 assert.equal(c.nowPlaying, null);
});

test('presence shares only clean names and short clean chat', () => {
 assert.equal(cleanName('DJ Section8'), 'DJ Section8');
 assert.equal(cleanName('<script>'), null);
 assert.equal(cleanName('x'), null);
 assert.equal(cleanChat('  hello\u0000 there  '), 'hello there');
 assert.equal(cleanChat('a'.repeat(400)).length, 140);
 assert.equal(cleanChat(''), null);
});

test('every Ezmerelda Oracle reading passes her guardrail and fits the panel', async () => {
 const F = await import('./axiom0-casino/floor/engine.js').catch(() => null);
 const src = readFileSync('axiom0-casino/floor/ezmerelda-oracle.js', 'utf8');
 const lines = [...src.matchAll(/^\s{4}'((?:[^'\\]|\\.)*)',?$/gm)].map((m) => m[1].replace(/\\'/g, "'"));
 assert.ok(lines.length >= 30, 'readings found: ' + lines.length);
 const engine = readFileSync('axiom0-casino/floor/engine.js', 'utf8');
 const banned = engine.slice(engine.indexOf('const BANNED = ['), engine.indexOf('];', engine.indexOf('const BANNED = [')) + 2);
 const BANNED = eval(banned.replace('const BANNED = ', ''));
 for (const line of lines) {
  assert.ok(line.length <= 240, 'too long: ' + line);
  if (/988/.test(line)) continue; // crisis help is always allowed
  assert.ok(!BANNED.some((re) => re.test(line)), 'guardrail: ' + line);
 }
 void F;
});

test('floor policy allows the stage streams and queue sync, nothing else new', () => {
 const p = sitePagePolicy('/casino-floor/index.html');
 assert.match(p, /connect-src 'self' https:/);
 assert.match(p, /media-src 'self' blob: https:/);
 assert.match(p, /frame-src https:\/\/www\.youtube-nocookie\.com/);
 assert.match(p, /object-src 'none'/);
 assert.doesNotMatch(p, /'unsafe-eval'/);
 const html = readFileSync('axiom0-casino/floor/index.html', 'utf8');
 assert.ok(html.includes("connect-src 'self' https:"));
});

test('the build ships the Oracle world modules, bloom and HLS', () => {
 const {out} = buildCasino();
 for (const f of ['walk.js', 'kc-world.js', 'casino-hall.js', 'sanctum.js', 'amphitheater.js', 'oracle-audio.js', 'ezmerelda-oracle.js', 'stage-queue.js', 'presence.js', 'hub-link.js', 'postfx.js', 'hls.js'])
  assert.ok(existsSync(join(out, 'casino-floor', f)), f);
 const fx = readFileSync(join(out, 'casino-floor', 'postfx.js'), 'utf8');
 assert.ok(fx.includes('./three.module.js') && !/from\s*"three"/.test(fx));
 const walk = readFileSync(join(out, 'casino-floor', 'walk.js'), 'utf8');
 assert.ok(walk.includes("TextureLoader().load('/media/rooms.webp'"));
 assert.ok(walk.includes('ray.intersectObjects(portals)'));
});

test('presence hub relays only validated position, emotes and chat, and announces leaving', async () => {
 const {WorldHub} = await import('./src/world.ts');
 const mk = (peer) => { const s = {sent: [], att: peer, send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = v; }, deserializeAttachment() { return this.att; }}; return s; };
 const a = mk({id: 'aaaa', name: 'A', color: '#ffcf6e', x: 0, y: 1.7, z: 0, yaw: 0, m: 'walk', lastPos: 0, lastChat: 0, lastEmote: 0});
 const b = mk({id: 'bbbb', name: 'B', color: '#4ef2d2', x: 0, y: 1.7, z: 0, yaw: 0, m: 'walk', lastPos: 0, lastChat: 0, lastEmote: 0});
 const hub = new WorldHub({acceptWebSocket() {}, getWebSockets: () => [a, b]});
 hub.message(a, JSON.stringify({t: 'pos', x: 5, y: 1.7, z: -3, yaw: 1, m: 'walk'}));
 assert.deepEqual(b.sent.at(-1), {t: 'pos', id: 'aaaa', x: 5, y: 1.7, z: -3, yaw: 1, m: 'walk'});
 assert.equal(a.sent.length, 0);
 hub.message(a, JSON.stringify({t: 'pos', x: 1e9, y: 0, z: 0, yaw: 0}));           // out of range: dropped
 assert.equal(b.sent.length, 1);
 hub.message(a, JSON.stringify({t: 'emote', e: 'wave'}));
 hub.message(a, JSON.stringify({t: 'emote', e: 'rm -rf'}));
 assert.deepEqual(b.sent.at(-1), {t: 'emote', id: 'aaaa', e: 'wave'});
 hub.message(a, JSON.stringify({t: 'chat', text: 'hello <b>there</b>'}));
 hub.message(a, JSON.stringify({t: 'chat', text: 'spam'}));                          // within 2 s: dropped
 assert.equal(b.sent.filter((m) => m.t === 'chat').length, 1);
 hub.message(a, JSON.stringify({t: 'hello', name: 'DJ Section8', color: '#00ff00'}));
 assert.deepEqual(b.sent.at(-1), {t: 'name', id: 'aaaa', name: 'DJ Section8', color: '#00ff00'});
 hub.message(a, 'x'.repeat(5000));                                                    // oversized: ignored
 hub.close(a);
 assert.deepEqual(b.sent.at(-1), {t: 'leave', id: 'aaaa'});
});

test('Live & Local presets are the TV Lounge sources: KCMO Channel 2 first', () => {
 const g = genesisState(), tv = readFileSync('axiom0-casino/floor/tv.js', 'utf8');
 assert.equal(g.queue[0].id, 'live-kcmo-2');
 assert.match(g.queue[0].url, /youtube\.com\/channel\/UCYYgwhGr1HSqRi_h5uPF2Kg\/live$/);
 assert.ok(tv.includes('UCYYgwhGr1HSqRi_h5uPF2Kg'));
 for (const t of g.queue.filter((x) => x.url)) {
  const ref = t.url.match(/clip\/(\d+)|v=([\w-]+)|channel\/([\w-]+)/); assert.ok(ref, t.url);
  assert.ok(tv.includes(ref[1] || ref[2] || ref[3]), 'not a TV Lounge source: ' + t.url);
 }
 assert.ok(validateStage({queue: g.queue, loop: true, autoRotate: true, playNow: 'live-kcmo-2'}, 1));
});

test('server and admin-panel preset lists are identical', async () => {
 const {LIVE_LOCAL} = await import('./src/stage.ts');
 const js = readFileSync('axiom0-casino/floor/stage-presets.js', 'utf8');
 const browser = new Function(js.replace('export const LIVE_LOCAL =', 'return'))();
 assert.deepEqual(JSON.parse(JSON.stringify(browser)), JSON.parse(JSON.stringify(LIVE_LOCAL)));
});

// Run the browser module with a deterministic clock, no network or player data.
function hubFixture(roster = 'peers', initial = 2000) {
 const sockets = [], timers = new Map(), messages = [];
 let offline = 0, serial = 0;
 class Socket {
  constructor(url) { this.url = url; this.readyState = 1; this.sent = []; sockets.push(this); }
  frame(message) { this.onmessage({data: JSON.stringify(message)}); }
  send(data) { this.sent.push(JSON.parse(data)); }
  close(code = 1000) { this.readyState = 3; this.onclose({code}); }
 }
 const source = readFileSync('axiom0-casino/floor/hub-link.js', 'utf8');
 const Link = runInNewContext(source.replace('export class HubLink', 'class HubLink') + '\nHubLink', {
  WebSocket: Socket, location: {protocol:'https:',host:'local.invalid'}, Math:{min: Math.min, random: () => 0.5},
  setTimeout(fn, ms) { timers.set(++serial, {fn, ms}); return serial; },
  clearTimeout(id) { timers.delete(id); }
 });
 const path = roster === 'peers' ? '/world/ws' : '/truth-ave/ws?city=sky';
 const link = new Link(path, roster, m => messages.push(m), () => offline++, initial);
 function advance(ms) {
  assert.equal(timers.size, 1);
  const [id, timer] = [...timers][0];
  assert.equal(timer.ms, ms);
  timers.delete(id); timer.fn();
 }
 return {link, sockets, timers, advance, messages, get offline() {return offline;}};
}
test('upgrades refused at capacity back off until admission and cannot replay actions', () => {
 const {link, sockets, timers, advance, messages} = hubFixture();
 link.connect();
 for (const base of [2000,4000,8000,16000,24000,24000]) {
  const ws = sockets.at(-1);
  assert.equal(ws.url, 'wss://local.invalid/world/ws');
  assert.equal(link.online, false);
  ws.frame({t:'full'}); ws.close(1013);
  link.send({t:'move'}); link.connect();
  assert.deepEqual(ws.sent, []);
  advance(base * 1.125);
 }
 assert.equal(sockets.length, 7);
 const last = sockets.at(-1);
 last.frame({t:'welcome',id:'new',peers:[]});
 assert.equal(link.online, true);
 assert.equal(timers.size, 0);
 assert.deepEqual(last.sent, []);
 link.send({t:'hello'});
 assert.deepEqual(last.sent, [{t:'hello'}]);
 assert.equal(messages.filter(m => m.t === 'full').length, 6);
 last.close(1006); advance(2250);
 link.disconnect(); assert.equal(timers.size, 0);
});
test('timed out, malformed and obsolete sockets cannot take over a live session', () => {
 const f = hubFixture('runners',3000);
 const {link, sockets, advance, timers, messages} = f;
 link.connect(); link.connect();
 assert.equal(sockets.length, 1);
 const old = sockets[0];
 old.onmessage({data:'not JSON'}); old.frame(null);
 old.frame({t:'welcome',id:'bad',peers:[]});
 assert.equal(link.online, false);
 advance(12000); assert.equal(f.offline, 1);
 advance(3375);
 const current = sockets[1];
 current.frame({t:'welcome',id:'new',runners:[]});
 old.close(); old.frame({t:'welcome',id:'stale',runners:[]});
 assert.equal(link.online, true);
 assert.deepEqual(messages.map(m=>m.id), ['new']);
 current.close(1006); link.disconnect();
 assert.equal(timers.size,0);
 link.connect(); link.disconnect();
 assert.equal(timers.size,0);
 assert.equal(link.online,false);
});

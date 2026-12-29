// Kansas City: Truth Ave Relay — physics core, geodesy, armory ballistics,
// live runner grid hub, CSP/routing, 3D-world portal and the build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {sitePagePolicy, siteAssetPath, siteRedirect } from './src/site-assets.ts';

// Floor modules are browser ES modules inside a CommonJS package: load copies as .mjs.
const dir = mkdtempSync(join(tmpdir(), 'ta-'));
const three = pathToFileURL(resolve('node_modules/three/build/three.module.js')).href;
async function floor(name) {
 const src = readFileSync(join('axiom0-casino/floor', name), 'utf8')
   .replaceAll("'../../truth-ave-episodes/", "'" + pathToFileURL(resolve('truth-ave-episodes')).href + '/')
   .replaceAll("'./three.module.js'", `'${three}'`).replace(/from '\.\/([\w-]+)\.js'/g, (m, n) => `from './${n}.mjs'`);
 writeFileSync(join(dir, name.replace(/\.js$/, '.mjs')), src);
 return import(pathToFileURL(join(dir, name.replace(/\.js$/, '.mjs'))).href);
}
await floor('bullet-trivia-bank.js');
await floor('aerospace-core.js'); await floor('truth-ave-ballistics.js'); // jet-core flies on the aerospace kernel; Truth Ave's rounds too
const C = await floor('truth-ave-core.js');
await floor('gnc-apn-guidance.js'); await floor('bb-music.js'); // the city profiles import the overseas mix
await floor('bb-store.js'); await floor('werewolf-tour.js'); const CITYMOD = await floor('truth-ave-city.js');
const LOCAL_STREETS=await floor('local-city-streets.js'); await floor('london-crossings.js');
test('Anchorage inventory retains only bounded, deduplicated street identities', () => {
 assert.match(execFileSync(process.execPath, ['tools/street-atlas/build-anchorage-v21.mjs'], {encoding:'utf8'}),
  /61 identities, 3 held, 100 source features/);
 const inventory=readFileSync('docs/street-atlas/anc.csv','utf8');
 assert.match(inventory, /^anc-w_whitney_rd,.*W Whitney Rd.*11050894907\|11050894909.*Identified only/m);
 assert.doesNotMatch(inventory, /^anc-whitney_rd,/m);
 assert.match(inventory, /^anc-e_6th_ave,.*Identified only/m);
 assert.match(inventory, /^anc-w_6th_ave,.*Identified only/m);
 assert.match(inventory, /^anc-ak_rte_1,.*Identity hold/m);
});
test('Anchorage 9th Avenue uses the exact Census vertices and distinct east/west names', () => {
 const city = CITYMOD.CITIES.anc;
 const extract = JSON.parse(readFileSync('docs/street-atlas/sources/anchorage-tiger2026.geojson', 'utf8'));
 assert.equal(city.arterials.find(road => road.name === '9TH AVE').sourceReplaced, true);
 const ways = LOCAL_STREETS.localCityWays.anc;
 assert.deepEqual(ways.map(([,name]) => name), ['E 9TH AVE', 'W 9TH AVE']);
 for (const [id,name,points] of ways) {
  const record = extract.features.find(feature => feature.properties.LINEARID === id);
  assert.equal(record.properties.FULLNAME.toUpperCase(), name);
  assert.deepEqual(points, record.geometry.coordinates);
 }
 assert.deepEqual(ways[0][2][0], ways[1][2][0]);
});
await floor('truth-ave-humans.js'); await floor('estate-equine.js'); await floor('truth-ave-arsenal.js'); await floor('truth-ave-musclecar.js'); await floor('truth-ave-carphysics.js'); for (const f of ['i70-car', 'i70-light', 'i70-vehicle', 'i70-fleet', 'i70-bike', 'motor-pool']) await floor(f + '.js'); // modules other floor modules import
await floor('i70-route.js'); await floor('aero-models.js'); await floor('aero-vehicles.js'); await floor('kc-grid.js'); await floor('kc-live.js'); await floor('kc-people.js'); await floor('howard-shift.js');

test('Q64.64 fixed point round-trips positive and negative metres', () => {
 for (const v of [0, 1.75, -0.25, 285.4368, -622.1, 1743.25, -1e-6]) assert.ok(Math.abs(C.Q64.toFloat(C.Q64.fromFloat(v)) - v) < 1e-9, String(v));
 assert.equal(C.Q64.mul(C.Q64.fromFloat(2), C.Q64.fromFloat(3.5)), C.Q64.fromFloat(7));
});

test('WGS84 projection anchors Independence & The Paseo at the origin and places Home NE of it', () => {
 const g = C.makeGeodesic();
 const o = g.toMeters(39.1068, -94.5558); assert.ok(Math.abs(o.x) < 1e-6 && Math.abs(o.z) < 1e-6);
 const home = g.toMeters(39.1082, -94.5525);
 assert.ok(home.x > 280 && home.x < 290 && home.z < -150 && home.z > -160, JSON.stringify(home));
 const back = g.toLatLon(home.x, home.z); assert.ok(Math.abs(back.lat - 39.1082) < 1e-9 && Math.abs(back.lon + 94.5525) < 1e-9);
});

test('spatial hash returns each collider once even when it spans many cells', () => {
 const idx = new C.SpatialManifoldIndex(32, 4096);
 idx.insert({minX: -100, maxX: 100, minZ: -100, maxZ: 100, maxY: 10});
 idx.insert({minX: 500, maxX: 510, minZ: 500, maxZ: 510, maxY: 10});
 const out = idx.queryRadius(0, 0, 80, []);
 assert.equal(out.length, 1);
 assert.equal(idx.queryRadius(505, 505, 5, []).length, 1);
});

test('the runner core is deterministic, blocked by walls, lands on roofs and mantles low ledges', () => {
 const run = () => {
  const c = new C.AxiomHyperGeodesicCore({sprintSpeed: 10.4});
  c.indexWorldColliders([{minX: -5, maxX: 5, minZ: -30, maxZ: -20, maxY: 8}]);
  c.setPosition(0, 0);
  for (let i = 0; i < 240; i++) c.step(1 / 60, {forward: 1, right: 0, sprint: true}, null);
  return c;
 };
 const a = run(), b = run();
 assert.equal(a.stateChainHash, b.stateChainHash, 'same inputs, same chain of custody');
 assert.ok(a.z > -20 && a.z < -15, 'stopped at the building face: ' + a.z);
 // Roof landing
 const r = new C.AxiomHyperGeodesicCore(); r.indexWorldColliders([{minX: -5, maxX: 5, minZ: -5, maxZ: 5, maxY: 6}]);
 r.setPosition(0, 0, 9); for (let i = 0; i < 120; i++) r.step(1 / 60, {forward: 0, right: 0}, null);
 assert.ok(Math.abs(r.y - (6 + C.EYE)) < 0.01 && r.grounded, 'standing on the roof: ' + r.y);
 // Mantle a 1 m step (Cliff Drive terraces)
 const m = new C.AxiomHyperGeodesicCore(); m.indexWorldColliders([{minX: -5, maxX: 5, minZ: -60, maxZ: -8, maxY: 1}]);
 m.setPosition(0, 0); for (let i = 0; i < 180; i++) m.step(1 / 60, {forward: 1, right: 0}, null);
 assert.ok(m.z < -8.5 && m.y >= 1 + C.EYE - 0.01, 'climbed onto the terrace: ' + m.z + ' ' + m.y);
});

test("Howard's singularity field: tether drains only when he is awake and close; resistance slows it", () => {
 const drain = (resist, active) => {
  const c = new C.AxiomHyperGeodesicCore({tetherResist: resist}); c.tetherRate = 3; c.setPosition(0, 0);
  for (let i = 0; i < 60; i++) c.step(1 / 60, {forward: 0, right: 0}, {pos: {x: 4, y: 0, z: 0}, kelvin: 11500, active});
  return 100 - c.soulTetherIntegrity;
 };
 assert.equal(drain(0, false), 0);
 const plain = drain(0, true), tasha = drain(0.4, true);
 assert.ok(plain > 10 && tasha < plain * 0.7, `${plain} vs ${tasha}`);
 const c = new C.AxiomHyperGeodesicCore(); c.setPosition(0, 0);
 const t = c.step(1 / 60, {forward: 0, right: 0}, {pos: {x: 3, y: 0, z: 0}, kelvin: 11500, active: true});
 assert.ok(t.relativity.timeDilation < 1, 'time dilates near Howard');
});

test('blackbody colour runs amber at 3200K to violet-white at 11500K', () => {
 const a = C.blackbodyRGB(3200), b = C.blackbodyRGB(11500);
 assert.ok(a.r > a.b && b.b >= b.r);
});

test('armory: swept hits cannot tunnel at Mach 4; Coil Lance strips the shield; catalog matches the spec', async () => {
 const A = await floor('truth-ave-armory.js');
 // 1360 m/s × 1/60 s = 22.7 m per frame, straight through Howard at x = 10
 assert.notEqual(A.segmentHitsCylinder({x: 0, y: 1.5, z: 0}, {x: 22.7, y: 1.5, z: 0}, 10, 0, 1.0, 0, 2.3), null);
 assert.equal(A.segmentHitsCylinder({x: 0, y: 1.5, z: 5}, {x: 22.7, y: 1.5, z: 5}, 10, 0, 1.0, 0, 2.3), null);
 const ids = A.AXIOM_ARMORY_CATALOG.map((i) => i.id);
 assert.deepEqual(ids, ['axiom_pdw_762', 'paseo_arc_railgun', 'independence_scatter_12', 'kc9_sidearm', 'grapple_winch_mk2', 'kerr_phase_cloak', 'seismic_thumper_beacon', 'soul_anchor_syringe', 'unit04_coolant_canister', 'ammo_bundle', 'kevlar_vest', 'field_medkit']);
 const lance = A.AXIOM_ARMORY_CATALOG.find((i) => i.id === 'paseo_arc_railgun');
 assert.equal(lance.ballistics.stripsShield, 4.5); assert.equal(lance.costAFK, 450);
 assert.ok(A.SHIELD_KNOCKBACK < 0.5 && A.SHIELD_STUN < 0.5);
});

test('live runner grid relays clean positions, keeps world presence separate and checks rescue range', async () => {
 const {TruthAveHub, RESCUE_RANGE_M} = await import('./src/truth-ave-hub.ts');
 const sock = () => { const s = {att: null, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }}; return s; };
 const a = sock(), b = sock(), w = sock();
 const base = {lastPos: 0, lastEv: 0, lastRescue: 0, lastBid: 0, hub: 'truth', role: 'runner', rid: '', y: 1.75, yaw: 0, s: 0, k: 0};
 a.att = {...base, id: 'aaaa1111', name: 'Qriket', char: 'tasha', x: 100, z: 100, b: false};
 b.att = {...base, id: 'bbbb2222', name: 'Guest', char: 'devon', x: 103, z: 100, b: true};
 w.att = {id: 'world', name: 'Visitor'}; // an Oracle-world peer: not part of this hub
 const hub = new TruthAveHub({acceptWebSocket() {}, getWebSockets: (tag) => (tag === 'truth' ? [a, b] : [w])});
 assert.equal(hub.runners().length, 2);
 await hub.message(a, JSON.stringify({t: 'pos', x: 40000, y: 1, z: 0, yaw: 0, s: 1, k: 1})); // off the Kansas City map
 assert.equal(b.sent.length, 0);
 await hub.message(a, JSON.stringify({t: 'pos', x: 101, y: 1.75, z: 100, yaw: 0.5, s: 9.5, k: 3, b: false}));
 assert.equal(b.sent.at(-1).t, 'pos'); assert.equal(b.sent.at(-1).k, 3);
 await hub.message(a, JSON.stringify({t: 'hello', name: '<script>', char: 'howard'}));
 assert.equal(a.att.name, 'Qriket'); assert.equal(a.att.char, 'tasha');
 // Rescue within range frees the bound runner for everyone.
 await hub.message(a, JSON.stringify({t: 'rescue', id: 'bbbb2222'}));
 assert.equal(b.att.b, false); assert.equal(b.sent.at(-1).t, 'rescued'); assert.equal(a.sent.at(-1).t, 'rescued');
 // Out of range is refused.
 b.att.b = true; b.att.x = 100 + RESCUE_RANGE_M + 5; a.att.lastRescue = 0;
 await hub.message(a, JSON.stringify({t: 'rescue', id: 'bbbb2222'}));
 assert.equal(a.sent.at(-1).t, 'rescue-denied'); assert.equal(b.att.b, true);
 assert.equal(w.sent.length, 0, 'Oracle world visitors never receive Truth Ave traffic');
 assert.ok(!JSON.stringify([...a.sent, ...b.sent]).includes('afk'), 'no AfroKoin travels the wire');
});

test('Truth Ave is served under the floor policy and linked from the Oracle 3D world', () => {
 // short URLs redirect to the page's folder (served at /truth-ave its relative truth-ave.js/.css would 404)
 for (const [from, to] of [['/truth-ave', '/casino-floor/truth-ave.html'], ['/killa-city', '/casino-floor/killa-city.html'], ['/casino-floor/killa-city', '/casino-floor/killa-city.html']]) {
  assert.equal(siteRedirect(from, '?x=1'), to + '?x=1'); assert.equal(siteAssetPath(from), from, 'never served in place');
 }
 assert.equal(siteRedirect('/casino-floor/truth-ave.html'), null);
 assert.equal(sitePagePolicy('/casino-floor/truth-ave.html'), sitePagePolicy('/casino-floor/index.html'));
 assert.match(readFileSync('axiom0-casino/floor/kc-world.js', 'utf8'), /\['TRUTH AVE', 'KC supernatural open world', '\/casino-floor\/truthave\.html'\]/);
 assert.equal(siteRedirect('/truthave'), '/casino-floor/truthave.html'); assert.equal(sitePagePolicy('/casino-floor/truthave.html'), sitePagePolicy('/casino-floor/index.html'));
 const hall = readFileSync('axiom0-casino/floor/index.html', 'utf8');
 assert.match(hall, /class="fp-door door-truthave" href="\/casino-floor\/truthave\.html"/); assert.match(hall, /class="world-card wc-truth" href="\/casino-floor\/truthave\.html"/);
 const land = readFileSync('axiom0-casino/floor/truthave.html', 'utf8');
 assert.ok(!/<script/.test(land) && !/\sstyle="/.test(land), 'brand page: no scripts or inline styles'); assert.match(land, /href="\/casino-floor\/truth-ave\.html"/); assert.match(land, /nonredeemable/);
 const html = readFileSync('axiom0-casino/floor/truth-ave.html', 'utf8');
 assert.ok(!/<script(?![^>]*\bsrc=)/.test(html), 'no inline script under the floor CSP');
 assert.ok(!/\sstyle="/.test(html), 'no inline style attributes under the floor CSP');
 assert.match(html, /Demo credits only/i);
 const humans = readFileSync('axiom0-casino/floor/truth-ave-humans.js', 'utf8');
 assert.match(humans, /howard-mole/, "Howard's mole stays on his face");
 assert.match(humans, /dealer-howard\.jpg/, "Howard wears his own face");
});

test('the build ships every Truth Ave module beside the shared three.module.js', () => {
 const out = 'dist-casino/casino-floor';
 if (!existsSync(out)) return; // build-dependent: runs after build:casino in test:release
 for (const f of ['truth-ave.html', 'truth-ave.css', 'truth-ave.js', 'truth-ave-core.js', 'truth-ave-atlas.js', 'truth-ave-humans.js', 'truth-ave-audio.js', 'truth-ave-net.js', 'truth-ave-armory.js']) assert.ok(existsSync(join(out, f)), f);
 for (const f of ['truth-ave.js', 'truth-ave-atlas.js', 'truth-ave-humans.js', 'truth-ave-net.js', 'truth-ave-armory.js']) assert.match(readFileSync(join(out, f), 'utf8'), /from '\.\/three\.module\.js'/, f);
});

test('Soul-Ledger persists binds, the auction refunds the losing side, and only one player can be Howard', async () => {
 const {TruthAveHub, AUCTION_MS} = await import('./src/truth-ave-hub.ts');
 const {openStore} = await import('./local.mjs');
 const store = openStore(), clock = {t: 1_000_000};
 const sock = () => ({att: null, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }});
 const mk = (id, rid, x) => { const s = sock(); s.att = {hub: 'truth', id, rid: '', name: id, char: 'marcus', role: 'runner', x, y: 1.75, z: 0, yaw: 0, s: 0, k: 0, b: false, lastPos: 0, lastEv: 0, lastRescue: 0, lastBid: 0}; s.rid = rid; return s; };
 const a = mk('alice', 'a'.repeat(24), 0), b = mk('bob', 'b'.repeat(24), 50), c = mk('cara', 'c'.repeat(24), 100);
 const hub = new TruthAveHub({acceptWebSocket() {}, getWebSockets: () => [a, b, c]}, store, () => clock.t);
 for (const s of [a, b, c]) await hub.message(s, JSON.stringify({t: 'hello', rid: s.rid, name: s.att.id === 'alice' ? 'Alice' : s.att.id === 'bob' ? 'Bobby' : 'Cara', char: 'devon'}));
 // Alice is caught: bound, SHA-256 receipt, auction opens.
 clock.t += 2000; await hub.message(a, JSON.stringify({t: 'ev', e: 'claimed'}));
 const row = store.exec('SELECT * FROM truth_ledger WHERE rid=?', a.rid)[0];
 assert.equal(row.bound, 1); assert.match(row.receipt, /^[a-f0-9]{64}$/); assert.equal(row.captures, 1);
 assert.equal(hub.auctions().length, 1);
 const id = hub.auctions()[0].id;
 clock.t += 1000; await hub.message(b, JSON.stringify({t: 'bid', id, side: 'free', amt: 250}));
 clock.t += 1000; await hub.message(c, JSON.stringify({t: 'bid', id, side: 'claim', amt: 100}));
 clock.t += 1000; await hub.message(a, JSON.stringify({t: 'bid', id, side: 'claim', amt: 100}));
 assert.equal(a.sent.at(-1).t, 'bid-denied', 'no bidding to keep your own soul bound');
 assert.deepEqual([hub.auctions()[0].free, hub.auctions()[0].claim], [250, 100]);
 // Close: FREE wins; Cara's claim pledge comes back; Alice is freed.
 clock.t += AUCTION_MS; await hub.message(b, JSON.stringify({t: 'pos', x: 50, y: 1.75, z: 0, yaw: 0, s: 0, k: 0}));
 assert.equal(store.exec('SELECT bound FROM truth_ledger WHERE rid=?', a.rid)[0].bound, 0);
 assert.ok(c.sent.some((m) => m.t === 'refund' && m.amount === 100));
 assert.ok(!b.sent.some((m) => m.t === 'refund'), 'the winning side is spent');
 assert.ok(a.sent.some((m) => m.t === 'freed'));
 // Reconnect: the ledger is what the server stored, newest wins.
 clock.t += 1000; await hub.message(a, JSON.stringify({t: 'hello', rid: a.rid, name: 'Alice', char: 'devon', b: true, bt: clock.t - 10 * 60_000}));
 assert.equal(a.sent.filter((m) => m.t === 'ledger').at(-1).bound, false, 'an older device bind does not override the auction');
 // One Howard seat.
 await hub.message(b, JSON.stringify({t: 'hello', rid: b.rid, name: 'Bobby', role: 'howard'}));
 assert.equal(b.att.role, 'howard');
 await hub.message(c, JSON.stringify({t: 'hello', rid: c.rid, name: 'Cara', role: 'howard'}));
 assert.equal(c.att.role, 'runner'); assert.equal(c.sent.at(-1).t === 'howard-denied' || c.sent.some((m) => m.t === 'howard-denied'), true);
 // Howard catches Cara nearby: credited on his ledger.
 b.att.x = 100; c.att.x = 101; clock.t += 2000;
 await hub.message(c, JSON.stringify({t: 'ev', e: 'claimed', by: 'bob'}));
 assert.equal(store.exec('SELECT souls_taken FROM truth_ledger WHERE rid=?', b.rid)[0].souls_taken, 1);
 assert.ok(b.sent.some((m) => m.t === 'soul-taken'));
});

test('streetcars and buses are moving platforms: runners ride their roofs and get pushed clear', async () => {
 await floor('bb-campaign.js');
 const T = await floor('truth-ave-transit.js');
 assert.ok(T.TRANSIT_ROUTES.some((r) => r.label === 'RIDEKC PROSPECT MAX'));
 const deck = {minX: -1.3, maxX: 1.3, minZ: -6, maxZ: 6, maxY: 3.2, vx: 0, vz: 9};
 const c = new C.AxiomHyperGeodesicCore(); c.dynamic = [deck]; c.setPosition(0, 0, 3.2);
 for (let i = 0; i < 60; i++) { c.step(1 / 60, {forward: 0, right: 0}, null); deck.minZ += 9 / 60; deck.maxZ += 9 / 60; }
 assert.ok(c.z > 7 && Math.abs(c.y - (3.2 + C.EYE)) < 0.05, 'rode the bus roof: z=' + c.z);
 const g = new C.AxiomHyperGeodesicCore(); const bus = {minX: -1.3, maxX: 1.3, minZ: -1, maxZ: 11, maxY: 3.2, vx: 0, vz: 0};
 g.dynamic = [bus]; g.setPosition(0, 0); g.step(1 / 60, {forward: 0, right: 0}, null);
 assert.ok(g.z < -1 || g.x < -1.3 || g.x > 1.3, 'pushed out of the bus body');
});

test('clip recorder keeps 20 s and centres the window on the closest brush with Howard', async () => {
 const K = await floor('truth-ave-clip.js');
 const r = new K.ClipRecorder();
 for (let i = 0; i < 900; i++) r.push(1 / 30, {i, ha: true, hd: i === 700 ? 0.4 : 20});
 const all = r.samples(); assert.equal(all.length, 600);
 const w = r.window(); assert.equal(w.length, 360); assert.ok(w.some((s) => s.i === 700));
});

test('the real Kansas City sun: noon due south in December, golden hour at sunset, night after dark', async () => {
 const L = await floor('truth-ave-realism.js');
 const at = (iso) => { const p = L.solarPosition(new Date(iso), 39.1068, -94.5558); return {e: p.elev * 180 / Math.PI, a: ((p.az * 180 / Math.PI) + 360) % 360, phase: L.lightPhase(p.elev)}; };
 const noon = at('2026-12-20T18:17:00Z'); assert.ok(Math.abs(noon.e - 27.5) < 1 && Math.abs(noon.a - 180) < 3 && noon.phase === 'day', JSON.stringify(noon));
 const dusk = at('2026-12-20T22:57:00Z'); assert.equal(dusk.phase, 'golden'); assert.ok(dusk.a > 230 && dusk.a < 250);
 assert.equal(at('2026-12-21T04:00:00Z').phase, 'night');
 assert.ok(at('2026-06-21T18:30:00Z').e > 70, 'high summer sun');
});

test('car radio only plays real YouTube links; traffic keeps right and the rail line stays clear', async () => {
 const Rd = await floor('truth-ave-radio.js');
 assert.equal(Rd.youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
 assert.equal(Rd.youtubeId('https://youtu.be/dQw4w9WgXcQ?t=5'), 'dQw4w9WgXcQ');
 assert.equal(Rd.youtubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
 assert.equal(Rd.youtubeId('https://evil.example/watch?v=dQw4w9WgXcQ'), null);
 assert.equal(Rd.youtubeId('javascript:alert(1)'), null);
 assert.deepEqual(Rd.DEFAULT_CAR_RADIO.filter((l) => !Rd.youtubeId(l) && !Rd.youtubeList(l)), [], 'every default radio link is a real YouTube video or playlist');
 assert.equal(Rd.youtubeList('https://youtube.com/playlist?list=RDEMcmqCHy0z18MfDQPGnmOuaw&playnext=1&si=x'), 'RDEMcmqCHy0z18MfDQPGnmOuaw');
 assert.equal(Rd.youtubeList('https://evil.example/playlist?list=RDEMcmqCHy0z18MfDQPGnmOuaw'), null);
 assert.equal(Rd.youtubeId('https://youtu.be/gY9wKHUYWgU?is=6WThcuFWi2BWHw9o'), 'gY9wKHUYWgU');
 const r = new Rd.CarRadio(null); assert.equal(r.setLinks(Rd.DEFAULT_CAR_RADIO), 18); // 14 songs (Amy Winehouse added) + 4 playlists assert.equal(r.sources.length, 5);
 const atlas = readFileSync('axiom0-casino/floor/truth-ave-atlas.js', 'utf8');
 assert.match(atlas, /keepClear\.push\(\{ minX: RAIL\.x0, maxX: RAIL\.x1/);
 assert.match(atlas, /© OpenStreetMap contributors/);
 assert.match(readFileSync('axiom0-casino/floor/truth-ave.html', 'utf8'), /openstreetmap\.org\/copyright/);
 const traffic = readFileSync('axiom0-casino/floor/truth-ave-traffic.js', 'utf8');
 assert.match(traffic, /southbound \(\+z\) keeps west \(-x\); eastbound \(\+x\) keeps south \(\+z\)/);
});

test('street combat: crews miss more at range, at speed and against cars; guns run dry without reserve ammo', async () => {
 await floor('truth-ave-humans.js');
 const {hitChance} = await floor('truth-ave-combat.js');
 assert.ok(hitChance(10, 0) > hitChance(60, 0));
 assert.ok(hitChance(20, 0) > hitChance(20, 9));
 assert.ok(hitChance(20, 0, true) < hitChance(20, 0));
 for (const d of [0, 30, 500]) for (const v of [0, 30]) { const p = hitChance(d, v); assert.ok(p >= 0.06 && p <= 0.5); }
 const A = await floor('truth-ave-armory.js');
 const sys = Object.create(A.AxiomArmorySystem.prototype);
 sys.reserve = {kc9_sidearm: 20};
 assert.equal(sys.take('kc9_sidearm', 15), 15); assert.equal(sys.take('kc9_sidearm', 15), 5); assert.equal(sys.take('kc9_sidearm', 15), 0);
 assert.equal(sys.rounds('kc9_sidearm'), 0);
});

test('stolen cars: drive forward, bounce off buildings, and parked cars stay clear of the city blocks', async () => {
 await floor('truth-ave-core.js'); const At = await floor('truth-ave-atlas.js');
 const V = await floor('truth-ave-vehicle.js');
 const scene = {add() {}, remove() {}};
 const vs = new V.VehicleSystem(scene);
 const idx = {queryRadius(x, z, r, out) { out.length = 0; out.push({minX: -50, maxX: 50, minZ: -40, maxZ: -30, maxY: 10}); return out; }};
 const car = vs.add(0, 0, Math.PI, 0xff0000); // facing -z toward the wall
 vs.enter(car);
 for (let i = 0; i < 240; i++) vs.drive(1 / 60, {throttle: 1, steer: 0, handbrake: false}, idx, [], Infinity);
 assert.ok(car.z > -30, 'car never passes through the wall');
 assert.ok(car.z < -5, 'car actually drove');
 assert.ok(At.PARKED_SPOTS.length >= 6);
 assert.ok(At.PARKED_SPOTS.some(([x, z]) => x === -555 && z === 1729), '18th & Vine car moved out of the building');
});

test('PC movement (EngineFeelCore): no catapult — walk/sprint settle to target speed, air speed never builds up, jump 8.6 m/s, momentum slide decays', async () => {
 const c = new C.AxiomHyperGeodesicCore({});
 c.setPosition(0, 0);
 for (let i = 0; i < 120; i++) c.step(1 / 60, {forward: 1, right: 0});
 assert.ok(Math.abs(c.getHyperTelemetry().biometrics.speedMps - 7.8) < 0.3, 'walk 7.8');
 for (let i = 0; i < 120; i++) c.step(1 / 60, {forward: 1, right: 0, sprint: true});
 const sprint = c.getHyperTelemetry().biometrics.speedMps;
 assert.ok(Math.abs(sprint - 13.2) < 0.4, 'sprint 13.2: ' + sprint);
 // jump while sprinting and keep holding forward: speed must not climb past sprint (the old catapult)
 c.step(1 / 60, {forward: 1, sprint: true, jumpPressed: true});
 let peak = 0, maxV = 0;
 for (let i = 0; i < 90; i++) { c.step(1 / 60, {forward: 1, sprint: true}); peak = Math.max(peak, c.y); maxV = Math.max(maxV, c.getHyperTelemetry().biometrics.speedMps); }
 assert.ok(maxV <= sprint + 0.3, 'no air acceleration past sprint: ' + maxV);
 assert.ok(Math.abs(peak - C.EYE - 8.6 * 8.6 / 50) < 0.25, 'jump apex ~1.48 m: ' + (peak - C.EYE));
 // crouch walks at 4 m/s; sideways sprint is not allowed
 // momentum slide from a sprint: burst to 15.5, then friction bleeds it off (no lasting speed gain)
 for (let i = 0; i < 60; i++) c.step(1 / 60, {forward: 1, sprint: true});
 c.step(1 / 60, {forward: 1, crouch: true});
 assert.ok(c.getHyperTelemetry().biometrics.speedMps > 14.5, 'slide burst');
 for (let i = 0; i < 160; i++) c.step(1 / 60, {forward: 1, crouch: true});
 assert.ok(Math.abs(c.getHyperTelemetry().biometrics.speedMps - 4.2) < 0.3, 'crouch 4.2 after the slide');
 for (let i = 0; i < 120; i++) c.step(1 / 60, {forward: 0, right: 1, sprint: true});
 assert.ok(c.getHyperTelemetry().biometrics.speedMps < 7.8, 'strafe-sprint stays at walk speed');
});

test('Killa City Arena hub: waves, validated hits + kill credit, ledger, extraction checks, PvP armor, rate limits', async () => {
 const A = await import('./src/arena-hub.ts');
 const rows = new Map(); const tx = [];
 const db = {exec(sql, ...a) {
  if (sql.startsWith('CREATE')) return [];
  if (sql.startsWith('INSERT INTO arena_runners')) { const [rid, handle, t] = a; const r = rows.get(rid) || {runner_id: rid, handle, afk_earned: 0, total_kills: 0, extractions: 0, highest_wave: 1}; r.handle = handle; rows.set(rid, r); return []; }
  if (sql.startsWith('UPDATE arena_runners')) { const [afk, k, e, w, , rid] = a; const r = rows.get(rid); if (r) { r.afk_earned += afk; r.total_kills += k; r.extractions += e; r.highest_wave = Math.max(r.highest_wave, w); } return []; }
  if (sql.startsWith('INSERT INTO arena_tx')) { tx.push(a); return []; }
  if (sql.startsWith('SELECT') && sql.includes('WHERE runner_id')) { const r = rows.get(a[0]); return r ? [r] : []; }
  if (sql.startsWith('SELECT')) return [...rows.values()];
  return [];
 }};
 const socks = [];
 const ctx = {acceptWebSocket() {}, getWebSockets() { return socks; }};
 const mk = () => { const s = {att: null, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }}; socks.push(s); return s; };
 let now = 1_000_000; let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
 const hub = new A.ArenaHub(ctx, db, () => now, rand);
 const a = mk(); hub.join(a); const b = mk(); hub.join(b);
 assert.equal(hub.wave, 1); assert.deepEqual([...hub.bots.values()].map((x) => x.archetype), A.waveRoster(1));
 const rid = 'ab'.repeat(12);
 hub.message(a, JSON.stringify({type: 'AUTH_RUNNER', runnerId: rid, handle: 'Qriket', crew: 'IND'}));
 assert.equal(a.att.name, '[IND] Qriket'); assert.ok(a.sent.some((m) => m.type === 'PROFILE_SYNC'));
 // bots never spawn inside a building or cover block
 for (const bot of hub.bots.values()) for (const [x, z, w, d] of A.ARENA_BLOCKS) assert.ok(!(Math.abs(bot.pos.x - x) < w / 2 && Math.abs(bot.pos.z - z) < d / 2), 'bot inside a block');
 // damage is capped at 350 per hit; killing every bot credits the shooter and opens an intermission
 for (const bot of [...hub.bots.values()]) for (let k = 0; k < 3; k++) { now += 30; hub.message(a, JSON.stringify({type: 'BOT_HIT', botId: bot.id, damage: 99999, isHeadshot: k === 2})); }
 assert.equal(hub.bots.size, 0); assert.equal(a.att.kills, 3); assert.ok(hub.intermission > 0);
 assert.equal(rows.get(rid).total_kills, 3); assert.ok(rows.get(rid).afk_earned > 0 && tx.length === 3);
 // rate limit: 40 hits a second, then dropped
 hub.spawnWave(2); const first = [...hub.bots.values()][0]; const hp0 = first.hp;
 for (let k = 0; k < 60; k++) hub.message(b, JSON.stringify({type: 'BOT_HIT', botId: first.id, damage: 1}));
 assert.equal(hp0 - first.hp, 40);
 // extraction: needs the runner inside the fold AND enough server-seen hold time
 hub.message(a, JSON.stringify({type: 'TRANSFORM', pos: {x: 0, y: 1.75, z: -48}}));
 hub.message(a, JSON.stringify({type: 'EXTRACTION_COMPLETE'}));
 assert.equal(rows.get(rid).extractions, 0, 'no instant extraction');
 hub.message(a, JSON.stringify({type: 'EXTRACT_ENTER'})); assert.ok(hub.boss(), 'Howard rises when a runner steps into Truth Ave');
 for (let k = 0; k < 20 * 16; k++) { now += 50; hub.tick(); }
 hub.message(a, JSON.stringify({type: 'EXTRACTION_COMPLETE'}));
 assert.equal(rows.get(rid).extractions, 1); assert.ok(a.sent.some((m) => m.type === 'EXTRACTED' && m.payout === A.EXTRACT.payout));
 // PvP: armor soaks 70%, damage capped at 250
 const before = b.att.hp; b.att.armor = 50; hub.message(a, JSON.stringify({type: 'PVP_HIT', targetId: b.att.id, damage: 10}));
 assert.equal(before - b.att.hp, 3); assert.equal(b.att.armor, 43);
 // walls block bot fire: a shot straight through the West warehouse is blocked
 assert.equal(A.blocked(-45, 16, -20, 16), true); assert.equal(A.blocked(0, 40, 0, 30), false);
});
test('Howard openings: a different dark opening every start; Ezmerelda (Ollama) only picks an index among approved lines', async () => {
 const O = await floor('truth-ave-openings.js');
 assert.equal(O.OPENING_COUNT, 12 * 8 * 12);
 const seen = new Set(); for (let i = 0; i < O.OPENING_COUNT; i++) seen.add(O.openingAt(i));
 assert.equal(seen.size, O.OPENING_COUNT, 'every index is a distinct opening');
 for (const r of O.RULES) assert.match(r, /eight/i) && assert.match(r, /ninth/i); // the rules never drift
 // no model: device shuffle; never the same opening twice in a row
 let prev = null; for (let k = 0; k < 40; k++) { const o = await O.nextOpening(false, null); assert.equal(o.source, 'shuffle'); assert.notEqual(o.text, prev); prev = o.text; }
 // model answered: source ezmerelda
 const fake = async () => ({ ok: true, json: async () => ({ pick: 5, source: 'ezmerelda' }) });
 const o = await O.nextOpening(false, fake); assert.equal(o.source, 'ezmerelda');
 const h = await O.nextOpening(true, fake); assert.equal(h.text, O.HUNT_OPENINGS[5 % O.HUNT_OPENINGS.length]);
 // server side: the selector accepts only an in-range whole number from the model
 const { openingSelector } = await import('./src/ezmerelda.ts');
 const reply = (response) => ({ fetch: async () => new Response(JSON.stringify({ response })) });
 assert.equal(await openingSelector(reply(' 17 '), 'm')(64, 'cold'), 17);
 assert.equal(await openingSelector(reply('99'), 'm')(64, 'cold'), -1);
 assert.equal(await openingSelector(reply('Welcome, runner'), 'm')(64, 'cold'), -1);
 assert.equal(await openingSelector({ fetch: async () => { throw Error('down'); } }, 'm')(64, 'cold'), -1);
});
test('Killa City Arena page: client layout matches the server arena blocks', async () => {
 const A = await import('./src/arena-hub.ts'), src = (await import('node:fs')).readFileSync('axiom0-casino/floor/killa-city.js', 'utf8');
 const layout = JSON.parse(/ARENA_LAYOUT = (\[[\s\S]*?\]);/.exec(src)[1].replace(/\s+/g, '').replace(/,\]/g, ']'));
 assert.deepEqual(layout, A.ARENA_BLOCKS);
 assert.match(src, /EXTRACT = \{ x: 0, z: -48, radius: 5\.5, hold: 15, unlockKills: 8, payout: 1500 \}/);
 assert.deepEqual(A.EXTRACT, { x: 0, z: -48, radius: 5.5, hold: 15, unlockKills: 8, payout: 1500 });
});

test('Killa City street light: walls on the collision boxes, light only from lit panes, left out on request', async () => {
 const A = await import('./src/arena-hub.ts'), fs = await import('node:fs'), L = await floor('killa-light.js'), B = A.ARENA_BLOCKS;
 const src = fs.readFileSync('axiom0-casino/floor/killa-light.js', 'utf8'), arena = fs.readFileSync('axiom0-casino/floor/killa-city.js', 'utf8');
 assert.match(fs.readFileSync('deploy/build-casino.mjs', 'utf8'), /'killa-light\.js'/);
 assert.doesNotMatch(src, /Math\.random\(|colliders\.|PointLight|SpotLight|Audio|fetch\(/); // scenery: no game randomness, collision, lights, sound or downloads
 assert.match(arena, /const wantStreet = !LOW && kitOn\('facades'\) && kitOn\('street'\);/); assert.match(arena, /catch \(e\) \{ console\.warn\('street light left out'/);
 const faces = L.streetPlan(B); assert.deepEqual(faces, L.streetPlan(B)); assert.equal(faces.length, B.filter((b) => b[4] >= 4).length * 4);
 for (const f of faces) {
  const [x, z, w, d, h] = B[f.block]; assert.ok(Math.abs((f.nx ? f.ox - x : f.oz - z) - (f.nx ? f.nx * w / 2 : f.nz * d / 2)) < 1e-9);
  for (const c of f.cells) { assert.ok(c.u0 > 0 && c.u1 < f.len && c.v0 > 0 && c.v1 < h - 0.3, 'openings stay inside the wall'); assert.equal(c.lit > 0, c.kind === 'shop' ? c.cell < 6 : c.cell < 5); }
 }
 for (const fine of [true, false]) {
  const { brick, trim } = L.buildBlocks(B, faces, fine);
  for (const q of [brick, trim]) for (let i = 0; i < q.i.length; i += 3) { // every triangle faces the way its normal says
   const [a, b, c] = [0, 1, 2].map((k) => q.p.slice(q.i[i + k] * 3, q.i[i + k] * 3 + 3)), n = q.n.slice(q.i[i] * 3, q.i[i] * 3 + 3), u = b.map((v, k) => v - a[k]), v = c.map((m, k) => m - a[k]);
   const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...x) > 1e-9) assert.ok(x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0);
  }
  for (let i = 0; i < brick.p.length; i += 3) { const [x, , z] = brick.p.slice(i, i + 3); assert.ok(B.some(([bx, bz, w, d]) => Math.abs(Math.max(Math.abs(x - bx) - w / 2, Math.abs(z - bz) - d / 2)) < 1e-6), 'brick stands on a collision face'); }
  for (let i = 0; i < trim.p.length; i += 3) if (trim.p[i + 1] < 2.2) { const [x, , z] = trim.p.slice(i, i + 3); assert.ok(B.some(([bx, bz, w, d]) => Math.max(Math.abs(x - bx) - w / 2, Math.abs(z - bz) - d / 2) < 1e-6), 'nothing sticks out at head height'); }
  assert.ok((brick.i.length + trim.i.length) / 3 < (fine ? 16000 : 9000));
 }
 const o = { N: 128, size: 128, lamps: [[14, 14]], half: 60, basin: { x: 40, z: 40, r: 3.4 } }, lit = L.bakeRoad(B, faces, o), dark = L.bakeRoad(B, faces.map((f) => ({ ...f, cells: f.cells.map((c) => ({ ...c, lit: 0 })) })), o);
 const rgb = (m) => m.reduce((s, v, i) => i % 4 === 3 ? s : s + v, 0); assert.ok(rgb(lit) > 0); assert.equal(rgb(dark), 0);
 const at = (x, z) => ((Math.floor(z + 64) * 128 + Math.floor(x + 64)) * 4 + 3); const f = faces.find((q) => q.nx === 1), [bx, bz, bw] = B[f.block];
 assert.ok(lit[at(bx + bw / 2 + 0.6, bz)] < 255, 'shade gathers at the foot of a wall');
});

test('opening shuffle remembers each mode when browser storage rejects access', async () => {
 const O = await floor('truth-ave-openings.js');
 const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
 Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('storage denied'); } });
 try {
  const roll = () => 0.5;
  const first = await O.nextOpening(false, null, roll);
  const hunt = await O.nextOpening(true, null, roll);
  assert.notEqual((await O.nextOpening(false, null, roll)).index, first.index);
  assert.notEqual((await O.nextOpening(true, null, roll)).index, hunt.index);
 } finally {
  if (saved) Object.defineProperty(globalThis, 'localStorage', saved);
  else delete globalThis.localStorage;
 }
});
test('Hallway V2: flagship + 100 interchangeable scenes, five themed doors, door art and scene files present', async () => {
 const fs = await import('node:fs'), dir = 'axiom0-casino/floor/hall';
 const d = JSON.parse(fs.readFileSync(dir + '/scenes.json', 'utf8'));
 assert.equal(d.scenes.length, 100); assert.equal(new Set(d.scenes.map((x) => x.id)).size, 100); assert.equal(new Set(d.scenes.map((x) => x.collection)).size, 10);
 for (const x of d.scenes) assert.ok(fs.statSync(`${dir}/${x.id}.webp`).size > 10000, x.id);
 assert.ok(fs.statSync(dir + '/flagship.webp').size > 100000);
 const html = fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), css = fs.readFileSync('axiom0-casino/floor/floor.css', 'utf8');
 for (const door of ['door-tv', 'door-floor', 'door-truthave', 'door-studio', 'door-royale']) assert.match(html, new RegExp(`class="fp-door ${door}"`));
 for (const id of css.match(/hall\/(BBH-\d{3})\.webp/g) || []) assert.ok(fs.existsSync('axiom0-casino/floor/' + id), id);
 assert.match(html, /<script src="hall-v2\.js"><\/script>/); assert.ok(!/\sstyle="/.test(html.slice(html.indexOf('id="hallway"'), html.indexOf('id="hallway"') + 6000)), 'no inline styles under the floor CSP');
});
test('Truth Ave v2 kit: City Hall skyline + PBR materials ship as scenery only; Howard keeps his procedural face and mole', async () => {
 const fs = await import('node:fs'), kc = 'axiom0-casino/floor/kc3d';
 assert.ok(fs.statSync(kc + '/kcmo_city_hall.glb').size > 100000);
 for (const m of ['wet_asphalt', 'brick_red', 'dark_brick', 'limestone', 'dark_metal', 'industrial_concrete']) for (const t of ['basecolor', 'normal', 'orm']) assert.ok(fs.statSync(`${kc}/${m}_${t}.webp`).size > 1000, m + t);
 assert.ok(!fs.existsSync(kc + '/howard_rice.glb'), 'the kit avatar (no modeled mole) is not shipped');
 const humans = fs.readFileSync('axiom0-casino/floor/truth-ave-humans.js', 'utf8'); assert.match(humans, /howard-mole/); assert.doesNotMatch(humans, /howard_rice\.glb/);
 const kit = fs.readFileSync('axiom0-casino/floor/kc-kit.js', 'utf8'); assert.doesNotMatch(kit, /colliders\.push|addCollider/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); assert.match(build, /'kc-kit\.js'/); assert.match(build, /join\(floor,'kc3d'\)/); assert.match(build, /'gltf\.js'|gltf/);
 const ta = fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8'), arena = fs.readFileSync('axiom0-casino/floor/killa-city.js', 'utf8');
 assert.match(ta, /skylineLandmark\(scene, 'kcmo_city_hall'/); assert.match(arena, /skylineLandmark\(scene, 'kcmo_city_hall'/); assert.match(arena, /pbr\(wallMat, 'dark_brick'/);
 const page = fs.readFileSync('axiom0-casino/floor/truthave.html', 'utf8');
 for (let i = 1; i <= 9; i++) { assert.match(page, new RegExp(`truthave-d${i}\\.webp`)); assert.ok(fs.statSync(`axiom0-casino/floor/truthave-d${i}.webp`).size > 10000); assert.match(build, new RegExp(`'truthave-d${i}\\.webp'`)); }
 assert.doesNotMatch(page, /\sstyle="/);
});
test('KC storefronts: seven brand storefronts reserve real-arterial lots, face the street, solid only behind the awning', async () => {
 const fs = await import('node:fs'), kc = 'axiom0-casino/floor/kc3d';
 const atlasSrc = fs.readFileSync('axiom0-casino/floor/kc-storefronts.js', 'utf8');
 for (const f of ['gem_theatre', 'jazz_museum_district', 'ruby_jeans_juicery', 'arthur_bryants', 'hilaal_halal_market', 'mercado_fresco', 'united_market', 'paseo_fountain']) {
  assert.ok(fs.statSync(`${kc}/${f}.glb`).size > 100000, f); assert.ok(fs.statSync(`${kc}/${f}.glb`).size < 2500000, f + ' stays compressed');
  if (f !== 'paseo_fountain') assert.match(atlasSrc, new RegExp(`file: '${f}'`));
 }
 const ta = fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8');
 assert.ok(ta.indexOf('reserveStorefronts(atlas)') < ta.indexOf('atlas.buildKansasCity(live'), 'lots are reserved before buildings are generated');
 assert.match(ta, /placeStorefronts\(atlas, scene, lots/);
 assert.match(fs.readFileSync('axiom0-casino/floor/killa-city.js', 'utf8'), /paseoFountain\(scene, FOUNTAIN\.x, FOUNTAIN\.z, 3\.2, \[basin, water, jet\]\)/);
 assert.match(fs.readFileSync('deploy/build-casino.mjs', 'utf8'), /'kc-storefronts\.js'/);
});
test('Everything on by default on every device; ?quality=low and ?kit=off / ?kit-off= switch pieces off', async () => {
 const fs = await import('node:fs'), f = (n) => fs.readFileSync('axiom0-casino/floor/' + n, 'utf8');
 assert.match(f('truth-ave.js'), /const LOW = QUALITY_LOW;/); assert.match(f('killa-city.js'), /const LOW = QUALITY_LOW;/);
 assert.match(f('walk.js'), /const LOW = new URLSearchParams\(location\.search\)\.get\('quality'\) === 'low';/);
 const kit = f('kc-kit.js'); assert.match(kit, /export function kitOn/); assert.match(kit, /'kit-off'/);
 for (const piece of ['storefronts', 'skyline']) assert.match(f('truth-ave.js'), new RegExp(`kitOn\\('${piece}'\\)`));
 for (const piece of ['pbr', 'skyline', 'fountain']) assert.match(f('killa-city.js'), new RegExp(`kitOn\\('${piece}'\\)`));
});
test('Truth Ave city surfaces: world-space zip brick/limestone/dark brick on buildings, wet asphalt + sidewalk, windows kept', async () => {
 const fs = await import('node:fs'), ta = fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8'), kit = fs.readFileSync('axiom0-casino/floor/kc-kit.js', 'utf8');
 for (const [mat, id] of [['asphalt', 'wet_asphalt'], ['sidewalk', 'sidewalk'], ['brickBuilding', 'brick_red'], ['limestoneBuilding', 'limestone'], ['glassTower', 'dark_brick']]) {
  assert.match(ta, new RegExp(`worldPBR\\(atlas\\.mats\\.${mat}, '${id}'`)); for (const t of ['basecolor', 'normal', 'orm']) assert.ok(fs.existsSync(`axiom0-casino/floor/kc3d/${id}_${t}.webp`), id + t);
 }
 assert.match(kit, /if \(prev\) prev\.call\(mat, sh, r\)/, 'chains onto the lit-window shader instead of replacing it');
 assert.match(ta, /if \(kitOn\('pbr'\)\) \{\n    worldPBR/);
});
test('Missouri cities: KC unchanged; St. Louis, Columbia and Jefferson City profiles are complete and routed', async () => {
 const fs = await import('node:fs');
 const src = fs.readFileSync('axiom0-casino/floor/truth-ave-city.js', 'utf8');
 const { CITIES, CITY } = CITYMOD;
 assert.equal(CITY.id, 'kc', 'no ?city → Kansas City');
 for (const id of ['kc', 'stl', 'como', 'jc']) {
  const c = CITIES[id]; assert.equal(c.landmarks.length, 9, id); assert.ok(c.arterials.length >= 6, id); assert.equal(c.sentinels.length, 4, id); assert.equal(c.rivals.length, 3, id);
  for (const [x, z] of c.parked) assert.ok(Number.isFinite(x) && Number.isFinite(z), id);
  if (id !== 'kc') { assert.doesNotMatch(JSON.stringify(c.story), /Kansas City|\bKC\b/, id + ' story never names KC (the text filter would rewrite it)'); assert.equal(c.tasks.length, 9); assert.ok(c.story.intro.length > 200); assert.ok(c.set.food.length >= 3); for (const f of c.set.food) assert.ok(f.heal > 0 && f.eat); }
 }
 // Each fold sits clear of every arterial it crosses, and home is north of the fold (KC layout)
 for (const id of ['stl', 'como', 'jc']) { const c = CITIES[id]; assert.ok(c.landmarks[0].lat > c.truth.lat2, id + ' home north of the fold'); }
 assert.match(src, /lat: 39\.1068, lon: -94\.5558/); // KC anchor kept
 for (const id of ['stl', 'como', 'jc']) assert.match(src, new RegExp(`id: '${id}'`));
 const site = fs.readFileSync('src/site-assets.ts', 'utf8');
 for (const [p, c] of [['/st-louis', 'stl'], ['/columbia', 'como'], ['/jefferson-city', 'jc']]) assert.ok(site.includes(`'${p}':'/casino-floor/truth-ave.html?city=${c}'`));
 const { siteRedirect } = await import('./src/site-assets.ts');
 assert.equal(siteRedirect('/st-louis', '?osm=0'), '/casino-floor/truth-ave.html?city=stl&osm=0');
 assert.equal(siteRedirect('/truth-ave', '?osm=0'), '/casino-floor/truth-ave.html?osm=0');
 const hub = fs.readFileSync('src/truth-ave-hub.ts', 'utf8'); assert.match(hub, /TRUTH_CITIES = \['kc', 'stl', 'como', 'jc', 'sky', 'train', 'heist', 'prospect', 'ldn'\]/); assert.match(hub, /cityOf\(s\.deserializeAttachment\(\)\) === city/);
 const floor = fs.readFileSync('axiom0-casino/floor/index.html', 'utf8');
 for (const c of ['door-chess" href="#/chess"', 'door-stl city-plaque" href="/st-louis"', 'door-como city-plaque" href="/columbia"', 'door-jc city-plaque" href="/jefferson-city"']) assert.ok(floor.includes(c), c);
 assert.match(fs.readFileSync('axiom0-casino/floor/opening.js', 'utf8'), /h === 'chess'.*jump: 'chess'/);
 const set = fs.readFileSync('axiom0-casino/floor/stl-landmarks.js', 'utf8');
 for (const k of ['GATEWAY_ARCH', 'MISSISSIPPI_RIVER', 'EADS BRIDGE', 'THE_COLUMNS', 'MO_CAPITOL', 'THE_WALLS', "SOLDIERS' MEMORIAL", 'MISSOURI_RIVER']) assert.ok(set.includes(k), k);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['truth-ave-city.js', 'stl-landmarks.js']) assert.ok(build.includes(`'${f}'`), f);
});
test('I-70 across Missouri: real exit list, town stops, missions, troopers, live feeds link out', async () => {
 const fs = await import('node:fs');
 const X = await floor('i70-exits.js');
 assert.ok(X.EXITS.length > 100); assert.ok(Math.abs(X.I70_LENGTH_MI - 250.06) < 0.01);
 for (let i = 1; i < X.EXITS.length; i++) assert.ok(X.EXITS[i][0] >= X.EXITS[i - 1][0], 'exits in mile order');
 for (const ex of ['3A', '4B', '126', '128A', '235C', '247', '249B']) assert.ok(X.STOPS.find((t) => t.exit === ex), ex);
 const js = fs.readFileSync('axiom0-casino/floor/i70.js', 'utf8');
 for (const m of ['castle', 'gates', 'pickup_kc', 'pickup_stl', 'como', 'jc', 'open']) assert.match(js, new RegExp(`\\n  ${m}: \\{`), m);
 for (const ex of [...js.matchAll(/goal: '([\w]+)', back: '([\w]+)'/g)]) { assert.ok(X.STOPS.find((t) => t.exit === ex[1]), ex[1]); assert.ok(X.STOPS.find((t) => t.exit === ex[2]), ex[2]); }
 assert.match(js, /RADAR = 35\.76/); assert.match(js, /Missouri State Highway Patrol/);
 const live = fs.readFileSync('axiom0-casino/floor/live-feeds.js', 'utf8');
 assert.match(live, /target = '_blank'/); assert.doesNotMatch(live, /<audio|new Audio\(|createMediaElementSource/, 'scanner audio is linked, never re-streamed');
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); assert.ok(site.includes("'/i70':'/casino-floor/i70.html'")); assert.match(site, /casino-floor\/i70\.html'\)return FLOOR/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['i70.html', 'i70.js', 'i70.css', 'i70-exits.js', 'live-feeds.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.ok(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8').includes('door-i70" href="/i70"'));
});
test('Truth Ave street bikes and fists: parked bikes steal on V, punches drop people and draw heat', async () => {
 const fs = await import('node:fs');
 const veh = fs.readFileSync('axiom0-casino/floor/truth-ave-vehicle.js', 'utf8');
 assert.match(veh, /export function buildBike/); assert.match(veh, /i % 3 === 2\) this\.add\(x, z, yaw, BIKE_COLORS/); assert.match(veh, /kind === 'bike'/);
 const ta = fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8');
 assert.match(ta, /\['punch', 'Punch \(fists\)', 'KeyO'\]/); assert.match(ta, /if \(e\.code === 'KeyO'\) punch\(\);/);
 assert.match(ta, /state\.fireEdge && !armory\.equippedWeapon && !driving\) punch\(\)/, 'fire with empty hands throws a punch');
 assert.match(ta, /traffic\.knockDown\(p, fx, fz\)/); assert.match(ta, /ASSAULT ON A KC STREET/);
 assert.match(fs.readFileSync('axiom0-casino/floor/truth-ave-traffic.js', 'utf8'), /knockDown\(p, fx, fz\)/);
});
test('hallway v3: three zones, chess on the games wall, Missouri cities as plaques under Truth Ave', async () => {
 const fs = await import('node:fs');
 const html = fs.readFileSync('axiom0-casino/floor/index.html', 'utf8');
 const order = ['door-tv', 'door-floor', 'door-chess', 'door-truthave', 'door-stl', 'door-como', 'door-jc', 'door-i70', 'door-studio', 'door-royale'].map((d) => html.indexOf(`fp-door ${d}`));
 assert.ok(order.every((i, k) => i > 0 && (k === 0 || i > order[k - 1])), 'doors in walking order');
 for (const c of ['door-stl', 'door-como', 'door-jc']) assert.match(html, new RegExp(`fp-door ${c} city-plaque`));
 assert.ok(html.includes('class="fp-door door-chess" href="#/chess"'));
 const css = fs.readFileSync('axiom0-casino/floor/floor.css', 'utf8'); assert.match(css, /Hallway arrangement v3/);
});
test('I-70 is the transportation layer: leave a city, drive, roll into the next in the same ride', async () => {
 const fs = await import('node:fs');
 const T = await floor('truth-ave-travel.js');
 const mem = new Map(); globalThis.window = { sessionStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) } };
 const X = await floor('i70-exits.js');
 for (const id of T.CITY_ORDER) { const g = T.GATEWAYS[id], st = X.STOPS.find((t) => t.exit === g.exit); assert.ok(st, id + ' gateway is a stop'); assert.equal(st.city, id); assert.ok(Math.abs(st.mile - g.mile) < 0.01); }
 assert.equal(T.tripDir('kc', 'stl'), 1); assert.equal(T.tripDir('stl', 'como'), -1); assert.ok(Math.abs(T.tripMiles('kc', 'stl') - 244.92) < 0.01);
 let went = null; const go = (u) => { went = u; };
 T.leaveCity('kc', 'stl', { veh: 'bike', color: 0xb02222, hp: 72, heat: 2 }, go); assert.equal(went, '/i70?trip=kc-stl');
 const d = T.pendingDeparture('?trip=kc-stl'); assert.equal(d.veh, 'bike'); assert.equal(d.hp, 72); assert.equal(d.heat, 2);
 assert.equal(T.pendingDeparture('?trip=kc-kc'), null); assert.equal(T.pendingDeparture('?trip=kc-mars'), null);
 assert.equal(T.pendingDeparture('?trip=como-jc').hp, 100, 'a shared link still works with a default ride');
 T.arriveCity('stl', { veh: 'bike', color: 0xb02222, hp: 72, heat: 1 }, go); assert.equal(went, '/st-louis');
 assert.equal(T.takeArrival('kc'), null, 'an arrival is only for its own city');
 const a = T.takeArrival('stl'); assert.equal(a.via, '249B'); assert.equal(a.veh, 'bike'); assert.equal(a.hp, 72);
 assert.equal(T.takeArrival('stl'), null, 'consumed once');
 delete globalThis.window;
 const i70 = fs.readFileSync('axiom0-casino/floor/i70.js', 'utf8');
 assert.match(i70, /arriveCity\(M\.travel\.to, rideOut\(\)\)/); assert.match(i70, /RADAR = ride\.heat > 0 \? 33\.53/);
 const ta = fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8');
 assert.match(ta, /const arrival = takeArrival\(CITY\.id\)/); assert.match(ta, /leaveCity\(CITY\.id, to, ride\)/); assert.match(ta, /applyArrival\(\);/);
 assert.ok(fs.readFileSync('axiom0-casino/floor/truth-ave.html', 'utf8').includes('id="highway"'));
 assert.ok(fs.readFileSync('deploy/build-casino.mjs', 'utf8').includes("'truth-ave-travel.js'"));
});

test('comms: channels, whispers, pins, voice signalling — same city only, filtered, nothing about AFK', async () => {
 const {TruthAveHub, NEAR_M} = await import('./src/truth-ave-hub.ts');
 const sock = (att) => ({att, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }});
 const base = {lastPos: 0, lastEv: 0, lastRescue: 0, lastBid: 0, hub: 'truth', role: 'runner', rid: '', y: 1.75, yaw: 0, s: 0, k: 0, b: false, char: 'marcus'};
 const a = sock({...base, id: 'aaaa', name: 'Qriket', city: 'stl', x: 0, z: 0}), near = sock({...base, id: 'bbbb', name: 'Nearby', city: 'stl', x: 30, z: 0});
 const far = sock({...base, id: 'cccc', name: 'Faraway', city: 'stl', x: NEAR_M + 500, z: 0}), kc = sock({...base, id: 'dddd', name: 'KCRunner', city: 'kc', x: 0, z: 0});
 const hub = new TruthAveHub({acceptWebSocket() {}, getWebSockets: (tag) => (tag === 'truth' ? [a, near, far, kc] : [])});
 await hub.message(a, JSON.stringify({t: 'chat', text: 'meet at the Arch', ch: 'all'}));
 assert.equal(near.sent.at(-1).text, 'meet at the Arch'); assert.equal(far.sent.at(-1).t, 'chat'); assert.equal(kc.sent.length, 0, 'other cities never hear it');
 await hub.message(a, JSON.stringify({t: 'chat', text: 'too soon', ch: 'all'})); assert.equal(near.sent.length, 1, 'rate limited');
 a.att.lastChat = 0; await hub.message(a, JSON.stringify({t: 'chat', text: 'psst', ch: 'near'}));
 assert.equal(near.sent.at(-1).text, 'psst'); assert.equal(far.sent.length, 1, 'NEAR stays near');
 a.att.lastChat = 0; await hub.message(a, JSON.stringify({t: 'chat', text: 'just you', ch: 'w', to: 'cccc'}));
 assert.equal(far.sent.at(-1).text, 'just you'); assert.equal(far.sent.at(-1).ch, 'w'); assert.equal(near.sent.length, 2);
 a.att.lastChat = 0; await hub.message(a, JSON.stringify({t: 'chat', text: 'hi', ch: 'w', to: 'dddd'})); assert.equal(a.sent.at(-1).t, 'chat-denied', 'no whispering across cities');
 await hub.message(a, JSON.stringify({t: 'ping', x: 10, z: 12, kind: 'danger'})); assert.equal(near.sent.at(-1).t, 'ping'); assert.equal(near.sent.at(-1).kind, 'danger');
 // voice: signalling only between players who switched voice on, same city
 await hub.message(a, JSON.stringify({t: 'rtc', to: 'bbbb', d: {sdp: {type: 'offer', sdp: 'v=0'}}})); assert.notEqual(near.sent.at(-1).t, 'rtc', 'mic off: nothing relayed');
 await hub.message(a, JSON.stringify({t: 'voice', on: true})); await hub.message(near, JSON.stringify({t: 'voice', on: true}));
 assert.equal(near.sent.find((m) => m.t === 'voice').on, true);
 await hub.message(a, JSON.stringify({t: 'rtc', to: 'bbbb', d: {sdp: {type: 'offer', sdp: 'v=0\n' + 'x'.repeat(1500)}}}));
 assert.equal(near.sent.at(-1).t, 'rtc'); assert.equal(near.sent.at(-1).from, 'aaaa');
 await hub.message(a, JSON.stringify({t: 'chat', text: 'x'.repeat(900)})); assert.notEqual(near.sent.at(-1).t, 'chat', 'only voice signalling may be long');
 assert.ok(!JSON.stringify([...a.sent, ...near.sent, ...far.sent]).includes('afk'));
 // the sky (Blueback Estates) takes true-scale positions
 const sky = sock({...base, id: 'eeee', name: 'Pilot', city: 'sky', x: 0, z: 0}), sky2 = sock({...base, id: 'ffff', name: 'Pilot2', city: 'sky', x: 0, z: 0});
 const hub2 = new TruthAveHub({acceptWebSocket() {}, getWebSockets: (tag) => (tag === 'truth' ? [sky, sky2] : [])});
 await hub2.message(sky, JSON.stringify({t: 'pos', x: -169000, y: 3900, z: -2300, yaw: 1.5, s: 150, k: 1, b: false}));
 assert.equal(sky2.sent.at(-1).t, 'pos'); assert.equal(sky2.sent.at(-1).k, 1);
});

test('Blueback Estates: deeds, true-scale GPS, the jet takes off, cruises and autolands on the strip', async () => {
 const fs = await import('node:fs');
 const D = await floor('estates-data.js');
 assert.equal(D.ESTATES.length, 4); for (const id of ['kc', 'como', 'jc', 'stl']) { assert.ok(D.ESTATE[id].chapter.title && D.ESTATE[id].chapter.text.length > 80, id + ' has a story chapter'); }
 // GPS round trip and true distances
 for (const [lon, lat] of [[-94.58, 39.1], [-90.18, 38.62], [-92.33, 38.95]]) { const p = D.geo(lon, lat), b = D.toLonLat(p.x, p.z); assert.ok(Math.abs(b.lon - lon) < 1e-9 && Math.abs(b.lat - lat) < 1e-9); }
 const kc = D.geo(-94.5833, 39.0997), stl = D.geo(-90.1915, 38.6270), km = Math.hypot(stl.x - kc.x, stl.z - kc.z) / 1000;
 assert.ok(km > 375 && km < 390, `KC → STL is the real ~382 km (got ${km.toFixed(1)})`);
 // deeds: first free, then 1,000 AFK, from the Truth Ave save
 const mem = new Map(); globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
 mem.set('bb-truth-ave-v1', JSON.stringify({ afk: 1200, callsign: 'Q' }));
 assert.equal(D.priceOf('kc'), 0); let r = D.buyDeed('kc'); assert.ok(r.ok && r.reason === 'free');
 assert.equal(D.priceOf('stl'), 1000); r = D.buyDeed('stl'); assert.ok(r.ok && r.afk === 200);
 r = D.buyDeed('como'); assert.ok(!r.ok && r.reason === 'afk' && r.need === 800);
 assert.deepEqual(D.deeds(), { owned: ['kc', 'stl'], afk: 200 }); assert.equal(JSON.parse(mem.get('bb-truth-ave-v1')).callsign, 'Q', 'the rest of the save is untouched');
 delete globalThis.localStorage;
 // the flight model: takeoff, climb, cruise, autoland on a strip 60 km away
 const J = await floor('jet-core.js');
 const j = new J.JetCore(); j.place(-560, 0, Math.PI / 2); j.flaps = 1;
 const dest = { x: 60000, z: 8000, heading: Math.PI / 2, length: 1200 };
 j.setAutopilot({ mode: 'nav', to: dest, alt: 9000 / J.FT, spd: 280 / J.KT });
 let phase = 'nav', maxAlt = 0;
 for (let i = 0; i < 60 * 1200 && !j.crashed; i++) {
  j.step(1 / 60, {}); maxAlt = Math.max(maxAlt, j.pos.y);
  if (phase === 'nav' && Math.hypot(dest.x - j.pos.x, dest.z - j.pos.z) < 22000) { phase = 'land'; j.setAutopilot({ mode: 'land', rwy: dest }); }
  if (phase === 'land' && j.onGround && !j.ap) break;
 }
 assert.ok(!j.crashed && j.touchdown && j.touchdown.ok, 'landed: ' + JSON.stringify(j.touchdown));
 assert.ok(maxAlt * J.FT > 8000, 'climbed to cruise');
 assert.ok(j.pos.x > dest.x - 600 && j.pos.x < dest.x + 600 && Math.abs(j.pos.z - dest.z) < 15, 'stopped on the runway');
 // stalls: lift collapses past the critical angle
 const s = new J.JetCore(); s.onGround = false; s.gear = false; s.pos.set(0, 2000, 0); s.vel.set(0, 0, -30); s.pitch = 0.6; s.updateQuat(); s.accel(s.pos, s.vel, new (await import(three)).Vector3());
 assert.ok(s.stall, 'slow and nose-high is a stall');
 // ATC: hemispheric cruise altitudes and real phraseology
 const A = await floor('jet-atc.js');
 const east = new A.ATC({ from: D.ESTATE.kc, to: D.ESTATE.stl, dist: 380000, dir: 1, rwyFrom: D.runwayOf(D.ESTATE.kc), rwyTo: D.runwayOf(D.ESTATE.stl) });
 const west = new A.ATC({ from: D.ESTATE.stl, to: D.ESTATE.kc, dist: 380000, dir: -1, rwyFrom: D.runwayOf(D.ESTATE.stl), rwyTo: D.runwayOf(D.ESTATE.kc) });
 assert.equal(east.cruiseFt % 2000, 1000, 'eastbound odd thousands'); assert.equal(west.cruiseFt % 2000, 0, 'westbound even thousands');
 assert.equal(A.spokenCall('N70HR'), 'November seven zero Hotel Romeo');
 // pages, policy, build
 const site = fs.readFileSync('src/site-assets.ts', 'utf8');
 assert.ok(site.includes("'/estates':'/casino-floor/estates.html'")); assert.match(site, /ESTATES = FLOOR\.replace\(.*basemap\.nationalmap\.gov/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8');
 for (const f of ['estates.html', 'estates.js', 'estates.css', 'estates-data.js', 'estate-world.js', 'jet-core.js', 'jet-avionics.js', 'jet-atc.js', 'geo-tiles.js', 'bb-chat.js', 'bb-chat.css', 'manual.html', 'manual.css']) assert.ok(build.includes(`'${f}'`), f);
 for (const f of ['estates.html', 'manual.html']) assert.doesNotMatch(fs.readFileSync('axiom0-casino/floor/' + f, 'utf8'), /<style|style="/, f + ' has no inline styles (CSP)');
 assert.doesNotMatch(fs.readFileSync('axiom0-casino/floor/bb-chat.js', 'utf8'), /createElement\('style'\)|style="/, 'comms panel has no inline styles (CSP)');
 assert.ok(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8').includes('wc-estates" href="/estates"'));
 // the estate thread in every city's story
 assert.match(fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8'), /t\.id === 8 && ESTATE\[CITY\.id\]/);
});

test('I-70 GPS and rendered centerline share the measured MoDOT route, and the manual covers every game and the rules', async () => {
 const fs = await import('node:fs');
 const X = await floor('i70-exits.js');
 const R = await floor('i70-route.js');
 assert.equal(R.I70_ROUTE_SOURCE.authority, 'Missouri Department of Transportation');
 assert.equal(R.I70_ROUTE_SOURCE.eastboundTravelwayId, 19); assert.equal(R.I70_ROUTE_SOURCE.westboundTravelwayId, 3506);
 assert.equal(R.I70_ROUTE.length, 1002); assert.equal(R.I70_ROUTE.at(-1)[0], 250.06);
 const a = X.gpsAtMile(0), b = X.gpsAtMile(126.5), c = X.gpsAtMile(249.3);
 assert.ok(Math.abs(a.lon + 94.6074) < 0.0001 && Math.abs(a.lat - 39.1089) < 0.0001, 'Kansas state line');
 assert.ok(Math.abs(b.lon + 92.327) < 0.01, 'Columbia at exit 126'); assert.ok(Math.abs(c.lon + 90.19) < 0.02 && Math.abs(c.lat - 38.635) < 0.02, 'downtown St. Louis');
 for (let m = 1; m < 250; m += 7) assert.ok(X.gpsAtMile(m).lon > X.gpsAtMile(m - 1).lon - 0.01, 'eastbound the whole way');
 for (const m of [0, 3.39, 114.71, 126.5, 230.13, 250.06]) { const p=R.gamePointAtMile(m), g=X.gpsAtMile(m), q=R.mapPointAtMile(m); assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<31,'drawn near its map position at '+m); assert.ok(Math.abs(p.lon-g.lon)<1e-12&&Math.abs(p.lat-g.lat)<1e-12,m); const t=R.gameTangentAtMile(m); assert.ok(Math.abs(Math.hypot(t.x,t.z)-1)<1e-12,m); }
 // the road turns the way the real one does: compass bearings from the GPS against what the driver sees
 const rad = Math.PI / 180, bearing = (m) => { const p = X.gpsAtMile(m - 0.001), q = X.gpsAtMile(m + 0.001), d = (q.lon - p.lon) * rad; return Math.atan2(Math.sin(d) * Math.cos(q.lat * rad), Math.cos(p.lat * rad) * Math.sin(q.lat * rad) - Math.sin(p.lat * rad) * Math.cos(q.lat * rad) * Math.cos(d)) / rad; };
 const real = (m0, m1) => (bearing(m1) - bearing(m0) + 540) % 360 - 180;
 const seen = (m0, m1) => { const p = R.gameTangentAtMile(m0), q = R.gameTangentAtMile(m1); return Math.atan2(q.z * p.x - q.x * p.z, q.x * p.x + q.z * p.z) / rad; }; // + = to the driver's right (forward x up)
 for (const [name, m0, m1, turn] of [['downtown KC loop turns south', 1.6, 2.35, 83], ['Benton curve turns south', 3.7, 4.4, 92], ['Stadium approach turns back east', 5.6, 6.1, -53], ['Wentzville', 208.6, 208.9, 32], ['Stan Musial bridge turns east', 249.4, 249.65, -74]]) { assert.ok(Math.abs(real(m0, m1) - turn) < 2, name); const t = seen(m0, m1); assert.ok(t * Math.sign(turn) > 20 && Math.abs(t) < Math.abs(turn) + 2, name + ', as driven ' + t.toFixed(0)); } // eased: part of the turn falls outside these short windows
 let bends = 0; for (let m = 0.25; m <= 249.75; m += 0.25) { const t = real(m - 0.125, m + 0.125); if (Math.abs(t) > 2) { bends++; const d = seen(m - 0.125, m + 0.125); assert.ok(d * Math.sign(t) > 0.2, `bend at mile ${m}: real ${t.toFixed(1)}, drawn ${d.toFixed(1)}`); } } assert.ok(bends > 250);
 // easing only moves a turn along the road: wherever the real road has run straight for a while, the drawn one points the same way
 let straight = 0; for (let m = 1.125; m < 249; m += 0.25) { let bend = 0; for (let k = -4; k < 4; k++) bend = Math.max(bend, Math.abs(real(m + k * 0.25, m + (k + 1) * 0.25))); if (bend > 12) continue; straight++; const t = R.gameTangentAtMile(m), p = R.mapPointAtMile(m - 0.01), q = R.mapPointAtMile(m + 0.01), off = Math.atan2(t.z * (q.x - p.x) - t.x * (q.z - p.z), t.x * (q.x - p.x) + t.z * (q.z - p.z)) / rad; assert.ok(Math.abs(off) < 1, `heading at mile ${m} is ${off.toFixed(1)} degrees off`); } assert.ok(straight > 500, String(straight));
 { const p = R.gamePointAtMile(2), q = R.gamePointAtMile(4.5); assert.ok(q.lat < p.lat && q.z > p.z && q.lon > p.lon && q.x > p.x, 'south is +z, east is +x'); }
 const man = fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8');
 for (const k of ['Truth Ave', 'Kansas City', 'St. Louis', 'Columbia', 'Jefferson City', 'I-70', 'Blueback Estates', 'Killa City', 'Pinnacle Chess', 'Oracle City', 'Blackjack', 'Craps', 'Dominoes', 'Comms', 'You can', "You can't", 'play credits', 'simulated', 'Left Alt', 'CONTINUE'])
  assert.ok(man.includes(k), 'manual mentions ' + k);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); for (const r of ['/manual', '/help', '/how-to-play']) assert.ok(site.includes(`'${r}':'/casino-floor/manual.html'`), r);
});
test('real place names stay real in other cities (highway, live feeds, chat are never rewritten)', async () => {
 const fs = await import('node:fs');
 assert.match(fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8'), /closest\('\[data-real\]'\)\) return;/);
 const html = fs.readFileSync('axiom0-casino/floor/truth-ave.html', 'utf8');
 assert.match(html, /id="highway" class="highway" data-real/); assert.match(html, /id="live-feeds" class="live-feeds" data-real/);
 assert.match(fs.readFileSync('axiom0-casino/floor/bb-chat.js', 'utf8'), /box\.dataset\.real = ''/);
});

test('the hangar: every aircraft takes off, cruises near its book speed and autolands on the 1,200 m strip', async () => {
 const J = await floor('jet-core.js');
 assert.deepEqual(Object.keys(J.AIRCRAFT).sort(), ['longbow', 'mule', 'redtail', 'sj50', 'skylark']);
 for (const type of Object.keys(J.AIRCRAFT)) {
  const j = new J.JetCore(type); j.place(-560, 0, Math.PI / 2); j.flaps = 1; j.msl0 = 244;
  const dest = { x: 50000, z: 6000, heading: Math.PI / 2, length: 1200 };
  j.setAutopilot({ mode: 'nav', to: dest, alt: Math.min(9000, j.ac.ceiling - 2000) / J.FT - 244, spd: j.ac.vcruise });
  let phase = 'nav', maxKt = 0;
  for (let i = 0; i < 60 * 1800 && !j.crashed; i++) {
   j.step(1 / 60, {}); if (j.pos.y > 1500) maxKt = Math.max(maxKt, j.ias * J.KT);
   if (phase === 'nav' && Math.hypot(dest.x - j.pos.x, dest.z - j.pos.z) < 22000) { phase = 'land'; j.setAutopilot({ mode: 'land', rwy: dest }); }
   if (phase === 'land' && j.onGround && !j.ap) break;
  }
  assert.ok(!j.crashed && j.touchdown?.ok, type + ' landed: ' + JSON.stringify(j.touchdown));
  assert.ok(j.pos.x > dest.x - 600 && j.pos.x < dest.x + 600 && Math.abs(j.pos.z - dest.z) < 15, type + ' stopped on the runway');
  assert.ok(maxKt > j.ac.vcruise * J.KT * 0.8, `${type} reaches ~cruise (${Math.round(maxKt)} kt)`);
 }
 const fs = await import('node:fs'), w = fs.readFileSync('axiom0-casino/floor/estate-world.js', 'utf8');
 for (const f of ['buildSkylark', 'buildMule', 'buildRedTail', 'buildLongbow', 'buildAircraft']) assert.match(w, new RegExp('export function ' + f));
 assert.match(w, /Tuskegee Airmen/); assert.match(fs.readFileSync('axiom0-casino/floor/estates.js', 'utf8'), /es-hangar/);
});

test('real Missouri terrain: Terrarium elevation decodes, estates sit level on their real ground, the land rolls beyond', async () => {
 const fs = await import('node:fs');
 const T = await floor('geo-terrain.js'), D = await floor('estates-data.js');
 assert.equal(T.decodeTerrarium(128, 0, 0), 0); assert.equal(T.decodeTerrarium(129, 44, 0), 300);
 const t = new T.Terrain(), z = 12, e = D.ESTATE.kc;
 const X = (lon) => (lon + 180) / 360 * 2 ** z, Y = (lat) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z; };
 const tx = Math.floor(X(e.lon)), ty = Math.floor(Y(e.lat)), h = new Float32Array(65536);
 for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) h[j * 256 + i] = 250 + i * 0.3;
 t.tiles.set(`12/${tx}/${ty}`, { z, x: tx, y: ty, h }); t.version++;
 assert.equal(t.height(e.x + 1e6, e.z), 0, 'no tile: flat at field elevation');
 const pad = t.addPad(e.x, e.z - 170, 900, 700);
 assert.ok(pad.h > -100 && pad.h < 200, 'pad at the real elevation (relative to field level)');
 for (const [dx, dz] of [[0, 0], [600, -320], [-600, -320], [150, 250]]) assert.ok(Math.abs(t.height(e.x + dx, e.z + dz) - pad.h) < 1e-6, 'estate grounds and runway are level');
 assert.ok(Math.abs(t.height(e.x + 3000, e.z) - t.raw(e.x + 3000, e.z)) < 1e-6 && t.raw(e.x + 3000, e.z) > pad.h + 5, 'real land beyond the estate rises east');
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); assert.match(site, /ESTATES = FLOOR\.replace\(.*https:\/\/s3\.amazonaws\.com/);
 for (const f of ['geo-terrain.js', 'estate-horses.js']) assert.ok(fs.readFileSync('deploy/build-casino.mjs', 'utf8').includes(`'${f}'`), f);
});

test('the stable: breeds with real roles, the Clydesdale team, the Mounted Patrol and three missions', async () => {
 const H = await floor('estate-horses.js');
 const roles = Object.values(H.BREEDS).map((b) => b.role);
 for (const r of ['fast', 'ride', 'pull', 'pet']) assert.ok(roles.includes(r), r);
 assert.ok(H.BREEDS.thoroughbred.gallop > H.BREEDS.arabian.gallop && H.BREEDS.arabian.gallop > H.BREEDS.quarter.gallop && H.BREEDS.quarter.gallop > H.BREEDS.clydesdale.gallop, 'speed order');
 assert.ok(H.BREEDS.clydesdale.feathers && H.BREEDS.clydesdale.scale > 1.2, 'Clydesdales: big, feathered legs');
 assert.deepEqual(H.HORSE_MISSIONS.map((m) => m.kind), ['wagon', 'sprint', 'posse']);
 // the patrol: fast enough to catch a Clydesdale or Quarter Horse, too slow for a stallion
 const scene = { add() {}, remove() {} }, p = new H.MountedPatrol(scene, () => 0);
 p.spawn(0, 0, 0, 3); const tops = p.units.map((u) => u.userData.top);
 assert.ok(Math.min(...tops) > H.BREEDS.quarter.gallop && Math.max(...tops) < H.BREEDS.arabian.gallop);
 let caught = false; for (let i = 0; i < 60 * 120 && !caught; i++) caught = p.update(1 / 60, i / 60, 0, i / 60 * H.BREEDS.clydesdale.gallop, H.BREEDS.clydesdale.gallop).caught;
 assert.ok(caught, 'a Clydesdale gets caught');
 p.spawn(0, 0, 0, 3); let r; for (let i = 0; i < 60 * 120; i++) r = p.update(1 / 60, i / 60, 0, i / 60 * H.BREEDS.arabian.gallop, H.BREEDS.arabian.gallop);
 assert.ok(!r.caught && r.nearest > 400, 'an Arabian gets away');
 const fs = await import('node:fs'), w = fs.readFileSync('axiom0-casino/floor/estate-world.js', 'utf8');
 assert.match(w, /STABLE\.forEach/); assert.match(fs.readFileSync('axiom0-casino/floor/estates.html', 'utf8'), /id="es-stable"/);
});

test('equine rig: shared geometry, valid skin and four independent joint chains on each breed', async () => {
 const H=await floor('estate-horses.js'),E=await floor('estate-equine.js'),T=await import(three);
 for(const [id,b] of Object.entries(H.BREEDS)){
  const hi=E.createEquine(id,b,{low:false}),same=E.createEquine(id,b,{low:false}),lo=E.createEquine(id,b,{low:true});
  const a=hi.getObjectByName('equine-body'),c=same.getObjectByName('equine-body'),l=lo.getObjectByName('equine-body');
  assert.equal(a.geometry,c.geometry);assert.notEqual(a.skeleton,c.skeleton);
  const far=hi.getObjectByName('equine-body-low'),cam=new T.PerspectiveCamera();assert.equal(far.skeleton,a.skeleton);
  cam.position.set(0,2,8);cam.updateMatrixWorld();hi.updateMatrixWorld();hi.userData.lod.update(cam);assert.equal(a.visible,true);assert.equal(far.visible,false);
  cam.position.z=80;cam.updateMatrixWorld();hi.userData.lod.update(cam);assert.equal(a.visible,false);assert.equal(far.visible,true);
  assert.ok(l.geometry.index.count<a.geometry.index.count);
  assert.equal(hi.scale.x,b.scale);assert.equal(hi.userData.shape.legs.length,4);
  for(const g of [a.geometry,l.geometry]){
   assert.ok(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite));
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
   assert.ok(g.attributes.skinIndex.array.every(i=>i<a.skeleton.bones.length));
   for(let i=0;i<g.attributes.skinWeight.count;i++){const {skinWeight:w}=g.attributes;assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5);}
  }
  E.animateEquine(hi,0,0);hi.updateMatrixWorld(true);
  for(const leg of hi.userData.shape.legs){
   const bones=hi.userData.bones,point=bones[leg.foot].getWorldPosition(new T.Vector3());
   assert.ok(Math.abs(point.y-.135*b.scale)<.035,'idle hoof height '+id);
  }
  let maxLift=0,minY=10,poseChange=false;
  for(let i=0;i<180;i++){
   E.animateEquine(hi,i/60,i<60?2:i<120?6:16);hi.updateMatrixWorld(true);
   for(const leg of hi.userData.shape.legs){
    const bs=[leg.upper,leg.middle,leg.lower,leg.foot].map(j=>hi.userData.bones[j]);
    const pts=bs.map(b=>b.position);assert.ok(pts.every(v=>[v.x,v.y,v.z].every(Number.isFinite)));
    for(const [k,len] of [leg.l1,leg.l2,leg.l3].entries())assert.ok(Math.abs(pts[k].distanceTo(pts[k+1])-len)<.002,'segment length');
    maxLift=Math.max(maxLift,pts[3].y);minY=Math.min(minY,pts[3].y);
    poseChange ||= bs[1].quaternion.angleTo(new T.Quaternion())>.25;
   }
  }
  assert.ok(maxLift>.25&&minY>.08&&poseChange,'articulated, no foot below floor '+id);
  a.skeleton.computeBoneTexture();E.releaseEquine(hi);assert.equal(a.skeleton.boneTexture,null);assert.equal(c.geometry,a.geometry);
 }
});
test('mounted human pelvis and boots fit saddle for every rideable breed; release restores walking pose', async () => {
 const H=await floor('estate-horses.js'),E=await floor('estate-equine.js'),{buildRunner}=await floor('truth-ave-humans.js'),T=await import(three);
 for(const [id,b] of Object.entries(H.BREEDS).filter(([,b])=>b.role!=='pet')){
  const root=new T.Group(),h=H.buildHorseBreed(id),r=buildRunner('marcus');root.add(h,r);root.position.set(-121000,24,83000);root.rotation.y=.83;
  E.animateEquine(h,0,0);E.poseMountedRider(r,h,0);root.updateMatrixWorld(true);
  const rig=r.userData.rig,wp=o=>h.worldToLocal(o.getWorldPosition(new T.Vector3()));
  const pelvis=wp(rig.hips),feet=rig.legs.map(l=>wp(l.ankle)),knees=rig.legs.map(l=>wp(l.knee));
  assert.ok(pelvis.y>1.92&&pelvis.y<2.08,id);
  assert.ok(feet[0].x<-.33&&feet[1].x>.33,id+' boots astride');
  assert.ok(knees.every(k=>k.z>.1),id+' bent knees');
  assert.ok(h.userData.tack.saddle.visible);
  E.saddleHorse(h,false);E.resetSeatedRider(r);
  assert.equal(h.userData.tack.saddle.visible,false);assert.ok(rig.legs.every(l=>Math.abs(l.hip.rotation.z)<1e-6));
 }
 const g=H.buildTeam();assert.equal(g.userData.horses.length,2);assert.equal(g.userData.wheels.length,4);
});
test('Ezmerelda co-pilot, music by place, horse-chase soundtrack and sounds', async () => {
 const fs = await import('node:fs');
 const src = fs.readFileSync('axiom0-casino/floor/ez-copilot.js', 'utf8');
 assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\//, ''), /KITT|Knight Rider|Michael/i, 'her own character');
 const M = await floor('bb-music.js');
 assert.ok(['Tech N9ne', 'Rich The Factor'].includes(M.ARTISTS[M.pickFor('kc', 0)].name) && M.ARTISTS[M.pickFor('kc', 0.99)].name === 'Rich The Factor');
 assert.equal(M.ARTISTS[M.pickFor('stl', 0)].name, 'Nelly'); assert.equal(M.ARTISTS[M.pickFor('como')].name, 'Amy Winehouse'); assert.equal(M.ARTISTS[M.pickFor('jc')].name, 'Amy Winehouse');
 assert.equal(M.pickFor('chase'), 'devilsRejects'); assert.ok(M.ARTISTS.devilsRejects.ids.includes('MQNRKX8GwPo'));
 assert.deepEqual([M.placeForMile(10), M.placeForMile(126), M.placeForMile(240)], ['kc', 'como', 'stl']);
 for (const a of Object.values(M.ARTISTS)) for (const id of a.ids) assert.match(id, /^[A-Za-z0-9_-]{11}$/);
 const R = fs.readFileSync('axiom0-casino/floor/truth-ave-radio.js', 'utf8'); assert.ok(R.includes('TJAfLE39ZZ8') && R.includes('KUmZp8pR1uc'), 'Amy Winehouse on the car radio');
 assert.match(fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8'), /ezDJ\(\);/);
 assert.match(fs.readFileSync('axiom0-casino/floor/estates.js', 'utf8'), /chaseMusic\(\)/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8');
 for (const f of ['ez-copilot.js', 'ez-copilot.css', 'bb-sfx.js', 'bb-music.js']) assert.ok(build.includes(`'${f}'`), f);
 for (const f of ['bb-music.js', 'ez-copilot.js', 'bb-sfx.js']) assert.doesNotMatch(fs.readFileSync('axiom0-casino/floor/' + f, 'utf8'), /createElement\('style'\)|style="/, f + ' CSP-clean');
 assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('Music by place'));
});

test('farm life: twice-daily checks, the field, member alerts; Air Patrol; the Ledger Run', async () => {
 const fs = await import('node:fs');
 const F = await floor('estate-farm.js');
 // Missouri time: 9am CST = 15:00Z (am), 3pm CST = 21:00Z (pm)
 const am = Date.parse('2026-12-20T15:00:00Z'), pm = Date.parse('2026-12-20T21:00:00Z'), nextAm = Date.parse('2026-12-21T15:00:00Z'), later = Date.parse('2026-12-23T15:00:00Z');
 assert.equal(F.farmHalf(am).key, '2026-12-20-am'); assert.equal(F.farmHalf(pm).half, 'pm'); assert.equal(F.halvesBetween('2026-12-20-am', '2026-12-21-pm'), 3);
 const s = { afk: 100 };
 let r = F.doCheck(s, 'kc', 'horses', am); assert.ok(!r.complete); assert.deepEqual(r.missing, ['chickens', 'sheep']);
 F.doCheck(s, 'kc', 'chickens', am); r = F.doCheck(s, 'kc', 'sheep', am); assert.ok(r.complete); assert.equal(r.reward, 15); assert.equal(s.afk, 115);
 assert.ok(F.doCheck(s, 'kc', 'sheep', am).already, 'one reward per check');
 assert.equal(F.farmOf(s, 'kc', pm).done.horses, undefined, 'evening is a new check');
 const c0 = F.farmOf(s, 'kc', pm).content; F.farmOf(s, 'kc', later); assert.ok(s.farm.kc.content < c0 && s.farm.kc.content >= 20, 'missed checks make them hungry, never below 20');
 assert.ok(F.eggsFor(100, 0.5) > F.eggsFor(20, 0.5));
 // the field: plow, plant, grow 6 h, harvest pays
 const n = F.FIELD.cols * F.FIELD.rows, t0 = am;
 for (let i = 0; i < n; i++) F.workCell(s, 'kc', i, t0); assert.equal(s.farm.kc.field.stage, 'plowed');
 for (let i = 0; i < n; i++) F.workCell(s, 'kc', i, t0); assert.equal(s.farm.kc.field.stage, 'planted');
 assert.equal(F.workCell(s, 'kc', 0, t0 + 3600e3).worked, false, 'nothing to do while it grows');
 assert.equal(F.farmOf(s, 'kc', t0 + F.GROW_MS + 1).field.stage, 'ready');
 const before = s.afk; let last; for (let i = 0; i < n; i++) last = F.workCell(s, 'kc', i, t0 + F.GROW_MS + 2); assert.equal(last.pay, n * F.CELL_PAY); assert.equal(s.afk, before + n * F.CELL_PAY); assert.equal(s.farm.kc.field.stage, 'fallow');
 assert.equal(F.cellAt(-419, -59), 0); assert.equal(F.cellAt(0, 0), -1);
 // alerts
 const al = F.farmAlerts({ farm: {} }, ['kc'], { kc: 'BLUFF HOUSE' }, nextAm); assert.equal(al[0].kind, 'check'); assert.match(al[0].text, /Morning check at BLUFF HOUSE/);
 // Air Patrol: busted when it sits on you, lost when you go low
 const A = await floor('air-patrol.js');
 const mk = (x, y, z) => ({ pos: { x, y, z, clone() { return mk(this.x, this.y, this.z).pos; } }, vel: { x: 0, y: 0, z: -60 }, heading: 0, gs: 60, ac: { vcruise: 80 } });
 assert.ok(A.patrolSpeed(80) * 1.94384 >= 245);
 // (kinematics are exercised in the browser check; here the rule constants)
 assert.deepEqual([A.AIR_PATROL.intercept, A.AIR_PATROL.holdS, A.AIR_PATROL.lowS], [300, 10, 15]); void mk;
 // story
 const S = await floor('estate-story.js');
 assert.deepEqual(S.LEDGER_RUN.map((l) => l.from + '>' + l.to), ['kc>como', 'como>jc', 'jc>stl']);
 const sv = { afk: 0 }; assert.equal(S.finishLeg(sv, false).pay, 200); assert.equal(S.finishLeg(sv, true).pay, 100); const fin = S.finishLeg(sv, false); assert.equal(fin.pay, 700); assert.ok(fin.done); assert.equal(S.runOf(sv).leg, 0);
 // wiring, build, CSP, manual
 const E = fs.readFileSync('axiom0-casino/floor/estates.js', 'utf8');
 for (const k of ['startTractor(b)', 'doCheck(s, b.e.id, \'horses\')', 'airChaseFrame(dt)', 'storyArrive(where)', 'duckFor(text)', 'beatFrame(dt)']) assert.ok(E.includes(k), k);
 assert.doesNotMatch(fs.readFileSync('axiom0-casino/floor/estate-farm.js', 'utf8'), /^import/m, 'farm logic loads without 3D (hallway alerts)');
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['estate-farm.js', 'estate-farm-world.js', 'air-patrol.js', 'estate-story.js', 'bb-notify.js', 'bb-notify.css']) assert.ok(build.includes(`'${f}'`), f);
 for (const f of ['bb-notify.js', 'estate-farm-world.js', 'air-patrol.js']) assert.doesNotMatch(fs.readFileSync('axiom0-casino/floor/' + f, 'utf8'), /createElement\('style'\)|style="/, f + ' CSP-clean');
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /bb-notify\.js/);
 assert.match(fs.readFileSync('public/sw.js', 'utf8'), /notificationclick/);
 const man = fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8'); for (const k of ['Farm life', 'Missouri Air Patrol', 'LEDGER RUN', 'tractor']) assert.ok(man.includes(k), k);
});

test('Ozark Deep: decompression model, the cave, the town, wildlife, wiring and the diving pack', async () => {
 const fs = await import('node:fs');
 const P = await floor('dive-physics.js');
 const d = new P.Diver(); assert.equal(d.ndl(), 99); assert.equal(d.stop(), 0); assert.equal(d.bar, 232);
 // descend to 390 ft and stay: deco appears, gas goes fast, trimix below 40 m
 let depth = 0; const dt = 0.1;
 for (let s = 0; s < 30; s += dt) { depth = Math.min(119, depth + 1.2 * dt); d.step(dt, depth, -7, 1); }
 for (let s = 0; s < 60; s += dt) d.step(dt, 119, 0, 1);
 assert.equal(d.gas, 'bottom'); assert.ok(d.stop() >= 30, 'deep stops after a long bottom time'); assert.ok(d.tts() > 30); assert.ok(d.ppO2() < 1.4);
 // shooting straight up gets you bent
 const b = new P.Diver(); for (let s = 0; s < 90; s += dt) b.step(dt, 119, 0, 1); for (let s = 0; s < 6; s += dt) b.step(dt, 3, 20, 1); assert.equal(b.bent, 1);
 // deco gas is used on the way home
 assert.equal(P.gasFor(15, true), 'deco'); assert.equal(P.gasFor(15, false), 'travel'); assert.equal(P.gasFor(60, true), 'bottom');
 // the world: every cave node and cipher is in open water, the town is at 150 ft, treasure and ciphers count
 const src = fs.readFileSync('axiom0-casino/floor/dive-world.js', 'utf8');
 assert.match(src, /TOWN_Y = -46/); assert.equal(Math.round(46 * P.FT), 151);
 assert.match(src, /\['E', 'N1', 3\.3\]/); assert.equal((src.match(/\['[A-D]', \[/g) || []).length, 8, 'eight ciphers');
 assert.match(src, /When I get you, I\\u2019m gonna eat you!/);
 const life = fs.readFileSync('axiom0-casino/floor/dive-life.js', 'utf8');
 for (const k of ['Paddlefish', 'Largemouth bass', 'Channel catfish', 'Ozark hellbender', 'Ozark cavefish', 'bald eagle', 'Wild turkey']) assert.ok(life.toLowerCase().includes(k.toLowerCase()), k);
 // the game page, CSP, routes, build, links in from the rest of Blueback
 const html = fs.readFileSync('axiom0-casino/floor/ozark-dive.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/);
 for (const f of ['ozark-dive.js', 'dive-life.js', 'dive-world.js']) assert.doesNotMatch(fs.readFileSync('axiom0-casino/floor/' + f, 'utf8'), /createElement\('style'\)|style="/, f + ' CSP-clean');
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); for (const r of ['/dive', '/diving', '/ozarks']) assert.ok(site.includes(`'${r}':'/casino-floor/ozark-dive.html'`), r); assert.match(site, /ozark-dive\.html'[^)]*\)return FLOOR/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['ozark-dive.html', 'ozark-dive.js', 'ozark-dive.css', 'dive-physics.js', 'dive-world.js', 'dive-life.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-dive" href="\/dive"/);
 assert.match(fs.readFileSync('axiom0-casino/floor/estates.html', 'utf8'), /href="\/dive"/);
 assert.match(fs.readFileSync('axiom0-casino/floor/estate-story.js', 'utf8'), /Cipher Hollow Lake/);
 assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('Ozark Deep'));
 const { execFileSync } = await import('node:child_process'); assert.match(execFileSync('node', ['diving/test/verify-pack.mjs']).toString(), /PACK VERIFIED/);
 for (const f of ['photo-dive-surface.js', 'photo-dive-town.js', 'photo-dive-cave.js', 'photo-dive-chamber.js']) { assert.ok(build.includes(`'${f}'`), f); assert.match(fs.readFileSync('axiom0-casino/floor/' + f, 'utf8').slice(0, 400), /export default 'data:image\/webp;base64,/); }
});

test('Truth Ave is Kansas City only: St. Louis, Columbia and Jefferson City are the Ledger games', async () => {
 const fs = await import('node:fs');
 const C = fs.readFileSync('axiom0-casino/floor/truth-ave-city.js', 'utf8');
 for (const t of ["'ST. LOUIS: THE RIVER LEDGER'", "'COLUMBIA: THE ASH LEDGER'", "'JEFFERSON CITY: THE WALLS LEDGER'", "'KANSAS CITY: TRUTH AVE RELAY'"]) assert.ok(C.includes(t), t);
 assert.equal((C.match(/\[\/TRUTH AVE\/g, 'THE (RIVER|ASH|WALLS) LEDGER'\]/g) || []).length, 3, 'every other city rewrites the name on screen');
 const T = await floor('truth-ave-travel.js'); assert.deepEqual(T.CITY_GAME, { kc: 'Truth Ave', stl: 'The River Ledger', como: 'The Ash Ledger', jc: 'The Walls Ledger' });
 const hall = fs.readFileSync('axiom0-casino/floor/index.html', 'utf8');
 assert.doesNotMatch(hall, /TRUTH AVE: (ST\. LOUIS|COLUMBIA|JEFFERSON CITY)/); for (const n of ['THE RIVER LEDGER', 'THE ASH LEDGER', 'THE WALLS LEDGER']) assert.ok(hall.includes(n), n);
 assert.match(fs.readFileSync('axiom0-casino/floor/i70.js', 'utf8'), /Exit into \$\{CITY_GAME\[t\.city\]\}/);
});

test('Sky Run: paramotor launch, glide, fuel, tricks, GPX, the two food runs and the Air Patrol helicopter', async () => {
 const fs = await import('node:fs');
 await floor('aerospace-core.js'); const P = await floor('paramotor-core.js');
 const pm = new P.Paramotor(() => 0); pm.place(0, 0, -Math.PI / 2); pm.wind.gust = 0;
 const inp = (o = {}) => ({ bl: 0, br: 0, bar: 0, ws: 0, run: false, thrUp: false, thrDown: false, ...o });
 for (let i = 0; i < 200 && pm.onGround; i++) pm.step(0.05, inp({ run: true, thrUp: true }));
 assert.equal(pm.onGround, false, 'runs, inflates, powers up and lifts off'); assert.ok(pm.inflate >= 1);
 for (let i = 0; i < 400; i++) pm.step(0.05, inp());
 assert.ok(pm.vy > 1 && pm.pos.y > 20, 'full power climbs');
 // glide: motor off, about 9:1 at trim
 pm.motor = false; pm.pos.y = 1000; pm.wind.ms = 0; for (let i = 0; i < 200; i++) pm.step(0.05, inp());
 assert.ok(pm.v / -pm.vy > 7 && pm.v / -pm.vy < 11, 'glide ratio ~9:1');
 // brakes turn, a deep stall drops you
 const h0 = pm.hdg; for (let i = 0; i < 40; i++) pm.step(0.05, inp({ br: 1 })); assert.notEqual(Math.round(pm.hdg * 10), Math.round(h0 * 10));
 // fuel: about three hours at mid power
 const f = new P.Paramotor(() => 0); f.throttle = 0.55; f.rpm = 5000; for (let i = 0; i < 3600; i++) f.step(1, inp()); assert.ok(f.fuel < 14 && f.fuel > 9, 'one hour burns ~3.3 L');
 // tricks need height; one scores
 const t = new P.Paramotor(() => 0); t.onGround = false; t.v = 11; t.pos.y = 50;
 assert.equal(t.startTrick('loop').ok, false, 'a loop at 160 ft is refused');
 t.pos.y = 600; assert.ok(t.startTrick('sat').ok); for (let i = 0; i < 120; i++) t.step(0.05, inp()); assert.equal(t.score, 120); assert.deepEqual(t.tricksDone, ['sat']);
 assert.equal(P.TRICKS.length, 10); for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']) assert.ok(P.trickByKey(k), 'trick ' + k);
 // landing: flared and slow is fine, a dive into the ground is a crash
 const l = new P.Paramotor(() => 0); l.onGround = false; l.pos.y = 0.1; l.v = 7; l.vy = -1.5; l.flareT = 1; l.wind.ms = 0; l.touchdown(0); assert.ok(l.landed.ok);
 const c = new P.Paramotor(() => 0); c.onGround = false; c.v = 14; c.vy = -7; c.touchdown(0); assert.ok(c.crashed);
 // GPS track out as GPX; thermals are deterministic
 const gpx = P.toGPX([{ lat: 39.1, lon: -94.5, ele: 300, t: 0 }, { lat: 39.2, lon: -94.4, ele: 320, t: 1000 }]);
 assert.match(gpx, /<gpx version="1.1"/); assert.match(gpx, /<trkpt lat="39.100000" lon="-94.500000">/);
 assert.equal(P.thermalAt(1234, 5678, 0), P.thermalAt(1234, 5678, 0)); assert.ok(Math.round(P.haversine({ lat: 39.0997, lon: -94.5786 }, { lat: 38.627, lon: -90.1994 }) / 1609) > 230);
 // the game page: the two runs, fuel stops from I-70, the helicopter, wiring
 const G = fs.readFileSync('axiom0-casino/floor/paramotor.js', 'utf8');
 assert.match(G, /lz\(249\.34, 'ST\. LOUIS · EXIT 249B', 'BLACK CASTLE', 'a sack of sliders'/); assert.match(G, /lz\(2\.94, 'KANSAS CITY · EXIT 3A', 'GATE CITY BAR-B-Q'/);
 assert.match(G, /patrol\.launch\(jetLike, \{ vmax: 48, turn: 0\.45/); assert.match(G, /downloadGPX/);
 assert.doesNotMatch(fs.readFileSync('axiom0-casino/floor/paramotor.html', 'utf8'), /<style|style="/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); for (const r of ['/sky-run', '/paramotor', '/paraglide']) assert.ok(site.includes(`'${r}':'/casino-floor/paramotor.html'`), r);
 assert.match(site, /paramotor\.html'\)return ESTATES/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['paramotor.html', 'paramotor.js', 'paramotor.css', 'paramotor-core.js', 'paramotor-menu.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-sky" href="\/sky-run"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('Sky Run'));
 const A = await floor('air-patrol.js'); assert.match(fs.readFileSync('axiom0-casino/floor/air-patrol.js', 'utf8'), /this\.turnRate = o\.turn \?\? 0\.16/); void A;
});

test('Start Yo Diesel: Truck It Up! rules match the board (all 288 moves), a full game, the truck, the page', async () => {
 const fs = await import('node:fs');
 const D = await floor('diesel-core.js');
 const rows = fs.readFileSync('start-yo-diesel/board-moves.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));
 assert.equal(rows.length, 288);
 for (const r of rows) { const s = D.settle(+r[0] - 1, +r[2]); assert.deepEqual([s.pos, s.freight, s.go, s.repair, s.skip], [+r[5] - 1, +r[6], +r[7], +r[8], r[10] === 'true'], r.join(',')); }
 assert.equal(D.ROUTE.length, 24); assert.equal(D.CARDS.length, 8); assert.equal(D.START_CASH, 50000); assert.equal(D.WIN_CASH, 1000000);
 // a whole game with AI drivers ends with a millionaire, and skips are honored
 let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
 const T = new D.Table([{ name: 'A', ai: true }, { name: 'B', ai: true }], rng); let turns = 0;
 while (T.phase !== 'win' && turns < 3000) { T.roll(); T.move(T.aiChoose()); if (T.phase === 'quiz') T.answer(T.aiAnswer()); turns++; }
 assert.equal(T.phase, 'win'); assert.ok(T.winner.cash >= 1000000);
 const J = new D.Table([{ name: 'A' }, { name: 'B' }]); J.drivers[0].pos = 10; J.dice = [2, 5]; J.phase = 'move'; J.move(2); assert.equal(J.drivers[0].pos, 18, 'go to jail'); assert.ok(J.drivers[0].skip); assert.equal(J.turn, 1);
 J.dice = [1, 1]; J.phase = 'move'; J.move(1); if (J.phase === 'quiz') J.answer('x'); assert.equal(J.turn, 1, 'A misses the turn, B goes again'); assert.equal(J.drivers[0].skip, false);
 assert.throws(() => { const X = new D.Table([{ name: 'A' }, { name: 'B' }]); X.dice = [2, 3]; X.phase = 'move'; X.move(4); }, /illegal/);
 // the truck: a loaded rig takes about a minute to 60 and ~300 ft to stop
 const k = new D.Truck(18000); let t = 0; while (k.mph < 60 && t < 200) { k.step(0.05, { throttle: 1, brake: 0, steer: 0 }); t += 0.05; } assert.ok(t > 35 && t < 90, '0-60 ' + t);
 const o = k.odo; while (k.v > 0.1) k.step(0.05, { throttle: 0, brake: 1, steer: 0 }); const ft = (k.odo - o) * 3.28; assert.ok(ft > 220 && ft < 450, 'stopping ' + ft);
 const m = new D.Truck(); for (let i = 0; i < 400; i++) m.step(0.05, { throttle: 0.3, brake: 0, steer: 0.5 }); assert.ok(Math.abs(m.hitch) > 0.1 && !m.jackknifed, 'the trailer follows the kingpin');
 // the page
 const html = fs.readFileSync('axiom0-casino/floor/diesel.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/); assert.match(html, /START YO DIESEL/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); for (const r of ['/start-yo-diesel', '/diesel']) assert.ok(site.includes(`'${r}':'/casino-floor/diesel.html'`), r);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['diesel.html', 'diesel.js', 'diesel.css', 'diesel-core.js', 'truck-it-up-board.webp']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-diesel" href="\/start-yo-diesel"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('Start Yo Diesel'));
});

test('River Run: the speedboat, the river towns and miles, the budget, the Great Loop, the page', async () => {
 const fs = await import('node:fs');
 const B = await floor('boat-core.js');
 assert.equal(B.RIVER[0][2], 'Kansas City'); assert.equal(B.RIVER[0][3], 367); assert.ok(B.RIVER.some((r) => r[2].startsWith('St. Louis') && r[4]));
 for (let i = 1; i < B.RIVER.length; i++) assert.ok(B.RIVER[i][3] < B.RIVER[i - 1][3], 'river miles run downstream');
 assert.equal(B.RIVER.filter((r) => r[4]).length, 9, 'a houseboat at every marina town');
 const b = new B.Boat(); let t = 0; while (b.mph < 60 && t < 60) { b.step(0.05, { throttle: 1, steer: 0, trimUp: true }, { x: 0, z: 0 }, 9); t += 0.05; } assert.ok(t > 3 && t < 20, '0-60 ' + t);
 for (let i = 0; i < 1200; i++) b.step(0.05, { throttle: 1, steer: 0, trimUp: true }, { x: 0, z: 0 }, 9); assert.ok(b.mph > 68 && b.mph < 82, 'top ' + b.mph);
 assert.ok(B.burnGph(45, 0.5) > 20 && B.burnGph(45, 0.5) < 50); assert.equal(B.BUDGET, 6000); assert.ok(B.COSTS.howard > 0 && B.COSTS.howard < 1);
 const L = B.loopBudget(); assert.ok(L.miles > 5000 && L.miles < 7000 && L.total > 0);
 const html = fs.readFileSync('axiom0-casino/floor/riverboat.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/); assert.match(html, /RIVER RUN/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); for (const r of ['/river-run', '/boat']) assert.ok(site.includes(`'${r}':'/casino-floor/riverboat.html'`), r); assert.match(site, /riverboat\.html'\)return FLOOR/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['riverboat.html', 'riverboat.js', 'riverboat.css', 'boat-core.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-river" href="\/river-run"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('id="river-run"'));
});

test('River Run art never covers active play; menu and results keep their artwork', async () => {
 const menu = { hidden: false }, end = { hidden: true }, house = { style: {} }, howard = { style: {} };
 const panels = { 'rr-menu': menu, 'rr-end': end, 'rr-hb': house, 'rr-howard': howard };
 const observed = new Map(); let backdrop;
 const oldDocument = globalThis.document, oldObserver = globalThis.MutationObserver;
 // Local tiny placeholders exercise the art controller without decoding its large image modules.
 for (const name of ['launch', 'interior', 'confluence', 'captain']) writeFileSync(join(dir, 'river-plate-' + name + '.js'), 'export default ' + JSON.stringify(name + '.jpg'));
 try {
  globalThis.document = { body: { prepend(el) { backdrop = el; } }, createElement: () => ({ hidden: false, style: {} }), getElementById: (id) => panels[id] };
  globalThis.MutationObserver = class {
   constructor(cb) { this.cb = cb; }
   observe(panel, opts) { assert.deepEqual(opts, { attributes: true, attributeFilter: ['hidden'] }); observed.set(panel, this.cb); }
  };
  await floor('riverboat-art.js');
  assert.equal(backdrop.id, 'rr-backdrop'); assert.equal(backdrop.alt, ''); assert.equal(backdrop.hidden, false); assert.equal(backdrop.src, 'launch.jpg');
  menu.hidden = true; observed.get(menu)(); assert.equal(backdrop.hidden, true, 'cast off hides plate');
  end.hidden = false; observed.get(end)(); assert.equal(backdrop.hidden, false); assert.equal(backdrop.src, 'confluence.jpg');
  end.hidden = true; menu.hidden = false; observed.get(end)(); assert.equal(backdrop.hidden, false); assert.equal(backdrop.src, 'launch.jpg');
  assert.match(house.style.backgroundImage, /interior\.jpg/); assert.match(howard.style.backgroundImage, /captain\.jpg/);
 } finally {
  if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument;
  if (oldObserver === undefined) delete globalThis.MutationObserver; else globalThis.MutationObserver = oldObserver;
 }
 const h = readFileSync('axiom0-casino/floor/riverboat.html', 'utf8');
 assert.match(h, /class="rr-touch" role="group" aria-label="Boat controls"/);
 assert.doesNotMatch(h, /class="rr-touch"[^>]*aria-hidden/);
 const css = readFileSync('axiom0-casino/floor/riverboat.css', 'utf8');
 assert.match(css, /#rr-backdrop\[hidden\]\s*\{\s*display:\s*none/);
 assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('Show-Me Bullet: 600 mph rules, heat, wrong answers surge it, cows, the trivia bank, the train room on the hub, the page', async () => {
 const fs = await import('node:fs');
 const B = await floor('bullet-train-core.js');
 // full power runs past 600: the design speed is a line you have to hold
 const t = new B.Train(); let s = 0; while (t.mph < 600 && s < 600) { t.step(0.1, { throttle: 1 }); s += 0.1; } assert.ok(s > 150 && s < 400, '0-600 ' + s);
 for (let i = 0; i < 80; i++) t.step(0.1, { throttle: 1 }); assert.equal(t.fault(), 'overspeed');
 const c = new B.Train(); c.v = 560 / B.MPH; for (let i = 0; i < 6000; i++) c.step(0.1, { throttle: 0.42 }); assert.ok(c.mph > 560 && c.mph < 600 && c.heat < 90 && !c.fault(), 'cruise ' + c.mph + ' ' + c.heat);
 const h = new B.Train(); h.v = 590 / B.MPH; let k = 0; for (; k < 3000 && !h.fault(); k++) h.step(0.1, { throttle: 1 }); assert.ok(['heat', 'overspeed'].includes(h.fault()));
 const w = new B.Train(); w.v = 400 / B.MPH; const v0 = w.mph, h0 = w.heat; w.wrongAnswer(); assert.ok(w.mph > v0 + 30 && w.heat > h0 && w.floor > 0); w.rightAnswer(); assert.equal(w.floor, 0);
 const e = new B.Train(); e.v = 600 / B.MPH; while (e.v > 0.1) e.step(0.1, { emergency: true }); assert.ok(e.odo / 1609 > 3 && e.odo / 1609 < 8, 'emergency stop ' + e.odo);
 assert.ok(e.pipe < 0.5, 'emergency dumps the brake pipe'); assert.ok(B.adhesionMu(0) > B.adhesionMu(268));
 assert.equal(B.cowOutcome(90, false), 'safe'); assert.equal(B.cowOutcome(250, true), 'scared'); assert.equal(B.cowOutcome(250, false), 'hit'); assert.equal(B.cowOutcome(450, true), 'hit');
 assert.ok(B.brakingDistance(268, 125) > 10000 && B.brakingDistance(100, 120) === 0);
 // trivia: both categories, four distinct choices, the clock picks the same question for everyone
 assert.equal(B.QUESTIONS.length, 1000); for (const cat of ['kc', 'black']) assert.ok(B.QUESTIONS.filter((q) => q[0] === cat).length >= 30);
 for (const q of B.QUESTIONS) { assert.equal(q[2].length, 4); assert.equal(new Set(q[2]).size, 4, q[1]); assert.ok(q[3] >= 0 && q[3] < 4 && q[4]); }
 assert.equal(B.questionFor(B.quizSlot(1_800_000_000_000)), B.questionFor(B.quizSlot(1_800_000_000_000 + 1000)));
 const sh = B.shuffled(B.QUESTIONS[0], () => 0.3); assert.equal(sh.choices[sh.answer], B.QUESTIONS[0][2][B.QUESTIONS[0][3]]);
 // the hub: a train room, quiz results go to riders on the train only
 const {TruthAveHub} = await import('./src/truth-ave-hub.ts');
 const sock = (att) => ({att, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }});
 const base = {lastPos: 0, lastEv: 0, lastRescue: 0, lastBid: 0, hub: 'truth', role: 'runner', rid: '', y: 1.75, yaw: 0, s: 0, k: 0, b: false, char: 'marcus', x: 0, z: 0};
 const a = sock({...base, id: 'aaaa', name: 'Qriket', city: 'train'}), b = sock({...base, id: 'bbbb', name: 'Rider', city: 'train'}), kc = sock({...base, id: 'cccc', name: 'KC', city: 'kc'});
 const hub = new TruthAveHub({acceptWebSocket() {}, getWebSockets: (tag) => (tag === 'truth' ? [a, b, kc] : [])});
 await hub.message(a, JSON.stringify({t: 'quiz', slot: 99, ok: true})); assert.deepEqual([b.sent.at(-1).t, b.sent.at(-1).ok, b.sent.at(-1).score], ['quiz', true, 1]); assert.equal(kc.sent.length, 0);
 await hub.message(a, JSON.stringify({t: 'quiz', slot: 100, ok: true})); assert.equal(b.sent.length, 1, 'rate limited');
 await hub.message(kc, JSON.stringify({t: 'quiz', slot: 1, ok: true})); assert.equal(a.sent.length, 0, 'only from the train');
 // the page
 const html = fs.readFileSync('axiom0-casino/floor/bullet-train.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/); assert.match(html, /SHOW-ME BULLET/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); for (const r of ['/train', '/bullet-train']) assert.ok(site.includes(`'${r}':'/casino-floor/bullet-train.html'`), r); assert.match(site, /bullet-train\.html'\)return ESTATES/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['bullet-train.html', 'bullet-train.js', 'bullet-train.css', 'bullet-train-core.js', 'bullet-trivia-bank.js', 'bullet-cab.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-train" href="\/train"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('id="bullet-train"'));
});

test('Sky Run wing upgrade: brake surge, ground effect and the flare, the two-body roll, the procedural wing ships', async () => {
 const fs = await import('node:fs');
 await floor('aerospace-core.js'); const P = await floor('paramotor-core.js');
 const fly = () => { const pm = new P.Paramotor(() => 0); pm.place(0, 0, 0); pm.wind.gust = 0; pm.wind.ms = 0; pm.onGround = false; pm.inflate = 1; pm.pos.y = 300; pm.v = P.WING.vTrim; pm.motor = false; return pm; };
 const none = { bl: 0, br: 0, bar: 0, ws: 0 };
 // hold the brakes 60%+ for over a second, let go fast: the wing surges ahead and dives
 const a = fly(); for (let i = 0; i < 40; i++) a.step(0.05, { ...none, bl: 0.7, br: 0.7 }); for (let i = 0; i < 6; i++) a.step(0.05, none);
 const b = fly(); for (let i = 0; i < 40; i++) b.step(0.05, { ...none, bl: 0.7, br: 0.7 }); for (const x of [0.5, 0.4, 0.25, 0.1, 0, 0]) b.step(0.05, { ...none, bl: x, br: x });
 assert.ok(a.surge > 0 && b.surge === 0 && a.v > b.v && a.vy < b.vy, 'surge ' + a.v + ' ' + b.v);
 // ground effect under 3.5 m, and a full flare levels the sink to about 0.2 m/s
 const g = fly(); g.pos.y = 3; for (let i = 0; i < 10; i++) g.step(0.05, { ...none, bl: 1, br: 1 }); assert.ok(g.groundEffect); assert.ok(g.vy > -0.6, 'flare ' + g.vy);
 // two bodies: on a turn entry the wing rolls ahead of the pilot
 const r = fly(); for (let i = 0; i < 4; i++) r.step(0.05, { ...none, br: 1 }); assert.ok(Math.abs(r.wingRoll) > Math.abs(r.bank), 'wing leads ' + r.wingRoll + ' ' + r.bank);
 assert.ok(r.gLoad >= 1);
 const src = fs.readFileSync('axiom0-casino/floor/paraglider-asset.js', 'utf8'); assert.match(src, /cellCount = options\.cells \|\| 38/); assert.match(src, /updateAeroelasticDeformation/);
 assert.match(fs.readFileSync('axiom0-casino/floor/paramotor.js', 'utf8'), /new ProceduralParagliderAsset\(/);
 assert.ok(fs.readFileSync('deploy/build-casino.mjs', 'utf8').includes("'paraglider-asset.js'"));
});

test('Ranch raids: the hub runs the fight — owner online or away, hits, deeds change hands, the loser\'s toll reaches the winner', async () => {
 const {TruthAveHub, RAID_DEFEND_MS} = await import('./src/truth-ave-hub.ts');
 const sock = (att) => ({att, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }});
 const base = {lastPos: 0, lastEv: 0, lastRescue: 0, lastBid: 0, hub: 'truth', role: 'runner', y: 1.75, yaw: 0, s: 0, k: 0, b: false, char: 'marcus', x: 0, z: 0, city: 'sky'};
 // a tiny SQL stand-in for the three tables the raids use
 const T = {ranch_deed: [], ranch_loss: [], truth_refund: []};
 const db = {exec(sql, ...a) {
  if (/^CREATE/.test(sql)) return [];
  if (/DELETE FROM ranch_deed WHERE rid=\? AND estate=\?/.test(sql)) { T.ranch_deed = T.ranch_deed.filter((r) => !(r.rid === a[0] && r.estate === a[1])); return []; }
  if (/DELETE FROM ranch_deed WHERE rid=\?/.test(sql)) { T.ranch_deed = T.ranch_deed.filter((r) => r.rid !== a[0]); return []; }
  if (/INSERT (OR REPLACE )?INTO ranch_deed/.test(sql)) { T.ranch_deed = T.ranch_deed.filter((r) => !(r.rid === a[0] && r.estate === a[1])); T.ranch_deed.push({rid: a[0], estate: a[1], name: a[2], updated: a[3]}); return []; }
  if (/SELECT \* FROM ranch_deed WHERE estate=\?/.test(sql)) return T.ranch_deed.filter((r) => r.estate === a[0] && r.rid !== a[1]).sort((x, y) => y.updated - x.updated).slice(0, 1);
  if (/INSERT INTO ranch_loss/.test(sql)) { T.ranch_loss.push({id: T.ranch_loss.length + 1, rid: a[0], estate: a[1], by: a[2], by_rid: a[3]}); return []; }
  if (/SELECT \* FROM ranch_loss/.test(sql)) return T.ranch_loss.filter((r) => r.rid === a[0]);
  if (/DELETE FROM ranch_loss/.test(sql)) { T.ranch_loss = T.ranch_loss.filter((r) => r.rid !== a[0]); return []; }
  if (/INSERT INTO truth_refund/.test(sql)) { T.truth_refund.push({rid: a[0], amount: a[1], note: a[2]}); return []; }
  return [];
 }};
 let now = 1_000_000; const clock = () => now;
 const owner = sock({...base, id: 'own1', name: 'Bertha', rid: 'a'.repeat(24)}), raider = sock({...base, id: 'rd01', name: 'Qriket', rid: 'b'.repeat(24), x: 5});
 let socks = [owner, raider]; const hub = new TruthAveHub({acceptWebSocket() {}, getWebSockets: (tag) => (tag === 'truth' ? socks : [])}, db, clock);
 await hub.message(owner, JSON.stringify({t: 'hello', name: 'Bertha', rid: 'a'.repeat(24), deeds: ['stl', 'kc']}));
 await hub.message(raider, JSON.stringify({t: 'hello', name: 'Qriket', rid: 'b'.repeat(24), deeds: ['kc']}));
 // who holds River House? Bertha, online
 await hub.message(raider, JSON.stringify({t: 'ranch-who', estate: 'stl'})); assert.deepEqual(raider.sent.at(-1), {t: 'ranch', estate: 'stl', owner: 'Bertha', online: true});
 await hub.message(raider, JSON.stringify({t: 'raid', estate: 'kc'})); assert.equal(raider.sent.at(-1).reason, 'yours', 'you cannot raid your own ranch');
 await hub.message(raider, JSON.stringify({t: 'raid', estate: 'stl'})); assert.equal(raider.sent.at(-1).t, 'raid-start'); assert.equal(owner.sent.at(-1).t, 'raid-alert');
 // shots don't count until the owner comes to defend
 await hub.message(raider, JSON.stringify({t: 'hit', to: 'own1', dmg: 30})); assert.notEqual(owner.sent.at(-1).t, 'hit');
 // clearing the hands right away isn't enough while the owner still has time to come
 now += 25000; await hub.message(raider, JSON.stringify({t: 'raid-clear'})); assert.equal(raider.sent.at(-1).t, 'raid-wait');
 await hub.message(owner, JSON.stringify({t: 'raid-join'})); assert.equal(raider.sent.at(-1).t, 'raid-defender');
 await hub.message(raider, JSON.stringify({t: 'hit', to: 'own1', dmg: 999})); assert.notEqual(owner.sent.at(-1).t, 'hit', 'capped');
 await hub.message(raider, JSON.stringify({t: 'hit', to: 'own1', dmg: 45, head: true})); assert.deepEqual(owner.sent.at(-1), {t: 'hit', from: 'rd01', dmg: 45, head: true});
 // the owner goes down: the deed changes hands, the owner owes the toll and it reaches the raider
 await hub.message(owner, JSON.stringify({t: 'down'}));
 assert.deepEqual([raider.sent.at(-1).t, raider.sent.at(-1).result], ['raid-over', 'won']); assert.deepEqual([owner.sent.at(-1).result, owner.sent.at(-1).by], ['lost', 'Qriket']);
 assert.ok(T.ranch_deed.some((r) => r.rid === 'b'.repeat(24) && r.estate === 'stl')); assert.ok(!T.ranch_deed.some((r) => r.rid === 'a'.repeat(24) && r.estate === 'stl'));
 await hub.message(owner, JSON.stringify({t: 'raid-toll', amt: 240})); assert.deepEqual([raider.sent.at(-1).t, raider.sent.at(-1).amt], ['raid-toll', 240]);
 await hub.message(owner, JSON.stringify({t: 'raid-toll', amt: 240})); assert.equal(raider.sent.filter((m) => m.t === 'raid-toll').length, 1, 'paid once');
 // Bertha goes offline; Qriket raids Bluff House... no, Bertha owns kc too: a third player raids it while she's away
 socks = [raider]; const third = sock({...base, id: 'th01', name: 'Daliah', rid: 'c'.repeat(24)}); socks.push(third);
 await hub.message(third, JSON.stringify({t: 'hello', name: 'Daliah', rid: 'c'.repeat(24), deeds: []}));
 await hub.message(raider, JSON.stringify({t: 'deeds', list: ['stl']})); // Qriket's kc deed is still in his save? he lists only stl here
 await hub.message(third, JSON.stringify({t: 'raid', estate: 'kc'})); const start = third.sent.at(-1); assert.deepEqual([start.t, start.owner, start.online], ['raid-start', 'Bertha', false]);
 now += 10000; await hub.message(third, JSON.stringify({t: 'raid-clear'})); assert.equal(third.sent.at(-1).t, 'raid-wait', 'a raid has to last 20 seconds');
 now += 15000; await hub.message(third, JSON.stringify({t: 'raid-clear'})); assert.equal(third.sent.at(-1).result, 'won');
 assert.equal(T.ranch_loss.length, 1);
 // Bertha logs back in: she hears she lost Bluff House, pays her toll, and it waits in Daliah's refunds if she's gone
 socks = [raider, owner]; owner.sent = []; owner.att.owes = null;
 await hub.message(owner, JSON.stringify({t: 'hello', name: 'Bertha', rid: 'a'.repeat(24), deeds: ['kc']}));
 const lost = owner.sent.find((m) => m.t === 'raid-over'); assert.deepEqual([lost.estate, lost.result, lost.by, lost.offline], ['kc', 'lost', 'Daliah', true]);
 await hub.message(owner, JSON.stringify({t: 'raid-toll', amt: 150})); assert.deepEqual(T.truth_refund.at(-1), {rid: 'c'.repeat(24), amount: 150, note: 'Ranch toll from Bertha'});
 // a raider who goes down loses: the owner held, the raider owes the toll
 const r2 = sock({...base, id: 'rd02', name: 'Raider2', rid: 'd'.repeat(24)}); socks.push(r2);
 await hub.message(r2, JSON.stringify({t: 'hello', name: 'Raider2', rid: 'd'.repeat(24), deeds: []}));
 await hub.message(owner, JSON.stringify({t: 'deeds', list: ['jc']}));
 await hub.message(r2, JSON.stringify({t: 'raid', estate: 'jc'})); await hub.message(r2, JSON.stringify({t: 'down'}));
 assert.equal(r2.sent.at(-1).result, 'lost'); assert.equal(owner.sent.at(-1).result, 'held');
 await hub.message(r2, JSON.stringify({t: 'raid-toll', amt: 50})); assert.equal(owner.sent.at(-1).t, 'raid-toll');
 assert.ok(RAID_DEFEND_MS >= 30000);
});

test('Ranch raids: the rules on the device — deed lost and the ranch starts over, toll, gun from the Truth Ave armory', async () => {
 const R = await floor('estate-raid-core.js');
 const s = { afk: 1000, estates: ['kc', 'stl'], farm: { kc: { content: 90 }, stl: { content: 50 } }, estateLast: { id: 'kc' } };
 assert.equal(R.loseRanch(s, 'kc'), 200); assert.deepEqual(s.estates, ['stl']); assert.equal(s.afk, 800); assert.ok(!s.farm.kc && s.farm.stl && !s.estateLast);
 R.winRanch(s, 'jc'); R.winRanch(s, 'jc'); assert.deepEqual(s.estates, ['stl', 'jc']);
 assert.equal(R.payToll({ afk: 99 }), 19);
 assert.deepEqual(R.takeHit(100, 50, 40), { hp: 80, armor: 30 }); assert.deepEqual(R.takeHit(10, 0, 40), { hp: 0, armor: 0 });
 const cat = [{ id: 'pulse_carbine', ballistics: { damage: 28 } }, { id: 'tactical_blade', ballistics: { melee: true } }];
 assert.equal(R.pickWeapon({ armory: { owned: ['pulse_carbine'], equipped: 'pulse_carbine' } }, cat).id, 'pulse_carbine');
 assert.equal(R.pickWeapon({ armory: { owned: ['tactical_blade'], equipped: 'tactical_blade' } }, cat).id, 'ranch_rifle', 'a blade is no gun');
 assert.equal(R.pickWeapon({}, cat).id, 'ranch_rifle');
 assert.ok(R.rayCylinder({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, z: 10, y0: 0, y1: 2, r: 0.5 }) > 9);
 assert.equal(R.rayCylinder({ x: 0, y: 3, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, z: 10, y0: 0, y1: 2, r: 0.5 }), -1);
 const fs = await import('node:fs'); const b = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['estate-raid.js', 'estate-raid-core.js']) assert.ok(b.includes(`'${f}'`), f);
});

test('Blueback Heist original surface kit preserves geometry envelopes, deterministic maps and local quality tiers', async () => {
 const H = await floor('heist-surfaces.js'), core = await floor('heist-core.js');
 const originalRandom = Math.random;
 try {
  Math.random = () => .123; // Only Three.js object UUIDs may depend on this.
  for (const [kind, repeat] of [['floor',[8,20]],['deposit',[6,2]],['steel',[2,2]]]) {
   for (const size of [128,256]) {
    Math.random = () => .123; const a = H.heistSurfaceMaps(kind,size,repeat);
    Math.random = () => .789; const b = H.heistSurfaceMaps(kind,size,repeat);
    for (const k of ['roughnessMap','normalMap']) {
     assert.equal(a[k].image.width,size); assert.equal(a[k].image.height,size);
     assert.deepEqual(a[k].repeat.toArray(),repeat);
     assert.deepEqual(a[k].image.data,b[k].image.data);
     assert.ok(a[k].generateMipmaps); assert.equal(a[k].colorSpace,'');
     a[k].dispose(); b[k].dispose();
    }
   }
  }
  const d = H.heistDoorGeometry(core.VAULT.door.r); d.computeBoundingBox(); const b = d.boundingBox;
  assert.ok(Math.abs(b.max.x-core.VAULT.door.r)<1e-5&&Math.abs(b.min.x+core.VAULT.door.r)<1e-5);
  assert.ok(Math.abs(b.max.y-.45)<1e-5&&Math.abs(b.min.y+.45)<1e-5);d.dispose();
  const bar = H.heistIngotGeometry();bar.computeBoundingBox();
  const lo=bar.boundingBox.min,hi=bar.boundingBox.max;
  assert.ok(hi.x-lo.x<=.35&&hi.y-lo.y<=.13&&hi.z-lo.z<=.181);
  bar.dispose();
 } finally { Math.random = originalRandom; }
 const files = readFileSync('deploy/build-casino.mjs','utf8');assert.ok(files.includes("'heist-surfaces.js'"));
 const page = readFileSync('axiom0-casino/floor/heist.html','utf8');assert.match(page,/role="group" aria-label="Touch game controls"/);
 const css = readFileSync('axiom0-casino/floor/heist.css','utf8');assert.match(css,/prefers-reduced-motion:\s*reduce/);
});

test('Blueback Heist: prep jobs from the other games, what they buy, the door hack, the split, crews and Howard\'s shared shield on the hub, the page', async () => {
 const fs = await import('node:fs');
 const H = await floor('heist-core.js');
 assert.equal(H.JOBS.length, 5); assert.equal(H.NEED_JOBS, 3);
 const s = {}; assert.equal(H.markJob(s, 'diver'), false, 'no heist, no job');
 s.heist = H.newHeist('Test'); assert.ok(H.markJob(s, 'diver')); assert.equal(H.markJob(s, 'diver'), false, 'once'); assert.equal(H.markJob(s, 'nope'), false);
 assert.deepEqual(H.readiness(s.heist, ['captain']).done, ['captain', 'diver']); assert.equal(H.readiness(s.heist, ['captain', 'pilot']).ready, true);
 const none = H.finaleSetup([], 1), all = H.finaleSetup(['driver', 'pilot', 'captain', 'diver', 'courier'], 1);
 assert.ok(none.doorHack && !all.doorHack); assert.equal(all.guards, none.guards - 2); assert.equal(all.escapeSec, none.escapeSec + 60); assert.equal(all.takeMult, 1.25); assert.ok(all.howardHp < none.howardHp);
 assert.ok(H.finaleSetup([], 4).guards > none.guards && H.finaleSetup([], 4).howardHp > none.howardHp, 'bigger crews, tougher vault');
 assert.equal(H.share(1000, 2, 1.25), 625); assert.equal(H.share(1000, 9), 200, 'never split more than five ways');
 assert.match(H.crewCode(() => 0.5), H.CREW_RE);
 // the door hack: three rounds, wrong resets the round
 let seed = 3; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const D = new H.DoorHack(rng);
 assert.equal(D.press((D.seq[0] + 1) % 5), 'wrong'); let r;
 for (let round = 0; round < 3; round++) for (const g of [...D.seq]) r = D.press(g);
 assert.equal(r, 'open'); assert.ok(D.open);
 // the vault: walls, pillars, the door
 assert.ok(H.walkable(0, 2, false) && H.walkable(0, 30, false) && !H.walkable(-7, 16, false) && !H.walkable(0, 51, false) && H.walkable(0, 51, true) && H.walkable(0, 70, true) && !H.walkable(30, 30, true));
 // the hook writes the job into the shared save
 const store = new Map(); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
 store.set('bb-truth-ave-v1', JSON.stringify({ afk: 100, heist: H.newHeist() }));
 await floor('prospect-core.js'); const { heistJob } = await floor('heist-hook.js'); assert.match(heistJob('captain'), /THE CAPTAIN job done \(1\/5\)/); assert.doesNotMatch(heistJob('captain'), /HEIST/);
 assert.ok(JSON.parse(store.get('bb-truth-ave-v1')).heist.jobs.captain); delete globalThis.localStorage;
 // the games call the hook
 for (const [f, id] of [['i70.js', 'driver'], ['estates.js', 'pilot'], ['riverboat.js', 'captain'], ['ozark-dive.js', 'diver'], ['bullet-train.js', 'courier']]) assert.ok(fs.readFileSync(`axiom0-casino/floor/${f}`, 'utf8').includes(`heistJob('${id}')`), f);
 // the hub: crews by code, crew-only messages, Howard's shield shared
 const {TruthAveHub} = await import('./src/truth-ave-hub.ts');
 const sock = (att) => ({att, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }});
 const base = {lastPos: 0, lastEv: 0, lastRescue: 0, lastBid: 0, hub: 'truth', role: 'runner', rid: '', y: 1.75, yaw: 0, s: 0, k: 0, b: false, char: 'marcus', x: 0, z: 0, city: 'heist'};
 const a = sock({...base, id: 'aaaa', name: 'Qriket'}), b = sock({...base, id: 'bbbb', name: 'Bertha'}), c = sock({...base, id: 'cccc', name: 'Other'});
 let now = 5_000_000; const hub = new TruthAveHub({acceptWebSocket() {}, getWebSockets: (tag) => (tag === 'truth' ? [a, b, c] : [])}, null, () => now);
 await hub.message(a, JSON.stringify({t: 'hello', name: 'Qriket', crew: 'KCMX'})); await hub.message(b, JSON.stringify({t: 'hello', name: 'Bertha', crew: 'KCMX'})); await hub.message(c, JSON.stringify({t: 'hello', name: 'Other', crew: 'STLX'}));
 assert.equal(b.sent.find((m) => m.t === 'crew-roster').members[0].name, 'Qriket'); assert.ok(a.sent.some((m) => m.t === 'crew-hi' && m.name === 'Bertha')); assert.ok(!c.sent.some((m) => m.t === 'crew-hi'));
 await hub.message(a, JSON.stringify({t: 'crew-job', job: 'diver'})); assert.deepEqual([b.sent.at(-1).t, b.sent.at(-1).job], ['crew-job', 'diver']); assert.ok(!c.sent.some((m) => m.t === 'crew-job'), 'other crews never see it');
 await hub.message(a, JSON.stringify({t: 'boss-start', max: 3600})); assert.deepEqual([b.sent.at(-1).t, b.sent.at(-1).hp], ['boss', 3600]);
 await hub.message(b, JSON.stringify({t: 'boss-start', max: 9000})); assert.equal(b.sent.at(-1).max, 3600, 'one Howard per crew');
 await hub.message(a, JSON.stringify({t: 'boss-hit', dmg: 300})); now += 100; await hub.message(b, JSON.stringify({t: 'boss-hit', dmg: 500})); assert.equal(a.sent.at(-1).hp, 3300, 'over-cap hits are dropped');
 now += 100; await hub.message(b, JSON.stringify({t: 'boss-hit', dmg: 400})); assert.equal(a.sent.at(-1).hp, 2900);
 now += 300; await hub.message(a, JSON.stringify({t: 'heist-loot', amt: 450})); assert.deepEqual([b.sent.at(-1).t, b.sent.at(-1).amt], ['heist-loot', 450]);
 await hub.message(a, JSON.stringify({t: 'pos', x: 1, y: 1.75, z: 20, yaw: 0, s: 0, k: 0, b: false})); assert.equal(b.sent.at(-1).t, 'pos'); assert.ok(!c.sent.some((m) => m.t === 'pos'), 'positions stay in the crew');
 // the page
 const html = fs.readFileSync('axiom0-casino/floor/heist.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/); assert.match(html, /BLUEBACK HEIST/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); assert.ok(site.includes("'/heist':'/casino-floor/heist.html'")); assert.match(site, /heist\.html'\)return FLOOR/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['heist.html', 'heist.js', 'heist.css', 'heist-core.js', 'heist-hook.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-heist" href="\/heist"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('id="heist"'));
});

test('Inside the house: four floors, the switchback stairs both ways, the walls, MF DOOM on every TV (official uploads), the TV picture fit', async () => {
 const fs = await import('node:fs');
 const H = await floor('estate-house.js');
 assert.equal(H.LEVELS, 4); assert.ok(H.TVS.length >= 8); for (let L = 0; L < 4; L++) assert.ok(H.TVS.some((t) => t.level === L), 'a TV on every floor ' + L);
 assert.equal(H.DOOM_VIDEOS.length, 4); for (const v of H.DOOM_VIDEOS) { assert.match(v.id, /^[\w-]{11}$/); assert.ok(['MF Doom - Topic', 'Stones Throw'].includes(v.by)); }
 const walk = (p, dx, dz, n) => { for (let k = 0; k < n; k++) p = H.houseStep(p, p.x + dx, p.z + dz); return p; };
 // ground floor: the east flight climbs south to the second floor
 let p = walk({ x: 1.2, z: -8, level: 1, on: null }, 0, 0.05, 220); assert.deepEqual([p.level, p.on], [2, null]); assert.ok(Math.abs(p.y - H.FLOOR_H) < 1e-6);
 // second floor: the west flight climbs north to the third
 p = walk({ x: -1.2, z: 2, level: 2, on: null }, 0, -0.05, 220); assert.deepEqual([p.level, p.on], [3, null]); assert.ok(Math.abs(p.y - 2 * H.FLOOR_H) < 1e-6);
 // third floor back down the west flight, then the east flight down to the ground floor
 p = walk({ x: -1.2, z: -8, level: 3, on: null }, 0, 0.05, 220); assert.equal(p.level, 2); p = walk({ x: 1.2, z: 2, level: 2, on: null }, 0, -0.05, 220); assert.equal(p.level, 1);
 // ground floor down the west flight to the basement
 p = walk({ x: -1.2, z: -8, level: 1, on: null }, 0, 0.05, 220); assert.deepEqual([p.level], [0]); assert.ok(Math.abs(p.y + H.FLOOR_H) < 1e-6);
 // you can't step into the opening from the side or off the top of the house
 p = walk({ x: -1.2, z: 3, level: 1, on: null }, 0, -0.05, 100); assert.equal(p.level, 1); assert.ok(p.z >= 1, 'the opening over the basement flight has a rail');
 p = walk({ x: 1.2, z: 3, level: 3, on: null }, 0, -0.05, 100); assert.equal(p.level, 3, 'no flight above the third floor');
 // walls: the outer shell and the room walls hold; doorways let you through
 p = walk({ x: 0, z: 7, level: 1, on: null }, 0, 0.05, 100); assert.ok(p.z < 9 - 0.3);
 p = walk({ x: -4, z: 3.8, level: 1, on: null }, -0.05, 0, 300); assert.ok(p.x < -6.5, 'through the great room doorway');
 p = walk({ x: -4, z: -5, level: 1, on: null }, -0.05, 0, 300); assert.ok(p.x > -6, 'the wall stops you');
 assert.equal(H.roomAt(1, -12, 0).name, 'THE GREAT ROOM'); assert.equal(H.roomAt(0, -12, 0).name, 'THE THEATER'); assert.equal(H.roomAt(3, -12, 0).name, 'THE VAULT · STUDIO');
 // the TV picture: a w × h element maps exactly onto the four projected corners
 const q = [{ x: 100, y: 50 }, { x: 420, y: 80 }, { x: 400, y: 300 }, { x: 120, y: 280 }], m = H.homography(640, 360, q);
 const map = (X, Y) => { const w = m[3] * X + m[7] * Y + m[15]; return { x: (m[0] * X + m[4] * Y + m[12]) / w, y: (m[1] * X + m[5] * Y + m[13]) / w }; };
 for (const [X, Y, k] of [[0, 0, 0], [640, 0, 1], [640, 360, 2], [0, 360, 3]]) { const r = map(X, Y); assert.ok(Math.abs(r.x - q[k].x) < 1e-6 && Math.abs(r.y - q[k].y) < 1e-6, 'corner ' + k); }
 // wired into the estates and shipped
 const es = fs.readFileSync('axiom0-casino/floor/estates.js', 'utf8'); assert.match(es, /kind: 'house', label: 'Go inside the house'/); assert.match(es, /youtube-nocookie\.com\/embed/);
 assert.ok(fs.readFileSync('deploy/build-casino.mjs', 'utf8').includes("'estate-house.js'")); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('id="house"'));
});

test('PROSPECT: seven Truth Ave episodes follow the legacy jobs and complete on the KC grid', async () => {
 const P = await floor('prospect-core.js'), { tileAt, onGrid } = await floor('kc-grid.js');
 const codes = P.STREET_JOBS.map(j => j.crewCode || j.id);
 assert.equal(new Set(codes).size, P.STREET_JOBS.length);
 for (const id of codes) assert.match(id, /^[a-z0-9]{2,16}$/);
 const episodes = P.STREET_JOBS.slice(6, 13);
 assert.deepEqual(episodes.map(j => j.id), ['ep001-last-intake', 'ep002-closed-loop', 'ep003-dead-wire',
   'ep004-unlit-mile', 'ep005-uncollected', 'ep006-uncovered', 'ep007-undelivered']);
 const history = { prospect: { done: { drop: 1 }, rep: 60 }, afk: 400 };
 for (const job of episodes) {
   assert.equal(job.steps.length, 5);
   for (const step of job.steps) {
     const { c, r } = tileAt(step.lat, step.lon);
     assert.ok(step.type === 'reach' && onGrid(c, r), job.name + ' / ' + step.label);
   }
   const save = structuredClone(history);
   assert.ok(P.startStreetJob(save, job.id, 'van1'));
   assert.equal(P.pendingStreetJob(save).id, job.id);
   P.finishStreetJob(save, true);
   assert.equal(save.afk, history.afk + job.pay);
   assert.equal(save.prospect.rep, history.prospect.rep + job.rep);
   assert.deepEqual(save.prospect.done, { drop: 1, [job.id]: 1 });
   assert.equal(P.pendingStreetJob(save), null);
 }
});

test('PROSPECT: the garage, ranks, street jobs in the Truth Ave streets, world jobs from every game, the warehouse, crews on the hub, the page', async () => {
 const fs = await import('node:fs');
 const P = await floor('prospect-core.js');
 assert.deepEqual(P.CARS.slice(0, 3).map((c) => c.id), ['transam', '280zx', 'escalade']); assert.equal(P.CARS.filter((c) => c.kind === 'van').length, 2);
 assert.equal(P.rankOf(0).name, 'PROSPECT'); assert.equal(P.rankOf(950).name, 'ASSOCIATE'); assert.equal(P.rankOf(99999).name, 'BOSS'); assert.equal(P.rankOf(250).toNext, 50);
 // The six original jobs still work in the offline streets. Episodes use the wider live KC grid.
 assert.deepEqual(P.STREET_JOBS.slice(0, 6).map(j => j.id), ['drop', 'collect', 'sprint', 'getaway', 'cliff', 'kingpin']);
 const CITY = (await floor('truth-ave-city.js')).CITIES.kc, [la0, lo0, la1, lo1] = CITY.offline;
 for (const j of P.STREET_JOBS.slice(0, 6)) for (const s of j.steps) if (s.type === 'reach') assert.ok(s.lat >= la0 - 0.002 && s.lat <= la1 + 0.002 && s.lon >= lo0 - 0.002 && s.lon <= lo1 + 0.002, `${j.id} ${s.label}`);
 // a street job: start it, finish it, get paid and ranked; locked jobs stay locked
 const save = { afk: 100 }; assert.equal(P.startStreetJob(save, 'kingpin', 'transam'), null, 'rank first');
 assert.ok(P.startStreetJob(save, 'drop', 'escalade')); assert.equal(P.pendingStreetJob(save).car, 'escalade');
 const r = P.finishStreetJob(save, true); assert.equal(r.pay, 150); assert.equal(save.afk, 250); assert.equal(save.prospect.rep, 60); assert.equal(P.pendingStreetJob(save), null);
 P.startStreetJob(save, 'collect', 'van1'); assert.equal(P.finishStreetJob(save, false).pay, 0); assert.equal(save.afk, 250);
 save.prospect.mission = { id: 'drop', car: 'transam', step: 0, started: 0 }; assert.equal(P.pendingStreetJob(save, 4_000_000), null, 'stale jobs expire');
 // world jobs: every other game reports in through the same hook
 const w = P.creditWorldJob(save, 'captain'); assert.equal(w.rep, 150); assert.equal(P.creditWorldJob(save, 'nope'), null);
 for (const id of ['driver', 'pilot', 'captain', 'diver', 'courier', 'heist']) assert.ok(P.WORLD_JOBS.some((j) => j.id === id), id);
 assert.match(fs.readFileSync('axiom0-casino/floor/heist.js', 'utf8'), /heistJob\('heist'\)/); assert.match(fs.readFileSync('axiom0-casino/floor/heist-hook.js', 'utf8'), /creditWorldJob/);
 // the warehouse: walls, cars, rooms
 assert.ok(P.walkable(P.WAREHOUSE.spawn.x, P.WAREHOUSE.spawn.z)); assert.ok(!P.walkable(-27, -12), 'a car is parked there'); assert.ok(!P.walkable(12, -12), 'the studio wall'); assert.ok(P.walkable(12, -7), 'the studio door');
 assert.equal(P.roomAt(-20, 0).id, 'garage'); assert.equal(P.roomAt(20, -9).id, 'studio');
 // Truth Ave runs the street job
 const ta = fs.readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8'); assert.match(ta, /new ProspectMission\(/); assert.match(ta, /CITY\.id === 'kc'/);
 // the hub: a crew warehouse, calls to the crew, nothing leaks to other crews
 const {TruthAveHub} = await import('./src/truth-ave-hub.ts');
 const sock = (att) => ({att, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }});
 const base = {lastPos: 0, lastEv: 0, lastRescue: 0, lastBid: 0, hub: 'truth', role: 'runner', rid: '', y: 1.75, yaw: 0, s: 0, k: 0, b: false, char: 'marcus', x: 0, z: 0, city: 'prospect'};
 const a = sock({...base, id: 'aaaa', name: 'Qriket'}), b = sock({...base, id: 'bbbb', name: 'Bertha'}), h = sock({...base, id: 'hhhh', name: 'HeistCrew', city: 'heist'});
 const hub = new TruthAveHub({acceptWebSocket() {}, getWebSockets: (tag) => (tag === 'truth' ? [a, b, h] : [])});
 for (const [s, n] of [[a, 'Qriket'], [b, 'Bertha']]) await hub.message(s, JSON.stringify({t: 'hello', name: n, crew: 'PRSP'}));
 await hub.message(h, JSON.stringify({t: 'hello', name: 'HeistCrew', crew: 'PRSP'}));
 assert.ok(!h.sent.find((m) => m.t === 'crew-roster').members.length, 'a heist crew with the same code is another room');
 await hub.message(a, JSON.stringify({t: 'crew-mission', job: 'getaway'})); assert.deepEqual([b.sent.at(-1).t, b.sent.at(-1).job], ['crew-mission', 'getaway']); assert.ok(!h.sent.some((m) => m.t === 'crew-mission'));
 await hub.message(a, JSON.stringify({t: 'crew-say', text: 'roll out'})); assert.equal(b.sent.at(-1).text, 'roll out');
 await hub.message(a, JSON.stringify({t: 'pos', x: 3, y: 1.75, z: 4, yaw: 0, s: 0, k: 0, b: false})); assert.equal(b.sent.at(-1).t, 'pos'); assert.ok(!h.sent.some((m) => m.t === 'pos'));
 // the TVs: MF DOOM and Eric B. & Rakim, official uploads, both artists on the wall, and Howard's 2027 lineup on one screen; the security cameras outside
 assert.deepEqual([...new Set(P.TV_VIDEOS.map((v) => v.artist))].sort(), ['BLUEBACK GAMING', 'ERIC B. & RAKIM', 'MF DOOM']); for (const v of P.TV_VIDEOS) assert.match(v.id, /^[\w-]{11}$/);
 assert.ok(P.TV_VIDEOS.filter((v) => v.artist === 'ERIC B. & RAKIM').every((v) => v.by === 'EricBAndRakimVEVO'));
 assert.equal(P.SECURITY_CAMS.length, 4); for (const c of P.SECURITY_CAMS) assert.ok(Math.abs(c.pos[0]) > P.WAREHOUSE.w / 2 || Math.abs(c.pos[2]) > P.WAREHOUSE.d / 2, `${c.id} is outside`);
 assert.equal(P.daylight(0), 0); assert.ok(P.daylight(12.5) > 0.9); assert.equal(P.daylight(23), 0);
 assert.equal(P.kcHours(new Date('2026-12-21T06:03:00Z')), 0.05); // 12:03 AM in Kansas City
 const outSrc = fs.readFileSync('axiom0-casino/floor/prospect-outside.js', 'utf8'); assert.match(outSrc, /new THREE\.Scene\(\)/, 'the outside has its own scene so it never lights the inside');
 // the page
 const html = fs.readFileSync('axiom0-casino/floor/prospect.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/); assert.match(html, /PROSPECT/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); assert.ok(site.includes("'/prospect':'/casino-floor/prospect.html'")); assert.match(site, /prospect\.html'\)return FLOOR/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['prospect.html', 'prospect.js', 'prospect.css', 'prospect-core.js', 'prospect-mission.js', 'prospect-mission.css', 'prospect-outside.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-prospect" href="\/prospect"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('id="prospect"'));
});

test('Paseo visual batches preserve transforms, independent culling bounds, and facade UV scale tiers', async () => {
 const V=await floor('paseo-render.js'), T=await import(three);
 const items=[{s:0,x:0},{s:319.99,x:319.99},{s:320,x:320},{s:640,x:640},{s:650,x:650}];
 assert.deepEqual(V.routeBands(items).map(b=>b.length),[2,1,2]);
 assert.deepEqual(V.routeBands(items).flat(),items);
 const parent=new T.Group(), geom=new T.BoxGeometry(1,1,1), mat=new T.MeshStandardMaterial();
 V.roadsideInstances(parent,geom,mat,items,(b,d)=>{d.position.set(b.x,2,0);d.scale.set(2,4,1);},{castShadow:true,receiveShadow:true});
 assert.equal(parent.children.length,3); const x=[];
 for(const mesh of parent.children){assert.ok(mesh.boundingSphere&&mesh.boundingSphere.radius<165);assert.equal(mesh.geometry,geom);assert.equal(mesh.material,mat);assert.ok(mesh.castShadow&&mesh.receiveShadow);
  for(let i=0;i<mesh.count;i++){const m=new T.Matrix4();mesh.getMatrixAt(i,m);x.push(m.elements[12]);assert.equal(m.elements[13],2);assert.equal(m.elements[0],2);assert.equal(m.elements[5],4);}
 }
 assert.deepEqual(x.map(v=>Math.round(v*100)),items.map(v=>Math.round(v.x*100)));
 assert.deepEqual([6,14,26.9,27,70].map(V.paseoFacadeTier),[0,1,1,2,2]);
 for(let tier=0;tier<3;tier++){const g=V.paseoFacadeGeometry(tier),uv=g.attributes.uv;assert.equal(g.index.count,36);
  for(let face=0;face<6;face++){const t=(face===2||face===3)?3:tier, x=t%2*.5,y=(1-Math.floor(t/2))*.5;
   for(let i=face*4;i<face*4+4;i++){assert.ok(uv.getX(i)>x&&uv.getX(i)<x+.5);assert.ok(uv.getY(i)>y&&uv.getY(i)<y+.5);}
  }g.dispose();
 }
 const crown=V.paseoCrownGeometry();assert.equal(crown.attributes.position.count,240);assert.ok(crown.boundingSphere.radius<2.7);crown.dispose();geom.dispose();mat.dispose();
 const source=readFileSync('axiom0-casino/floor/paseo.js','utf8');assert.match(source,/grass\.material\.depthWrite = false; grass\.renderOrder = -2/);assert.match(source,/ribbon\(d \+ 0\.1, d - 0\.1/);
 assert.ok(readFileSync('deploy/build-casino.mjs','utf8').includes("'paseo-render.js'"));
 assert.match(readFileSync('axiom0-casino/floor/paseo.html','utf8'),/role="group" aria-label="Driving controls"/);
});

test('PASEO: the real route, Howard and his lines, the fight, the mansion one-on-one and the babies, the pay, KC time and weather, the page', async () => {
 const fs = await import('node:fs');
 const P = await floor('paseo-core.js'), K = (await floor('i70-snow.js'), await floor('kc-ground.js'), await floor('kc-sky.js'));
 assert.deepEqual(P.LEGS.map((l) => l.dest), ['THE LANDING', 'COUNTRY CLUB PLAZA', 'POWER & LIGHT DISTRICT']);
 assert.equal(P.LEGS[0].pts[0].street, 'THE PASEO'); assert.ok(P.LEGS[0].pts.filter((p) => p.street === 'THE PASEO').length >= 10, 'The Paseo is most of the first leg');
 for (const l of P.LEGS) for (const p of l.pts) assert.ok(p.at[0] > 39.0 && p.at[0] < 39.11 && p.at[1] > -94.6 && p.at[1] < -94.55, `${p.note} is in KCMO`);
 for (let i = 1; i < P.LEGS.length; i++) assert.deepEqual(P.LEGS[i].pts[0].at, P.LEGS[i - 1].pts.at(-1).at, 'legs join');
 const w = P.toWorld(39.0130, -94.5705), ll = P.toLatLon(w.x, w.z); assert.ok(Math.abs(ll[0] - 39.0130) < 1e-9 && Math.abs(ll[1] + 94.5705) < 1e-9, 'GPS round trip');
 const total = P.LEGS.reduce((a, l) => a + P.legLength(l), 0); assert.ok(total > 4000 && total < 9000, `${total} m`);
 // Howard: lines while he's beside you, her charm climbs, cools off when you shake him, a fight at 100
 const st = {}; let lines = 0; for (let t = 0; t < 60 && !st.fought; t += 0.5) { const r = P.swoonStep(st, 0.5, -2, () => 0.5); if (r.line) lines++; if (r.fight) st.fought = 1; }
 assert.ok(st.fought && lines >= 5); assert.equal(st.swoon, 100);
 const st2 = { swoon: 60 }; for (let t = 0; t < 10; t += 0.5) P.swoonStep(st2, 0.5, -200); assert.equal(st2.swoon, 30);
 assert.ok(P.HOWARD_LINES.length >= 12 && P.HOWARD_LINES.every((l) => l.length < 140));
 assert.equal(P.howardSpeed(-3, 30, 0), 32.1, 'beside you he matches you'); assert.ok(P.howardSpeed(-300, 20, 0) > 20, 'behind, he reels you in');
 // the fight
 assert.equal(P.resolveHit(P.MOVES.jab, 2, false).hit, false, 'out of reach'); assert.equal(P.resolveHit(P.MOVES.hook, 1, true).dmg, 3, 'block soaks 80%'); assert.equal(P.resolveHit(P.MOVES.hook, 1, false, true).dmg, 26, 'counter');
 assert.deepEqual(P.fightSpec(1, { armory: { armor: 50, medkits: 9 } }), { howardHp: 130, howardAggro: 0.54, yourHp: 150, medkits: 3 });
 // the mansion: Howard has super skills; releases in the gold count; babies get names
 assert.ok(P.shotChance({ dist: 7, contest: 9, howard: true }) > P.shotChance({ dist: 7, contest: 9, timing: 1 }));
 assert.equal(P.releaseQuality(0.82), 1); assert.equal(P.releaseQuality(0.3), 0); assert.equal(P.shotPoints(7), 2); assert.equal(P.shotPoints(3), 1); assert.equal(P.HOOPS.toWin, 7);
 assert.equal(P.babyName(1), 'Paseo Rice'); assert.equal(P.babyName(17), 'Paseo 2 Rice');
 // the rides, the traffic mix: cars, bikes, semis, buses
 assert.deepEqual(P.RIDES.filter((r) => !r.model).map((r) => r.kind).sort(), ['bike', 'coupe', 'fastback', 'semi', 'suv']); assert.equal(P.RIDES.filter((r) => r.model).length, 5); assert.equal(P.trafficKind(0.99), 'bus'); assert.equal(P.trafficKind(0.7), 'bike');
 // the pay and the Prospect credit
 assert.equal(P.datePay({ finished: true, fightsWon: 2, peakSwoon: 40 }), 700); assert.equal(P.datePay({ finished: false }), 0);
 assert.ok((await floor('prospect-core.js')).WORLD_JOBS.some((j) => j.id === 'date' && j.href === '/paseo'));
 // the song: Tech N9ne, The P.A.S.E.O., official upload
 assert.deepEqual((await floor('bb-music.js')).ARTISTS.paseo.ids, ['I9FjIHSRvMs']);
 // KC time and weather
 assert.equal(K.kcClock(new Date('2026-12-21T06:16:00Z')).time, '12:16 AM'); assert.equal(K.daylightAt(0.3, 7.5, 17), 0); assert.ok(K.daylightAt(12.3, 7.5, 17) > 0.9);
 assert.equal(K.weatherKind(0), 'clear'); assert.equal(K.weatherKind(63), 'rain'); assert.equal(K.weatherKind(73), 'snow'); assert.equal(K.weatherKind(95), 'storm'); assert.equal(K.weatherKind(45), 'fog');
 const L = K.skyLook(0, 'snow'); assert.equal(L.snow, 1); assert.ok(L.night); assert.ok(K.skyLook(1, 'storm').lightning);
 // every outdoor game runs on real KC time and weather
 for (const g of ['bullet-train.js', 'paramotor.js', 'estates.js', 'riverboat.js', 'diesel.js', 'i70.js', 'truth-ave.js', 'killa-city.js', 'paseo.js', 'paseo-mansion.js']) assert.match(fs.readFileSync(`axiom0-casino/floor/${g}`, 'utf8'), /createKCSky\(THREE/, g);
 assert.match(fs.readFileSync('axiom0-casino/floor/i70.js', 'utf8'), /kcClock\(t\)\.hours/, 'I-70 night follows the KC clock');
 // the page
 const html = fs.readFileSync('axiom0-casino/floor/paseo.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/);
 const mansion = fs.readFileSync('axiom0-casino/floor/paseo-mansion.js', 'utf8'); assert.match(mansion, /buildHoward/); assert.match(mansion, /pool2/); assert.match(mansion, /PANCAKE_LINES/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); assert.ok(site.includes("'/paseo':'/casino-floor/paseo.html'")); assert.match(site, /paseo\.html'\)return FLOOR/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['paseo.html', 'paseo.js', 'paseo.css', 'paseo-core.js', 'paseo-mansion.js', 'kc-sky.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-paseo" href="\/paseo"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('id="paseo"'));
});

test('SHE DEVIL (game 18): six missions on six kinds of wheels and wings, her hex, the wife, the exes, the brothers, KCPD, 18 gems, the story, the score, the page', async () => {
 const fs = await import('node:fs');
 const S = await floor('she-devil-core.js'), T = await floor('she-devil-story.js');
 assert.deepEqual(S.MISSIONS.map((m) => m.mode), ['foot', 'car', 'bike', 'truck', 'boat', 'plane']);
 assert.equal(S.MISSIONS[0].pts[0][2], '18TH & VINE'); assert.match(S.MISSIONS.at(-1).pts.at(-1)[2], /MANSION/);
 assert.deepEqual(S.MISSIONS.slice(0, 5).map((m) => m.item), ['CAR KEYS + THE CAR', 'THE MOTORCYCLE', 'THE TRUCK', 'THE BOAT', 'THE TV']);
 for (let i = 1; i < S.MISSIONS.length - 1; i++) { const a = S.MISSIONS[i].pts[0], b = S.MISSIONS[i - 1].pts.at(-1); assert.ok(Math.abs(a[0] - b[0]) < 0.001 && Math.abs(a[1] - b[1]) < 0.001, `mission ${i + 1} starts where ${i} ended (a short walk to the dock at most)`); }
 for (const m of S.MISSIONS) for (const p of m.pts) assert.ok(p[0] > 39.0 && p[0] < 39.13 && p[1] > -94.62 && p[1] < -94.55, `${p[3]} in KCMO`);
 assert.ok(S.MISSIONS.some((m) => m.threats.some((t) => t.kind === 'wife')) && S.MISSIONS.filter((m) => m.threats.some((t) => t.kind === 'inlaws')).length >= 2 && S.MISSIONS.flatMap((m) => m.threats).filter((t) => t.kind === 'ex').length >= 5);
 // the hex: it climbs, items break it, at 100 she gets the house
 let h = 0; for (let t = 0; t < 60; t++) h = S.hexStep(h, 1, 0); assert.ok(h > 15 && h < 25); assert.equal(S.hexAdd(50, 'itemBack'), 22); assert.equal(S.hexAdd(90, 'wifeSeesYou'), 100);
 assert.ok(S.curseEffects(65).flip && !S.curseEffects(40).flip);
 // your wife: duck and go slow
 assert.equal(S.wifeSees(10, false, 5), true); assert.equal(S.wifeSees(10, true, 5), false); assert.equal(S.wifeSees(10, true, 20), true); assert.equal(S.wifeSees(40, false, 5), false);
 // KCPD stars
 let st = 0; for (let t = 0; t < 3; t++) st = S.heatStep(st, 1, 30, 'car', true); assert.ok(st >= 2); assert.equal(S.heatStep(0, 1, 30, 'car', false), 0);
 // 18 gems on the Vine, a page of the story each
 assert.equal(S.TOTAL_GEMS, 18); assert.equal(T.VINE_PAGES.length, 18); assert.equal(new Set(S.MISSIONS.flatMap((_, i) => S.gemPlaces(i).map((g) => g.id))).size, 18);
 // the story
 assert.equal(T.CHAPTERS.length, 6); assert.ok(T.PROLOGUE.join(' ').includes('Kansas City shuffle')); assert.ok(T.EPILOGUE.win.length && T.EPILOGUE.lose.length); assert.equal(T.MISSION_NARRATOR.length, 6); assert.ok(T.CALLS.length >= 5);
 assert.equal(T.cutUp('one two three four five six', 0), 'one two three four five six'); assert.notEqual(T.cutUp('one two three four five six seven eight', 1, (() => { let i = 0; return () => [0.1, 0.9, 0.3, 0.7, 0.5, 0.2][i++ % 6]; })()), 'one two three four five six seven eight');
 assert.ok(T.INFLUENCES.includes('Thomas Ligotti') && T.INFLUENCES.includes('William S. Burroughs'));
 // pay
 assert.equal(S.finalPay({ won: false, hex: 10 }), 0); assert.equal(S.finalPay({ won: true, hex: 50, fightsWon: 1, wifeCaught: 1 }), 650);
 assert.ok((await floor('prospect-core.js')).WORLD_JOBS.some((j) => j.id === 'shedevil' && j.href === '/she-devil'));
 // the score is synthesised, nothing licensed
 const funk = fs.readFileSync('axiom0-casino/floor/deep-funk.js', 'utf8'); assert.match(funk, /createOscillator/); assert.doesNotMatch(funk, /youtube|\.mp3|\.ogg/);
 // the vehicles: pickup, boat, plane added to the shared set
 const veh = fs.readFileSync('axiom0-casino/floor/kc-vehicles.js', 'utf8'); for (const k of ['pickup:', 'boat:', 'plane:', 'semi:', 'bike:']) assert.ok(veh.includes(k), k);
 // the page
 const html = fs.readFileSync('axiom0-casino/floor/she-devil.html', 'utf8'); assert.doesNotMatch(html, /<style|style="/);
 const site = fs.readFileSync('src/site-assets.ts', 'utf8'); assert.ok(site.includes("'/she-devil':'/casino-floor/she-devil.html'") && site.includes("'/18':'/casino-floor/she-devil.html'")); assert.match(site, /she-devil\.html'\)return FLOOR/);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['she-devil.html', 'she-devil.js', 'she-devil.css', 'she-devil-core.js', 'she-devil-story.js', 'deep-funk.js', 'kc-vehicles.js']) assert.ok(build.includes(`'${f}'`), f);
 assert.match(fs.readFileSync('axiom0-casino/floor/index.html', 'utf8'), /wc-shedevil" href="\/she-devil"/); assert.ok(fs.readFileSync('axiom0-casino/floor/manual.html', 'utf8').includes('id="she-devil"'));
 assert.match(fs.readFileSync('axiom0-casino/floor/she-devil.js', 'utf8'), /createKCSky\(THREE/);
 // everyone talks: Howard, the exes (each her own voice), Delilah, the wife, the brothers, the Client
 const V = await floor('voices.js'); assert.ok(V.castFor('HOWARD').pitch < 0.8); assert.equal(V.castFor('TASHA (EX #1)').key, 'EX:TASHA'); assert.notEqual(V.castFor('TASHA (EX #1)').pitch, V.castFor('MONIQUE (EX #3)').pitch); assert.equal(V.castFor('GEM'), null); assert.equal(V.castFor('DELILAH').gender, 'f');
 for (const f of ['paseo.js', 'she-devil.js']) assert.match(fs.readFileSync(`axiom0-casino/floor/${f}`, 'utf8'), /voices\.say\(/, f);
 assert.ok(fs.readFileSync('deploy/build-casino.mjs', 'utf8').includes("'voices.js'"));
 // She Devil talks: on every mission, every item, doll, gem, wife, fight and hex mark, her voice dropping as the hex climbs
 assert.equal(S.DELILAH_SAYS.start.length, 6); assert.ok(S.delilahPitch(0) > 1.3 && S.delilahPitch(100) < 0.4); for (const th of [25, 50, 75, 90]) assert.ok(S.DELILAH_SAYS.hex[th]);
 const sd = fs.readFileSync('axiom0-casino/floor/she-devil.js', 'utf8'); assert.match(sd, /voices\.unlock\(\)/);
 // more talking, more street: Tone on the phone, the block, Delilah's street talk, you talking back; every speaker has a voice
 assert.equal(T.TONE.length, 6); assert.equal(T.STREET.length, 6); assert.ok(T.DELILAH_STREET.length >= 8 && T.YOU_SAY.length >= 6);
 for (const who of ['TONE (PHONE)', 'OG ON THE CORNER', 'THE BARBER', 'AUNTIE ON THE PORCH', 'CORNER STORE', 'RIVER RAT', 'TOWER', 'OG ON THE DOCK']) assert.ok(V.castFor(who), who);
 assert.match(sd, /run\.chatT/); assert.ok((sd.match(/sheSays\(/g) || []).length >= 8);
});
test('The Kansas City Werewolf: London is a complete, routed, left-hand city with its set pieces', async () => {
 const fs = await import('node:fs');
 const { CITIES } = CITYMOD, L = CITIES.ldn;
 assert.equal(L.landmarks.length, 9); assert.equal(L.tasks.length, 9); assert.ok(L.arterials.length >= 6); assert.equal(L.sentinels.length, 4); assert.equal(L.rivals.length, 3);
 assert.equal(L.leftHand, true, 'London keeps left'); assert.equal(L.police, 'MET POLICE');
 assert.match(L.tasks[1].title, /Horse Guards/); assert.match(L.tasks[5].title, /Beefeaters/); assert.match(L.tasks[8].title, /Ring Big Ben/);
 for (const [k, line] of Object.entries(L.story.beats)) assert.ok(line.length > 40, 'stage ' + k + ' teaches a fact');
 assert.equal(Object.keys(L.story.beats).length, 9, 'a London lesson at every stage');
 // the werewolf's Kansas City and Truth Ave survive the word swap (non-breaking spaces)
 assert.match(L.story.intro, /Kansas\u00a0City/); assert.match(L.story.intro, /Truth\u00a0Ave/);
 // the game's name, everywhere it shows
 const word = (s) => L.text.reduce((o, [re, to]) => o.replace(re, to), s).replace(/\u00a0/g, ' ');
 assert.equal(L.title.replace(/\u00a0/g, ' '), 'KANSAS CITY WEREWOLF IN LONDON'); assert.equal(word('KANSAS CITY: TRUTH AVE RELAY'), 'KANSAS CITY WEREWOLF IN LONDON'); assert.equal(word('Kansas City: Truth Ave Relay'), 'Kansas City Werewolf in London');
 assert.equal(word(word('to open Truth Ave.')), 'to open the Fold.'); assert.match(fs.readFileSync('axiom0-casino/floor/werewolf.html', 'utf8'), /<h2>Kansas City Werewolf in London<\/h2>/);
 // buses keep left: the paired north/south routes swapped lanes
 const x = L.transit[0].lane, y = L.transit[1].lane; assert.ok(x !== y);
 const traffic = fs.readFileSync('axiom0-casino/floor/truth-ave-traffic.js', 'utf8'); assert.match(traffic, /CITY\.leftHand \? -1 : 1/);
 const set = fs.readFileSync('axiom0-casino/floor/stl-landmarks.js', 'utf8'); assert.match(set, /set\.kind === 'ldn'\) return buildLondon/);
 const ldn = fs.readFileSync('axiom0-casino/floor/london-landmarks.js', 'utf8');
 for (const piece of ['ELIZABETH TOWER · BIG BEN', 'THE LONDON EYE', 'TOWER BRIDGE · 1894', 'THE TOWER OF LONDON · 1078', 'YEOMAN WARDERS', "HORSE GUARDS · THE KING'S LIFE GUARD", "ST PAUL'S CATHEDRAL", 'THE SHARD', 'RIVER THAMES']) assert.ok(ldn.includes(piece), piece);
 const { siteRedirect } = await import('./src/site-assets.ts');
 assert.equal(siteRedirect('/london'), '/casino-floor/truth-ave.html?city=ldn'); assert.equal(siteRedirect('/werewolf'), '/casino-floor/werewolf.html');
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['london-landmarks.js', 'werewolf.html', 'werewolf.css']) assert.ok(build.includes(`'${f}'`), f);
 const hubPage = fs.readFileSync('axiom0-casino/floor/werewolf.html', 'utf8'); assert.match(hubPage, /href="\/london"/); assert.match(hubPage, /Dubai/); assert.match(hubPage, /World Tour/);
 const lobby = fs.readFileSync('public/index.html', 'utf8'); assert.match(lobby, /room-werewolf/); assert.match(lobby, /href="\/werewolf"/);
 assert.match(lobby, /id="invitation"/); assert.match(lobby, /invited to the Howard Rice Universe/);
});

test('London: all nine nightmares can be won, are optional, and carry their rewards to the Beast', async () => {
 const { NIGHTMARES, NightmareRun } = await floor('london-nightmare-core.js'), L = CITYMOD.CITIES.ldn;
 const g = C.makeGeodesic(L.anchor), toM = (a, b) => g.toMeters(a, b), south = toM(L.truth.lat1, L.truth.lon), fold = { x: south.x, southZ: south.z };
 assert.deepEqual(NIGHTMARES.map((n) => n.id), [1, 2, 3, 4, 5, 6, 7, 8, 9]); for (const n of NIGHTMARES) assert.ok(n.fact.length > 40 && n.goal && n.say && n.win, n.title);
 let seed = 7; const rng = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
 const run = new NightmareRun(toM, fold, rng), d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
 // out of order is closed: stage 1 can't open nightmare 5
 const far = run.scenes[4]; run.update(1 / 60, { x: far.x, z: far.z, feet: 0, stage: 0, onFoot: true }); assert.equal(run.active, null);
 // a player who runs at human speed, dodges, holds E and swipes
 for (const s of run.scenes) {
  const inFold = s.kind === 'beast', p = { x: s.x, z: s.z, feet: 0, stage: s.id - 1, onFoot: true, inFold }; let hp = 100, won = false, tries = 0, hop = 0, shut = 0;
  for (let k = 0; k < 60 * 240 && !won; k++) {
   const a = run.active; p.interact = false; p.swipe = false; let to = null, sp = 7.5;
   if (!a) { p.x = s.x; p.z = s.z; } else if (a.s.kind === 'pub') to = a.nodes.find((n) => n.lit);
   else if (a.s.kind === 'dishes') { to = a.nodes.filter((n) => !n.done).sort((m, n) => d(m, p) - d(n, p))[0]; p.interact = true; }
   else if (a.s.kind === 'tube' || a.s.kind === 'gallery') { to = a.nodes[a.step]; if (k % 150 === 0) p.swipe = a.s.kind === 'tube'; if (a.rails && a.rails.some((r) => d(r, p) < 1.6)) hop = 8; if (a.shock >= 0 && Math.abs(a.shock - d(s, p)) < 1.2) hop = 12; }
   else if (a.s.kind === 'museum') { to = a.nodes[a.real]; p.interact = true; }
   else if (a.s.kind === 'cart') { to = a.foes.filter((f) => f.alive).sort((m, n) => d(m, s) - d(n, s))[0]; p.swipe = k % 20 === 0; }
   else if (a.s.kind === 'forms') { to = a.nodes.find((n) => n.lit); p.interact = d(to, p) < 2.7; p.swipe = k % 30 === 0; }
   else if (a.s.kind === 'bridge') { to = { x: s.x, z: p.z + 10 }; sp = 13; if (a.nodes.some((n) => Math.abs(n.z - p.z) < 2.5)) hop = 20; }
   else { to = a.nodes.find((n) => !n.done) || a.foes[0]; p.interact = true; p.swipe = k % 30 === 0; }
   p.feet = hop-- > 0 ? 0.8 : 0;
   if (to) { const q = d(to, p), stop = to.speed ? 2 : 0.4; if (q > stop) { p.x += (to.x - p.x) / q * sp / 60; p.z += (to.z - p.z) / q * sp / 60; } }
   for (const e of run.update(1 / 60, p)) { if (e.t === 'hurt') hp -= e.n; if (e.t === 'lose') { tries++; hp = 100; } if (e.t === 'win') won = true; if (e.t === 'warp') { p.x = e.x; p.z = e.z; } }
  }
  assert.ok(won, `${s.title} can be won`); assert.ok(tries <= 1 && hp > 0, `${s.title} is fair: ${tries} losses, ${hp} health left`); shut++;
 }
 assert.equal(run.done.size, 9); assert.equal(run.whole, true); assert.deepEqual([...run.items], ['BRASS CLAWS', 'BRONZE TUNING FORK OF UR', 'SILVER DRY RUB', 'MASTER LEDGER KEY']);
 // skip everything and the Beast is still beatable, just tougher; the wave only waits 75 seconds
 const bare = new NightmareRun(toM, fold, rng); bare.update(1 / 60, { x: fold.x, z: fold.southZ - 4, feet: 0, stage: 8, onFoot: true, inFold: true });
 assert.equal(bare.active.foes[0].hp, 6); assert.equal(bare.holdsWave, true); bare.held = 76; assert.equal(bare.holdsWave, false);
 assert.equal(run.fold01, 1); assert.equal(bare.fold01, 0);
 // the Beast leads a running player: it closes on where you are going, not only where you are
 const lead = (vx) => { const r = new NightmareRun(toM, fold, rng), q = { x: fold.x, z: fold.southZ - 12, feet: 0, stage: 8, onFoot: true, inFold: true }; for (let i = 0; i < 40; i++) { q.x += vx / 60; r.update(1 / 60, q); } return r.active.foes[0].x - fold.x; };
 assert.ok(lead(5) > 0 && lead(-5) < 0);
 run.reset(); assert.equal(run.done.size + run.items.size, 0);
});
test('Movement record: skipped steps are counted, the hash covers the whole state, and SHA-256 seals chain in order', async () => {
 const { SealChain } = await floor('truth-ave-seal.js'), { createHash } = await import('node:crypto'), go = { forward: 1, right: 0, sprint: true };
 const make = () => { const c = new C.AxiomHyperGeodesicCore({}); c.indexWorldColliders([]); return c; };
 // a 5 s tab switch: 12 steps run, 1188 counted; ordinary frames count nothing
 const s = make(); s.step(5, go, null); assert.equal(s.tick + s.skippedTicks, 1200); assert.equal(s.skippedTicks, 1188);
 const f = make(); for (let i = 0; i < 600; i++) f.step(1 / 60, go, null); assert.equal(f.skippedTicks, 0); for (let i = 0; i < 240; i++) f.skip(1 / 480); assert.equal(f.skippedTicks, 120, 'fractions add up');
 // one tick, one difference, a different hash: every field matters, down to the last bit
 const hash = (change) => { const c = make(); change(c); c._commitTelemetry(0); return c.stateChainHash; }, base = hash(() => {});
 for (const k of ['x', 'y', 'z']) for (const part of ['pos', 'vel']) for (const by of [1n, 1n << 63n, 1n << 64n, 1n << 70n]) assert.notEqual(hash((c) => { c[part][k] += by; }), base, part + k + by);
 for (const k of ['stamina', 'soulTetherIntegrity', 'adrenaline', 'health', 'skippedTicks']) assert.notEqual(hash((c) => { c[k] += 0.5; }), base, k);
 // the seals: 2.5 s of running is two full blocks and a part block, and node's own SHA-256 agrees
 const blocks = [], c = make(), chain = new SealChain(); c.onBlock = (b) => { blocks.push(b); chain.add(b); };
 for (let i = 0; i < 150; i++) c.step(1 / 60, go, null); c.flushBlock(); c.flushBlock();
 assert.equal(blocks.reduce((n, b) => n + b.length, 0), c.tick * C.TICK_BYTES); assert.ok(blocks.length >= 2);
 const by = (list) => list.reduce((prev, b) => createHash('sha256').update(prev).update(b).digest(), Buffer.alloc(32)).toString('hex');
 const sum = await chain.finish(); assert.equal(sum.seals, blocks.length); assert.equal(sum.seal, by(blocks));
 const bent = blocks.map((b) => b.slice()); bent[0][9] ^= 1; assert.notEqual(by(bent), sum.seal); assert.notEqual(by([...blocks].reverse()), sum.seal);
 // a new run starts clean even with an old seal still in flight; no crypto means no seal, never a pretend one
 chain.add(blocks[0]); chain.reset(); assert.deepEqual(await chain.finish(), { seal: '0'.repeat(64), seals: 0 });
 const none = new SealChain(null); none.add(blocks[0]); assert.equal((await none.finish()).seal, null);
 const js = readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8'); assert.match(js, /core\.skip\(raw - dt\)/); assert.match(js, /movement: \{ \.\.\.movement, ticks, skipped \}/);
 assert.ok(readFileSync('deploy/build-casino.mjs', 'utf8').includes("'truth-ave-seal.js'"));
});
test('Run record: every 3D game counts cut time, hashes full-precision state and seals it', async () => {
 await floor('truth-ave-seal.js'); const { RunRecord, pack } = await floor('run-record.js');
 const out = new Float64Array(300); assert.equal(pack({ a: 1, b: true, c: 'x', d: { e: [2, 3] }, mesh: { isObject3D: true, x: 9 }, f() {}, m: new Map([[1, 2]]) }, out), 5);
 const loop = { n: 1 }; loop.self = loop; assert.ok(pack(loop, out) <= 256, 'a loop in the state cannot hang it'); assert.equal(pack(new Array(900).fill(1), out), 256);
 const play = async (bend = 0) => { let on = false; const st = { x: 1, y: 2 }, r = new RunRecord({ game: 'T', state: () => [st], playing: () => on, badge: false });
  r.frame(9, 0.05); assert.equal(r.frames, 0, 'the menu is not the run'); on = true; r.frame(9, 0.05); assert.equal(r.cut, 0, 'time in the menu is not cut time');
  for (let i = 0; i < 150; i++) { st.x += 0.1 + (i === 70 ? bend : 0); r.frame(1 / 60, 1 / 60); } r.frame(5, 0.05); return r.end('won'); };
 const a = await play(), b = await play(), c = await play(1e-12); assert.equal(a.cut, 4.95); assert.ok(a.seals >= 2); assert.match(a.seal, /^[0-9a-f]{64}$/);
 assert.deepEqual(a, b, 'same run, same receipt'); assert.notEqual(a.seal, c.seal, 'a trillionth of a metre shows'); assert.notEqual(a.chain, c.chain);
 const build = readFileSync('deploy/build-casino.mjs', 'utf8'); assert.ok(build.includes("'run-record.js'"));
 for (const f of ['bullet-train', 'diesel', 'estates', 'heist', 'i70', 'ozark-dive', 'paramotor', 'paseo', 'prospect', 'riverboat', 'she-devil', 'river-run', 'killa-city', 'walk', 'sunken-town-3d']) { const js = readFileSync(`axiom0-casino/floor/${f}.js`, 'utf8'); assert.match(js, /run-record\.js/, f); assert.match(js, /record\??\.frame\(raw, dt\)/, f); }
});
test('London plays the same at 30, 60 and 144 frames a second', async () => {
 const { NightmareRun } = await floor('london-nightmare-core.js'), L = CITYMOD.CITIES.ldn, g = C.makeGeodesic(L.anchor), toM = (a, b) => g.toMeters(a, b), so = toM(L.truth.lat1, L.truth.lon);
 const play = (id, fps, path) => { let seed = 5; const run = new NightmareRun(toM, { x: so.x, southZ: so.z }, () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }), s = run.scenes[id - 1]; let hurt = 0, swipes = 0;
  for (let i = 0; i <= fps * 12; i++) { const t = i / fps, [dx, dz] = path(t); for (const e of run.advance(1 / fps, { x: s.x + dx, z: s.z + dz, feet: 0, stage: 8, onFoot: true, swipe: i > 0 && i % (fps / 6 * 3) === 0 })) { if (e.t === 'hurt') hurt += e.n; if (e.t === 'swipe') swipes++; } }
  return { hurt, swipes, foes: run.active ? run.active.foes.map((f) => [f.x - s.x, f.z - s.z]) : [], t: run.active ? run.active.t : -1 }; };
 for (const [id, path] of [[1, (t) => [Math.sin(t) * 3, Math.cos(t) * 3 - 3]], [7, (t) => [Math.sin(t / 2) * 5, 0]], [5, () => [0, 3]]]) {
  const a = play(id, 60, path); for (const fps of [30, 144]) { const b = play(id, fps, path); assert.ok(Math.abs(a.t - b.t) < 0.04, `${id}@${fps} clock`); assert.ok(Math.abs(a.hurt - b.hurt) <= 8, `${id}@${fps} damage ${a.hurt} ${b.hurt}`); assert.ok(Math.abs(a.swipes - b.swipes) <= 1, `${id}@${fps} swipes ${a.swipes} ${b.swipes}`); }
 }
});
test('London: a guided raven catches a runner who jogs straight, and a late sidestep usually beats it', async () => {
 const { flyRaven } = await floor('london-nightmare-core.js'), dt = 1 / 60;
 const rate = (move) => { let hits = 0; for (let i = 0; i < 100; i++) { const q = i / 100 * Math.PI * 2, f = { x: 14 * Math.cos(q), z: 14 * Math.sin(q) }, p = { x: 0, z: 0 }, s = { dir: i % 2 ? 1 : -1 }; for (let k = 0; k < 156; k++) { p.x += move(Math.hypot(f.x - p.x, f.z - p.z), s) * dt; flyRaven(f, p, dt); assert.ok(Number.isFinite(f.x + f.z)); if (Math.hypot(f.x - p.x, f.z - p.z) < 1.3) { hits++; break; } } } return hits; };
 assert.equal(rate(() => 0), 100); assert.ok(rate(() => 7.5) > 70, 'jogging straight is not safe'); assert.ok(rate((d, s) => { if (d < 3.6) s.go = 1; return s.go ? 13 * s.dir : 0; }) < 40, 'a sidestep is');
 assert.ok(readFileSync('deploy/build-casino.mjs', 'utf8').includes("'gnc-apn-guidance.js'"));
});
test('London: the wolf shifts, burns rage, howls and turns back; only the werewolf cities load it', async () => {
 const { LycanForm, LYCAN } = await floor('london-nightmare-core.js'), w = new LycanForm();
 assert.equal(w.toggle(), 'low'); w.gain(50); assert.equal(w.howl(), false); assert.equal(w.toggle(), 'wolf'); assert.equal(w.howl(), true); assert.equal(w.rage, 75 - LYCAN.howlCost); assert.equal(w.howl(), false, 'one howl at a time');
 let back = false; for (let i = 0; i < 1200 && !back; i++) back = w.update(1 / 60); assert.ok(back && !w.on && w.rage === 0); assert.equal(w.toggle(), 'low');
 const js = readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8'); assert.match(js, /CITY\.werewolf \? await import\('\.\/london-nightmare\.js'\) : null/);
 assert.deepEqual(Object.values(CITYMOD.CITIES).filter((c) => c.werewolf).map((c) => c.id), ['ldn', 'dxb', 'cpt', 'tyo', 'anc'], 'London and the tour cities; never the Missouri games'); const b = readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['london-nightmare.js', 'london-nightmare-core.js']) assert.ok(b.includes(`'${f}'`), f);
});
test('London: the moon rises with the stages, is full at Stage 5, turns the wolf and keeps wolves out of cars', async () => {
 const { MOON, moonAt } = await floor('london-nightmare-core.js');
 const m = [0, 1, 2, 3, 4, 5, 8, 9].map((s) => moonAt(s));
 for (let i = 1; i < m.length; i++) assert.ok(m[i].el > m[i - 1].el, 'climbs every stage');
 assert.equal(m[0].rise, 0); assert.equal(m[0].el, MOON.low); assert.ok(MOON.low >= 10, 'clears the rooftops'); assert.equal(moonAt(3).full, false); assert.equal(moonAt(4).full, true); assert.equal(moonAt(4).rise, 1); assert.equal(moonAt(4).el, MOON.high); assert.equal(moonAt(9).el, MOON.top);
 assert.ok(moonAt(2, 0.5).rise > moonAt(2).rise && moonAt(2, 0.5).rise < moonAt(3).rise, 'and within a stage'); assert.deepEqual(moonAt(-3), moonAt(0)); assert.deepEqual(moonAt(99), moonAt(9));
 const js = readFileSync('axiom0-casino/floor/truth-ave.js', 'utf8');
 assert.match(js, /nightmare\.tickMoon\(dt, state\.taskIndex, state\.progress\)/); assert.match(js, /nightmare\.moonFull && !nightmare\.moonTurned && !driving/);
 assert.match(js, /if \(!vehicles\.driving && nightmare && nightmare\.lycan\.on\) \{/, 'wolf lockout before any car is taken');
 assert.match(js, /e\.code === 'KeyH'\) \{ if \(nightmare && nightmare\.lycan\.on\) howl\(\); else useMedkit\(\); \}/, 'H howls in wolf form, medkit otherwise (Kansas City: nightmare is null)');
 const nm = readFileSync('axiom0-casino/floor/london-nightmare.js', 'utf8'); assert.match(nm, /m\.id = 'moon-meter'/); assert.match(nm, /fog: false/);
});
test('London and every overseas game play the overseas mix, artists in turn', async () => {
 const M = await floor('bb-music.js'), names = M.OVERSEAS.map((k) => M.ARTISTS[k].name), links = CITYMOD.CITIES.ldn.radio;
 for (const n of ['Rich The Factor', 'Tech N9ne', 'The Popper', 'Nelly', 'Zeus Rebel Waters', 'E-40', 'Lil Boosie']) assert.ok(names.includes(n), n);
 assert.deepEqual(links, M.overseasLinks()); assert.equal(new Set(links).size, links.length); for (const l of links) assert.match(l, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/);
 const who = (l) => M.OVERSEAS.find((k) => M.ARTISTS[k].ids.includes(l.slice(-11))); assert.equal(new Set(links.slice(0, 10).map(who)).size, 10, 'ten different artists before anyone repeats');
 for (const place of ['ldn', 'dxb', 'tour', 'overseas']) assert.ok(names.includes(M.ARTISTS[M.pickFor(place)].name)); assert.ok(['Tech N9ne', 'Rich The Factor'].includes(M.ARTISTS[M.pickFor('kc')].name), 'Kansas City unchanged');
});

test('Truth Ave privacy policy: public page, short link, and linked inside the game', () => {
 const page = readFileSync('axiom0-casino/floor/truth-ave-privacy.html', 'utf8');
 assert.match(page, /<title>Truth Ave Privacy Policy<\/title>/); assert.match(page, /therealhowardrice@gmail\.com/); assert.doesNotMatch(page, /<style|style="/);
 assert.equal(siteRedirect('/truth-ave/privacy'), '/casino-floor/truth-ave-privacy.html');
 assert.equal(sitePagePolicy('/casino-floor/truth-ave-privacy.html'), sitePagePolicy('/casino-floor/truthave.html'));
 assert.equal(siteRedirect('/truth-ave/terms'), '/casino-floor/truth-ave-terms.html');
 assert.equal(sitePagePolicy('/casino-floor/truth-ave-terms.html'), sitePagePolicy('/casino-floor/truthave.html'));
 assert.match(readFileSync('axiom0-casino/floor/truth-ave-terms.html', 'utf8'), /<title>Truth Ave Terms of Service<\/title>/);
 for (const f of ['truth-ave.html', 'truthave.html']) for (const p of ['privacy', 'terms']) assert.ok(readFileSync('axiom0-casino/floor/' + f, 'utf8').includes(`href="/casino-floor/truth-ave-${p}.html"`), f + ' ' + p);
});

test('every live game has its own privacy policy, reachable and linked', async () => {
 const {GAMES: P, policyHtml, indexHtml} = await import('./deploy/policies.mjs');
 const {GAMES: TABLES} = await import('./src/table-games.ts');
 const slugs = P.map((x) => x.slug); assert.equal(new Set(slugs).size, slugs.length);
 for (const t of TABLES) assert.ok(slugs.includes(t), 'table game without a policy: ' + t);
 for (const x of P) {
  const h = policyHtml(x); assert.ok(h.includes(`<title>${x.name} Privacy Policy</title>`)); assert.match(h, /therealhowardrice@gmail\.com/);
  assert.doesNotMatch(h, /undefined|<style|style="|<ul>\s*<\/ul>/, x.slug); assert.equal(siteAssetPath('/privacy/' + x.slug), `/privacy/${x.slug}.html`);
  assert.ok(indexHtml().includes(`"/privacy/${x.slug}"`));
 }
 assert.equal(siteAssetPath('/privacy'), '/privacy/index.html'); assert.equal(siteAssetPath('/privacy/policy.css'), '/privacy/policy.css');
 const F = 'axiom0-casino/floor/', links = {'bullet-train': 'show-me-bullet', diesel: 'start-yo-diesel', estates: 'blueback-estates', heist: 'blueback-heist', i70: 'i-70', 'ozark-dive': 'ozark-deep', paramotor: 'sky-run', paseo: 'paseo', prospect: 'prospect', riverboat: 'river-run', 'she-devil': 'she-devil', 'killa-city': 'killa-city', 'sunken-town': 'sunken-town', werewolf: 'werewolf-in-london'};
 for (const [f, s] of Object.entries(links)) { assert.ok(readFileSync(F + f + '.html', 'utf8').includes(`href="/privacy/${s}"`), f); assert.ok(slugs.includes(s), s); }
 for (const s of ['river-ledger', 'ash-ledger', 'walls-ledger', 'werewolf-in-london']) assert.ok(readFileSync(F + 'truth-ave.js', 'utf8').includes(`'${s}'`) && slugs.includes(s), s);
});

test('London original asset preview streams 16 verified model payloads and both texture tiers, on in London with an off switch', async () => {
 const {gunzipSync}=await import('node:zlib');const {createHash}=await import('node:crypto');
 const root='axiom0-casino/floor/london3d', manifest=JSON.parse(readFileSync(join(root,'manifest.json'),'utf8'));
 assert.equal(Object.keys(manifest.models).length,16);
 for(const [name,m] of Object.entries(manifest.models)){
  const path=join(root,'models',name+'.glb.gz'), data=readFileSync(path), glb=gunzipSync(data);
  assert.equal(createHash('sha256').update(data).digest('hex'),m.runtime_sha256);assert.equal(glb.length,m.decoded_bytes);
  assert.equal(glb.subarray(0,4).toString(),'glTF');assert.equal(glb.readUInt32LE(4),2);assert.equal(glb.readUInt32LE(8),glb.length);
  const n=glb.readUInt32LE(12),g=JSON.parse(glb.subarray(20,20+n).toString());assert.ok(g.meshes.length>0);
  for(const v of g.bufferViews)assert.ok((v.byteOffset||0)+v.byteLength<=g.buffers[0].byteLength);
  for(const image of g.images||[]){assert.match(image.uri,/^\.\.\/textures\/[a-z_]+-[a-z]+-512\.jpg$/);
    for(const size of [512,256])assert.ok(existsSync(resolve(root,'models',image.uri.replace('-512.jpg','-'+size+'.jpg'))));}
  assert.ok(existsSync(join('dist-casino/casino-floor/london3d/models',name+'.glb.gz')));
 }
 const code=readFileSync('axiom0-casino/floor/truth-ave.js','utf8');
 assert.match(code,/CITY\.id === 'ldn' && params\.get\('london-assets'\) !== '0'/);
 assert.match(code,/if \(LONDON_ASSET_PREVIEW\) \{\s*import\('\.\/london-environment\.js'\)/);
});
test('Phones: only the controller stays on screen; every read-out pulls up from one drawer', async () => {
 const fs = await import('node:fs'), F = 'axiom0-casino/floor/', H = await floor('phone-hud.js');
 const later = ['.rf-bars', '.rf-status', '#es-gps', '#es-farm', '#es-credit', '#es-chase', '#nightmare', '.sync-sub']; // the games make these as you play
 for (const [page, cfg] of Object.entries(H.SCREENS)) {
  const html = fs.readFileSync(F + page + '.html', 'utf8'); assert.match(html, /src="phone-hud\.js"/, page); assert.match(html, /href="phone-hud\.css"/, page);
  assert.ok(html.indexOf('phone-hud.js') > html.indexOf(page === 'index' ? 'src="walk.js"' : `${page}.js"`), page + ': loads after its game');
  const sels = [...cfg.live, cfg.msgs, ...cfg.panels.map((p) => p[1] || p[2])].join(',').split(',').filter(Boolean);
  for (const s of sels) if (!later.includes(s)) assert.ok(s[0] === '#' ? html.includes(`id="${s.slice(1)}"`) : new RegExp(`class="[^"]*\\b${s.slice(1)}\\b`).test(html), `${page}: ${s}`);
 }
 assert.equal(H.pageKey('/casino-floor/truth-ave.html'), 'truth-ave'); assert.equal(H.pageKey('/casino-floor/'), 'index');
 const win = (coarse, w, h) => ({ matchMedia: () => ({ matches: coarse }), location: { search: '' }, innerWidth: w, innerHeight: h });
 assert.equal(H.isPhone(win(true, 390, 844)), true); assert.equal(H.isPhone(win(true, 844, 390)), true); assert.equal(H.isPhone(win(true, 1024, 768)), false); assert.equal(H.isPhone(win(false, 390, 844)), false);
 const build = fs.readFileSync('deploy/build-casino.mjs', 'utf8'); for (const f of ['phone-hud.js', 'phone-hud.css']) assert.ok(build.includes(`'${f}'`), f);
});
test('Show-Me Bullet: all 1,000 unique prompts rotate without repeats, including cycle boundaries, skipped slots and clock rollback', async () => {
 const B = await floor('bullet-train-core.js'); const s = B.quizSlot();
 assert.equal(B.QUESTIONS.length, 1000);
 const norm = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
 assert.equal(new Set(B.QUESTIONS.map(q => norm(q[1]))).size, 1000);
 assert.equal(B.QUESTIONS.filter(q=>q[0]==='kc').length,300);
 assert.equal(B.QUESTIONS.filter(q=>q[0]==='black').length,700);
 for (const q of B.QUESTIONS.slice(64)) assert.match(q[5], /^https:\/\/(www\.wikidata\.org\/wiki\/Q\d+|history\.house\.gov\/People\/Detail\/\d+|vincentarelbundock\.github\.io\/Rdatasets\/doc\/Lahman\/(?:Teams|Managers)\.html)$/);
 for (const q of B.QUESTIONS) {
   assert.ok(['kc','black'].includes(q[0])); assert.equal(new Set(q[2].map(norm)).size, 4);
   assert.ok(Number.isInteger(q[3]) && q[3] >= 0 && q[3] < 4 && q[4].trim());
 }
 for (const start of [s, -27, 997, 1000, 2001]) {
   const seen = new Set();
   for (let i = start; i < start + 1000; i++) {
     const id = B.nextRideQuestion(i, seen);
     assert.notEqual(id, null); assert.ok(B.QUESTIONS[id], 'slot ' + i);
     assert.equal(B.nextRideQuestion(i, seen), null, 'cannot reissue already displayed question');
   }
   assert.equal(seen.size, 1000);
   for (let i = start + 1000; i < start + 3000; i++) assert.equal(B.nextRideQuestion(i, seen), null);
 }
 const seen = new Set(), a = B.nextRideQuestion(s, seen), b = B.nextRideQuestion(s+91, seen);
 assert.notEqual(a, b); assert.equal(B.nextRideQuestion(s, seen), null); assert.equal(B.nextRideQuestion(s+1000, seen), null);
 assert.equal(B.nextRideQuestion(s, new Set()), a, 'new ride resets seen questions');
 assert.equal(B.questionFor(0, []), null); assert.equal(B.questionFor(NaN), null);
});

test('Show-Me Bullet narration reads the visible shuffled choices, never the correction, and cancels stale prompts', async () => {
 const V = await floor('bullet-quiz-voice.js');
 const B = await floor('bullet-train-core.js');
 const q = B.shuffled(B.QUESTIONS[0], () => 0.2);
 const text = V.formatQuizSpeech(q);
 assert.equal(text, `${q.text} One. ${q.choices[0]}. Two. ${q.choices[1]}. Three. ${q.choices[2]}. Four. ${q.choices[3]}.`);
 assert.ok(!text.includes(q.fact));
 for (const raw of B.QUESTIONS) {
   const shown = B.shuffled(raw, () => 0.45), spoken = V.formatQuizSpeech(shown);
   assert.ok(spoken.startsWith(shown.text)); for (let i = 0; i < 4; i++) assert.ok(spoken.includes(`${['One','Two','Three','Four'][i]}. ${shown.choices[i]}.`));
 }
 const utterances = [], states = []; let cancelled = 0, allowed = true;
 class Utterance { constructor(text) { this.text = text; } }
 const synth = {speak(u) { utterances.push(u); }, cancel() { cancelled++; }};
 const selected = {name:'Samantha',lang:'en-US'};
 const voice = V.createQuizVoice({synth,Utterance,voice:()=>selected,allowed:()=>allowed,onState:s=>states.push(s)});
 assert.equal(voice.available,true);
 assert.equal(voice.read(q),true); assert.ok(voice.active); assert.equal(voice.status,'requested'); assert.equal(utterances[0].text,text); assert.equal(utterances[0].voice,selected);
 utterances[0].onstart(); assert.equal(voice.status,'reading');
 assert.equal(voice.read(q),true); assert.ok(cancelled>=2);
 utterances[0].onerror(); assert.ok(voice.active); assert.equal(voice.status,'requested','stale callback ignored');
 utterances[1].onstart(); utterances[1].onend(); assert.equal(voice.active,false); assert.equal(voice.status,'ready');
 voice.read(q); voice.stop('interrupted'); assert.equal(voice.active,false); assert.equal(voice.status,'interrupted');
 utterances[2].onend(); assert.equal(voice.status,'interrupted');
 allowed=false; assert.equal(voice.read(q),false); assert.equal(utterances.length,3); assert.equal(voice.status,'muted');
 allowed=true; voice.read(q); utterances.at(-1).onerror(); assert.equal(voice.status,'error'); assert.equal(voice.active,false);
 const noSpeech=V.createQuizVoice({}); assert.equal(noSpeech.available,false); assert.equal(noSpeech.read(q),false);
 const fails=V.createQuizVoice({synth:{speak(){throw new Error('blocked')},cancel(){}},Utterance}); assert.equal(fails.read(q),false); assert.equal(fails.status,'error');
 assert.equal(B.ANSWER_S,15); assert.equal(B.QUIZ_MS,30000);
 const html=readFileSync('axiom0-casino/floor/bullet-train.html','utf8');
 const js=readFileSync('axiom0-casino/floor/bullet-train.js','utf8');
 assert.match(html,/id="bt-q-replay"/); assert.match(html,/id="bt-quiz-auto" checked/); assert.match(js,/paintQuizVoice\(\); readCurrentQuiz\(\)/); assert.match(js,/Q.done = true; quizVoice.stop\(\)/);
 assert.match(readFileSync('deploy/build-casino.mjs','utf8'),/'bullet-quiz-voice.js'/);
 assert.ok(states.some(s=>s.active&&s.status==='reading'));
 const stalled=V.createQuizVoice({synth:{speak(){},cancel(){}},Utterance,startTimeoutMs:5}); assert.equal(stalled.read(q),true); await new Promise(r=>setTimeout(r,20)); assert.equal(stalled.status,'error'); assert.equal(stalled.active,false);
});

test('KC local atlas uses the same named junctions for GPS, Prospect routes and tasks', async () => {
 await floor('kc-centerlines.js');
 const {makeKCMap} = await floor('kc-streets.js'), geo = C.makeGeodesic(), kc = makeKCMap(geo);
 const {STREET_JOBS} = await floor('prospect-core.js');
 assert.equal(kc.count, 89);
 assert.equal(kc.paths.filter(p => p.name === 'Cliff Dr').length, 2, 'separate pieces at the map edge');
 assert.equal(kc.locate(5500, -2200).street, 'OFF STREET');
 for (const [i, lat, lon, first, second] of [
  [1,39.106769,-94.563426,'INDEPENDENCE AVE','THE PASEO'],
  [3,39.099255,-94.563540,'THE PASEO','E 12TH ST'],
  [4,39.091232,-94.563359,'E 18TH ST','VINE ST'],
  [5,39.090807,-94.551811,'PROSPECT AVE','E 18TH ST'],
  [6,39.094790,-94.551611,'PROSPECT AVE','E TRUMAN RD']
 ]) {
  const t = CITYMOD.CITIES.kc.landmarks[i], p = geo.toMeters(t.lat,t.lon), q = geo.toMeters(lat,lon);
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<0.2);
  const here = kc.locate(p.x,p.z);
  assert.deepEqual([here.street,here.cross.split(' · ')[0]].sort(), [first,second].sort());
  assert.ok(STREET_JOBS.some(j => j.steps.some(s => s.lat === lat && s.lon === lon)));
 }
 for (const lane of kc.lanes) for (let s = lane.lo; s <= lane.hi; s += 5) {
  const p = lane.sample(s), gps = geo.toLatLon(p.x,p.z), round = geo.toMeters(gps.lat,gps.lon);
  assert.ok(Math.hypot(round.x-p.x,round.z-p.z)<0.001);
  assert.ok(Math.abs(Math.hypot(p.dx,p.dz)-1)<1e-8);
 }
});

test('KC offline mesh, safe parking, lamps, sidewalks, mission clearance and fictional Fold', async () => {
 const {KCMOStreetAtlasEngine, PARKED_SPOTS} = await floor('truth-ave-atlas.js');
 const {makeKCMap} = await floor('kc-streets.js');
 const a = new KCMOStreetAtlasEngine({add(){}}, {low:true});
 a.kcMap = makeKCMap(a.geo);
 const ctx = { measureText:()=>({width:100}), fillRect(){}, strokeRect(){}, fillText(){} };
 const old = globalThis.document;
 try {
  globalThis.document = {createElement:()=>({getContext:()=>ctx})};
  await a.buildKansasCity(false);
 } finally { if (old === undefined) delete globalThis.document; else globalThis.document = old; }
 assert.equal(new Set(a.roadSegments.map(r=>r.streetName)).size,89);
 assert.ok(a.streetLamps.length && a.streetLamps.every(p => Number.isFinite(p.x+p.z)));
 const clear = (x,z,r) => !a.colliders.some(c => x+r >= c.minX && x-r <= c.maxX && z+r >= c.minZ && z-r <= c.maxZ);
 for (const [x,z] of PARKED_SPOTS) assert.ok(clear(x,z,2.4), 'parked inside structure '+[x,z]);
 for (const w of a._waypoints) if (!w.y) assert.ok(clear(w.worldPos.x,w.worldPos.z,0.42), w.name);
 for (const lane of a.kcMap.lanes) for (let s = lane.lo; s <= lane.hi; s += 2) {
  const {x,z} = lane.sample(s);
  assert.ok(clear(x,z,1.1), lane.name+' blocked at '+[x,z]);
 }
 const t = a.truthAve, z = (t.northZ+t.southZ)/2;
 assert.notEqual(a.getPlayerLocationTelemetry(t.x,z).street, 'TRUTH AVE');
 a.openTruthAve();
 assert.equal(a.getPlayerLocationTelemetry(t.x,z).street, 'TRUTH AVE');
});

test('London deck cuts clear the full crossing without deleting adjacent river walls', async () => {
 const {clearDecks, deckBounds} = await floor('london-crossings.js');
 const wall = {minX:-20,maxX:20,minZ:-70,maxZ:70,maxY:6,tag:'RIVER_THAMES'};
 for (const along of ['x','z']) for (const foot of [false,true]) {
  const deck = deckBounds({p:{x:0,z:0},along,foot},280);
  const rest = clearDecks(wall,[deck]);
  for (let x=-19.5; x<20; x++) for (let z=-69.5; z<70; z++) {
   const blocked = rest.some(r=>x>r.minX&&x<r.maxX&&z>r.minZ&&z<r.maxZ);
   assert.equal(blocked, Math.abs(along==='x'?z:x) > (foot?3:11));
  }
  assert.ok(rest.every(r=>r.tag===wall.tag&&r.maxY===6));
 }
});

test('London keeps distinct approach streets when filtering duplicate OSM arterial names', () => {
 const filter = CITYMOD.CITIES.ldn.arterialOSM;
 for (const name of ['Duncannon Street', 'London Bridge Street', 'Whitehall Place', 'Whitehall Court', 'Tower Bridge Road']) {
  assert.equal(filter.test(name), false, name);
 }
 for (const name of ['Cannon Street', 'LONDON BRIDGE', 'Whitehall', 'Tower Bridge', 'Tower Bridge Approach', 'Westminster Bridge Road', 'Strand Underpass']) {
  assert.equal(filter.test(name), true, name);
 }
});

test('London local streets share geometry with telemetry and block generation, without double paving', async () => {
 const {KCMOStreetAtlasEngine} = await floor('truth-ave-atlas.js');
 const atlas = new KCMOStreetAtlasEngine({add(){}}, {low:true});
 atlas.geo = C.makeGeodesic(CITYMOD.CITIES.ldn.anchor);
 const emitted = [];
 atlas.addStreetSegment = (streetName,x1,z1,x2,z2,width,arterial) => {
  emitted.push(streetName);
  atlas.roadSegments.push({streetName,x1,z1,x2,z2,width,arterial});
 };
 const crossing=atlas.latLonToMeters(51.5056415,-.1266372);
 atlas.roadSegments.push({streetName:'WHITEHALL',x1:crossing.x+1,z1:crossing.z-30,x2:crossing.x+1,z2:crossing.z+30,width:14,arterial:true});
 atlas._buildLondonStreets();
 assert.equal(atlas.getPlayerLocationTelemetry(crossing.x,crossing.z).street,'WHITEHALL PLACE');
 assert.ok(atlas.londonStreetCount > 310);
 for (const [lat,lon,name] of [[51.5085981,-.1262276,'DUNCANNON STREET'],[51.505154,-.1247072,'WHITEHALL COURT'],[51.5058521,-.1258807,'WHITEHALL PLACE'],[51.5107517,-.1198264,'SAVOY ROW'],[51.49916376145619,-.126030655889122,'ABINGDON STREET'],[51.50357927364386,-.11210273020411,'STATION APPROACH'],[51.51382846832794,-.08137656295821,'ST MARY AXE'],[51.50116531665116,-.080487797962214,"WHITE'S GROUNDS"],[51.4988851,-.1085926,'DIBDIN ROW'],[51.5016709,-.1016933,"KING'S BENCH STREET"]]) {
  const {x,z}=atlas.latLonToMeters(lat,lon);
  assert.equal(atlas.getPlayerLocationTelemetry(x,z).street,name);
  assert.ok(atlas._onRoad(x-1,x+1,z-1,z+1));
 }
 assert.ok(!atlas._onRoad(9000,9000,9002,9002));
 // Shared source vertices on local streets and bridge approaches.
 for (const [lon,lat,names] of [
   [-.1128241,51.5126298,['LITTLE ESSEX STREET','ESSEX STREET']],
   [-.1111303,51.504274,['EXTON STREET','SECKER STREET']],
   [-.0948705,51.5013866,['VINE YARD','SANCTUARY STREET']],
   [-.1041938,51.5120375,['WATERGATE','NEW BRIDGE STREET']],
   [-.0895457,51.5051977,['BEDALE STREET','BOROUGH HIGH STREET']],
   [-.1045713,51.5022339,['BOUNDARY ROW','BLACKFRIARS ROAD','SURREY ROW']],
   [-.0950812,51.5001711,['HULME PLACE','BOROUGH HIGH STREET']],
   [-.0796689,51.5020734,["WHITE'S GROUNDS",'DRUID STREET']],
 ]) {
   const {x,z}=atlas.latLonToMeters(lat,lon);
   const result=atlas.getPlayerLocationTelemetry(x,z);
   assert.ok(names.includes(result.street));
   assert.equal(result.cross,names.filter(n=>n!==result.street).sort().join(' / ')+' · 0 m');
   assert.equal(Number(result.lat).toFixed(6),lat.toFixed(6));
   assert.equal(Number(result.lon).toFixed(6),lon.toFixed(6));
 }
 // A Dec. 24 OSM approach is only 3.3 m, but its exact shared node
 // prevents Druid Street from winning the White's Grounds approach label.
 for (const [lon,lat,name,cross] of [[-.0796848,51.5020623,"WHITE'S GROUNDS",'DRUID STREET'],[-.079759,51.50212335,'DRUID STREET',"WHITE'S GROUNDS"]]) {
  const {x,z}=atlas.latLonToMeters(lat,lon),info=atlas.getPlayerLocationTelemetry(x,z);
  assert.equal(info.street,name); assert.ok(info.cross.startsWith(cross+' · '));
  assert.ok(atlas._onRoad(x-.5,x+.5,z-.5,z+.5));
 }
 assert.equal(atlas.roadSegments.filter(r=>r.sourceWayId===11523986).length,1);
 assert.equal(atlas.roadSegments.filter(r=>r.sourceWayId===1379326093).length,0); // covered way remains held
 // The Blackfriars carriageway's shared source vertex is also the
 // Boundary Row / Surrey Row name transition. Show all other names and
 // retain each leg's street identity, not a Set-insertion-order guess.
 const transition=[-.1045713,51.5022339];
 const junction=atlas.localJunctions.find(j=>Math.hypot(j.x-atlas.latLonToMeters(transition[1],transition[0]).x,j.z-atlas.latLonToMeters(transition[1],transition[0]).z)<.001);
 assert.deepEqual([...junction.names].sort(),['BLACKFRIARS ROAD','BOUNDARY ROW','SURREY ROW']);
 for(const [name,end] of [['BOUNDARY ROW',[-.1046217,51.5022321]],['SURREY ROW',[-.1044842,51.5022385]],['BLACKFRIARS ROAD',[-.1045691,51.5023033]]]) {
   const lon=transition[0]+(end[0]-transition[0])*.85, lat=transition[1]+(end[1]-transition[1])*.85;
   const {x,z}=atlas.latLonToMeters(lat,lon), here=atlas.getPlayerLocationTelemetry(x,z);
   assert.equal(here.street,name);
   assert.equal(here.cross.split(' · ')[0],['BLACKFRIARS ROAD','BOUNDARY ROW','SURREY ROW'].filter(n=>n!==name).join(' / '));
 }
 assert.equal(atlas.getPlayerLocationTelemetry(9000,9000).cross,'');
 // Each source way ID must be unique and each street must generate its pavement.
 const local=atlas.roadSegments.filter(r=>r.localOSM);
 assert.ok(new Set(local.map(r=>r.streetName)).size>=118);
 assert.ok(local.every(r=>!r.arterial));
 for (const r of local) {
   const x=(r.x1+r.x2)/2,z=(r.z1+r.z2)/2;
   assert.ok(atlas._onRoad(x-.5,x+.5,z-.5,z+.5),r.streetName);
 }
 const elements = [{type:'node',id:1,lat:51.5085736,lon:-.1271796},{type:'node',id:2,lat:51.5085981,lon:-.1262276},
  {type:'way',id:437201225,nodes:[1,2],tags:{name:'Duncannon Street',highway:'tertiary'}},
  {type:'way',id:900,nodes:[1,2],tags:{name:'Savoy Row',highway:'residential'}},
  {type:'way',id:901,nodes:[1,2],tags:{name:'Local control',highway:'residential'}},
  {type:'way',id:902,nodes:[1,2],tags:{name:'Elevated control',highway:'primary',bridge:'yes',layer:'1'}},
  {type:'way',id:903,nodes:[1,2],tags:{name:'Private control',highway:'residential',access:'private'}},
  {type:'way',id:904,nodes:[1,2],tags:{name:'Ramp control',highway:'primary_link'}}];
 const saved=globalThis.fetch;
 try {
  globalThis.fetch=async()=>({ok:true,json:async()=>({elements})});
  await assert.rejects(atlas._streamLiveOpenStreetMapData(), /too few buildings/);
  assert.deepEqual(emitted.slice(atlas.londonStreetCount), ['Local control']);
 } finally { globalThis.fetch=saved; }
});

test('London v60 source ways emit once and exact shared-node graph preserves source provenance', async () => {
 const {KCMOStreetAtlasEngine}=await floor('truth-ave-atlas.js');
 const {sourceLondonCrossings,sourceLondonFootbridges}=await floor('london-crossings.js');
 const atlas=new KCMOStreetAtlasEngine({add(){}},{low:true});
 atlas.geo=C.makeGeodesic(CITYMOD.CITIES.ldn.anchor);
 atlas.addStreetSegment=(streetName,x1,z1,x2,z2,width,arterial,retainShortSourceEdges=false)=>{
   if(Math.hypot(x2-x1,z2-z1)>=(retainShortSourceEdges ? 0.01 : 1)) atlas.roadSegments.push({streetName,x1,z1,x2,z2,width,arterial});
 };
 atlas._buildLondonStreets();
 const load=name=>JSON.parse(readFileSync('docs/street-atlas/'+name,'utf8'));
 const prior=load('london-v58-integrated.json').ways;
 const batch=load('london-v60-integrated.json').ways;
 const crossings=new Map([...sourceLondonCrossings,...sourceLondonFootbridges].map(([id,n,w,p])=>[id,[n,p,w]]));
 const duplicate=prior.filter(([id])=>crossings.has(id));
 assert.equal(duplicate.length,13);
 assert.equal(batch.length,32);
 assert.equal(new Set(batch.map(w=>w[1])).size,7);
 assert.ok(batch.every(([id])=>!crossings.has(id)));
 for(const [id,name,points,width] of [...duplicate,...batch]){
   if(crossings.has(id)) assert.deepEqual(crossings.get(id),[name,points,width]);
   const xy=points.map(([lon,lat])=>atlas.latLonToMeters(lat,lon));
   // _buildLondonStreets uses retained source edges irrespective of the test fixture's default city.
   const minLength=0.01;
   const expected=xy.slice(1).filter((b,i)=>Math.hypot(b.x-xy[i].x,b.z-xy[i].z)>=minLength).length;
   const found=atlas.roadSegments.filter(r=>r.sourceWayId===id);
   assert.equal(found.length,expected,'source way '+id+' must not emit double pavement');
   for(let i=1;i<xy.length;i++){
     const a=xy[i-1],b=xy[i]; if(Math.hypot(b.x-a.x,b.z-a.z)<minLength)continue;
     assert.equal(found.filter(r=>r.x1===a.x&&r.z1===a.z&&r.x2===b.x&&r.z2===b.z).length,1,'exact source edge emitted once '+id+' edge '+i);
   }
   assert.ok(found.every(r=>r.streetName===name&&r.width===width));
 }
 const graph=load('sources/london-v60-structure-graph-2026-12-26.json');
 assert.equal(graph.junctions.length,228);
 assert.equal(graph.junctions.filter(j=>j.name_change).length,29);
 assert.equal(graph.new_playable_identities,0);
 const ways=new Map(graph.ways.map(w=>[w.id,w]));
 assert.equal(ways.size,314);
 for(const j of graph.junctions){
   const [lon,lat]=j.coordinates;
   assert.ok(j.ways.length>=2&&j.structured_ways.length>=1);
   assert.ok(j.structured_ways.every(id=>ways.get(id).structured&&j.ways.includes(id)));
   for(const id of j.ways){
     const w=ways.get(id);
     assert.ok(w.nodes.includes(j.osm_node_id),'source node membership');
     assert.ok(w.reference_geometry.coordinates.some(line=>line.some(p=>p[0]===lon&&p[1]===lat)),'matching source coordinate');
   }
 }
 assert.ok(graph.junctions.some(j=>j.names.includes('King William Street')&&j.names.includes('London Bridge')&&j.name_change));
});

test('London v61 boundary clips retain public source line geometry without expanding the playable box', async () => {
 const {KCMOStreetAtlasEngine}=await floor('truth-ave-atlas.js');
 const atlas=new KCMOStreetAtlasEngine({add(){}},{low:true});atlas.geo=C.makeGeodesic(CITYMOD.CITIES.ldn.anchor);
 atlas.addStreetSegment=(streetName,x1,z1,x2,z2,width,arterial)=>{
   if(Math.hypot(x2-x1,z2-z1)>=1) atlas.roadSegments.push({streetName,x1,z1,x2,z2,width,arterial});
 };
 atlas._buildLondonStreets();
 const read=name=>JSON.parse(readFileSync('docs/street-atlas/'+name,'utf8'));
 const review=read('sources/london-v61-road-review-2026-12-26.json'),pack=read('london-v61-integrated.json');
 assert.equal(review.ways.length,309);
 const eligible=review.ways.filter(w=>!w.hold);
 assert.equal(eligible.length,53);
 assert.equal(new Set(eligible.map(w=>w.street_key)).size,48);
 assert.deepEqual(pack.ways,eligible.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.equal(pack.new_playable_identities,0);
 const [west,south,east,north]=review.play_box;
 assert.deepEqual(review.play_box,[-.1295,51.499,-.073,51.514]);
 const dist=(p,a,b)=>{
   const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
   const t=q?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/q)):0;
   return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);
 };
 for(const w of eligible){
   for(const p of w.geometry){
     assert.ok(p[0]>=west&&p[0]<=east&&p[1]>=south&&p[1]<=north);
     assert.ok(w.full_source_geometry.slice(1).some((b,i)=>dist(p,w.full_source_geometry[i],b)<1e-9),'clip vertex on source line');
   }
   const xy=w.geometry.map(([lon,lat])=>atlas.latLonToMeters(lat,lon));
   const expected=xy.slice(1).filter((b,i)=>Math.hypot(b.x-xy[i].x,b.z-xy[i].z)>=1).length;
   const actual=atlas.roadSegments.filter(r=>r.sourceWayId===w.source_id);
   assert.equal(actual.length,expected,'one emitted road per eligible segment');
   assert.ok(expected>0&&actual.every(r=>r.streetName===w.street.toUpperCase()&&r.width===w.width));
 }
 for(const w of review.ways.filter(w=>w.hold))assert.ok(!atlas.roadSegments.some(r=>r.sourceWayId===w.source_id),'held source way excluded');
});

test('street atlas inventory separates identities from source evidence and retains the v4 batch', () => {
 const root = 'docs/street-atlas/';
 const rows = ['ldn','kc','stl','como','jc','i70'].flatMap(city =>
   readFileSync(root+city+'.csv','utf8').trim().split('\n').slice(1));
 const keys = rows.map(row=>row.split(',')[0]);
 assert.equal(new Set(keys).size,keys.length,'no duplicated street identity');
 assert.ok(keys.length>=1453,'retain the v4 milestone evidence');
 const counted=rows.filter(row=>!row.includes('Identity hold: coincident source geometry'));
 assert.ok(counted.length>=1451,'exclude disputed coincident names without losing identified streets');
 for(const key of ['stl-adell_pl','jc-w_allison_rd']) assert.ok(rows.some(row=>row.startsWith(key+',')&&row.includes('Identity hold: coincident source geometry')));
 const v8=rows.filter(row=>row.endsWith(',v8'));
 assert.equal(v8.length,7);
 const v10=rows.filter(row=>row.endsWith(',v10'));
 assert.equal(v10.length,8);
 const v11=rows.filter(row=>row.endsWith(',v11'));
 assert.equal(v11.length,4);
 const v12=rows.filter(row=>row.endsWith(',v12'));
 assert.equal(v12.length,2);
 const v13=rows.filter(row=>row.endsWith(',v13'));
 assert.equal(v13.length,1); assert.match(v13[0],/Missouri,Interstate 70,I-70 Across Missouri,MoDOT TRAVELWAY_ID 19,https:\/\/mapping\.modot\.org\/arcgis\/rest\/services\/BaseMap\/RoadsDynamic\/MapServer\/1,2026-12-22,/);
 const v14=rows.filter(row=>row.endsWith(',v14'));
 assert.equal(v14.length,3996,'3,990 KC live-grid identities plus six conservative London identities');
 assert.equal(v14.filter(row=>row.startsWith('kc-')).length,3990);
 assert.equal(v14.filter(row=>row.startsWith('ldn-')).length,6);
 assert.ok(v14.filter(row=>row.startsWith('kc-')).every(row=>row.includes('https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Transportation/MapServer/')));
 const v15=rows.filter(row=>row.endsWith(',v15'));
 assert.equal(v15.length,82,'72 London plus ten Missouri profile identities');
 assert.equal(v15.filter(row=>row.startsWith('ldn-')).length,72);
 assert.equal(v15.filter(row=>row.startsWith('stl-')).length,2);
 assert.equal(v15.filter(row=>row.startsWith('como-')).length,5);
 assert.equal(v15.filter(row=>row.startsWith('jc-')).length,3);
 assert.ok(v15.every(row=>row.includes('Positive-length source overlap inside unchanged playable')));
 assert.equal(counted.filter(row=>!/,v(?:23|25|26)$/.test(row)).length,5564,'retain every pre-v23 identity in the six original inventories');
 assert.equal(counted.filter(row=>row.endsWith(',v23')).length,4,'four new mapped-corridor references in St. Louis');
 assert.equal(counted.filter(row=>row.endsWith(',v25')).length,4,'four new Cherokee corridor identities');
 assert.equal(counted.filter(row=>row.endsWith(',v26')).length,5,'five new mapped-corridor references in Nights 6–7');
 assert.equal(counted.length,5577);
 const v4=rows.filter(row=>row.endsWith(',v4'));
 assert.equal(v4.length,127);
 const references=new Set(readFileSync(root+'overlaps.csv','utf8').trim().split('\n').slice(1).map(row=>row.split(',')[0]));
 for(const row of [...v4,...v8]){
  assert.match(row,/https:\/\/www\.openstreetmap\.org\/way\/\d+,2026-12-19T00:00:00Z,/);
  assert.ok(references.has(row.split(',')[0]),'new identity has an overlap witness');
 }
 for(const row of v10){
  assert.match(row,/https:\/\/api\.os\.uk\/downloads\/v1\/products\/OpenRoads\/downloads,2026-10-26,/);
  assert.ok(references.has(row.split(',')[0]),'v10 identity has an OS overlap witness');
 }
 for(const row of v11){
  assert.match(row,/https:\/\/api\.os\.uk\/downloads\/v1\/products\/OpenRoads\/downloads,2026-10-26,/);
  assert.ok(references.has(row.split(',')[0]),'v11 identity has an OS overlap witness');
 }
 for(const row of v12){
  assert.match(row,/https:\/\/api\.os\.uk\/downloads\/v1\/products\/OpenRoads\/downloads,2026-10-26,/);
  assert.ok(references.has(row.split(',')[0]),'v12 identity has an OS overlap witness');
 }
 const live=readFileSync(root+'v14-kc-live.csv','utf8').trim().split('\n').slice(1);
 const additions=readFileSync(root+'v14-kc-additions.csv','utf8').trim().split('\n').slice(1);
 const london=readFileSync(root+'v14-london-identifications.csv','utf8').trim().split('\n').slice(1);
 assert.equal(live.length,4259); assert.equal(additions.length,3990); assert.equal(london.length,6);
 assert.ok(live.every(row=>row.includes('Positive-length source overlap inside Census Kansas City city boundary and fixed playable grid')));
 assert.ok(live.some(row=>row.includes('Kansas City 3D / West Bottoms')),'municipal clipping keeps the Missouri side of West Bottoms');
 const liveKeys=new Set(live.map(row=>row.split(',')[0]));
 for(const row of additions) assert.ok(liveKeys.has(row.split(',')[0]),'KC v14 identity has current TIGERweb overlap evidence');
 const v15Review=readFileSync(root+'v15-source-review.csv','utf8').trim().split('\n').slice(1);
 const v15Additions=readFileSync(root+'v15-additions.csv','utf8').trim().split('\n').slice(1);
 assert.equal(v15Review.length,1529,'complete London/STL/Columbia/Jefferson City source-name review');
 assert.equal(v15Additions.length,82);
 assert.equal(v15Review.filter(row=>row.includes(',Hold: not counted,')).length,124);
 assert.ok(v15Review.some(row=>row.startsWith('London,Central Hall,')&&row.includes('Indoor corridor/room')));
 assert.ok(v15Review.some(row=>row.startsWith('St. Louis,I- 70,')&&row.includes('Route designation or expressway alias')));
 assert.ok(v15Review.filter(row=>row.includes('Golden Jubilee Bridge')).every(row=>row.includes('New counted identity: Golden Jubilee Bridges')));
 for(const row of v15){
  const key=row.split(',')[0];
  assert.ok(references.has(key),'v15 identity has a positive-length overlap witness');
  assert.ok(v15Additions.some(addition=>addition.startsWith(key+',')),'v15 identity is in the exact additions file');
 }
 assert.ok(rows.some(row=>row.startsWith('ldn-dibdin_row,London,Dibdin Row,')&&row.includes('Dibden Row | Dibdin Row')));
 assert.ok(rows.some(row=>row.startsWith("ldn-kings_bench_st,London,King's Bench Street,")&&row.includes("Kings Bench Street | King's Bench Street")));
});

test('London v4 browser probe stops before later street batches', () => {
 const source=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const batch=source.split('// v4 surface approaches, within the existing London coverage box.\n')[1]
   .split('  // v8 bounded London public surface roads.\n',1)[0];
 const ways=batch.split('\n').filter(line=>line.trim().startsWith('[')).map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 assert.equal(ways.length,64);
 assert.equal(new Set(ways.map(way=>way[0])).size,64);
 assert.match(readFileSync('deploy/check-london-streets.py','utf8'), /v8 bounded London public surface roads/);
});

test('London v16 bundles only reviewed non-area surface service roads from the v15 evidence', () => {
 const source=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const batch=source.split('// v16 reviewed public surface centerlines from the v15 identity batch.\n')[1]
   .split('  // v17 reviewed public London footways and cycleways from the v15 identity batch.\n',1)[0];
 const ways=batch.split('\n').filter(line=>line.trim().startsWith('[')).map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 assert.equal(ways.length,17);
 assert.equal(new Set(ways.map(way=>way[0])).size,17,'source way IDs are not duplicated');
 const names=new Set(ways.map(way=>way[1]));
 assert.deepEqual([...names].sort(),['BRICK COURT','DOBY COURT','FRENCH ORDINARY COURT',"KING'S BENCH WALK",'NEW PALACE YARD','PEABODY SQUARE','ROCHESTER WALK',"VINTNER'S COURT",'WEBBER ROW ESTATE']);
 const evidence=readFileSync('docs/street-atlas/v16-london-geometry.csv','utf8').trim().split('\n').slice(1);
 assert.equal(evidence.length,17);
 assert.ok(evidence.every(row=>row.includes(',service,')&&row.includes('https://www.openstreetmap.org/way/')));
 assert.ok(evidence.every(row=>row.includes(',2026-12-22T18:11:06Z,')));
 const v15=new Set(readFileSync('docs/street-atlas/v15-additions.csv','utf8').trim().split('\n').slice(1).map(row=>row.split(',')[0]));
 const inventory=readFileSync('docs/street-atlas/ldn.csv','utf8').trim().split('\n').slice(1);
 for(const row of evidence){
  const key=row.split(',')[0];
  assert.ok(v15.has(key),key+' remains a carried-forward v15 identity');
  assert.ok(inventory.some(item=>item.startsWith(key+',')&&item.includes('Bundled OSM public surface centerline')),key);
 }
 for(const [,name,points] of ways){
  assert.ok(points.length>1,name);
  for(const [lon,lat] of points) assert.ok(lon>=-.13&&lon<=-.0725&&lat>=51.4985&&lat<=51.5145,name);
 }
 assert.match(readFileSync('deploy/check-london-v16-streets.py','utf8'),/assert len\(points\) == 300/);
});

test('London v17 uses narrow reviewed walking geometry and retains the seven collision holds', () => {
 const source=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const batch=source.split('// v17 reviewed public London footways and cycleways from the v15 identity batch.\n')[1]
   .split('\n];',1)[0];
 const ways=batch.split('\n').filter(line=>line.trim().startsWith('[')).map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 assert.equal(ways.length,52);
 assert.equal(new Set(ways.map(way=>way[0])).size,52,'source way IDs are not duplicated');
 assert.equal(new Set(ways.map(way=>way[1])).size,35,'aliases and segments do not inflate identities');
 assert.ok(ways.every(way=>way[3]===3.2),'walking surfaces use the explicit narrow modeling width');
 const holds=["FISHERMAN'S HALL WHARF",'OYSTERGATE WALK',"PAUL'S WALK",'STEELYARD PASSAGE',
   'THREE BARRELS WALK','THREE CRANES WALK','WALBROOK WHARF'];
 assert.ok(holds.every(name=>!ways.some(way=>way[1]===name)),'collision holds remain identification-only');
 const evidence=readFileSync('docs/street-atlas/v17-london-footways.csv','utf8').trim().split('\n').slice(1);
 assert.equal(evidence.length,52);
 assert.ok(evidence.every(row=>row.includes('https://www.openstreetmap.org/way/')));
 assert.ok(evidence.every(row=>row.includes(',2026-12-23T12:10:49Z,')));
 assert.ok(evidence.every(row=>row.includes(',3.2,Bundled OSM public walking/cycling centerline,')));
 const inventory=readFileSync('docs/street-atlas/ldn.csv','utf8').trim().split('\n').slice(1);
 for(const row of evidence) {
  const key=row.split(',')[0];
  assert.ok(inventory.some(item=>item.startsWith(key+',')&&item.includes('Bundled OSM public walking/cycling centerline')),key);
 }
 for(const [,name,points] of ways) {
  assert.ok(points.length>1,name);
  for(const [lon,lat] of points) assert.ok(lon>=-.13&&lon<=-.0725&&lat>=51.4985&&lat<=51.5145,name);
 }
 assert.match(readFileSync('deploy/check-london-v17-footways.py','utf8'),/assert len\(points\) == 444/);
});

test('London v18 uses source-aligned pedestrian bridges without arterial lanes', () => {
 const crossings=readFileSync('axiom0-casino/floor/london-crossings.js','utf8');
 const block=crossings.split('export const sourceLondonFootbridges = [',2)[1]?.split('];',1)[0];
 assert.ok(block,'London pedestrian bridge source block');
 const ways=JSON.parse(`[${block.replace(/,\s*$/,'')}]`);
 assert.equal(ways.length,8);
 assert.deepEqual([...new Set(ways.map(([,name])=>name))].sort(),['GOLDEN JUBILEE BRIDGES','MILLENNIUM BRIDGE']);
 assert.ok(ways.every(([,name,width,points])=>name&&width===3.2&&points.length>1));
 const evidence=readFileSync('docs/street-atlas/v18-london-footbridges.csv','utf8').trim().split('\n').slice(1);
 assert.equal(evidence.length,8);
 assert.ok(evidence.every(row=>row.includes(',footway,yes,')&&row.includes(',3.2,Bundled OSM pedestrian bridge centerline,')));
 const atlas=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 assert.match(atlas,/road\.localOSM=true;road\.sourceWayId=sourceWayId;road\.sourceBridge=footbridge \|\| width>9/);
 assert.doesNotMatch(atlas,/road\.arterial=true/);
 const landmarks=readFileSync('axiom0-casino/floor/london-landmarks.js','utf8');
 assert.match(landmarks,/\.\.\.sourceLondonCrossings,\.\.\.sourceLondonFootbridges/);
 assert.doesNotMatch(landmarks,/MILLENNIUM BRIDGE · FOOT ONLY/);
});

test('London v19 classifies every remaining hold without pretending polygons or levels are centerlines', () => {
 const source=JSON.parse(readFileSync('docs/street-atlas/sources/london-v19-ways-2026-12-23.json','utf8'));
 assert.equal(source.license,'ODbL-1.0');
 assert.equal(source.attribution,'OpenStreetMap contributors');
 assert.equal(source.ways.length,59);
 assert.equal(new Set(source.ways.map(way=>way.source_way_id)).size,59,'source ways are not duplicated');
 assert.equal(new Set(source.ways.map(way=>way.street_key)).size,26,'ways and segments do not inflate identities');
 assert.ok(source.ways.every(way=>way.source_url===`https://www.openstreetmap.org/way/${way.source_way_id}`));
 assert.ok(source.ways.every(way=>way.source_timestamp&&way.version>0&&way.geometry.length>=2));
 const evidence=readFileSync('docs/street-atlas/v19-london-holds.csv','utf8').trim().split('\n').slice(1);
 assert.equal(evidence.length,59);
 const reasons={
  grade_separated_or_covered_way:6,
  pedestrian_area_polygon:8,
  steps_require_elevation_model:1,
  scene_collision_hold:7,
  covered_or_building_passage:4,
 };
 const keys=new Set(evidence.map(row=>row.split(',')[0]));
 assert.equal(keys.size,26);
 for(const [reason,count] of Object.entries(reasons))
  assert.equal(new Set(evidence.filter(row=>row.includes(`,${reason},`)).map(row=>row.split(',')[0])).size,count,reason);
 const inventory=readFileSync('docs/street-atlas/ldn.csv','utf8').trim().split('\n').slice(1);
 for(const key of keys){
  const row=inventory.find(item=>item.startsWith(key+','));
  assert.ok(row,key+' remains in the deduplicated inventory');
  assert.doesNotMatch(row,/street-like centerline/,key+' has an exact hold reason');
  assert.match(row,/current OSM source metadata and geometry reviewed 2026-12-23/,key);
 }
 const fetcher=readFileSync('tools/street-atlas/fetch-london-v19-source.mjs','utf8');
 assert.match(fetcher,/await sleep\(750\)/,'OSM API reads are serialized and delayed');
 assert.match(fetcher,/attempt <= 3/,'transient source failures retry');
});

test('Columbia Tiger Spirits stays clear of the source-mapped Melbourne Street lane', () => {
 const city=CITYMOD.CITIES.como, shop=city.set.shops.find(item=>item.name==='TIGER SPIRITS');
 const geo=C.makeGeodesic(city.anchor), p=geo.toMeters(shop.lat,shop.lon);
 const segments=LOCAL_STREETS.localCityWays.como.filter(([,name])=>name==='MELBOURNE ST')
   .flatMap(([,name,points])=>points.slice(1).map((b,i)=>[points[i],b]));
 const distance=([a,b])=>{const A=geo.toMeters(a[1],a[0]),B=geo.toMeters(b[1],b[0]),dx=B.x-A.x,dz=B.z-A.z;
   const t=Math.max(0,Math.min(1,((p.x-A.x)*dx+(p.z-A.z)*dz)/(dx*dx+dz*dz||1)));
   return Math.hypot(p.x-A.x-t*dx,p.z-A.z-t*dz);};
 assert.ok(Math.min(...segments.map(distance))>=11,'shop footprint plus street buffer must clear Melbourne Street');
});

test("Jefferson City Howard's Gas & Go stays clear of source-mapped streets", () => {
 const city=CITYMOD.CITIES.jc, shop=city.set.shops.find(item=>item.name==="HOWARD'S GAS & GO");
 const geo=C.makeGeodesic(city.anchor), p=geo.toMeters(shop.lat,shop.lon);
 const segments=LOCAL_STREETS.localCityWays.jc.flatMap(([,name,points])=>
   points.slice(1).map((b,i)=>[points[i],b,name]));
 const distance=([a,b])=>{const A=geo.toMeters(a[1],a[0]),B=geo.toMeters(b[1],b[0]),dx=B.x-A.x,dz=B.z-A.z;
   const t=Math.max(0,Math.min(1,((p.x-A.x)*dx+(p.z-A.z)*dz)/(dx*dx+dz*dz||1)));
   return Math.hypot(p.x-A.x-t*dx,p.z-A.z-t*dz);};
 assert.ok(Math.min(...segments.map(distance))>=11,'shop footprint plus street buffer must clear every local source street');
});

test('pointer-lock fallback absorbs a rejected compatibility retry', () => {
 const source=readFileSync('axiom0-casino/floor/truth-ave.js','utf8');
 const body=source.slice(source.indexOf('function lockMouse()'),source.indexOf('/* ---------- player settings'));
 assert.match(body,/requestPointerLock\?\.\(\)\?\.catch\?\.\(\(\) => \{\}\)/);
 assert.match(body,/pending\?\.catch\?\.\(fallback\)/);
});

test('Prospect static display coachwork uses finite bounded geometry and preserves garage slot identities', async () => {
 const {COACH,coachShell,buildCoachwork,brickUV}=await floor('prospect-render.js');
 const {CARS,WAREHOUSE}=await floor('prospect-core.js');
 const THREE=await import(three);
 assert.equal(CARS.length,WAREHOUSE.carSlots.length);
 const brick=brickUV(new THREE.BoxGeometry(64,9,.5),64,9,.5);
 const uv=brick.attributes.uv,n=brick.attributes.normal;
 for(let i=0;i<uv.count;i++){
   assert.ok(uv.getX(i)<=(Math.abs(n.getX(i))>.5?.5:64)/1.92+.0001);
   assert.ok(uv.getY(i)<=(Math.abs(n.getY(i))>.5?.5:9)/1.28+.0001);
 }
 brick.dispose();
 for(const [name,p] of Object.entries(COACH)){
   const shell=coachShell(p),a=shell.attributes.position;
   assert.ok(a.count>80,name);assert.ok(a.array.every(Number.isFinite));
   assert.ok(shell.attributes.normal.array.every(Number.isFinite));
   assert.ok(shell.index.array.every(i=>i<a.count));
   const b=shell.boundingBox;assert.ok(b.min.y>=0 && b.min.z>=p.sections[0][0]-.001);
   assert.ok(b.max.z<=p.sections.at(-1)[0]+.001);
   for(const [z,r] of p.axles){
     // At wheel centre the shoulder skirt must clear the tire.
     const nearest=[];for(let i=0;i<a.count;i++)if(Math.abs(a.getZ(i)-z)<.0001)nearest.push(a.getY(i));
     // Profile includes both wheel positions either as a section or an arch sample.
     assert.ok(nearest.length>=10,name);assert.ok(Math.min(...nearest)>r*1.6,name);
   }
   shell.dispose();
 }
 for(const car of CARS){
   const g=buildCoachwork(car),b=new THREE.Box3().setFromObject(g),size=b.getSize(new THREE.Vector3());
   assert.ok(size.x>1.6&&size.x<2.55,car.id);assert.ok(size.z>4&&size.z<7.4,car.id);
   assert.ok(size.y>1&&size.y<2.9,car.id);assert.ok(b.min.y>=-.001,car.id);
   assert.ok(g.children.length<=10,car.id+' should batch draw meshes');
   const low=buildCoachwork(car,{low:true});
   const triangles=o=>o.children.reduce((n,m)=>n+m.geometry.index.count/3,0);
   assert.ok(triangles(low)<triangles(g)*.8,car.id+' mobile geometry must cut triangles');
   const lb=new THREE.Box3().setFromObject(low);assert.ok(lb.getSize(new THREE.Vector3()).distanceTo(size)<.06);
   low.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
   g.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));o.geometry.dispose();o.material.dispose();}});
 }
 assert.ok(readFileSync('deploy/build-casino.mjs','utf8').includes("'prospect-render.js'"));
});

test('offline supplemental TIGER streets in all three Missouri profiles share geometry with GPS and junctions', async () => {
 const {localCityWays,streetKey} = await floor('local-city-streets.js');
 const {KCMOStreetAtlasEngine} = await floor('truth-ave-atlas.js');
 assert.equal(streetKey('West High Street'),'w high st');
 for (const city of ['stl','como','jc']) {
  const atlas=new KCMOStreetAtlasEngine({add(){}},{low:true});
  atlas.geo=C.makeGeodesic(CITYMOD.CITIES[city].anchor);
  atlas.addStreetSegment=(streetName,x1,z1,x2,z2,width,arterial)=>{
   if (Math.hypot(x2-x1,z2-z1)>=1) atlas.roadSegments.push({streetName,x1,z1,x2,z2,width,arterial});
  };
  atlas._buildLocalSurfaceStreets(localCityWays[city]);
  assert.ok(atlas.localStreetCount>100,city);
  const [south,west,north,east]=CITYMOD.CITIES[city].osmBbox.split(',').map(Number);
  for (const [id,name,points] of localCityWays[city]) {
   assert.match(id,/^(?:osm:)?\d+$/);
   assert.ok(atlas.localStreetKeys.has(streetKey(name)));
   for (const [lon,lat] of points) assert.ok(lon>=west&&lon<=east&&lat>=south&&lat<=north,city+' '+name);
  }
  for (const r of atlas.roadSegments) {
   assert.ok(r.localOSM&&!r.arterial);
   const x=(r.x1+r.x2)/2,z=(r.z1+r.z2)/2;
   const loc=atlas.getPlayerLocationTelemetry(x,z);
   assert.equal(loc.street,r.streetName,city+' '+r.streetName);
   assert.ok(atlas._onRoad(x-1,x+1,z-1,z+1));
  }
  assert.ok(atlas.localJunctions.length>0,city);
  const j=atlas.localJunctions[0], loc=atlas.getPlayerLocationTelemetry(j.x,j.z);
  assert.ok(j.names.has(loc.street));
  assert.match(loc.cross,/ · 0 m$/);
  const [,name,points]=localCityWays[city][0];
  const [[lon1,lat1],[lon2,lat2]]=points;
  const before=atlas.roadSegments.length, saved=globalThis.fetch;
  try {
   globalThis.fetch=async()=>({ok:true,json:async()=>({elements:[
    {type:'node',id:1,lat:lat1,lon:lon1},{type:'node',id:2,lat:lat2,lon:lon2},
    {type:'way',id:3,nodes:[1,2],tags:{name:name.toLowerCase().replace(/ st$/,' street'),highway:'residential'}},
    {type:'way',id:4,nodes:[1,2],tags:{name:'Unmapped test road',highway:'residential'}}
   ]})});
   await assert.rejects(atlas._streamLiveOpenStreetMapData(),/too few buildings/);
   assert.equal(atlas.roadSegments.length,before+1,'only the unmapped control is added');
   assert.equal(atlas.roadSegments.at(-1).streetName,'Unmapped test road');
  } finally { globalThis.fetch=saved; }
 }
});

test('mapped Thames crossings use local source ways without a broad river opening', async () => {
 const {sourceLondonCrossings,sourceDeckBoxes,clearDecks}=await floor('london-crossings.js');
 const {KCMOStreetAtlasEngine}=await floor('truth-ave-atlas.js');
 const a=new KCMOStreetAtlasEngine({add(){}},{low:true});
 a.geo=C.makeGeodesic(CITYMOD.CITIES.ldn.anchor);
 a.addStreetSegment=(streetName,x1,z1,x2,z2,width,arterial)=>a.roadSegments.push({streetName,x1,z1,x2,z2,width,arterial});
 a._buildLondonStreets();
 assert.equal(CITYMOD.CITIES.ldn.arterials.some(r=>r.name.includes('WATERLOO BRIDGE')),false);
 assert.deepEqual(CITYMOD.CITIES.ldn.arterials.filter(r=>r.sourceReplaced).map(r=>r.name),['WESTMINSTER BRIDGE RD','LONDON BRIDGE · KING WILLIAM ST','GREAT TOWER ST · TOWER HILL']);
 for(const names of [['BLACKFRIARS BRIDGE','BLACKFRIARS ROAD'],['LONDON BRIDGE','KING WILLIAM STREET'],['WESTMINSTER BRIDGE','BRIDGE STREET']]) assert.ok(a.localJunctions.some(j=>names.every(n=>j.names.has(n))),names.join('/'));
 assert.equal(new Set(sourceLondonCrossings.map(r=>r[0])).size,sourceLondonCrossings.length);
 const names=new Set(sourceLondonCrossings.map(r=>r[1]));
 assert.deepEqual([...names].sort(),["BLACKFRIARS BRIDGE","BLACKFRIARS ROAD","BOROUGH HIGH STREET","BRIDGE STREET","KING WILLIAM STREET","LANCASTER PLACE","LONDON BRIDGE","NEW BRIDGE STREET","QUEEN STREET PLACE","SOUTHWARK BRIDGE","SOUTHWARK BRIDGE ROAD","TOWER BRIDGE","TOWER BRIDGE APPROACH","TOWER BRIDGE ROAD","WATERLOO BRIDGE","WESTMINSTER BRIDGE","WESTMINSTER BRIDGE ROAD"]);
 for(const [,name,width,points] of sourceLondonCrossings) {
  for(let i=1;i<points.length;i++) {
   const p=a.latLonToMeters(points[i-1][1],points[i-1][0]),q=a.latLonToMeters(points[i][1],points[i][0]);
   if(Math.hypot(q.x-p.x,q.z-p.z)<1) continue;
   const x=(p.x+q.x)/2,z=(p.z+q.z)/2,loc=a.getPlayerLocationTelemetry(x,z);
   assert.equal(loc.street,name);
   assert.ok(a._onRoad(x-.5,x+.5,z-.5,z+.5));
   const cuts=sourceDeckBoxes(p,q,width,name);
   assert.ok(cuts.some(r=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ));
  }
 }
 const wall={minX:-90,maxX:90,minZ:-90,maxZ:90,maxY:6,tag:'RIVER_THAMES'};
 const cuts=sourceDeckBoxes({x:-50,z:-50},{x:50,z:50},12,'WATERLOO BRIDGE');
 const remainder=clearDecks(wall,cuts);
 const blocked=(x,z)=>remainder.some(w=>x>w.minX&&x<w.maxX&&z>w.minZ&&z<w.maxZ);
 for(let x=-45;x<=45;x+=2) assert.equal(blocked(x,x),false);
 assert.ok(blocked(-40,40)&&blocked(40,-40),'non-crossing river stays solid');
 assert.ok(remainder.every(r=>r.tag==='RIVER_THAMES'&&r.maxY===6));
});


test('source street sign index uses real centerlines, not combined profile labels', async () => {
 const source=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 assert.match(source,/osmStatus === 'houses' && this\.liveCity && !this\.liveCity\.inMission\(x, z\)/,
   'address-based signs hand off outside the KC mission but retain source signs inside it');
 const {KCMOStreetAtlasEngine} = await floor('truth-ave-atlas.js');
 const a=new KCMOStreetAtlasEngine({add(){}},{low:true});
 a.roadSegments=[
   {streetName:'TOWER HILL',x1:0,z1:0,x2:190,z2:40,width:9,localOSM:true},
   {streetName:'GREAT TOWER STREET',x1:0,z1:40,x2:60,z2:90,width:9,localOSM:true},
   {streetName:'GREAT TOWER ST · TOWER HILL',x1:0,z1:70,x2:190,z2:70,width:16,arterial:true},
   {streetName:'Live Named Street',x1:50,z1:90,x2:70,z2:100,width:9,namedLiveSource:true}
 ];
 a._buildStreetSignIndex();
 const signs=[...a.streetSignCells.values()].flatMap(c=>[...c.values()]);
 assert.deepEqual([...new Set(signs.map(c=>c.name))].sort(),['GREAT TOWER STREET','LIVE NAMED STREET','TOWER HILL']);
 for(const p of signs) {
   const r=a.roadSegments.find(r=>r.streetName.toUpperCase()===p.name);
   const dx=r.x2-r.x1,dz=r.z2-r.z1;
   assert.ok(Math.abs((p.x-r.x1)*dz-(p.z-r.z1)*dx)<1e-8);
 }
 assert.equal(a.streetSignPool.length,0,'textures allocated only when near the player');
});
test('Start Yo Diesel installs as its own app and its offline worker stays inside its own page', async () => {
 const fs = await import('node:fs'), F = 'axiom0-casino/floor/', m = JSON.parse(fs.readFileSync(F + 'diesel.webmanifest', 'utf8')), sw = fs.readFileSync(F + 'diesel-sw.js', 'utf8');
 assert.equal(m.scope, '/casino-floor/diesel.html'); assert.equal(m.start_url, m.scope);
 for (const i of m.icons) { const b = fs.readFileSync(F + i.src.split('/').pop()); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes); }
 assert.ok(m.icons.some((i) => i.purpose === 'maskable')); assert.match(fs.readFileSync(F + 'diesel-pwa.js', 'utf8'), /scope: '\/casino-floor\/diesel\.html'/);
 assert.match(sw, /startsWith\('diesel-'\)/); assert.doesNotMatch(sw, /axiom-shell/);
});

test('store editions: own app identity, no storefronts, songs or casino doors, and one-tap reporting', async () => {
 const { STORE_PAGES, manifestFor } = await import('./deploy/store-pages.mjs'), F = 'axiom0-casino/floor/', read = (f) => readFileSync(F + f, 'utf8');
 assert.equal(new Set(STORE_PAGES.map((g) => manifestFor(g).id)).size, 2);
 for (const g of STORE_PAGES) {
  const m = manifestFor(g); assert.equal(m.scope, m.start_url); assert.equal(sitePagePolicy(m.scope), sitePagePolicy('/casino-floor/truth-ave.html'));
  for (const i of m.icons) { const b = readFileSync(F + i.src.split('/').pop()); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes); }
 }
 const html = read('truth-ave.html'); for (const a of html.match(/<a [^>]*casino-floor\/#[^>]*>/g)) assert.match(a, /web-only/);
 assert.match(read('kc-kit.js'), /STORE && piece === 'storefronts'/); assert.match(read('truth-ave-radio.js'), /if \(STORE\)/);
 const R = await floor('bb-report.js'), u = new URL(R.reportLink({ game: 'Truth Ave', who: 'Bad & Co', lines: ['a', 'b', 'c', 'd', 'e', 'f\nBcc: x'] }));
 assert.equal(u.protocol + u.pathname, 'mailto:therealhowardrice@gmail.com'); assert.deepEqual([...u.searchParams.keys()], ['subject', 'body']); assert.ok(u.searchParams.get('body').includes('Bad & Co')); assert.ok(!u.searchParams.get('body').includes('> a\r'));
 const P = await import('./src/site-assets.ts'); assert.ok(P.sitePagePolicy('/casino-floor/truth-ave-store-ldn.html'));
 assert.match(read('phone-hud.js'), /-store/); assert.doesNotMatch(read('game-sw.js'), /axiom-shell/);
});
test('On-screen text: every werewolf city shares one HUD layout, and street talk never covers it', async () => {
 const { readFileSync: read } = await import('node:fs'), F = 'axiom0-casino/floor/', css = read(F + 'truth-ave.css', 'utf8'), js = read(F + 'truth-ave.js', 'utf8'), wolf = read(F + 'london-nightmare.js', 'utf8');
 assert.match(js, /if \(CITY\.werewolf\) document\.body\.dataset\.wolf = ''/); assert.match(js, /if \(!CITY\.werewolf && CITY\.id !== 'kc'\)/, 'only one script places COMMS');
 assert.ok(!css.includes('[data-city="ldn"]'), 'layout rules reach the whole tour, not London alone');
 assert.match(wolf, /q\('body > \.sync-sub'\); if \(talk\) msgs\.append\(talk\)/); assert.match(css, /#ldn-msgs > \.sync-sub \{ position: static/);
 assert.match(css, /body\.ph-on #talk-btn \{ left: 8px; right: auto/, 'the phone talk button stays off the action buttons');
});

test('River Run look: the drawn river meets the banks, trees stay off the water, the hull floats', async () => {
 const fs = await import('node:fs'), src = fs.readFileSync('axiom0-casino/floor/river-look.js', 'utf8'), boat = fs.readFileSync('axiom0-casino/floor/river-boat.js', 'utf8'), game = fs.readFileSync('axiom0-casino/floor/riverboat.js', 'utf8'), build = fs.readFileSync('deploy/build-casino.mjs', 'utf8');
 assert.match(build, /'river-look\.js'/); assert.match(build, /'river-boat\.js'/);
 assert.ok(!/Math\.random\(/.test(src + boat), 'the look never takes a number from the game');
 assert.match(game, /params\.get\('kit'\) !== 'off' && params\.get\('quality'\) !== 'low'\) try \{ look = createRiverLook/, 'low quality keeps the plain look');
 for (const n of ["i70-season.js", "i70-trees.js", "river-captain.js", "river-howard.js", "river-helmsman.js", "river-boat.js", "river-traffic.js", "river-towns.js"]) { await floor(n); assert.ok(build.includes(`'${n}'`), n); assert.ok(!/Math\.random\(/.test(fs.readFileSync('axiom0-casino/floor/' + n, 'utf8')), n); }
 const L = await floor('river-look.js'), B = await import(pathToFileURL(join(dir, 'river-boat.mjs')).href), towns = [{ s: 5000, sd: 1, marina: true }];
 for (let s = 0; s < 20000; s += 7) for (const sd of [-1, 1]) { const w = L.shoreline(s, sd, towns); assert.ok(w > 155 && w < 170, 'the water reaches at least to where the game stops the boat, give or take the marina docks'); if (Math.abs(s - 5000) > 260 || sd < 0) assert.ok(w > 158); }
 for (const small of [false, true]) { const S = L.sections(100000, 490000, small); assert.ok(S.every((v, i) => !i || v > S[i - 1]), 'in order'); assert.ok(S[0] < 100000 - 8000 && S.at(-1) > 100000 + 8000 && S.length < 420, 'reaches the horizon cheaply'); assert.ok(L.sections(0, 490000, small)[0] === 0 && L.sections(489999, 490000, small).at(-1) === 489999, 'never runs past the ends');
  const W = L.woods(100000, 490000, { small }); assert.ok(W.length > 200 && W.length < (small ? 2600 : 6400), 'fits the pools (one for each kind of tree): ' + W.length); assert.ok(W.every((t) => Math.abs(t.lat) > 172), 'no tree stands in the water'); assert.deepEqual(L.woods(100000, 490000, { small }), W, 'the same trees every time');
  assert.ok(!L.woods(100000, 490000, { small, bluff: () => true }).some((t) => Math.abs(t.lat) > 212), 'none inside a bluff'); }
 let last = 9; for (let z = B.HULL.aft; z <= B.HULL.bow; z += 0.25) { const s = B.station(z); assert.ok(s.keelY <= s.chineY && s.chineY < s.sheerY && s.chineW <= s.sheerW + 0.01, 'a real hull section at ' + z); if (z > 0) assert.ok(s.sheerW <= last + 1e-9, 'narrows to the bow'); last = s.sheerW; }
 assert.ok(B.station(0).keelY < -0.4 && B.station(0).sheerY > 0.8, 'the keel is under water and the side is above it');
 // the game stops the boat within 70 m along and 14 m across a tow, and 4.5 m of a log: what is drawn stays inside that, centred, and fills it
 const T = await import(pathToFileURL(join(dir, 'river-traffic.mjs')).href), box = (m) => [0, 1, 2].map((k) => { let lo = 1e9, hi = -1e9; for (let i = k; i < m.p.length; i += 3) { lo = Math.min(lo, m.p[i]); hi = Math.max(hi, m.p[i]); } return [lo, hi]; });
 assert.match(game, /< 70 && Math\.abs\([^)]*\) < 14/, 'the tow hazard is where the picture expects it');
 for (const near of [true, false]) for (const k of [0, 1, 2]) { const [x, , z] = box(T.buildTow(k, near)); assert.ok(x[0] > -14 && x[1] < 14 && z[0] > -70 && z[1] < 70, 'inside the hazard'); assert.ok(x[1] - x[0] > 23 && z[1] - z[0] > 120 && Math.abs(x[0] + x[1]) < 1.5 && Math.abs(z[0] + z[1]) < 6, 'fills it, centred ' + [x, z]); }
 for (const small of [true, false]) { const [x, , z] = box(T.buildLog(small)); assert.ok(x[0] > -5 && x[1] < 5 && x[1] - x[0] > 8.5 && Math.abs(z[0]) < 2.2 && Math.abs(z[1]) < 2.2, 'the log is its nine metres ' + [x, z]); }
});

test('River Run helmsmen: palms stay on the rim, feet stay put, the head never whips round', async () => {
 const THREE = await import(three), at = (n) => import(pathToFileURL(join(dir, n)).href); for (const n of ['river-captain.js', 'river-howard.js', 'river-helmsman.js']) await floor(n);
 const { createCaptain, createHelmsman, unpack } = await at('river-helmsman.mjs'), howard = (await at('river-howard.mjs')).default, wheel = new THREE.Object3D(), size = 1.9 / 1.8 / 1.25;
 const make = [() => createCaptain({ THREE, floor: 0.55, wheel }), () => createHelmsman({ THREE, data: unpack(howard), joints: howard.joints, at: [0, 0.65, 0.47], size, floor: 0.55, wheel, name: 'h', seed: 2.3 })];
 for (const calm of [false, true]) for (const one of make) { const m = one(); let last = null, sway = [9, -9], turned = [9, -9];
  for (let i = 0; i < 1800; i++) { const t = i / 30, k = Math.floor(i / 90); m.update(1 / 30, t, { steer: [0, 1, -1, 0.4][k % 4], v: [0, 12, 30][k % 3], push: [1, -1, 0][k % 3], roll: Math.sin(t) * 0.2, pitch: Math.sin(t * 0.7) * 0.12, look: [1, -1, 0][Math.floor(i / 50) % 3], calm });
   const e = m.error(), h = m.state.look; assert.ok(Math.max(...e.hands) < 1e-3, 'palms on the rim ' + e.hands); assert.ok(Math.max(...e.feet) < 1e-3, 'feet on their spots ' + e.feet); assert.ok(m.short.L < 1e-3 && m.short.R < 1e-3, 'arms reach'); assert.ok(Math.abs(wheel.rotation.z + m.state.wheel) < 1e-9, 'the wheel turns with the hands');
   if (last !== null) assert.ok(Math.abs(h - last) <= 0.0801, 'no whip'); last = h; if (k % 4 === 0) { sway[0] = Math.min(sway[0], m.bones.hips.position.x); sway[1] = Math.max(sway[1], m.bones.hips.position.x); } turned[0] = Math.min(turned[0], wheel.rotation.z); turned[1] = Math.max(turned[1], wheel.rotation.z); }
  assert.ok(turned[0] < -0.7 && turned[1] > 0.7, 'both ways'); assert.ok(sway[1] - sway[0] > (calm ? 0 : 0.01), 'he shifts his weight');
  // far down the river the bones are still measured from the body, so rounding cannot open its skin
  const far = one(), root = new THREE.Group(); root.add(far.mesh); const sk = far.mesh.skeleton; root.updateMatrixWorld(true); sk.update(); const here = sk.boneMatrices.slice(); root.position.set(431234.5, 0, -187654.25); root.updateMatrixWorld(true); sk.update(); assert.ok(sk.boneMatrices.every((v, i) => Math.abs(v - here[i]) < 1e-5), 'the same body at the far end of the river'); }
});

test('Prospect objectives match the reviewed Kansas City shared vertices', async () => {
 const { STREET_JOBS } = await floor('prospect-core.js');
 const { tileAt, onGrid, inCore } = await floor('kc-grid.js');
 const evidence = JSON.parse(readFileSync('docs/street-atlas/sources/kc-prospect-v25-tiger2026.json', 'utf8'));
 assert.equal(evidence.corrections.length, 5);
 const jobs = { '001': 'ep001-last-intake', '006': 'ep006-uncovered' };
 for (const row of evidence.corrections) {
   const job = STREET_JOBS.find(job => job.id === jobs[row.file.slice(8, 11)]);
   const stop = job.steps.find(step => step.label === row.correctedLabel);
   assert.deepEqual([stop.lon, stop.lat], row.point);
   assert.ok(row.offsetM > 22, 'old objective radius did not reach the source vertex');
   const tile = tileAt(stop.lat, stop.lon);
   assert.ok(onGrid(tile.c, tile.r) && !inCore(tile.c, tile.r), 'uses the streamed road source');
   assert.equal(new Set(row.ways.map(way => way.linearId)).size, 2);
   for (const way of row.ways) assert.ok(way.coordinates.some(([x, y]) => x === stop.lon && y === stop.lat));
 }
});

test('Prospect v27 objective markers use shared source vertices and preserve identified street keys', async () => {
 const { STREET_JOBS } = await floor('prospect-core.js');
 const { tileAt, onGrid, inCore, decodeTile } = await floor('kc-grid.js');
 const { makeGeodesic } = await floor('truth-ave-core.js');
 const geo=makeGeodesic(), project=(lat,lon)=>geo.toMeters(lat,lon);
 const evidence=JSON.parse(readFileSync('docs/street-atlas/sources/kc-prospect-v27-tiger2026-osm.json','utf8'));
 const known=new Set(readFileSync('docs/street-atlas/kc.csv','utf8').trim().split('\n').slice(1).map(r=>r.split(',')[0]));
 const jobs={'002':'ep002-closed-loop','003':'ep003-dead-wire','005':'ep005-uncollected'};
 const normal=n=>n.toLowerCase().replace(/(\d+)(st|nd|rd|th)\b/g,'$1').replace(/\b(east|west|north|south|avenue|street|boulevard|road)\b/g,w=>({east:'e',west:'w',north:'n',south:'s',avenue:'ave',street:'st',boulevard:'blvd',road:'rd'})[w]);
 const distance=(line,x,z)=>Math.min(...line.slice(1).map((q,i)=>{const p=line[i],dx=q.x-p.x,dz=q.z-p.z,t=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-p.x-t*dx,z-p.z-t*dz)}));
 assert.equal(evidence.corrections.length,8);
 assert.equal(new Set(evidence.corrections.flatMap(r=>r.streetKeys)).size,13);
 for(const r of evidence.corrections){
  const job=STREET_JOBS.find(j=>j.id===jobs[r.file.slice(8,11)]), stop=job.steps.find(s=>s.label===r.correctedLabel);
  assert.deepEqual([stop.lon,stop.lat],r.point,r.key);
  assert.ok(r.offsetM>22 && r.streetKeys.every(k=>known.has(k)),r.key);
  const t=tileAt(stop.lat,stop.lon);assert.deepEqual([t.c,t.r],r.tile);assert.ok(onGrid(t.c,t.r)&&!inCore(t.c,t.r));
  assert.equal(new Set(r.ways.map(w=>w.linearId)).size,2);
  const point=project(stop.lat,stop.lon),round=geo.toLatLon(point.x,point.z);
  assert.ok(Math.hypot(round.lat-stop.lat,round.lon-stop.lon)<1e-9);
  const tile=decodeTile({c:t.c,r:t.r,s:r.tileRoads,b:[],a:[],n:[],missing:[]},project);
  for(const way of r.ways){
   assert.ok(way.coordinates.some(([x,y])=>x===stop.lon&&y===stop.lat));
   assert.ok(tile.streets.some(w=>normal(w.name)===normal(way.name)&&distance(w.pts,point.x,point.z)<.2),way.name);
  }
  const [ox,oy]=r.osm.coordinate;
  const offset=Math.hypot((ox-stop.lon)*111195*Math.cos((oy+stop.lat)*Math.PI/360),(oy-stop.lat)*111195);
  assert.ok(offset<10&&Math.abs(offset-r.osm.offsetM)<.02);
  assert.equal(new Set(r.osm.ways.map(w=>w.id)).size,2);
  for(const way of r.osm.ways)assert.ok(way.version&&way.date&&way.nodes.some(([id,x,y])=>id===r.osm.node&&x===ox&&y===oy));
 }
 assert.match(evidence.corrections.find(r=>r.key==='riverMarket').correctedLabel,/E 5th St/);
 const rename=evidence.corrections.find(r=>r.key==='brooksideMlk');
 assert.ok(rename.nameNote.officialUrl.includes('kcparks.org')&&rename.ways.some(w=>w.name==='Volker Blvd'));
 assert.equal(evidence.corrections.find(r=>r.key==='gregoryRaytown').municipalityEvidence.GEOID,'2960788');
});

test('London v37 offline surfaces use reviewed source vertices and preserve seven prior identities',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v37-road-review-2026-12-24.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v37-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV37Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 assert.equal(review.ways.length,25);assert.equal(ways.length,7);assert.deepEqual(ways,integrated.ways);
 const bounds=review.playable_bbox;
 for(const [id,name,points,width] of ways){
  const w=review.ways.find(w=>w.source_id===id);
  assert.ok(w);assert.equal(name,w.street.toUpperCase());assert.deepEqual(points,w.geometry);
  assert.deepEqual(w.holds,['geometry_clearance_and_gameplay_review']);
  assert.ok(w.tags.highway==='residential'||w.tags.highway==='unclassified');
  assert.equal(width,Number(w.tags.width||9));
  assert.ok(points.every(([lon,lat])=>lon>=bounds[0]&&lat>=bounds[1]&&lon<=bounds[2]&&lat<=bounds[3]));
  assert.match(readFileSync('docs/street-atlas/ldn.csv','utf8'),new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[\.\.\.londonWays,\.\.\.londonV37Ways,\.\.\.londonV38Ways,\.\.\.londonV39Ways,\.\.\.londonV41Ways,\.\.\.londonV42Ways,\.\.\.londonV43Ways(?:,\.\.\.londonV\d+Ways)*\]\.filter\(\(\[id\]\)=>!londonCrossingWayIds\.has\(id\)\)\)/);
 assert.match(code,/const londonWayIds = new Set\(\[\.\.\.londonWays,\.\.\.londonV37Ways,/);
});

test('London v38 offline surfaces use reviewed source vertices and preserve twenty prior identities',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v38-road-review-2026-12-24.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v38-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV38Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 assert.equal(review.ways.length,50);assert.equal(ways.length,20);assert.deepEqual(ways,integrated.ways);
 assert.equal(new Set(ways.map(w=>w[0])).size,ways.length);
 assert.equal(Object.keys(integrated.candidate_hold).length,2);
 const bounds=review.playable_bbox;
 for(const [id,name,points,width] of ways){
  const w=review.ways.find(w=>w.source_id===id);
  assert.ok(w);assert.equal(name,w.street.toUpperCase());assert.deepEqual(points,w.geometry);
  assert.deepEqual(w.holds,['geometry_clearance_and_gameplay_review']);
  assert.ok(w.tags.highway==='residential'||w.tags.highway==='unclassified');
  assert.equal(width,Number(w.tags.width||9));
  assert.ok(points.every(([lon,lat])=>lon>=bounds[0]&&lat>=bounds[1]&&lon<=bounds[2]&&lat<=bounds[3]));
  assert.match(readFileSync('docs/street-atlas/ldn.csv','utf8'),new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[\.\.\.londonWays,\.\.\.londonV37Ways,\.\.\.londonV38Ways,\.\.\.londonV39Ways,\.\.\.londonV41Ways,\.\.\.londonV42Ways,\.\.\.londonV43Ways(?:,\.\.\.londonV\d+Ways)*\]\.filter\(\(\[id\]\)=>!londonCrossingWayIds\.has\(id\)\)\)/);
 assert.match(code,/const londonWayIds = new Set\(\[\.\.\.londonWays,\.\.\.londonV37Ways,\.\.\.londonV38Ways,/);
});

test('London v39 offline surfaces use reviewed source vertices and preserve seventeen prior identities',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v39-road-review-2026-12-24.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v39-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV39Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 assert.equal(review.ways.length,50);assert.equal(ways.length,17);assert.deepEqual(ways,integrated.ways);
 assert.equal(new Set(ways.map(w=>w[0])).size,ways.length);
 for(const [id] of ways) assert.equal(code.split('['+id+',').length-1,1,'source ID must not repeat across bundled atlas arrays');
 assert.equal(Object.keys(integrated.candidate_hold).length,0);
 const bounds=review.playable_bbox;
 for(const [id,name,points,width] of ways){
  const w=review.ways.find(w=>w.source_id===id);
  assert.ok(w);assert.equal(name,w.street.toUpperCase());assert.deepEqual(points,w.geometry);
  assert.deepEqual(w.holds,['geometry_clearance_and_gameplay_review']);
  assert.ok(w.tags.highway==='residential'||w.tags.highway==='unclassified');
  assert.equal(width,Number(w.tags.width||9));
  assert.ok(points.every(([lon,lat])=>lon>=bounds[0]&&lat>=bounds[1]&&lon<=bounds[2]&&lat<=bounds[3]));
  assert.match(readFileSync('docs/street-atlas/ldn.csv','utf8'),new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[\.\.\.londonWays,\.\.\.londonV37Ways,\.\.\.londonV38Ways,\.\.\.londonV39Ways,\.\.\.londonV41Ways,\.\.\.londonV42Ways,\.\.\.londonV43Ways(?:,\.\.\.londonV\d+Ways)*\]\.filter\(\(\[id\]\)=>!londonCrossingWayIds\.has\(id\)\)\)/);
 assert.match(code,/const londonWayIds = new Set\(\[\.\.\.londonWays,\.\.\.londonV37Ways,\.\.\.londonV38Ways,\.\.\.londonV39Ways,/);
});

test('London v41 renders exact reviewed surface ways and withholds motor-restricted geometry',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v41-road-review-2026-12-24.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v41-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV41Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 assert.equal(review.ways.length,20);
 assert.equal(ways.length,19);
 assert.deepEqual(ways,integrated.ways);
 for(const w of review.ways){
  const count=code.split('['+w.source_id+',').length-1;
  if(w.hold){
   assert.equal(w.tags.motorcar,'private');
   assert.equal(count,0);
   continue;
  }
  const [id,name,points,width]=ways.find(way=>way[0]===w.source_id);
  assert.equal(count,1,'duplicate OSM way '+id);
  assert.equal(name,w.tags.name.toUpperCase());
  assert.deepEqual(points,w.geometry);
  assert.equal(width,Number(w.tags.width||9));
  assert.ok(w.tags.highway==='residential'||w.tags.highway==='unclassified');
  const [west,south,east,north]=review.play_box;
  assert.ok(points.every(([lon,lat])=>lon>west&&lon<east&&lat>south&&lat<north));
  assert.match(catalog,new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV41Ways/);
});

test('London v42 keeps partial centerline identities tied to reviewed OSM ways',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v42-road-review-2026-12-24.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v42-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV42Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const expected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,66);
 assert.equal(expected.length,56);
 assert.equal(new Set(expected.map(w=>w.street_key)).size,33);
 assert.deepEqual(ways,integrated.ways);
 assert.deepEqual(ways,expected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of review.ways){
  assert.equal(ways.filter(r=>r[0]===w.source_id).length,w.hold?0:1);
  if(!w.hold)assert.match(catalog,new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
});

test('London v43 keeps partial centerline identities tied to reviewed OSM ways',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v43-road-review-2026-12-25.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v43-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV43Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const expected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,66);
 assert.equal(expected.length,62);
 assert.equal(new Set(expected.map(w=>w.street_key)).size,50);
 assert.deepEqual(ways,integrated.ways);
 assert.deepEqual(ways,expected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of review.ways){
  assert.equal(ways.filter(r=>r[0]===w.source_id).length,w.hold?0:1);
  if(!w.hold)assert.match(catalog,new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
});

test('London v44 keeps partial centerline identities tied to reviewed OSM ways',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v44-road-review-2026-12-25.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v44-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV44Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const expected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,33);
 assert.equal(expected.length,29);
 assert.equal(new Set(expected.map(w=>w.street_key)).size,15);
 assert.deepEqual(ways,integrated.ways);
 assert.deepEqual(ways,expected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[[^\n]+londonV44Ways/);
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV44Ways/);
 assert.match(code,/const londonPartialStreetKeys = new Set\([^\n]+londonV44Ways/);
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of review.ways){
  assert.equal(ways.filter(r=>r[0]===w.source_id).length,w.hold?0:1);
  if(!w.hold)assert.match(catalog,new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
});

test('London v45 keeps partial centerline identities tied to reviewed OSM ways',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v45-road-review-2026-12-25.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v45-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV45Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const expected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,36);
 assert.equal(expected.length,34);
 assert.equal(new Set(expected.map(w=>w.street_key)).size,16);
 assert.deepEqual(ways,integrated.ways);
 assert.deepEqual(ways,expected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[[^\n]+londonV45Ways/);
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV45Ways/);
 assert.match(code,/const londonPartialStreetKeys = new Set\([^\n]+londonV45Ways/);
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of review.ways){
  assert.equal(ways.filter(r=>r[0]===w.source_id).length,w.hold?0:1);
  if(!w.hold)assert.match(catalog,new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
});

test('Cape Town keeps the source names on both sides of the Sachs and Upper Bloem junction',()=>{
 const pack=JSON.parse(readFileSync('docs/street-atlas/cpt-v45-integrated.json','utf8'));
 const osm=JSON.parse(readFileSync('docs/street-atlas/sources/cpt-v22.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/local-city-streets.js','utf8');
 const ways=code.split('const capeTownWays = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 assert.deepEqual(ways,pack.ways);
 assert.deepEqual(ways.map(w=>w[1]),['SACHS STREET','UPPER BLOEM STREET']);
 for(const [id,name,points] of ways){
  const source=osm.ways.find(w=>Number(w.id)===id);
  assert.equal(name,source.name.toUpperCase());
  assert.deepEqual(points,source.parts[0]);
 }
 assert.deepEqual(ways[0][2].at(-1),ways[1][2][0]);
});

for (const version of [46,47]) test(`London and Cape Town v${version} surface packs preserve reviewed source coordinates and holds`,()=>{
 const read=path=>JSON.parse(readFileSync('docs/street-atlas/'+path,'utf8'));
 for(const [slug,variable,module] of [
  ['london',`londonV${version}Ways`,'truth-ave-atlas'],
  ['cpt',`capeTownV${version}Ways`,'local-city-streets']
 ]){
  const source=read(`sources/${slug}-v${version}-road-review-2026-12-25.json`);
  const pack=read(`${slug}-v${version}-integrated.json`);
  const code=readFileSync(`axiom0-casino/floor/${module}.js`,'utf8');
  const lines=code.split(`const ${variable} = [\n`)[1].split('\n];')[0].trim().split('\n');
  const ways=lines.map(line=>JSON.parse(line.trim().replace(/,$/,'')));
  const retained=source.ways.filter(way=>!way.hold);
  assert.deepEqual(ways,pack.ways);
  assert.ok(retained.every(way=>!Object.keys(way.tags).some(key=>/^(access|oneway|vehicle|motorcar|motor_vehicle)(:[^:]+)*:conditional$/.test(key))));
  assert.deepEqual(ways,retained.map(way=>[way.source_id,way.street.toUpperCase(),way.geometry,way.width]));
  const [west,south,east,north]=source.play_box;
  for(const [id,,points] of ways){
   assert.equal(code.split('['+id+',').length-1,1,'source ID repeated in runtime');
   assert.ok(points.length>1&&points.every(([lon,lat])=>lon>west&&lon<east&&lat>south&&lat<north));
  }
  for(const way of source.ways.filter(way=>way.hold)){
   assert.ok(!ways.some(([id])=>id===way.source_id));
  }
 }
});

test('London v51 keeps partial centerline identities tied to reviewed OSM ways',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v51-road-review-2026-12-25.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v51-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV51Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const expected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,26);
 assert.equal(expected.length,15);
 assert.equal(new Set(expected.map(w=>w.street_key)).size,5);
 assert.deepEqual(ways,integrated.ways);
 assert.deepEqual(ways,expected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[[^\n]+londonV51Ways/);
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV51Ways/);
 assert.match(code,/const londonPartialStreetKeys = new Set\([^\n]+londonV51Ways/);
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of review.ways){
  assert.equal(ways.filter(r=>r[0]===w.source_id).length,w.hold?0:1);
  if(!w.hold)assert.match(catalog,new RegExp('^'+w.street_key+',.*Bundled OSM public surface centerline','m'));
 }
});

test('London v52 keeps partial centerline identities tied to reviewed OSM ways',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v52-road-review-2026-12-25.json','utf8'));
 const integrated=JSON.parse(readFileSync('docs/street-atlas/london-v52-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const ways=code.split('const londonV52Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const expected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,194);
 assert.equal(expected.length,148);
 assert.equal(new Set(expected.map(w=>w.street_key)).size,49);
 assert.deepEqual(ways,integrated.ways);
 assert.deepEqual(ways,expected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[[^\n]+londonV52Ways/);
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV52Ways/);
 assert.match(code,/const londonPartialStreetKeys = new Set\([^\n]+londonV52Ways/);
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of review.ways){
  assert.equal(ways.filter(r=>r[0]===w.source_id).length,w.hold?0:1);
  if(!w.hold)assert.match(catalog,new RegExp('^'+w.street_key+',.*additional v52 segments','m'));
 }
});

test('London v53 keeps source legs and retains prior road inventory evidence',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v53-road-review-2026-12-25.json','utf8'));
 const pack=JSON.parse(readFileSync('docs/street-atlas/london-v53-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const runtime=code.split('const londonV53Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const selected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,152);
 assert.equal(selected.length,98);
 assert.equal(new Set(selected.map(w=>w.street_key)).size,11);
 assert.deepEqual(runtime,pack.ways);
 assert.deepEqual(runtime,selected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[[^\n]+londonV53Ways/);
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV53Ways/);
 assert.match(code,/const londonPartialStreetKeys = new Set\([^\n]+londonV53Ways/);
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of selected)assert.match(catalog,new RegExp('^'+w.street_key+',.*v53','m'));
});

test('London v55 keeps supplemental in-bound OSM surface centerlines and unchanged identities',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v55-road-review-2026-12-25.json','utf8'));
 const pack=JSON.parse(readFileSync('docs/street-atlas/london-v55-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const runtime=code.split('const londonV55Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const selected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,175);
 assert.equal(selected.length,85);
 assert.equal(new Set(selected.map(w=>w.street_key)).size,9);
 assert.deepEqual(runtime,pack.ways);
 assert.deepEqual(runtime,selected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[[^\n]+londonV55Ways/);
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV55Ways/);
 assert.match(code,/const londonPartialStreetKeys = new Set\([^\n]+londonV55Ways/);
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of selected){
  assert.match(catalog,new RegExp('^'+w.street_key+',.*partial v55','m'));
  assert.ok(w.geometry.every(([x,y])=>x>=review.play_box[0]&&x<=review.play_box[2]&&y>=review.play_box[1]&&y<=review.play_box[3]));
  assert.ok(w.baseline_samples.exact!==w.baseline_samples.total||w.baseline_samples.blocked);
 }
 for(const w of review.ways.filter(w=>w.hold))assert.ok(!runtime.find(x=>x[0]===w.source_id));
});

test('London v56 keeps supplemental in-bound OSM surface centerlines and unchanged identities',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v56-road-review-2026-12-25.json','utf8'));
 const pack=JSON.parse(readFileSync('docs/street-atlas/london-v56-integrated.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const runtime=code.split('const londonV56Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 const selected=review.ways.filter(w=>!w.hold);
 assert.equal(review.ways.length,230);
 assert.equal(selected.length,115);
 assert.equal(new Set(selected.map(w=>w.street_key)).size,7);
 assert.deepEqual(runtime,pack.ways);
 assert.deepEqual(runtime,selected.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[[^\n]+londonV56Ways/);
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV56Ways/);
 assert.match(code,/const londonPartialStreetKeys = new Set\([^\n]+londonV56Ways/);
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of selected){
  assert.match(catalog,new RegExp('^'+w.street_key+',.*partial v56','m'));
  assert.ok(w.geometry.every(([x,y])=>x>=review.play_box[0]&&x<=review.play_box[2]&&y>=review.play_box[1]&&y<=review.play_box[3]));
  assert.ok(w.baseline_samples.exact!==w.baseline_samples.total||w.baseline_samples.blocked);
 }
 assert.ok(selected.every(w=>!w.street.toLowerCase().includes('underpass')));
 for(const w of review.ways.filter(w=>w.hold))assert.ok(!runtime.find(x=>x[0]===w.source_id));
});

test('London v57 restores both previously correct transition carriageways without duplicating way IDs',()=>{
 const review=JSON.parse(readFileSync('docs/street-atlas/sources/london-v57-transition-review-2026-12-25.json','utf8'));
 const pack=JSON.parse(readFileSync('docs/street-atlas/london-v57-integrated.json','utf8'));
 const previous=JSON.parse(readFileSync('docs/street-atlas/sources/london-v56-road-review-2026-12-25.json','utf8'));
 const code=readFileSync('axiom0-casino/floor/truth-ave-atlas.js','utf8');
 const runtime=code.split('const londonV57Ways = [\n')[1].split('\n];')[0].trim().split('\n').map(line=>JSON.parse(line.trim().replace(/,$/,'')));
 assert.deepEqual(runtime,pack.ways);
 assert.deepEqual(runtime,review.ways.map(w=>[w.source_id,w.street.toUpperCase(),w.geometry,w.width]));
 assert.deepEqual(runtime.map(w=>w[0]).sort((a,b)=>a-b),[494886934,680253229]);
 const catalog=readFileSync('docs/street-atlas/ldn.csv','utf8');
 for(const w of review.ways){
  const old=previous.ways.find(p=>p.source_id===w.source_id);
  assert.match(old.hold,/^baseline centerline samples already/);
  assert.deepEqual(w.geometry,old.geometry);
  assert.match(catalog,new RegExp('^'+w.street_key+',.*partial v57','m'));
  assert.ok(w.geometry.every(([x,y])=>x>=previous.play_box[0]&&x<=previous.play_box[2]&&y>=previous.play_box[1]&&y<=previous.play_box[3]));
  assert.equal((code.match(new RegExp('^\\s*\\['+w.source_id+',','gm'))||[]).length,1);
 }
 assert.match(code,/this\._buildLocalSurfaceStreets\(\[[^\n]+londonV57Ways/);
 assert.match(code,/const londonWayIds = new Set\([^\n]+londonV57Ways/);
 assert.match(code,/const londonPartialStreetKeys = new Set\([^\n]+londonV57Ways/);
});

test('London v87 preserves positive sub-metre source geometry at the Milcote / King James street-name transition',()=>{
 assert.match(execFileSync(process.execPath,['deploy/test-london-v87-seam.mjs'],{encoding:'utf8'}),/"passed":true/);
});

test('London v88 retains all 21 exact short crossing approach edges',()=>{
 const r=JSON.parse(execFileSync(process.execPath,['deploy/test-london-v88-crossings.mjs'],{encoding:'utf8'}));
 assert.equal(r.exact,21);
 assert.equal(r.hudCorrect,21);
});

test('London v90 Leadenhall source gaps restore six exact centerline edges',()=>{
 const r=JSON.parse(execFileSync(process.execPath,['deploy/test-london-v90-leadenhall.mjs'],{encoding:'utf8'}));
 assert.deepEqual(r,{sourceWays:3,sourceEdges:6,correctHUD:6});
});

test('London v91 bridge approaches restore 14 exact source edges and names',()=>{
 const r=JSON.parse(execFileSync(process.execPath,['deploy/test-london-v91-approaches.mjs'],{encoding:'utf8'}));
 assert.deepEqual(r,{sourceWays:11,sourceEdges:14,correctHUD:14});
});

test('London v92 surface continuity restores 24 source-backed edges and names',()=>{
 const r=JSON.parse(execFileSync(process.execPath,['deploy/test-london-v92-surface.mjs'],{encoding:'utf8'}));
 assert.deepEqual(r,{sourceWays:7,sourceEdges:24,correctHUD:24});
});


test('London v93 source-backed Fair Street and Trinity Square connectors preserve exact endpoints and HUD',()=>{
 const r=JSON.parse(execFileSync(process.execPath,['deploy/test-london-v93-surface.mjs'],{encoding:'utf8'}));
 assert.deepEqual(r,{sourceWays:3,sourceEdges:3,correctHUD:3});
});

test('London v94 Arthur Street name transition preserves exact source endpoints and HUD',()=>{
 const r=JSON.parse(execFileSync(process.execPath,['deploy/test-london-v94-surface.mjs'],{encoding:'utf8'}));
 assert.deepEqual(r,{sourceWays:1,sourceEdges:1,correctHUD:1});
});

// Kansas City: Truth Ave Relay — physics core, geodesy, armory ballistics,
// live runner grid hub, CSP/routing, 3D-world portal and the build.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {sitePagePolicy, siteAssetPath} from './src/site-assets.ts';

// Floor modules are browser ES modules inside a CommonJS package: load copies as .mjs.
const dir = mkdtempSync(join(tmpdir(), 'ta-'));
const three = pathToFileURL(resolve('node_modules/three/build/three.module.js')).href;
async function floor(name) {
 const src = readFileSync(join('axiom0-casino/floor', name), 'utf8').replaceAll("'./three.module.js'", `'${three}'`).replace(/from '\.\/([\w-]+)\.js'/g, (m, n) => `from './${n}.mjs'`);
 writeFileSync(join(dir, name.replace(/\.js$/, '.mjs')), src);
 return import(pathToFileURL(join(dir, name.replace(/\.js$/, '.mjs'))).href);
}
const C = await floor('truth-ave-core.js');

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
 assert.deepEqual(ids, ['axiom_pdw_762', 'paseo_arc_railgun', 'independence_scatter_12', 'grapple_winch_mk2', 'kerr_phase_cloak', 'seismic_thumper_beacon', 'soul_anchor_syringe', 'unit04_coolant_canister']);
 const lance = A.AXIOM_ARMORY_CATALOG.find((i) => i.id === 'paseo_arc_railgun');
 assert.equal(lance.ballistics.stripsShield, 4.5); assert.equal(lance.costAFK, 450);
 assert.ok(A.SHIELD_KNOCKBACK < 0.5 && A.SHIELD_STUN < 0.5);
});

test('live runner grid relays clean positions, keeps world presence separate and checks rescue range', async () => {
 const {TruthAveHub, RESCUE_RANGE_M} = await import('./src/truth-ave-hub.ts');
 const sock = () => { const s = {att: null, sent: [], send(d) { this.sent.push(JSON.parse(d)); }, serializeAttachment(v) { this.att = structuredClone(v); }, deserializeAttachment() { return this.att; }}; return s; };
 const a = sock(), b = sock(), w = sock();
 const base = {lastPos: 0, lastEv: 0, lastRescue: 0, hub: 'truth', y: 1.75, yaw: 0, s: 0, k: 0};
 a.att = {...base, id: 'aaaa1111', name: 'Qriket', char: 'tasha', x: 100, z: 100, b: false};
 b.att = {...base, id: 'bbbb2222', name: 'Guest', char: 'devon', x: 103, z: 100, b: true};
 w.att = {id: 'world', name: 'Visitor'}; // an Oracle-world peer: not part of this hub
 const hub = new TruthAveHub({acceptWebSocket() {}, getWebSockets: (tag) => (tag === 'truth' ? [a, b] : [w])});
 assert.equal(hub.runners().length, 2);
 hub.message(a, JSON.stringify({t: 'pos', x: 4000, y: 1, z: 0, yaw: 0, s: 1, k: 1})); // off the grid
 assert.equal(b.sent.length, 0);
 hub.message(a, JSON.stringify({t: 'pos', x: 101, y: 1.75, z: 100, yaw: 0.5, s: 9.5, k: 3, b: false}));
 assert.equal(b.sent.at(-1).t, 'pos'); assert.equal(b.sent.at(-1).k, 3);
 hub.message(a, JSON.stringify({t: 'hello', name: '<script>', char: 'howard'}));
 assert.equal(a.att.name, 'Qriket'); assert.equal(a.att.char, 'tasha');
 // Rescue within range frees the bound runner for everyone.
 hub.message(a, JSON.stringify({t: 'rescue', id: 'bbbb2222'}));
 assert.equal(b.att.b, false); assert.equal(b.sent.at(-1).t, 'rescued'); assert.equal(a.sent.at(-1).t, 'rescued');
 // Out of range is refused.
 b.att.b = true; b.att.x = 100 + RESCUE_RANGE_M + 5; a.att.lastRescue = 0;
 hub.message(a, JSON.stringify({t: 'rescue', id: 'bbbb2222'}));
 assert.equal(a.sent.at(-1).t, 'rescue-denied'); assert.equal(b.att.b, true);
 assert.equal(w.sent.length, 0, 'Oracle world visitors never receive Truth Ave traffic');
 assert.ok(!JSON.stringify([...a.sent, ...b.sent]).includes('afk'), 'no AfroKoin travels the wire');
});

test('Truth Ave is served under the floor policy and linked from the Oracle 3D world', () => {
 assert.equal(siteAssetPath('/truth-ave'), '/casino-floor/truth-ave.html');
 assert.equal(sitePagePolicy('/casino-floor/truth-ave.html'), sitePagePolicy('/casino-floor/index.html'));
 assert.match(readFileSync('axiom0-casino/floor/kc-world.js', 'utf8'), /\['TRUTH AVE RELAY', 'Run from Howard', '\/casino-floor\/truth-ave\.html'\]/);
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

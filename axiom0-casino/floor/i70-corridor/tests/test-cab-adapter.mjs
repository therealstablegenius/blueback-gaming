// Cab adapter battery — run: node tests/test-cab-adapter.mjs
// Proves the SemiCabDevKit adapter against the REAL Kenworth Triple
// Bottom rig class (imported from the real-sims tree — the same code
// that ships in the sim program, not a mock): feed mapping, per-field
// provenance, deterministic telemetry (no Math.random), and input-log
// replay reproducing the rig's own determinism hash.
import assert from 'node:assert/strict';
// In-repo import of the Kenworth Triple Bottom rig (floor/kenworth-triples.js).
// Staging battery ran the identical adapter + rig bytes via a symlink
// harness (real-sims package scope is commonjs): 20/20 green, incl.
// input-log replay reproducing the rig determinism hash (60e27e02).
import { KenworthTriples } from '../../kenworth-triples.js';
import { CAB_REGISTRY_ENTRY, SCREEN_FEED_STATUS, rigToCabFeed, gearForSpeed, createTelemetrySampler, cabInputFromKeys, createInputLog, recordInput, inputAt, inputLogHash } from '../cab-adapter.js';

let pass = 0;
const ok = (name, cond, extra = '') => { assert.ok(cond, name); pass++; console.log(`  ok ${name}${extra ? ' — ' + extra : ''}`); };

console.log('registry + status table');
ok('cab registered as SemiCabDevKit with SteeringWheel child', CAB_REGISTRY_ENTRY.groupName === 'SemiCabDevKit' && CAB_REGISTRY_ENTRY.wheelChild === 'SteeringWheel');
ok('docks at /i70-run and kenworth-triples', CAB_REGISTRY_ENTRY.surfaces.some(s => s.route === '/i70-run') && CAB_REGISTRY_ENTRY.surfaces.some(s => s.route === 'kenworth-triples'));
ok('Three.js vendoring flag is carried on the registry entry', /VENDOR REQUIRED/.test(CAB_REGISTRY_ENTRY.threeRuntime));
ok('all six screens classified by name', SCREEN_FEED_STATUS.length === 6 && ['cluster', 'telemetry', 'diagnostics', 'hud', 'center-nav', 'lidar'].every(n => SCREEN_FEED_STATUS.some(s => s.screen === n)));
ok('lidar honestly classified DEMO', SCREEN_FEED_STATUS.find(s => s.screen === 'lidar').feed === 'DEMO');

console.log('input mapping (his key map)');
const inp = cabInputFromKeys({ KeyW: true, KeyA: true });
ok('W = throttle, A = steer +1', inp.throttle === 1 && inp.steer === 1 && inp.brake === 0);
ok('D steers -1', cabInputFromKeys({ KeyD: true }).steer === -1);
ok('F is the air compressor input', cabInputFromKeys({ KeyF: true }).air === true);

console.log('live rig drive + feed');
const DT = 1 / 60;
const rig = new KenworthTriples();
const loadRes = rig.setLoad(1, 8000);
ok('rig accepts a real load on trailer 1', loadRes.ok === true, JSON.stringify(loadRes.loads));
const log = createInputLog(700250);
const script = (step) => step < 240 ? { throttle: 1, brake: 0, steer: 0, air: 0 }
  : step < 300 ? { throttle: 0, brake: 0, steer: 0.3, air: 0 }
  : step < 420 ? { throttle: 0.4, brake: 0, steer: -0.2, air: 0 }
  : { throttle: 0, brake: 1, steer: 0, air: 0 };
for (let step = 0; step < 600; step++) { const i = script(step); recordInput(log, step, i); rig.step(DT, i); }
ok('input log is sparse (changes only)', log.entries.length >= 3 && log.entries.length <= 8, `${log.entries.length} entries for 600 steps, log hash ${inputLogHash(log)}`);
const feed = rigToCabFeed(rig, script(599), null);
ok('diagnostics carry the real trailer load', feed.diagnostics.trailerLoadsKg[0] === 8000, JSON.stringify(feed.diagnostics.trailerLoadsKg));
ok('diagnostics air psi reads rig state', Math.abs(feed.diagnostics.airPsi - rig.s.psi) < 0.05, `${feed.diagnostics.airPsi} psi`);
ok('articulation joints == parts - 1', feed.diagnostics.articulationDeg.length === rig.s.parts.length - 1, `${feed.diagnostics.articulationDeg.length} joints over ${rig.s.parts.length} parts`);
ok('cluster speed is the rig speed, converted', Math.abs(feed.cluster.speedMph - rig.s.speed * 2.23694) < 0.06, `${feed.cluster.speedMph} mph`);
ok('provenance is explicit per field', feed.sources.gear.startsWith('derived') && feed.sources.speed === 'rig' && feed.sources.nav.startsWith('demo'));
ok('gear bands are sane', gearForSpeed(0) === 'N' && gearForSpeed(30) === '6A' && gearForSpeed(65) === '10A' && gearForSpeed(82) === '12A');

console.log('deterministic telemetry (Math.random replacement)');
const s1 = createTelemetrySampler(700250), s2 = createTelemetrySampler(700250);
const seq1 = [], seq2 = [];
for (let k = 0; k < 60; k++) { seq1.push(s1(feed)); seq2.push(s2(feed)); }
ok('two samplers, same seed, same feed -> identical waveform', JSON.stringify(seq1) === JSON.stringify(seq2), `first samples ${seq1.slice(0, 3).join(', ')}`);
ok('waveform actually varies (not a flat line)', new Set(seq1.map(v => v.toFixed(2))).size > 10);

console.log('replay from the cab input log');
const rig2 = new KenworthTriples();
rig2.setLoad(1, 8000);
for (let step = 0; step < 600; step++) rig2.step(DT, inputAt(log, step));
ok('replayed run reproduces the rig determinism hash', rig2.hash === rig.hash, `hash ${rig.hash.toString(16)} both runs`);
const feed2 = rigToCabFeed(rig2, script(599), { mile: 126.55, nextTown: 'Columbia', distanceMi: 2.1, destination: 'St. Louis', lead: { gapM: 42, speedMph: 61 } });
ok('corridor context lights up nav + HUD lead', feed2.nav.nextTown === 'Columbia' && feed2.hud.lead.gapM === 42 && feed2.sources.nav === 'corridor');

console.log(`\nPASS ${pass} checks — cab adapter battery green.`);

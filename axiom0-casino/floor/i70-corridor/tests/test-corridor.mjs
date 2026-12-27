// I-70 corridor battery — run: node tests/test-corridor.mjs
// Proves, by name: config control, dataset integrity, traffic
// determinism, population conservation, step cost, dead-reckoning
// composition, item-pool determinism + ledger discipline, and the
// standing exclusions (no incidents, no Mayor Lucas billboard).
import assert from 'node:assert/strict';
import { CORRIDOR_SPEC, corridorSpecHash } from '../corridor-config.js';
import { TOWNS, REST_STOPS, LENGTH_M } from '../corridor-data.js';
import { LANDMARKS } from '../corridor-landmarks.js';
import { createCorridorTraffic, stepTraffic, populationAudit, trafficHash, vehicleDrState, wakeCitizen, flowProfile } from '../corridor-traffic.js';
import { buildItemBatch, emptyLedger, appendBatch, validateLedger, poolHash, countByCategory, ITEM_TAXONOMY } from '../corridor-items.js';
import { DeadReckoningSender, DeadReckoningReceiver, DR_DEFAULTS } from '../../simkit-dead-reckoning.js';

let pass = 0;
const ok = (name, cond, extra = '') => { assert.ok(cond, name); pass++; console.log(`  ok ${name}${extra ? ' — ' + extra : ''}`); };

// ---- 1. Config control ----
console.log('config control');
ok('spec version is 1.0.0', CORRIDOR_SPEC.version === '1.0.0');
ok('change log newest entry == version', CORRIDOR_SPEC.changeLog[CORRIDOR_SPEC.changeLog.length - 1].version === CORRIDOR_SPEC.version);
const specHash = corridorSpecHash();
ok('spec document hash matches the pinned value', specHash === '55c7a8f7', `hash ${specHash} — any spec edit must bump the version, extend the change log, and re-pin`);
ok('stated population is 1000', CORRIDOR_SPEC.model.population === 1000);
ok('stated length is 250.06 mi', CORRIDOR_SPEC.model.lengthMi === 250.06 && Math.abs(LENGTH_M - 250.06 * 1609.344) < 0.01);
ok('mix sums to 1', Math.abs(CORRIDOR_SPEC.model.mix.reduce((a, b) => a + b, 0) - 1) < 1e-9);
ok('DR stated defaults match canonical module', CORRIDOR_SPEC.model.deadReckoning.posThresholdM === DR_DEFAULTS.posThreshold
  && CORRIDOR_SPEC.model.deadReckoning.heartbeatS === DR_DEFAULTS.heartbeat);

// ---- 2. Dataset integrity ----
console.log('dataset integrity');
ok('27 towns', TOWNS.length === 27, `got ${TOWNS.length}`);
ok('town miles strictly increasing', TOWNS.every((t, i) => i === 0 || t.mile > TOWNS[i - 1].mile));
ok('Howard route towns present', ['Independence', 'Blue Springs', 'Odessa', 'Concordia', 'Boonville', 'Columbia', 'Kingdom City', 'Wright City', 'Warrenton', 'Wentzville', 'St. Peters', 'St. Charles']
  .every(n => TOWNS.some(t => t.name.includes(n))));
ok('20 landmarks', LANDMARKS.length === 20, `got ${LANDMARKS.length}`);
ok('every landmark carries source + checked date', LANDMARKS.every(l => l.source && l.sourceDate === '2026-12-27'));
ok('required STL landmarks present', ['stl-arch', 'stl-busch-stadium', 'stl-union-station', 'stl-forest-park', 'stl-art-museum', 'stl-zoo', 'stl-city-museum', 'stl-ab-brewery', 'stl-lambert', 'stl-enterprise-center', 'stl-old-courthouse', 'stl-stan-musial-bridge', 'stl-mlk-bridge']
  .every(id => LANDMARKS.some(l => l.id === id)));
ok('required corridor landmarks present', ['cor-rocheport-bridge', 'cor-blanchette-bridge', 'cor-mizzou-columns', 'cor-hermann', 'cor-st-charles-main']
  .every(id => LANDMARKS.some(l => l.id === id)));
ok('4 rest stops, flagged approximate', REST_STOPS.length === 4 && REST_STOPS.every(r => r.confidence === 'approximate'));

// ---- 3. Traffic: determinism + conservation + cost ----
console.log('traffic');
const HOURS = [];
for (let s = 0; s < 7200; s++) HOURS.push({ hourCT: 6 + (s / 3600) * 3 }); // scripted inputs: hour ramps 6->9 across the run (7,200 steps = 120 sim-seconds)
function runSim(steps) {
  const sim = createCorridorTraffic({ count: 1000, seed: 700250 });
  for (let s = 0; s < steps; s++) stepTraffic(sim, HOURS[s % HOURS.length]);
  return sim;
}
const t0 = performance.now();
const simA = runSim(3600);
const stepMs = (performance.now() - t0) / 3600;
const simB = runSim(3600);
const hashA = trafficHash(simA), hashB = trafficHash(simB);
ok('determinism: two 3,600-step runs hash identical', hashA === hashB, `hash ${hashA}`);
ok('step cost under 2.0 ms budget', stepMs < 2.0, `measured ${stepMs.toFixed(4)} ms/step for 1,000 drivers`);

const simC = createCorridorTraffic({ count: 1000, seed: 700250 });
let conserved = true, auditTrail = [];
for (let s = 0; s < 7200; s++) {
  stepTraffic(simC, HOURS[s]);
  if (s % 600 === 0 || s === 7199) { const a = populationAudit(simC); auditTrail.push(a); if (a.total !== 1000) conserved = false; }
}
ok('conservation: population == 1000 at every audit over 7,200 steps', conserved, JSON.stringify(auditTrail[auditTrail.length - 1]));
ok('endpoint dwell occurs (arrivals recycle only at endpoints)', auditTrail.some(a => a.dwelling > 0), `dwelling seen: ${Math.max(...auditTrail.map(a => a.dwelling))}`);
{
  let sv = 0, nv = 0;
  for (let i = 0; i < simC.count; i++) if (simC.state[i] === 0) { sv += simC.v[i]; nv++; }
  const meanV = sv / nv;
  ok('traffic flows at plausible motorway speeds', meanV > 14 && meanV < 33, `mean driving speed ${meanV.toFixed(1)} m/s over ${nv} driving`);
}
// Rest-stop mechanism, arranged-state unit proof (the standards
// batteries arrange states the same way): a vehicle half a mile short
// of its planned stop must pull in, stop, and later depart.
{
  const sim = createCorridorTraffic({ count: 1000, seed: 700250 });
  sim.x[0] = 61.5 * 1609.344; sim.dir[0] = 1; sim.lane[0] = 0; sim.v[0] = 25; sim.state[0] = 0; sim.planStop[0] = 0;
  let stoppedAt = -1;
  for (let s = 0; s < 3600 && stoppedAt < 0; s++) { stepTraffic(sim, { hourCT: 12 }); if (sim.state[0] === 1) stoppedAt = s; }
  ok('planned rest stop pulls in and stops', stoppedAt > 0, `stopped after ${stoppedAt} steps at mile 62`);
  const w = wakeCitizen(sim, 0);
  ok('stopped citizen wakes on talk with a scripted line', !!w && w.semiSoul === true && typeof w.line === 'string', w ? w.line : 'none');
}

// ---- 4. Flow profile + wake-on-talk ----
console.log('flow + citizens');
ok('rush hour slows the corridor', flowProfile(8).speedFactor < flowProfile(12).speedFactor);
ok('overnight dwell stretches', flowProfile(2).dwellScale > flowProfile(12).dwellScale);
let woken = null, drivingWake = 'unset';
for (let i = 0; i < simC.count; i++) {
  const w = wakeCitizen(simC, i);
  if (w && !woken) woken = w;
  if (simC.state[i] === 0 && drivingWake === 'unset') drivingWake = wakeCitizen(simC, i);
}
ok('a stopped/dwelling citizen wakes with a scripted semi-soul descriptor', !!woken && woken.semiSoul === true && woken.scripted === true, woken ? woken.line : 'none stopped');
ok('driving citizens are never woken mid-route', drivingWake === null);

// ---- 5. Dead reckoning composition ----
console.log('dead reckoning');
{
  const sim = createCorridorTraffic({ count: 1000, seed: 700250 });
  const sender = new DeadReckoningSender();
  const receiver = new DeadReckoningReceiver();
  let updates = 0, maxErr = 0, truthSamples = 0;
  // Track vehicle 0 for 120 sim-seconds; truth sampled at 5 Hz.
  for (let s = 0; s < 7200; s++) {
    stepTraffic(sim, { hourCT: 10 });
    if (s % 12 === 0) {
      const t = sim.t, truth = vehicleDrState(sim, 0);
      truthSamples++;
      if (sender.shouldSend(truth, t)) { sender.markSent(truth, t); receiver.receive(truth, t); updates++; }
      const est = receiver.at(t);
      if (est) maxErr = Math.max(maxErr, Math.abs(est.p[0] - truth.p[0]));
    }
  }
  const cut = 1 - updates / truthSamples;
  ok('DR cuts >= 80% of 5 Hz updates', cut >= 0.8, `${updates} updates vs ${truthSamples} truth samples (${(cut * 100).toFixed(1)}% cut)`);
  ok('DR max error within threshold + one-sample travel', maxErr <= 1.0 + 31 * 0.2 + 0.5, `max err ${maxErr.toFixed(2)} m`);
}

// ---- 6. Item system ----
console.log('items');
const batch1 = buildItemBatch({ seed: 700250, startId: 1 });
const batch2 = buildItemBatch({ seed: 700250, startId: 1 });
ok('item batch deterministic', JSON.stringify(batch1.items) === JSON.stringify(batch2.items), `${batch1.items.length} items`);
ok('first batch >= 500 items', batch1.items.length >= 500, JSON.stringify(countByCategory(batch1.items)));
const ledger = emptyLedger(700250);
appendBatch(ledger, batch1, '2026-12-27');
const lv = validateLedger(ledger);
ok('ledger validates', lv.ok && lv.count === batch1.items.length, `pool hash ${poolHash(ledger)}`);
let refused = false;
try { appendBatch(ledger, batch1, '2026-12-28'); } catch { refused = true; }
ok('blind re-append refused by the ledger', refused);
const taxonomyJson = JSON.stringify(ITEM_TAXONOMY) + JSON.stringify(batch1.items);
ok('no Mayor Lucas billboard anywhere in taxonomy or pool', !/lucas/i.test(taxonomyJson));
ok('animals stay off the roadway', batch1.items.filter(i => i.cat === 'animals' && i.type !== 'bird-flock').every(i => i.dir === 'offroad' && i.offsetM >= 25));
ok('aircraft stay on sky lanes', batch1.items.filter(i => i.cat === 'aircraft').every(i => i.dir === 'sky' && i.behavior.altitudeM >= 900));

// ---- 7. Content sweep (register #86: zero campaign content, in tests) ----
console.log('content sweep');
{
  const { readFileSync } = await import('node:fs');
  const here = new URL('.', import.meta.url);
  const files = ['corridor-data.js', 'corridor-landmarks.js', 'corridor-traffic.js', 'corridor-items.js', 'corridor-config.js', 'i70-run-upgrade.js', 'cab-adapter.js', 'items-ledger-seed.json', 'INTEGRATION.md', 'ASSETS-USED.md'];
  const markers = ['howard' + 'ricefor3rd', '52 ' + 'fixes', '52 ' + 'weeks / 52', 'mark ' + 'hall, treasurer', 'vote for ' + 'howard'];
  let swept = 0;
  for (const f of files) {
    const text = readFileSync(new URL('../' + f, here), 'utf8').toLowerCase();
    for (const m of markers) assert.ok(!text.includes(m), `campaign marker "${m}" found in ${f}`);
    swept++;
  }
  ok('zero campaign content across all package files', swept === files.length, `${swept} files swept, ${markers.length} markers`);
  const allText = files.map(f => readFileSync(new URL('../' + f, here), 'utf8')).join('\n').toLowerCase();
  // Affirmative forbidden descriptors only — the package's own
  // compliance prose ("never sentient") must not trip the sweep.
  const forbidden = ['sentient npc', 'sentient citizen', 'living npc', 'living citizen', 'truly alive', 'real consciousness', 'are alive'];
  ok('citizens never described as sentient or living', forbidden.every(p => !allText.includes(p)), `${forbidden.length} affirmative phrases absent`);
}

console.log(`\nPASS ${pass} checks — corridor battery green.`);
console.log(`step cost: ${stepMs.toFixed(4)} ms/step (1,000 drivers, 60 Hz fixed step)`);
console.log(`spec hash: ${specHash} | traffic hash (3,600 steps): ${hashA} | pool hash: ${poolHash(ledger)}`);

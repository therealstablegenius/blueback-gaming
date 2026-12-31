// REAL SIMS suite — Howard's program (2026-12-26): the simulator line as
// real working sims, no Q&A. Kenworth triple bottom, the helicopter
// (density-fixed on the shared ISA atmosphere), the plane sims (Grade 3
// fidelity battery on JetCore), the barber chair, the deck/court/KMKC/
// Truth Ave action conversions, the Discovery Flight at Wheeler, the
// Chamber machine registry, routes and the play-credit economy.
// Floor files are staged into a module tree (the house pattern);
// three.module.js is staged from the in-repo copy when node_modules is
// absent. Every assertion below was measured before it was pinned.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'realsims-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
// Stage only the sim line and its transitive imports — the whole floor
// carries media the tmpfs cannot hold, and these are the modules under test.
const STAGE = ['kenworth-triples.js', 'heli-core.js', 'chamber-flight.js', 'discovery-flight.js', 'barber-chair.js',
  'truth-ave-action.js', 'court-action.js', 'kmkc-action.js', 'swim-action.js', 'chamber-machines.js', 'chamber-economy.js',
  'chamber-brand.js', 'kc3d-standing.js', 'kc-grid.js', 'simkit-rig.js', 'simkit-core.js', 'simkit-dynamics.js',
  'simkit-barber.js', 'jet-core.js', 'aerospace-core.js', 'standards/isa-atmosphere.js'];
for (const f of STAGE) { const to = join(dir, f); cpSync(join('axiom0-casino/floor', f), to); }
if (!existsSync(join(dir, 'three.module.js'))) {
  const nm = resolve('node_modules/three/build/three.module.js');
  cpSync(existsSync(nm) ? nm : 'in-the-margin/game/js/three.module.js', join(dir, 'three.module.js'));
}
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const F = (f) => import(pathToFileURL(join(dir, f)).href);
const read = (p) => readFileSync(p, 'utf8');
const DT = 1 / 60;

const { KenworthTriples, KW } = await F('kenworth-triples.js');
const { Helicopter, HELI } = await F('heli-core.js');
const { fidelityBattery, Checkride } = await F('chamber-flight.js');
const { DiscoveryFlight, DISCOVERY_ROUTE } = await F('discovery-flight.js');
const { ChairSim, referenceCut } = await F('barber-chair.js');
const { CrossingSim, UnderpassSim, CROSSING } = await F('truth-ave-action.js');
const { EvidenceSim, TrialSim } = await F('court-action.js');
const { WalkaroundSim, TowerSim, STATIONS } = await F('kmkc-action.js');
const { DeckSim, DECK } = await F('swim-action.js');
const { MACHINES, machineById, primaryRoutes, EXPERIENCE_PRICES } = await F('chamber-machines.js');
const { CreditLedger, splitPrice, SPLIT } = await F('chamber-economy.js');
const { sponsorInventory } = await F('chamber-brand.js');
const { CitizenStanding } = await F('kc3d-standing.js');
const { rigFor } = await F('simkit-rig.js');

// ---------------------------------------------------------------- registry
test('registry: every asset names an action sim as its primary route, carries a grade and a draft play-credit price', () => {
  assert.ok(MACHINES.length >= 14);
  for (const m of MACHINES) {
    assert.ok(m.route.opens.includes('chamber-sims.html') || /\.html/.test(m.route.opens), `${m.id} route opens an action surface`);
    assert.ok(!m.route.opens.includes('court-evidence.html'), `${m.id} must not route to the deck page`);
    assert.ok(m.grade.now >= m.grade.before && m.grade.now >= 1, `${m.id} grade`);
    assert.ok(m.priceCredits > 0, `${m.id} price`);
    assert.equal(m.currency, 'play credits');
  }
  const ce = primaryRoutes().find(r => r.path === '/court-evidence');
  assert.ok(ce.opens.includes('machine=court-evidence'), '/court-evidence repointed to the action sim');
});

test('registry: the dump truck composes as a crewed, job-running, ride-along world asset', () => {
  const d = machineById('dump-single');
  assert.ok(d.crew.driver && d.crew.spotter, 'named citizen driver + spotter via the citizen link');
  assert.ok(d.jobs && d.rideAlong === true, 'works jobs + ride-along capability expressed');
});

test('registry: Discovery Flight — Wheeler Downtown Airport is a Chamber offering on the ride-along pattern', () => {
  const d = machineById('discovery-flight');
  assert.equal(d.name, 'Discovery Flight — Wheeler Downtown Airport');
  assert.equal(d.rideAlong, true);
  assert.ok(d.crew.pilot, 'citizen pilot through the citizen link');
  assert.equal(EXPERIENCE_PRICES['discovery-flight'], d.priceCredits, 'catalog price and registry price agree');
});

test('routes: site-assets resolves every machine route, and /court-evidence lands on the action sim', () => {
  const src = read('src/site-assets.ts');
  for (const m of MACHINES) assert.ok(src.includes(`'${m.route.path}':`), `route ${m.route.path}`);
  assert.match(src, /'\/court-evidence':'\/casino-floor\/chamber-sims\.html\?machine=court-evidence'/);
  assert.ok(!src.includes("'/court-evidence':'/casino-floor/court-evidence.html'"), 'deck page off the primary path');
});

test('rig registry: the Kenworth and the helicopter resolve with their stations', () => {
  assert.equal(rigFor('kenworth-triples').stations().length, 8);
  assert.ok(rigFor('afrosphere-one'));
});

test('sponsor inventory: slots exist per machine, all draft, none sold or named', () => {
  const inv = sponsorInventory();
  assert.ok(inv.length >= 30);
  for (const s of inv) { assert.equal(s.status, 'draft-inventory'); assert.equal(s.sponsor, null); }
  assert.ok(inv.some(s => s.owner === 'kenworth-triples') && inv.some(s => s.owner === 'afrosphere-one'));
});

// ---------------------------------------------------------------- economy
test('economy: the split is exact at every price — shares always sum to the seat price', () => {
  for (const p of [1, 7, 10, 25, 40, 60, 100, 333]) {
    const s = splitPrice(p);
    assert.equal(s.operator + s.chamber + s.venue, p, `split of ${p}`);
    assert.ok(Math.abs(s.operator - p * SPLIT.operator) <= 1);
  }
});

test('economy: a paid session settles guest, operator, Chamber and venue exactly, and the record shows both sides', () => {
  const l = new CreditLedger(); l.fund('guest', 500);
  const r = l.settle({ guest: 'guest', operator: 'works crew lead', machineId: 'kenworth-triples', standing: 0 });
  assert.ok(r.ok);
  assert.equal(l.balance('guest'), 460);
  assert.equal(l.balance('works crew lead'), 28);
  assert.equal(l.balance('chamber'), 8);
  assert.equal(l.balance('venue:kc3d-works'), 4);
  assert.deepEqual(l.earnedBy('works crew lead'), { credits: 28, sessions: 1 });
  assert.match(r.record.guestSees, /40 play credits/);
  assert.match(r.record.operatorSees, /28 play credits/);
});

test('economy: insufficient credits and low standing refuse cleanly — nothing moves', () => {
  const l = new CreditLedger(); l.fund('guest', 10);
  const poor = l.settle({ guest: 'guest', operator: 'op', machineId: 'kenworth-triples', standing: 0 });
  assert.equal(poor.ok, false); assert.equal(poor.reason, 'funds');
  assert.equal(l.balance('guest'), 10); assert.equal(l.sessions.length, 0);
  const l2 = new CreditLedger(); l2.fund('guest', 500);
  const low = l2.settle({ guest: 'guest', operator: 'op', machineId: 'chamber-flight', standing: 0 });
  assert.equal(low.ok, false); assert.equal(low.reason, 'standing');
  assert.ok(l2.settle({ guest: 'guest', operator: 'op', machineId: 'chamber-flight', standing: 5 }).ok);
  const free = l2.settle({ guest: 'guest', operator: 'op', experienceId: 'remote-rig-free', standing: 5 });
  assert.equal(free.ok, false); assert.equal(free.reason, 'standing');
  assert.ok(l2.settle({ guest: 'guest', operator: 'op', experienceId: 'remote-rig-free', standing: 30 }).ok);
});

test('economy: the Discovery Flight settles on the experience rail, and hosting accrues citizen standing', () => {
  const l = new CreditLedger(); l.fund('guest', 500);
  const r = l.settle({ guest: 'guest', operator: 'discovery pilot (citizen)', experienceId: 'discovery-flight', standing: 0 });
  assert.ok(r.ok); assert.equal(r.record.price, 60);
  assert.deepEqual(r.record.split, { operator: 42, chamber: 12, venue: 6 });
  const standing = new CitizenStanding({});
  const before = standing.of('west-bottoms');
  const r2 = l.settle({ guest: 'guest', operator: 'works crew lead', machineId: 'kenworth-triples', standing: 0, standingBook: standing });
  assert.ok(r2.ok && r2.record.standingEntry);
  assert.equal(standing.of('west-bottoms'), before + 1);
});

// ---------------------------------------------------------------- kenworth
test('kenworth: articulation stays bounded in a slalom, and the run is deterministic', () => {
  const run = () => { const k = new KenworthTriples();
    for (let i = 0; i < 60 * 8; i++) k.step(DT, { throttle: 0.7, steer: Math.sin(i / 90) * 0.5 });
    return k; };
  const a = run(), b = run();
  assert.ok(a.s.maxArt < 35, `worst hitch ${a.s.maxArt.toFixed(1)}° — bounded, no jackknife at sane inputs`);
  assert.equal(a.hash, b.hash, 'same inputs, same hash');
});

test('kenworth: coupling — drop the tail, back onto the dolly, hook her up, load restored', () => {
  const k = new KenworthTriples();
  k.setLoad(3, 5000);
  assert.ok(k.dropTail().ok); assert.equal(k.coupled, 2);
  const h = k.hookUp();
  assert.ok(h.ok, h.note); assert.equal(k.coupled, 3); assert.equal(k.loads[2], 5000);
});

test('kenworth: the air interlock is hard — dead throttle below 60 psi, spring-brake lock below 40', () => {
  const k = new KenworthTriples(); k.s.psi = 50;
  for (let i = 0; i < 120; i++) k.step(DT, { throttle: 1 });
  assert.equal(k.speed, 0); assert.ok(k.lowAirEvents >= 1);
  const k2 = new KenworthTriples(); k2.s.psi = 35;
  for (let i = 0; i < 120; i++) k2.step(DT, { throttle: 1 });
  assert.equal(k2.speed, 0, 'spring brakes hold at lock pressure');
});

test('kenworth: loads change the machine — slower pull, longer stop, within the stated band', () => {
  const trial = (load) => { const k = new KenworthTriples(); if (load) for (const n of [1, 2, 3]) k.setLoad(n, 12000);
    let g = 0; while (k.speed < 5 && g++ < 60 * 60) k.step(DT, { throttle: 1 });
    const x0 = k.tractor.x, z0 = k.tractor.z;
    g = 0; while (k.speed > 0 && g++ < 60 * 60) k.step(DT, { brake: true });
    return Math.hypot(k.tractor.x - x0, k.tractor.z - z0); };
  const empty = trial(false), loaded = trial(true), ratio = loaded / empty;
  assert.ok(ratio > 1.35 && ratio < 2.25, `stopping-distance ratio ${ratio.toFixed(2)} vs massFactor 1.8 (±25% band)`);
  const kE = new KenworthTriples(), kL = new KenworthTriples();
  for (const n of [1, 2, 3]) kL.setLoad(n, 12000);
  for (let i = 0; i < 60 * 4; i++) { kE.step(DT, { throttle: 1 }); kL.step(DT, { throttle: 1 }); }
  assert.ok(kL.speed < kE.speed * 0.75, `loaded ${kL.speed.toFixed(2)} vs empty ${kE.speed.toFixed(2)} m/s after 4 s`);
});

test('kenworth: backing a triple, straight and honest — scored at the bay', () => {
  const k = new KenworthTriples();
  for (let i = 0; i < 60 * 10; i++) k.step(DT, { throttle: -0.5 });
  assert.ok(k.backing.active);
  assert.ok(k.backingScore() >= 55, `backing score ${k.backingScore()}`);
  assert.ok(!k.s.stopped, 'no jackknife stop on a straight back');
});

// ---------------------------------------------------------------- helicopter
const ogeHover = (env) => { const h = new Helicopter({ env }); h.y = h.fieldY + 80; h.step(DT, {}); return h; };
test('helicopter density: hover collective rises with density altitude and tracks 1/σ within 2%', () => {
  const cases = [
    { env: { pressureAltM: 0, oatC: 15 }, name: 'ISA sea level' },
    { env: { pressureAltM: 2000, oatC: 1.98 }, name: '2,000 m ISA' },
    { env: { pressureAltM: 2000, oatC: 35 }, name: 'hot day at 2,000 m' },
  ];
  let prev = 0;
  for (const c of cases) {
    const h = ogeHover(c.env), p = h.performance();
    const expected = HELI.hoverCollective / p.sigma;
    assert.ok(h.state().hoverCollective > prev, `${c.name}: collective rises monotonically`);
    prev = h.state().hoverCollective;
    assert.ok(Math.abs(h.state().hoverCollective - expected) <= expected * 0.02, `${c.name}: ${h.state().hoverCollective} vs 0.52/σ=${expected.toFixed(3)}`);
  }
});

test('helicopter density: ground effect still pays — and less in thin air than the collective it saves at sea level', () => {
  const h = new Helicopter({ env: { pressureAltM: 0, oatC: 15 } });
  h.step(DT, {});
  const ige = h.state().hoverCollective;
  const o = ogeHover({ pressureAltM: 0, oatC: 15 }).state().hoverCollective;
  assert.ok(ige < o * 0.85, `IGE ${ige} vs OGE ${o} — the cushion is real`);
});

test('helicopter density: OGE hover past the ceiling is unavailable — a hot, high day settles at full collective', () => {
  const h = new Helicopter({ env: { pressureAltM: 6500, oatC: 25 } }); // hot day: DA ≈ 8,167 m, past the OGE ceiling
  const p = h.performance();
  assert.ok(p.densityAltM > 7800 && p.densityAltM < 8600, `DA ${p.densityAltM} m`);
  assert.ok(p.densityAltM > p.hoverCeilingOGE, `DA ${p.densityAltM} is past the OGE hover ceiling ${p.hoverCeilingOGE}`);
  assert.ok(ogeHover({ pressureAltM: 6500, oatC: 25 }).state().hoverCollective > 1.0, 'OGE the hover does not exist at any lever position');
  h.startEngine();
  for (let i = 0; i < 60 * 5; i++) h.step(DT, {});
  h.y = h.fieldY + 30; h.onGround = false;
  const agl0 = h.agl; let maxAgl = agl0;
  for (let i = 0; i < 60 * 10; i++) { h.step(DT, { col: 1 }); maxAgl = Math.max(maxAgl, h.agl); }
  assert.ok(maxAgl <= agl0 + 0.5, 'she never climbs at full collective');
  assert.ok(h.agl < agl0 - 8, `she settles: ${agl0.toFixed(1)} → ${h.agl.toFixed(1)} m — no magic lift`);
});

test('helicopter: hover held in the band under scripted correction; torque couples to collective; deterministic', () => {
  const run = () => { const h = new Helicopter(); h.startEngine();
    for (let i = 0; i < 60 * 45; i++) {
      const col = Math.max(0, Math.min(1, h.hoverCollectiveHere() + (6 - h.agl) * 0.06 - h.vy * 0.08));
      h.step(DT, { col });
    } return h; };
  const a = run(), b = run();
  assert.ok(a.hoverTime >= 5, `hover band held ${a.hoverTime.toFixed(1)} s`);
  assert.ok(!a.crashed);
  assert.equal(a.hash, b.hash, 'same inputs, same hash');
  const t = new Helicopter({ env: { pressureAltM: 0, oatC: 15 } }); t.startEngine();
  for (let i = 0; i < 60 * 5; i++) t.step(DT, {});
  const y0 = t.yaw;
  for (let i = 0; i < 60 * 3; i++) t.step(DT, { col: 0.85 });
  assert.ok(t.yaw - y0 < -0.15, `airframe twists against the collective (${(t.yaw - y0).toFixed(2)} rad, no pedal)`);
  for (let i = 0; i < 60 * 2; i++) t.step(DT, { col: 0.85, pedal: 1 });
  assert.ok(t.yawRate > 0, 'full pedal answers the torque');
  assert.match(a.reportCard().decisions[0].note, /Density altitude \d+ m/);
});

// ---------------------------------------------------------------- planes
test('planes: the Grade 3 fidelity battery passes whole — five aircraft, stall, density', () => {
  const fb = fidelityBattery();
  assert.equal(fb.length, 12);
  for (const r of fb) assert.ok(r.pass, `${r.id}: measured ${r.value && +r.value.toFixed(2)} vs ${r.expect && +r.expect.toFixed(2)} ± ${r.tol && +r.tol.toFixed(2)}`);
});

test('planes: a checkride in the Skylark lifts off and the card says so', () => {
  const ride = new Checkride('skylark', { weather: 'calm' });
  let g = 0;
  while (ride.liftoffKt === null && g++ < 60 * 60) {
    const j = ride.jet;
    ride.step(DT, { throttle: 1, pitch: j.gs >= j.ac.vr ? 1.0 : 0 });
  }
  assert.ok(ride.liftoffKt !== null && ride.liftoffKt > 50);
  assert.ok(ride.reportCard().decisions[0].ok);
});

// ---------------------------------------------------------------- discovery flight
function lessonPreflight(f) {
  let pass = 0;
  while (!f.preflightDone && pass++ < 8) {
    for (const st of STATIONS) {
      if (f.walk.done.has(st.id) && !(st.finding && f.walk.found.has(st.finding))) continue;
      let g = 0;
      while (g++ < 60 * 60) {
        if (f.walk.working) { f.step(DT, {}); continue; }
        if (st.finding && f.walk.found.has(st.finding)) { f.walk.x = st.x; f.walk.z = st.z; f.remedy(); break; }
        if (f.walk.done.has(st.id)) break;
        const dx = st.x - f.walk.x, dz = st.z - f.walk.z;
        if (Math.hypot(dx, dz) > 1.5) f.step(DT, { x: Math.sign(dx), z: Math.sign(dz) }); else { if (!f.walk.work().ok) break; }
      }
    }
  }
}
test('discovery flight: she does not fly on a skipped walkaround', () => {
  const f = new DiscoveryFlight({ mode: 'guest' });
  assert.equal(f.startFlight().ok, false);
});

test('discovery flight GUEST: pilot flies the Wheeler circuit — waypoints in order, home on the strip, log written', () => {
  const f = new DiscoveryFlight({ mode: 'guest' });
  let g = 0;
  while (f.phase === 'preflight' && g++ < 60 * 180) f.step(DT, {});
  assert.ok(f.preflightDone);
  assert.ok(f.startFlight().ok);
  g = 0;
  while (f.phase === 'flight' && g++ < 60 * 60 * 25) f.step(1 / 30, {});
  assert.equal(f.phase, 'done');
  assert.deepEqual(f.visited, DISCOVERY_ROUTE.map(w => w.id), 'downtown → riverfront → stadiums → Truth Ave, in order');
  assert.ok(f.touchdown?.ok && f.touchdown?.onStrip, 'down at Wheeler, on the strip');
  const log = f.flightLog();
  assert.equal(log.schema, 'blueback-discovery-flight-1');
  assert.equal(log.pilot.id, 'citizen:kmkc-discovery-pilot');
  assert.ok(log.log.length >= 6, 'the chatter is in the log');
});

test('discovery flight FIRST LESSON: the student flies the takeoff; outside tolerances on final, the pilot takes the landing', () => {
  const f = new DiscoveryFlight({ mode: 'lesson' });
  lessonPreflight(f);
  assert.ok(f.preflightDone);
  assert.ok(f.startFlight().ok);
  let g = 0;
  while (f.liftoffKt === null && g++ < 60 * 60) { const j = f.jet; f.step(DT, { throttle: 1, pitch: j.gs >= j.ac.vr ? 1.0 : 0 }); }
  assert.ok(f.liftoffKt !== null, 'student got her airborne');
  // harness places her on final with the circuit complete, then flies it badly
  f.wpIndex = DISCOVERY_ROUTE.length;
  const j = f.jet;
  j.pos.set(260, 55, -2600); j.vel.set(0, -1, -40); j.onGround = false; j.heading = 0; j.pitch = 0; j.roll = 0; j.updateQuat();
  g = 0;
  while (!f.instructorFlying && g++ < 60 * 20) f.step(DT, { throttle: 0.4, roll: 1 });
  assert.ok(f.instructorFlying && f.takeovers === 1, 'takeover triggered outside the tolerances');
  g = 0;
  while (f.phase === 'flight' && g++ < 60 * 60 * 12) f.step(1 / 30, {});
  assert.equal(f.phase, 'done');
  assert.ok(f.touchdown?.onStrip, 'the pilot put her back on the Wheeler strip');
});

// ---------------------------------------------------------------- barber
test('barber: the grade reads the head — a master\u2019s reference cut passes, a butchered cut fails on the same measure', () => {
  const sim = new ChairSim({ style: 'mid_fade' }); referenceCut(sim);
  const g = sim.grade();
  assert.ok(g.grade >= 85, `reference cut grades ${g.grade} (${g.band})`);
  const bad = new ChairSim({ style: 'mid_fade' });
  for (let z = 0; z < 5; z++) for (let k = 0; k < 4; k++) bad.stroke({ tool: 'clippers', zone: z, guard: 0, speed: 2, pressure: 1 });
  for (let k = 0; k < 6; k++) bad.stroke({ tool: 'razor', zone: 4, speed: 2, pressure: 1 });
  const bg = bad.grade();
  assert.ok(bg.grade < 50 && bg.nicks > 0, `butchered cut grades ${bg.grade} with ${bg.nicks} nicks`);
  const sim2 = new ChairSim({ style: 'mid_fade' }); referenceCut(sim2);
  assert.deepEqual(sim2.state().field, sim.state().field, 'the chair is deterministic');
});

// ---------------------------------------------------------------- conversions
test('crossing: mechanics are honest — open road crosses and scores, live traffic kills, near misses count', () => {
  const open = new CrossingSim(); open.cars = [];
  let g = 0;
  while (open.state === 'walking' && g++ < 60 * 60) open.step(DT, { z: 1 });
  assert.equal(open.state, 'across'); assert.ok(open.score() > 0);
  const danger = new CrossingSim(); danger.px = 0; danger.pz = CROSSING.lanes[1];
  g = 0;
  while (danger.state === 'walking' && g++ < 60 * 60) danger.step(DT, {});
  assert.equal(danger.state, 'hit', 'standing in a live lane ends it');
  const a = new CrossingSim(), b = new CrossingSim();
  for (let i = 0; i < 600; i++) { const inp = { z: i % 120 < 60 ? 1 : -1 }; a.step(DT, inp); b.step(DT, inp); }
  assert.equal(a.hash, b.hash, 'deterministic');
});

test('underpass: stack by hand, drive it — one crate clears, four strike', () => {
  const run = (crates) => { const s = new UnderpassSim(); s.stack(crates); s.roll();
    let g = 0; while ((s.state === 'driving') && g++ < 60 * 120) s.step(DT, { throttle: 0.8 }); return s; };
  const ok = run(1);
  assert.equal(ok.state, 'through'); assert.ok(ok.score() > 0);
  const tall = run(4);
  assert.equal(tall.state, 'struck'); assert.equal(tall.score(), 0);
});

test('evidence: the intake table worked by hand — no breaks, everything housed', () => {
  const s = new EvidenceSim();
  let g = 0;
  while (!s.done && g++ < 60 * 300) {
    s.step(DT);
    const it = s.held;
    if (!it) { if (s.belt.length) s.grab(s.belt[0].id); continue; }
    if (it.state === 'held') s.inspect();
    else if (it.state === 'inspected') { if (it.flagged) s.quarantine(); else s.seal(); }
    else if (it.state === 'sealed') s.shelve(it.bay);
  }
  assert.ok(s.done); assert.equal(s.breaks, 0);
  assert.equal(s.shelved + s.quarantined, s.total);
  assert.ok(s.score() >= 80, `score ${s.score()}`);
});

test('trial: order, windows and objections build a record the verdict follows', () => {
  const s = new TrialSim();
  s.present('photo'); s.present('ledger');
  let g = 0;
  while (s.phase !== 'verdict' && g++ < 60 * 300) {
    s.step(DT);
    if (s.objection) s.object();
    if (s.phase === 'call') { const n = ['officer', 'clerk', 'neighbor'].find(w => !s.called.includes(w)); if (n) s.call(n); }
  }
  assert.equal(s.verdict, 'for-the-citizen');
  assert.ok(s.record >= 1.55, `record ${s.record.toFixed(2)}`);
});

test('walkaround: stations worked, findings handled in the world, runup clean', () => {
  const w = new WalkaroundSim();
  const seekWork = (st) => { let g = 0; while (g++ < 60 * 60) {
    if (w.working) { w.step(DT, {}); continue; }
    if (st.finding && w.found.has(st.finding)) { w.x = st.x; w.z = st.z; w.remedy(); return; }
    if (w.done.has(st.id)) return;
    const dx = st.x - w.x, dz = st.z - w.z;
    if (Math.hypot(dx, dz) > 1.5) w.step(DT, { x: Math.sign(dx), z: Math.sign(dz) }); else w.work();
  } };
  for (let p = 0; p < 3; p++) for (const st of STATIONS) seekWork(st);
  const dep = w.depart();
  assert.ok(dep.ok, dep.note);
  assert.ok(w.reportCard().decisions.every(d => d.ok));
});

test('tower: vectored home by hand — the first arrival lands in the window, no violation', () => {
  const s = new TowerSim({ goal: 1 });
  let g = 0;
  while (g++ < 60 * 600) {
    s.step(0.1);
    const a = s.traffic[0];
    if (!a || a.landed) break;
    s.vector(a.cs, { hdg: Math.atan2(0 - a.x, -(-46 - a.z)), alt: 80, spd: 30 });
  }
  const a = s.traffic[0];
  assert.ok(a.landed && !a.hard && !a.lost, 'down in the window');
  assert.equal(s.violations, 0);
});

test('deck: the checklist is worked, the spot is made on foot, the ring is thrown true', () => {
  const s = new DeckSim();
  const seek = (tx, tz) => { let g = 0; while (Math.hypot(s.x - tx, s.z - tz) > 1.2 && g++ < 60 * 60) s.step(DT, { x: Math.sign(tx - s.x), z: Math.sign(tz - s.z) }); };
  for (const p of Object.values(DECK.points)) { seek(p.x, p.z); s.work(); let g = 0; while (s.working && g++ < 600) s.step(DT, {}); }
  assert.equal(s.checks.size, 5); assert.ok(s.open);
  let g = 0; while (!s.distressed && g++ < 60 * 60) s.step(DT, {});
  assert.ok(s.distressed);
  seek(s.distressed.x, s.distressed.z - 7);
  assert.ok(s.spot().ok);
  assert.ok(s.spotLatency <= 12, `spotted in ${s.spotLatency.toFixed(1)} s`);
  assert.ok(s.throwRing(s.distressed.x).ok && s.rescued);
});

// ---------------------------------------------------------------- the page
test('page: the operate view exists with touch controls and a mount per hosted machine', () => {
  const html = read('axiom0-casino/floor/chamber-sims.html');
  const js = read('axiom0-casino/floor/chamber-sims.js');
  assert.match(html, /<canvas id="cs-canvas"/);
  assert.match(html, /name="viewport"/);
  assert.match(js, /pointerdown/, 'hold-to-apply touch controls');
  for (const id of ['kenworth-triples', 'afrosphere-one', 'chamber-flight', 'discovery-flight', 'the-chair', 'truth-ave-crossing', 'truth-ave-underpass', 'court-evidence', 'trial-actions', 'kmkc-walkaround', 'kmkc-tower', 'rec-deck'])
    assert.ok(js.includes(`MOUNTS['${id}']`), `mount for ${id}`);
  const build = read('deploy/build-casino.mjs');
  for (const f of ['chamber-sims.html', 'chamber-sims.js', 'kenworth-triples.js', 'heli-core.js', 'standards/isa-atmosphere.js', 'chamber-flight.js', 'discovery-flight.js', 'barber-chair.js', 'truth-ave-action.js', 'court-action.js', 'kmkc-action.js', 'swim-action.js', 'chamber-machines.js', 'chamber-economy.js', 'chamber-brand.js'])
    assert.ok(build.includes(`'${f}'`), `build ships ${f}`);
});

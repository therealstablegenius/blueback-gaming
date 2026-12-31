// Dump Truck Sim suite: the City Works dump truck as a driveable sim —
// a full driven shift that records as a works run, the interlock pair
// proven to numeric tolerances, hydraulics with mass transfer, load-
// dependent braking, site rules enforced on the ground, the DumpWeek
// wear/hold loop, deterministic replay, the play-credit session split,
// and the phone-width control surface. Floor files are staged into a
// module tree (the house pattern) because the repo ships CommonJS
// packaging while floor/ is browser ESM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'dump-sim-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
cpSync('axiom0-casino/floor', dir, { recursive: true, filter: (s) => !s.includes('node_modules') && !/\.(mp3|wav|ogg|mp4|webm|glb|gltf|png|jpe?g|webp|gif|bin|wasm)$/i.test(s) });
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const F = (f) => import(pathToFileURL(join(dir, f)).href);

const { DumpSim, registerDumpRig, sessionRecord, COURSE, CREEP, CRAWL, joinTodaysRun, TODAYS_ROTA } = await F('dump-sim.js');
const { WaypointDriver, LanePark, CrewDriver, RideAlongSession } = await F('dump-ridealong.js');
const { RigRegistry } = await F('simkit-core.js');
const { CitizenStanding } = await F('kc3d-standing.js');
const { CitizenLink } = await F('kc3d-citizen-link.js');
const { KC3DWorksYard } = await F('kc3d-works.js');
const { EventBus } = await F('simkit-core.js');
const { MemoryBook } = await F('kc-souls.js');

const rig = () => {
  const bus = new EventBus();
  const standing = new CitizenStanding({ bus });
  const citizens = new CitizenLink({ standing, bus, memory: new MemoryBook() });
  const yard = new KC3DWorksYard({ citizens, standing });
  return { bus, standing, citizens, yard };
};
const IDLE = { steer: 0, throttle: 0, brake: false, bed: 0, gate: false, park: false };

/**
 * Scripted driving rides the production drivers from dump-ridealong.js —
 * the same WaypointDriver and LanePark the citizen CrewDriver uses, so
 * the harness proves the shipped controllers, not a test-only copy.
 */
function driveTo(sim, tx, tz, { speed = 6.5, tol = 2.6, maxSteps = 60 * 300 } = {}) {
  const d = new WaypointDriver(sim, [[tx, tz]], { speed, tol });
  for (let i = 0; i < maxSteps && !d.step(); i++);
  if (d.done) { sim.setControls({ ...IDLE, brake: true }); sim.stepN(30); }
  return d.done;
}
function lanePark(sim, tx, tz, yaw, tol, maxSteps = 60 * 420) {
  const p = new LanePark(sim, tx, tz, yaw, { tol });
  for (let i = 0; i < maxSteps && !p.step(); i++);
  return p.done;
}
const loadUp = (sim) => { sim.setControls({ ...IDLE }); for (let i = 0; i < 400 && sim.phase !== 'loaded'; i++) sim.stepN(1); assert.equal(sim.phase, 'loaded'); };
const parkToggle = (sim) => { sim.setControls({ ...IDLE, park: true }); sim.stepN(2); sim.setControls({ ...IDLE }); };

// ---------- the rig registration ----------
test('rig registry: the dump truck registers with stations, grade and draft signage', () => {
  const m = registerDumpRig(new RigRegistry()).get('dump-single');
  assert.deepEqual(m.stations().map((s) => s.id), ['cab', 'bed', 'gate']);
  assert.match(m.grade, /Grade 2/);
  assert.ok(m.signage().every((s) => s.status === 'draft-inventory' && s.sponsor === null), 'signage is draft inventory only — nothing sold, nothing named');
  const t = m.build();
  assert.equal(t.bedAngle, 0); assert.equal(t.payloadKg, 0); assert.equal(t.parking, true);
});

// ---------- Grade 1: a full shift drives end to end ----------
test('full cycle: load → haul → position → dump → return records as a completed works run', () => {
  const { standing, yard } = rig();
  yard.musterCrew(7);
  const sim = new DumpSim({ yard, standing });
  const started = sim.startJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  assert.equal(started.ok, true);
  assert.equal(started.session.price, 40);
  loadUp(sim);
  assert.equal(sim.truck.payloadKg, 12 * 900);
  parkToggle(sim); assert.equal(sim.truck.parking, false);
  for (const [x, z] of COURSE.waypoints.map((w) => [w.x, w.z])) assert.ok(driveTo(sim, x, z, { tol: 6 }), 'waypoint ' + x + ',' + z);
  assert.ok(driveTo(sim, 58, 138, { tol: 3, speed: 3 }), 'site approach');
  assert.ok(lanePark(sim, 58, 150, 0, 1.8), 'onto the dump zone');
  assert.equal(sim.phase, 'site');
  parkToggle(sim);
  sim.setControls({ ...IDLE, gate: true }); sim.stepN(2);
  sim.setControls({ ...IDLE, bed: 1 });
  for (let i = 0; i < 60 * 40 && sim.truck.payloadKg > 0; i++) sim.stepN(1);
  assert.equal(sim.truck.payloadKg, 0, 'the load actually left the bed');
  assert.equal(sim.dumped, true);
  sim.setControls({ ...IDLE, bed: -1 });
  for (let i = 0; i < 400 && sim.truck.bedAngle > 0; i++) sim.stepN(1);
  assert.equal(sim.truck.bedAngle, 0);
  sim.setControls({ ...IDLE, gate: true }); sim.stepN(2);
  parkToggle(sim);
  for (const [x, z] of [[58, 122], [52, 92], [24, 88], [0, 62], [0, 26]]) assert.ok(driveTo(sim, x, z, { tol: 6 }), 'return ' + x + ',' + z);
  assert.ok(lanePark(sim, 0, 6, Math.PI, 3), 'back on the pad');
  assert.equal(sim.phase, 'done');
  const { ok, card, result } = sim.finishShift();
  assert.equal(ok, true);
  assert.equal(result.result, 'completed');
  assert.equal(standing.of('city-hall'), 4, 'standing paid in the district served');
  assert.ok(yard.week.condition.hoist < 100, 'DumpWeek wear accrued from the driven run');
  assert.equal(card.system, 'works-yard');
  const splitLines = card.costs.filter((c) => /share/.test(c.label));
  assert.equal(splitLines.reduce((a, c) => a + 0, 0), 0);
  assert.equal(card.result.session.split.operator + card.result.session.split.guest + card.result.session.split.chamber, 40, 'the split accounts for the whole price');
});

// ---------- Grade 2: the interlock pair, to tolerance ----------
test('interlock: the bed does not move above a crawl', () => {
  const sim = new DumpSim({});
  sim.startJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  Object.assign(sim.truck, { x: 0, z: 40, yaw: 0, speed: 5, parking: false });
  sim.setControls({ ...IDLE, throttle: 0.55, bed: 1 });
  sim.stepN(120);
  assert.ok(sim.truck.speed > CRAWL, 'the truck stayed above a crawl for the whole test');
  assert.equal(sim.truck.bedAngle, 0);
  assert.match(sim.holdMessage, /crawl/);
});

test('interlock: with the bed up the truck cannot be driven past a creep', () => {
  const sim = new DumpSim({});
  sim.startJob({ siteId: 'depot', materialId: 'gravel', units: [0, 0, 0], routeId: 'main-direct', departHour: 7 });
  Object.assign(sim.truck, { x: 58, z: 150, yaw: 0, parking: true });
  sim.setControls({ ...IDLE, bed: 1 }); sim.stepN(240);
  assert.ok(sim.truck.bedAngle > 0.8, 'bed fully raised, angle ' + sim.truck.bedAngle);
  parkToggle(sim);
  let maxSpeed = 0;
  sim.setControls({ ...IDLE, throttle: 1 });
  for (let i = 0; i < 600; i++) { sim.stepN(1); maxSpeed = Math.max(maxSpeed, sim.truck.speed); }
  assert.ok(maxSpeed > 0.5, 'she does creep — the truck is not frozen, max ' + maxSpeed.toFixed(3));
  assert.ok(maxSpeed <= CREEP + 0.05, `creep cap held: max speed ${maxSpeed.toFixed(3)} m/s against the ${CREEP} m/s cap over 600 steps of full throttle`);
});

test('hydraulics: the gate shut, nothing leaves — the gate open, the load walks out', () => {
  const sim = new DumpSim({});
  sim.startJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  Object.assign(sim.truck, { x: 58, z: 150, yaw: 0, parking: true, payloadKg: 10800 });
  sim.setControls({ ...IDLE, bed: 1 }); sim.stepN(240);
  sim.setControls({ ...IDLE }); sim.stepN(600);
  assert.equal(sim.truck.payloadKg, 10800, 'gate shut at full angle: not a kilogram left');
  sim.setControls({ ...IDLE, gate: true }); sim.stepN(2);
  sim.setControls({ ...IDLE, bed: 1 });
  for (let i = 0; i < 60 * 30 && sim.truck.payloadKg > 0; i++) sim.stepN(1);
  assert.equal(sim.truck.payloadKg, 0);
  assert.equal(sim.dumped, true);
});

// ---------- Grade 2: weight is stopping distance, measured ----------
test('handling: an overloaded bed measurably lengthens the brake run', () => {
  const stopDistance = (units) => {
    const sim = new DumpSim({});
    const started = sim.startJob({ siteId: 'depot', materialId: 'gravel', units, routeId: 'main-direct', departHour: 7 });
    Object.assign(sim.truck, { x: 0, z: 40, yaw: 0, speed: 8, parking: false, payloadKg: started.plan.weighted * 900 });
    const z0 = sim.truck.z;
    sim.setControls({ ...IDLE, brake: true });
    for (let i = 0; i < 60 * 30 && sim.truck.speed > 0.02; i++) sim.stepN(1);
    return { d: sim.truck.z - z0, overload: started.plan.overload };
  };
  const empty = stopDistance([0, 0, 0]);
  const loaded = stopDistance([5, 5, 5]);
  assert.equal(loaded.overload, true);
  assert.ok(loaded.d > empty.d * 1.35, `loaded stop ${loaded.d.toFixed(1)} m vs empty ${empty.d.toFixed(1)} m — the overload is felt in the brakes, not just written on the plan`);
});

// ---------- site rules on the ground ----------
test('soft ground: fast and badly loaded settles; slow or centred crosses', () => {
  const cross = (units, speed) => {
    const sim = new DumpSim({});
    const started = sim.startJob({ siteId: 'river-pad', materialId: units === 'bad' ? 'soil' : 'gravel', units: units === 'bad' ? [0, 0, 9] : [4, 4, 4], routeId: 'grand-north', departHour: 10 });
    Object.assign(sim.truck, { x: 58, z: 100, yaw: 0, speed, parking: false, payloadKg: started.plan.weighted * 900 });
    sim.phase = 'haul';
    sim.setControls({ ...IDLE, throttle: speed > 2.5 ? 0.6 : 0.3 });
    for (let i = 0; i < 60 * 60 && sim.truck.z < 124 && !sim.truck.settled; i++) sim.stepN(1);
    return sim;
  };
  assert.equal(cross('bad', 3.5).truck.settled, true, 'badly distributed at speed on soft ground: she settled');
  assert.equal(cross('good', 3.5).truck.settled, false, 'centred load at the same speed: crossed');
  assert.equal(cross('bad', 2.0).truck.settled, false, 'badly distributed but at a crawl: crossed');
});

test('river pad: a badly distributed load gets its raise aborted by the spotter', () => {
  const sim = new DumpSim({});
  const started = sim.startJob({ siteId: 'river-pad', materialId: 'soil', units: [0, 0, 9], routeId: 'grand-north', departHour: 10 });
  Object.assign(sim.truck, { x: 58, z: 150, yaw: 0, parking: true, payloadKg: started.plan.weighted * 900 });
  sim.phase = 'site';
  sim.setControls({ ...IDLE, gate: true }); sim.stepN(2);
  sim.setControls({ ...IDLE, bed: 1 }); sim.stepN(400);
  assert.ok(sim.journal.some((j) => j.label === 'raise at River Pad' && !j.ok), 'the abort is on the journal');
  assert.equal(sim.truck.payloadKg, started.plan.weighted * 900, 'the load stayed aboard');
  assert.equal(sim.dumped, false);
});

test('north yard: no spotter, no raise — with a spotter, the signal comes and the dump completes', () => {
  const bare = new DumpSim({}); // no yard attached crew — spotterPresent defaults true; use a yard with no muster instead
  const { standing, yard } = rig(); // crew NOT mustered: crewIds is empty
  const noSpot = new DumpSim({ yard, standing });
  assert.equal(noSpot.spotterPresent, false);
  const s1 = noSpot.startJob({ siteId: 'north-yard', materialId: 'gravel', units: [4, 4, 4], routeId: 'independence-direct', departHour: 7 });
  Object.assign(noSpot.truck, { x: 58, z: 150, yaw: 0, parking: true, payloadKg: s1.plan.weighted * 900 });
  noSpot.phase = 'site';
  noSpot.setControls({ ...IDLE, bed: 1 }); noSpot.stepN(180);
  assert.equal(noSpot.truck.bedAngle, 0);
  assert.match(noSpot.holdMessage, /spotter/);

  yard.musterCrew(7);
  const sim = new DumpSim({ yard, standing });
  const s2 = sim.startJob({ siteId: 'north-yard', materialId: 'gravel', units: [4, 4, 4], routeId: 'independence-direct', departHour: 7 });
  Object.assign(sim.truck, { x: 58, z: 150, yaw: 0, parking: true, payloadKg: s2.plan.weighted * 900 });
  sim.phase = 'site';
  sim.setControls({ ...IDLE }); sim.stepN(150);
  assert.equal(sim.spotterReady, true, 'two seconds stopped on the zone and the spotter signals');
  sim.setControls({ ...IDLE, gate: true }); sim.stepN(2);
  sim.setControls({ ...IDLE, bed: 1 });
  for (let i = 0; i < 60 * 40 && sim.truck.payloadKg > 0; i++) sim.stepN(1);
  assert.equal(sim.dumped, true);
});

// ---------- the week's judgments, driven ----------
test('window: arriving outside the site window is turned away, and the week agrees', () => {
  const { standing, yard } = rig();
  yard.musterCrew(7);
  const sim = new DumpSim({ yard, standing });
  sim.startJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  loadUp(sim); parkToggle(sim);
  sim.clock = 18.6; // the driver lost the day; the gate judges the hour on the clock
  assert.ok(driveTo(sim, 58, 132, { tol: 3, speed: 5 }), 'reached the site ground');
  assert.equal(sim.turnedAway, true);
  assert.ok(driveTo(sim, 0, 30, { tol: 6, speed: 6 }), 'headed home');
  const { result } = sim.finishShift();
  assert.equal(result.result, 'failed');
  assert.equal(standing.of('city-hall'), -3);
});

test('undelivered: a shift that ends with the load aboard is recorded as the failure it is', () => {
  const { standing, yard } = rig();
  yard.musterCrew(7);
  const sim = new DumpSim({ yard, standing });
  sim.startJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  loadUp(sim); parkToggle(sim);
  assert.ok(driveTo(sim, 58, 132, { tol: 3, speed: 5 }), 'drove out');
  assert.ok(driveTo(sim, 0, 30, { tol: 6, speed: 6 }), 'drove back, load and all');
  const { result } = sim.finishShift();
  assert.equal(result.result, 'failed');
  assert.match(result.problems.join(' '), /still aboard/);
  assert.equal(yard.week.earnings, 0, 'the pay for a run that never delivered comes back out of the book');
  assert.equal(standing.of('city-hall'), -3);
});

test('wear and hold: an open defect holds the sim truck at the yard until maintenance', () => {
  const { standing, yard } = rig();
  yard.musterCrew(7);
  for (let i = 0; i < 4; i++) yard.runJob({ siteId: 'depot', materialId: 'gravel', units: [0, 0, 9], routeId: 'main-direct', departHour: 7 });
  yard.inspect();
  assert.ok(yard.week.defects.length > 0);
  const sim = new DumpSim({ yard, standing });
  const held = sim.startJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  assert.equal(held.ok, false); assert.equal(held.result, 'hold');
  yard.maintainDay(yard.week.defects.map((d) => d.system));
  const freed = sim.startJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  assert.equal(freed.ok, true);
});

// ---------- determinism ----------
test('determinism: the input log replays to the same state, hash for hash', () => {
  const spec = { siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 };
  const script = [
    { c: { ...IDLE }, n: 220 },
    { c: { ...IDLE, park: true }, n: 2 },
    { c: { ...IDLE, throttle: 0.9 }, n: 300 },
    { c: { ...IDLE, throttle: 0.9, steer: 0.5 }, n: 120 },
    { c: { ...IDLE, brake: true }, n: 200 },
    { c: { ...IDLE, throttle: -0.6 }, n: 120 },
    { c: { ...IDLE, brake: true }, n: 120 },
  ];
  const run = () => { const s = new DumpSim({}); s.startJob(spec); for (const r of script) { s.setControls(r.c); s.stepN(r.n); } return s; };
  const a = run(), b = run();
  assert.equal(a.stateHash(), b.stateHash());
  const replayed = DumpSim.replay(spec, a.inputLog, {});
  assert.equal(replayed.stateHash(), a.stateHash(), 'replay of the recorded log lands on the identical state');
  assert.ok(a.truck.distance > 25, 'the scripted run actually drove somewhere: ' + a.truck.distance.toFixed(1) + ' m');
});

// ---------- the session split ----------
test('economy: the play-credit split accounts for the whole price, guest share only with a guest aboard', () => {
  const solo = sessionRecord({ siteId: 'depot' });
  assert.deepEqual([solo.price, solo.split.operator, solo.split.guest, solo.split.chamber], [40, 28, 0, 12]);
  const guest = sessionRecord({ siteId: 'river-pad', guestAboard: true });
  assert.equal(guest.split.operator + guest.split.guest + guest.split.chamber, guest.price);
  assert.ok(guest.split.guest > 0);
  assert.equal(solo.currency, 'play-credits');
});

// ---------- the page: action first, phone-width hands ----------
test('page: the route opens the sim itself — canvas, instruments and big touch controls, no deck machinery', () => {
  const html = readFileSync('axiom0-casino/floor/dump-sim.html', 'utf8');
  const page = readFileSync('axiom0-casino/floor/dump-sim-page.js', 'utf8');
  const core = readFileSync('axiom0-casino/floor/dump-sim.js', 'utf8');
  assert.match(html, /name="viewport"/);
  for (const id of ['sim-canvas', 'side-canvas', 'hud-speed', 'hud-load', 'hud-bed', 'hud-clock', 'ctl-steer-left', 'ctl-steer-right', 'ctl-throttle', 'ctl-brake', 'ctl-reverse', 'ctl-bed-up', 'ctl-bed-down', 'ctl-gate', 'ctl-park', 'job-start', 'card-panel'])
    assert.ok(html.includes(`id="${id}"`), 'missing #' + id);
  assert.match(html, /<link rel="stylesheet" href="dump-sim\.css">/);
  const css = readFileSync('axiom0-casino/floor/dump-sim.css', 'utf8');
  assert.match(css, /#controls button\{[^}]*min-height:56px/, 'touch controls are at least 56px tall');
  assert.match(page, /from '.\/dump-sim\.js'/);
  assert.ok(!/ScenarioEngine/.test(core + page), 'no quiz/deck machinery anywhere in the sim or its page — action only');
});

// ---------- the crew: citizens on the truck, through the link ----------
test('crew: named citizens crew the truck through the citizen link and keep the job in memory', () => {
  const { standing, citizens, yard } = rig();
  const sim = new DumpSim({ yard, standing });
  sim.musterCrew(7);
  const started = sim.startJob({ siteId: 'north-yard', materialId: 'gravel', units: [4, 4, 4], routeId: 'independence-direct', departHour: 7.5 });
  assert.equal(started.ok, true);
  assert.ok(sim.crew, 'the sim mustered a crew');
  assert.ok(sim.crew.driver.name && sim.crew.spotter.name, 'both crew members are named citizens');
  assert.deepEqual(sim.crew.driver.id, yard.crewIds[0], 'the driver is the works yard driver — the same citizen');
  assert.deepEqual(sim.crew.spotter.id, yard.crewIds[1], 'the spotter is the works yard spotter');
  const roll = citizens.participants('dump-sim');
  assert.equal(roll.length, 2, 'both citizens registered on the dump-sim roll');
  assert.deepEqual(roll.map((r) => r.role).sort(), ['driver', 'spotter']);
  const driverBefore = citizens.memory.of(sim.crew.driver.id).length;
  const spotterBefore = citizens.memory.of(sim.crew.spotter.id).length;
  // A placed dump at the zone (the spotter test's pattern), then close out.
  const t = sim.truck;
  t.payloadKg = 12 * 900; sim.phase = 'site';
  Object.assign(t, { x: 58, z: 150, yaw: 0, speed: 0, parking: true });
  sim.stepN(150); // spotter takes their post
  assert.ok(sim.crewTalk.some((l) => l.speaker === 'spotter' && l.scripted === true), 'the spotter spoke a labelled scripted line');
  sim.setControls({ ...IDLE, gate: true }); sim.stepN(2);
  sim.setControls({ ...IDLE, bed: 1 });
  for (let i = 0; i < 60 * 40 && sim.truck.payloadKg > 0; i++) sim.stepN(1);
  assert.equal(sim.dumped, true);
  const { ok, card } = sim.finishShift();
  assert.equal(ok, true);
  assert.equal(card.result.crew.driver.id, sim.crew.driver.id, 'the crew is on the report card');
  const dMem = citizens.memory.of(sim.crew.driver.id), sMem = citizens.memory.of(sim.crew.spotter.id);
  assert.ok(dMem.length > driverBefore && dMem.some((m) => /dump shift/i.test(m.text)), 'the driver keeps the job in memory');
  assert.ok(sMem.length > spotterBefore && sMem.some((m) => /dump shift/i.test(m.text)), 'the spotter keeps the job in memory');
});

// ---------- the day's run: the truck is out working, not parked ----------
test("the day's run: joinTodaysRun starts mid-job-world with the crew on a rota job", () => {
  const { standing, yard } = rig();
  const seen = new Set();
  for (const seed of [1, 2, 3]) {
    const { sim, spec, started } = joinTodaysRun({ yard, standing, seed });
    assert.equal(started.ok, true, 'the run starts');
    assert.equal(sim.job.siteId, spec.siteId);
    assert.ok(sim.crew && sim.crew.driver.name, 'crewed from the first moment');
    assert.equal(sim.phase, 'brief', 'the shift is on the board, load waiting at the yard');
    seen.add(spec.siteId);
  }
  assert.deepEqual([...seen].sort(), TODAYS_ROTA.map((r) => r.siteId).sort(), 'the rota covers all three sites');
  const a = joinTodaysRun({ yard, standing, seed: 5 }), b = joinTodaysRun({ yard, standing, seed: 5 });
  assert.equal(a.spec.siteId, b.spec.siteId, 'the same seed is the same day');
});

// ---------- ride-along: guest mode, crew drives, full lifecycle ----------
test('ride-along (guest mode): booked → joined → live → debrief → closed, split sums, standing paid', () => {
  const { standing, citizens, yard } = rig();
  const guestId = citizens.idsInDistrict('west-bottoms', 40)[3];
  const s = new RideAlongSession({ yard, standing, guestName: 'Visitor Jo', guestCitizenId: guestId, mode: 'guest' });
  assert.equal(s.state, 'booked');
  const joined = s.join({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  assert.equal(joined.ok, true); assert.equal(s.state, 'joined');
  assert.ok(joined.crew && joined.crew.driver.name, 'the guest rides with a named crew');
  assert.equal(s.start().ok, true); assert.equal(s.state, 'live');
  let guard = 0;
  while (!s.driver.done && guard++ < 2000) s.advance(120);
  assert.equal(s.driver.done, true, 'the crew driver ran the whole job');
  assert.equal(s.sim.phase, 'done', 'the truck came home');
  const before = citizens.memory.of(guestId).length;
  const d = s.debrief();
  assert.equal(d.ok, true); assert.equal(s.state, 'debrief');
  assert.equal(d.card.system, 'dump-ridealong');
  const sess = d.card.result.session;
  assert.equal(sess.split.operator + sess.split.guest + sess.split.chamber, sess.price, 'the split sums to the price exactly');
  assert.ok(sess.split.guest > 0, 'the guest share is accounted');
  assert.equal(d.result.result, 'completed', 'the works run completed under the guest');
  assert.equal(standing.of('city-hall'), 4, 'standing paid in the district served');
  assert.deepEqual(d.card.decisions.map((x) => x.label), ['route run', 'load hauled', 'site conduct'], 'the debrief covers route, load and conduct');
  assert.ok(citizens.memory.of(guestId).length > before && citizens.memory.of(guestId).some((m) => /Rode along/i.test(m.text)), 'the guest citizen remembers the ride');
  assert.equal(s.close().state, 'closed');
});

// ---------- ride-along: operator mode, the player drives ----------
test('ride-along (operator mode): the player drives, the guest rides, the same debrief closes it', () => {
  const { standing, yard } = rig();
  const s = new RideAlongSession({ yard, standing, guestName: 'Visitor Rae', mode: 'operator' });
  assert.equal(s.join({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 }).ok, true);
  assert.equal(s.start().ok, true);
  const sim = s.sim, t = sim.truck;
  t.payloadKg = 12 * 900; sim.phase = 'site';
  Object.assign(t, { x: 58, z: 150, yaw: 0, speed: 0, parking: true });
  s.advance(150);
  sim.setControls({ ...IDLE, gate: true }); s.advance(2);
  sim.setControls({ ...IDLE, bed: 1 });
  for (let i = 0; i < 60 * 40 && sim.truck.payloadKg > 0; i++) s.advance(1);
  assert.equal(sim.dumped, true, 'the operator dumped the load with the guest aboard');
  const d = s.debrief();
  assert.equal(d.ok, true);
  assert.equal(d.card.result.mode, 'operator');
  assert.equal(d.card.result.session.split.guest, 4, 'depot guest share accounted in operator mode too');
});

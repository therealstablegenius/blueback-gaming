// KC3D SimKit suite: the labs working inside Kansas City in 3D — citizen
// standing, the citizen link to the semi-soul citizenry, courthouse arcs,
// the barbershop / works yard / rec swim in-world loops, job report cards,
// and the basement tunnel network. Floor files are staged into a module
// tree (the A–J pattern) because axiom0-casino ships CommonJS packaging
// while floor/ is browser ESM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'kc3d-simkit-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
cpSync('axiom0-casino/floor', dir, { recursive: true, filter: (s) => !s.includes('node_modules') });
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const F = (f) => import(pathToFileURL(join(dir, f)).href);

const { CitizenStanding, offersFor } = await F('kc3d-standing.js');
const { CitizenLink, districtOf } = await F('kc3d-citizen-link.js');
const { Courthouse, CASES } = await F('kc3d-court.js');
const { KC3DBarbershop, fullServicePlan, SHOP } = await F('kc3d-barber.js');
const { KC3DWorksYard } = await F('kc3d-works.js');
const { KC3DRecSwim, REC } = await F('kc3d-swim.js');
const { jobReport, reportText, reportExport } = await F('kc3d-report.js');
const { TUNNELS, TunnelRun, encodeCarry, decodeCarry } = await F('kc3d-tunnels.js');
const { EventBus } = await F('simkit-core.js');
const { MemoryBook } = await F('kc-souls.js');

const rig = () => {
  const bus = new EventBus();
  const standing = new CitizenStanding({ bus });
  const citizens = new CitizenLink({ standing, bus, memory: new MemoryBook() });
  return { bus, standing, citizens };
};

// ---------- citizen standing ----------
test('standing: journal tallies per district, bands and offers gate on it', () => {
  const s = new CitizenStanding({});
  assert.equal(s.of('ivanhoe'), 0);
  assert.equal(s.offers('ivanhoe').regulars, false);
  s.apply({ district: 'ivanhoe', delta: 40, source: 'works-yard', reason: 'Job done.' });
  s.apply({ district: 'ivanhoe', delta: -10, source: 'courthouse', reason: 'A hard day.' });
  assert.equal(s.of('ivanhoe'), 30);
  assert.equal(s.band('ivanhoe').id, 'known-good');
  assert.equal(offersFor(30).keyJobs, true);
  assert.equal(offersFor(-50).band, 'cold');
  assert.throws(() => s.apply({ district: 'nowhere', delta: 1, source: 'x', reason: 'y' }), /Unknown district/);
  assert.equal(s.panel().length, 27);
});

test('standing: serialize/restore round-trips the journal exactly', () => {
  const s = new CitizenStanding({});
  s.apply({ district: 'blue-hills', delta: 12, source: 'rec-swim', reason: 'Season held.' });
  s.apply({ district: 'blue-hills', delta: 3, source: 'rec-swim', reason: 'Deck save.' });
  const back = CitizenStanding.restore(s.serialize());
  assert.deepEqual(back.journal, s.journal);
  assert.equal(back.of('blue-hills'), 15);
  assert.equal(CitizenStanding.restore('not json').journal.length, 0);
});

// ---------- citizen link ----------
test('citizen link: profiles resolve to real semi-soul citizens with districts', () => {
  const { citizens } = rig();
  const p = citizens.profile(1234);
  assert.ok(p && p.name && p.job);
  assert.equal(p.district, districtOf(1234));
  assert.ok(p.districtName.length > 2);
  assert.equal(citizens.profile(-1), null);
});

test('citizen link: one citizenry — the same citizen is met at the shop and the court', () => {
  const { citizens } = rig();
  const id = citizens.idsInDistrict(SHOP.district)[0];
  citizens.register('barbershop', id, 'client');
  citizens.register('courthouse', id, 'witness');
  const met = citizens.metAt(id);
  assert.deepEqual(met.map((m) => m.system).sort(), ['barbershop', 'courthouse']);
  assert.equal(citizens.profile(id).systems.length, 2);
});

test('citizen link: court panels are deterministic, local, and role-distinct', () => {
  const { citizens } = rig();
  const a = citizens.drawPanel(42, { district: 'city-hall' });
  const b = citizens.drawPanel(42, { district: 'city-hall' });
  assert.deepEqual(a, b);
  assert.equal(districtOf(a.defendant), 'city-hall');
  const all = [a.defendant, ...a.witnesses, ...a.jurors];
  assert.equal(new Set(all).size, all.length);
  assert.equal(a.jurors.length, 6);
});

test('citizen link: outcomes write back — memory, standing, and a line about it later', () => {
  const { citizens, standing } = rig();
  const id = citizens.idsInDistrict('ivanhoe')[0];
  const before = standing.of('ivanhoe');
  const r = citizens.recordOutcome(id, { text: 'Stood as a witness in the court case "The Fence on Montgall."', standingDelta: 5, source: 'courthouse' });
  assert.equal(standing.of('ivanhoe'), before + 5);
  assert.match(r.afterwards, /I remember:/);
  assert.match(r.afterwards, /Fence on Montgall/);
  assert.ok(citizens.memory.of(id).some((m) => /witness/.test(m.text)));
});

test('citizen link: credibility is read off the citizen and shaded by court history', () => {
  const { citizens } = rig();
  const id = citizens.idsInDistrict('ivanhoe').find((x) => citizens.credibility(x) >= 0.5);
  assert.ok(id !== undefined);
  const c0 = citizens.credibility(id);
  assert.ok(c0 >= 0 && c0 <= 1);
  citizens.recordOutcome(id, { text: 'Sat on the jury for the court case "The Lease on Troost."', standingDelta: 0 });
  assert.ok(citizens.credibility(id) < c0);
});

// ---------- courthouse arcs ----------
test('courthouse: a fully built record finds for the citizen, and everyone carries it home', () => {
  const { citizens, standing } = rig();
  const court = new Courthouse({ citizens, standing });
  const h = court.open('fence-on-montgall', 42);
  h.run(h.engine.steps.map((s) => s.answer));
  const o = h.close();
  assert.equal(o.band, 'for-the-citizen');
  assert.equal(o.ratio, 1);
  const defMem = citizens.memory.of(h.panel.defendant);
  assert.ok(defMem.some((m) => /defendant/.test(m.text)));
  assert.ok(citizens.memory.of(h.panel.jurors[0]).some((m) => /jury/.test(m.text)));
  assert.ok(standing.of('city-hall') > 0); // the defendant is a city-hall citizen; the record held for them
  const card = h.reportCard();
  assert.equal(card.system, 'courthouse');
  assert.equal(card.retry.length, 0);
});

test('courthouse: an unbuilt record goes against, with the misses named as retry targets', () => {
  const { citizens, standing } = rig();
  const court = new Courthouse({ citizens, standing });
  const h = court.open('lease-on-troost', 7);
  h.run(h.engine.steps.map((s) => 1 - s.answer));
  const o = h.close();
  assert.equal(o.band, 'against');
  const card = h.reportCard();
  assert.equal(card.retry.length, h.engine.steps.length);
  assert.match(reportText(card), /Retry targets/);
});

test('courthouse: all three cases empanel and close', () => {
  const { citizens, standing } = rig();
  const court = new Courthouse({ citizens, standing });
  for (const c of CASES) {
    const h = court.open(c.id, 99);
    h.run(h.engine.steps.map((s) => s.answer));
    assert.equal(h.close().band, 'for-the-citizen', c.id);
  }
  assert.equal(court.heard.length, 3);
});

// ---------- barbershop ----------
test('barbershop: a read consultation and a full service grade high, and the corridor remembers', () => {
  const { citizens, standing } = rig();
  const shop = new KC3DBarbershop({ citizens, standing });
  const opened = shop.openShift({ day: 1, seed: 5 });
  assert.ok(opened.queue.length >= 4);
  assert.equal(citizens.participants('barbershop').length, opened.queue.length);
  while (shop.current) {
    const c = shop.current;
    assert.equal(shop.consult(c.wants).matched, true);
    const r = shop.serveCurrent(fullServicePlan(c.wants));
    assert.equal(r.finished, true);
    assert.ok(r.grade >= 85, 'grade ' + r.grade);
  }
  const { day } = shop.closeShift();
  assert.equal(day.band, 'chair-master');
  assert.ok(standing.of(SHOP.district) > 0);
  const card = shop.reportCard();
  assert.equal(card.system, 'barbershop');
  assert.ok(card.decisions.length >= opened.queue.length * 2);
});

test('barbershop: a misread consultation cannot be saved by perfect chair work', () => {
  const { citizens, standing } = rig();
  const shop = new KC3DBarbershop({ citizens, standing });
  shop.openShift({ day: 1, seed: 5 });
  const c = shop.current;
  const wrong = c.wants === 'mid_fade' ? 'low_taper' : 'mid_fade';
  assert.equal(shop.consult(wrong).matched, false);
  const r = shop.serveCurrent(fullServicePlan(c.wants));
  assert.ok(r.grade < 85, 'grade ' + r.grade);
});

// ---------- works yard ----------
test('works yard: a centred load inside the window completes and pays standing in the district served', () => {
  const { citizens, standing } = rig();
  const yard = new KC3DWorksYard({ citizens, standing });
  const crew = yard.musterCrew(7);
  assert.equal(crew.length, 2);
  assert.equal(citizens.participants('works-yard').length, 2);
  const plan = yard.plan('gravel', [4, 4, 4]);
  assert.equal(plan.balance, 0);
  const r = yard.runJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  assert.equal(r.result, 'completed');
  assert.equal(r.arriveHour, 7.4);
  assert.equal(standing.of('city-hall'), 4);
});

test('works yard: soft ground and a badly distributed load fail the job and cost standing', () => {
  const { citizens, standing } = rig();
  const yard = new KC3DWorksYard({ citizens, standing });
  yard.musterCrew(7);
  const r = yard.runJob({ siteId: 'river-pad', materialId: 'soil', units: [0, 0, 9], routeId: 'grand-north', departHour: 10 });
  assert.equal(r.result, 'failed');
  assert.match(r.problems.join(' '), /soft ground/i);
  assert.equal(standing.of('river-market'), -3);
});

test('works yard: wear becomes a defect, a defect holds the truck, maintenance clears it', () => {
  const { citizens, standing } = rig();
  const yard = new KC3DWorksYard({ citizens, standing });
  yard.musterCrew(7);
  for (let i = 0; i < 4; i++) yard.runJob({ siteId: 'depot', materialId: 'gravel', units: [0, 0, 9], routeId: 'main-direct', departHour: 7 });
  const found = yard.inspect();
  assert.ok(found.some((f) => f.system === 'hoist'), JSON.stringify(found));
  const held = yard.runJob({ siteId: 'depot', materialId: 'gravel', units: [4, 4, 4], routeId: 'main-direct', departHour: 7 });
  assert.equal(held.result, 'hold');
  yard.maintainDay(['hoist']);
  assert.equal(yard.week.defects.length, 0);
});

// ---------- rec swim ----------
test('rec swim: cover cannot be honestly ticked before the guard is called out', () => {
  const { citizens, standing } = rig();
  const swim = new KC3DRecSwim({ citizens, standing });
  swim.drawSwimmers(3);
  swim.planSession({ set: 'recovery', drill: 'posture' });
  assert.equal(swim.check('cover').ok, false);
  assert.equal(swim.callCover().ok, true);
  assert.equal(swim.check('cover').ok, true);
});

test('rec swim: a full checklist swims the set and moves district standing', () => {
  const { citizens, standing } = rig();
  const swim = new KC3DRecSwim({ citizens, standing });
  const swimmers = swim.drawSwimmers(3);
  assert.equal(swimmers.length, 3);
  swim.planSession({ set: 'recovery', drill: 'posture' });
  swim.callCover();
  for (const id of ['cover', 'ready', 'lane', 'plan', 'buddy']) swim.check(id);
  const rec = swim.runSession(0.9);
  assert.equal(rec.ended, 'complete');
  assert.ok(rec.yards > 0);
  assert.ok(standing.of(REC.district) > 0);
});

test('rec swim: a missed critical check ends the session on the deck — a checklist save, credited', () => {
  const { citizens, standing } = rig();
  const swim = new KC3DRecSwim({ citizens, standing });
  swim.drawSwimmers(3);
  swim.planSession({ set: 'recovery', drill: 'catch' });
  swim.check('lane'); swim.check('plan'); // cover and ready never worked
  const rec = swim.runSession(0.9);
  assert.equal(rec.ended, 'deck');
  assert.match(rec.reason, /Critical safety check missed/);
  assert.equal(standing.of(REC.district), 2); // the save is credited, not punished
});

// ---------- report cards ----------
test('report cards: band, retry list, and a telemetry-schema export', () => {
  const card = jobReport({
    system: 'works-yard', title: 'Test week', district: 'west-bottoms',
    decisions: [{ label: 'a', ok: true }, { label: 'b', ok: false, note: 'late' }],
    costs: [{ label: 'Time', amount: 2, unit: 'hours' }],
    result: { band: 'working-week' },
  });
  assert.equal(card.schema, 'blueback-simkit-1');
  assert.deepEqual(card.retry, [{ label: 'b', note: 'late' }]);
  const snap = reportExport(card, new EventBus());
  assert.equal(snap.schema, 'blueback-simkit-1');
  assert.equal(snap.meta.report.title, 'Test week');
});

// ---------- tunnels ----------
test('tunnels: every entry names a host building and a basement, and floor routes resolve to real pages', () => {
  assert.equal(TUNNELS.length, 5);
  for (const t of TUNNELS) {
    assert.ok(t.hostBuilding.name && t.hostBuilding.street, t.id);
    assert.ok(t.basement.name && t.basement.descent.length >= 3 && t.basement.passage && t.basement.signage, t.id);
    assert.ok(t.carry.includes('standing'), t.id);
    if (t.toGame.route.kind === 'floor') assert.ok(existsSync(join('axiom0-casino/floor', t.toGame.route.href)), t.id + ' -> ' + t.toGame.route.href);
    else assert.match(t.toGame.route.href, /^https:\/\//);
  }
});

test('tunnels: the passage only opens at the bottom of the stairs', () => {
  const s = new CitizenStanding({});
  const run = new TunnelRun(TUNNELS[0], { standing: s });
  assert.throws(() => run.enter(), /descend first/);
  assert.equal(run.look().stage, 'street');
  let look;
  while (!run.atPassage) look = run.descend();
  assert.match(look.text, /service door/);
});

test('tunnels: standing round-trips — the citizen who comes home is the one who left', () => {
  const s = new CitizenStanding({});
  s.apply({ district: '35th-prospect', delta: 22, source: 'barbershop', reason: 'A good week on Troost.' });
  s.apply({ district: 'city-hall', delta: -4, source: 'courthouse', reason: 'A hard case.' });
  const run = new TunnelRun(TUNNELS[3], { standing: s });
  while (!run.atPassage) run.descend();
  const { url, packet } = run.enter();
  assert.match(url, /^truthave\.html#carry=/);
  const decoded = decodeCarry(url.split('#carry=')[1]);
  assert.deepEqual(decoded, packet);
  const home = TunnelRun.comeHome(decoded);
  assert.deepEqual(home.standing.journal, s.journal);
  assert.equal(home.standing.of('35th-prospect'), 22);
  assert.equal(encodeCarry(packet), url.split('#carry=')[1]);
});

test('tunnels: the mountain door is honest about its return', () => {
  const t = TUNNELS.find((x) => x.id === 'stone-lodge-cellar');
  assert.equal(t.returnVia, 'lobby');
  assert.match(t.returnNote, /no basement of its own yet/);
  for (const other of TUNNELS.filter((x) => x.id !== t.id)) assert.equal(other.returnVia, 'same-basement', other.id);
});

// ---------- hub ----------
test('hub: one standing, one citizenry, ambience on the side of the deck', async () => {
  const { KC3DSimKit } = await F('kc3d-simkit.js');
  const hub = new KC3DSimKit();
  assert.equal(hub.barber.standing, hub.standing);
  assert.equal(hub.court.citizens, hub.citizens);
  assert.equal(hub.swim.citizens, hub.citizens);
  const beat = hub.ambience.next();
  assert.ok(beat.line && beat.runway);
  const go = hub.goTunnel('courthouse-basement');
  assert.match(go.url, /^court-3d\.html#carry=/);
  assert.equal(go.returnVia, 'same-basement');
});

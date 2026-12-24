import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir = mkdtempSync(join(tmpdir(), 'ug-'));
writeFileSync(join(dir, 'core.mjs'), readFileSync('axiom0-casino/floor/underground-core.js', 'utf8'));
const U = await import(pathToFileURL(join(dir, 'core.mjs')).href);
const {roster, Court, COURT_STAFF, World, Expedition, buildCave, COUNCIL, STAFF, LEVELS, MANOR, APEX, OFFENCES, BILL_KINDS} = U;

test('the city: ten depth levels, a ten-floor manor and the Apex, twelve council seats in six districts', () => {
  assert.equal(LEVELS.length, 10); assert.equal(MANOR.length, 10); assert.match(APEX.depth, /6 FEET BELOW 6 FEET/); assert.equal(COUNCIL.length, 12);
  for (let d = 1; d <= 6; d++) assert.equal(COUNCIL.filter((c) => c.district === d).length, 2); assert.ok(STAFF.some((s) => s.id === 'mayor' && s.name === 'HOWARD'));
});
test('agents live on schedules and keep memories that spread by gossip', () => {
  const w = new World(5); const seen = new Set(); for (let h = 0; h < 48; h++) { w.tick(60); seen.add(w.agents.mayor.place); }
  assert.ok(seen.size >= 4, 'the Mayor moves around: ' + [...seen]); assert.ok(w.agents.bartender.mem.length >= 1);
  const before = Object.values(w.agents).reduce((n, a) => n + a.mem.length, 0); for (let h = 0; h < 72; h++) w.tick(60); const after = Object.values(w.agents).reduce((n, a) => n + a.mem.length, 0); assert.ok(after > before, 'gossip adds memories');
  assert.match(w.talk('clerk', 'what do you remember about votes?'), /minutes|vote|signature/i);
});
test('council: majority passes, mayor signs or vetoes, override needs nine, executive orders skip the vote', () => {
  const w = new World(9); const b = w.council.propose('lamps'); w.council.vote(b); assert.equal(b.votes.length, 12); assert.ok(['passed', 'failed'].includes(b.status));
  const w2 = new World(11); let passed = null; for (const k of Object.keys(BILL_KINDS)) { const x = w2.council.propose(k); w2.council.vote(x); if (x.status === 'passed') { passed = x; break; } }
  if (passed) { w2.council.mayor(passed, 'veto'); assert.equal(passed.status, 'vetoed'); w2.council.override(passed); assert.ok(['law', 'vetoed'].includes(passed.status)); if (passed.status === 'law') assert.ok(passed.yes >= 9); }
  const w3 = new World(2); w3.council.executive('curfew'); assert.equal(w3.policy.curfew, true); assert.ok(w3.agents.c4.mem.some((m) => /without a vote/.test(m.text))); assert.ok(w3.council.minutes.at(-1).includes('EXECUTIVE ORDER'));
});
test('justice: platform referrals land in the jail, long sentences in the prison, the monitor reports and alerts, time served releases', () => {
  const w = new World(4); const m0 = w.justice.monitor(); assert.ok(m0.jail.length + m0.prison.length >= 5); assert.ok(m0.prison.every((p) => p.cell >= 1 && p.cell <= 40));
  const p = w.justice.arrest('Test Person', 'harass'); assert.equal(p.facility, 'jail'); assert.match(p.offence.name, /Platform referral/); w.justice.sentence(p.id, 120); assert.equal(p.facility, 'prison');
  w.tick(60 * 24); assert.ok(w.justice.monitor().alerts.some((a) => a.kind === 'overdue'), 'an overdue welfare check is flagged'); w.justice.welfareCheck(p.id); assert.ok(!w.justice.monitor().alerts.some((a) => a.id === p.id && a.kind === 'overdue'));
  const q = w.justice.arrest('Short Stay', 'spam'); w.justice.sentence(q.id, 1); w.tick(60 * 24 * 2); assert.equal(q.status, 'released'); assert.ok(m0.cams && w.justice.monitor().capacity.jail[1] === 24);
});
function autopilot(e, i) { const k = e.seg.kind; const inp = {fwd: 1, side: 0, pose: 'stand', lamp: 'white', sprint: false, act: false, rope: null};
  if (['crawl', 'squeeze'].includes(k)) inp.pose = 'crawl'; if (k === 'pendulum') inp.pose = 'crouch'; if (k === 'spikes' || k === 'pitfall' || k === 'netsnare') inp.side = 1; if (k === 'snare') inp.struggle = 12; if (k === 'lasers' && e.s > 8) e.gadget('emp'); if (k === 'netsnare') inp.slash = 1; if (k === 'thinice' || k === 'sump') inp.sprint = true; if (k === 'rockfall' && e.rocks) { const r = e.rocks.find((q) => q.state !== 'shattered' && Math.abs(q.s - e.s) < 8); if (r) inp.side = r.x >= e.x ? -1 : 1; } if (k === 'stalag') inp.pose = 'crouch'; if (k === 'bats') inp.lamp = 'red'; if (k === 'vault') { inp.lamp = 'red'; inp.pose = 'crouch'; if (e.s > 16 && !e.ledger) { inp.fwd = 0; inp.act = true; } }
  if (k === 'shaft') inp.rope = e.battery > 45 ? 'drill' : 'kick'; if (e.sick > 40 && e.items.medkit) e.use('medkit'); if (e.battery < 20 && e.items.battery) e.use('battery'); if (!e.repel && e.items.repel && ['spiders', 'fleas'].includes(k)) e.use('repel'); return inp; }
test('the ledger run: nineteen-plus segments, every hazard kind, an autopilot with sense wins most runs; one with none fails', () => {
  const kinds = new Set(); for (let s = 1; s <= 30; s++) buildCave(s).forEach((x) => kinds.add(x.kind)); for (const k of ['crawl', 'squeeze', 'mud', 'wade', 'drip', 'stalag', 'bats', 'spiders', 'fleas', 'shaft', 'ice', 'falls', 'vault', 'pendulum', 'spikes', 'snare', 'pitfall', 'netsnare', 'lasers', 'thinice', 'rockfall', 'sump']) assert.ok(kinds.has(k), k);
  let wins = 0; const N = 12; for (let s = 1; s <= N; s++) { const e = new Expedition({seed: s}); for (let t = 0; t < 60 * 900 && !e.over; t++) e.update(1 / 30, autopilot(e, s)); assert.ok(e.over, 'run ends'); assert.ok(Number.isFinite(e.battery) && Number.isFinite(e.sick)); if (e.won) { wins++; assert.ok(e.ledger); } }
  assert.ok(wins >= 6, 'sensible play wins ' + wins + ' of ' + N);
  const f = new Expedition({seed: 3}); for (let t = 0; t < 60 * 900 && !f.over; t++) f.update(1 / 30, {fwd: 1, pose: 'stand', lamp: 'white', sprint: true, rope: 'drill'}); assert.ok(f.over && !f.won, 'reckless play does not win'); assert.match(f.why, /stuck 6 feet below 6 feet|booked|cave won/i);
});
test('bites make you sick and sickness can strand you', () => { const e = new Expedition({seed: 1}); for (let i = 0; i < 12; i++) e.bite('spider', 16); assert.ok(e.sick >= 100 || e.bites > 0); e.sick = 100; e.update(0.1, {}); assert.ok(e.over && !e.won && /stuck 6 feet below 6 feet/.test(e.why)); });

test('roster lists everyone held: why, sentence, days left; the court has staff, a jury of twelve, and the judge rules', () => {
  const w = new World(8); const r = U.roster(w); assert.ok(r.rows.length >= 5); for (const x of r.rows) { assert.ok(x.why && x.facility && x.cell > 0); assert.ok(x.daysLeft >= 0); } assert.match(r.text, /day\(s\) left/);
  for (const id of U.COURT_STAFF) assert.ok(w.agents[id], id); assert.ok(U.COURT_STAFF.length >= 7);
  const p = w.justice.arrest('Case Subject', 'fraud'); const c = w.court.file(p.id); assert.ok(c); w.court.trial(c); assert.equal(c.jury.length, 12); assert.ok(['GUILTY', 'NOT GUILTY', 'HUNG'].includes(c.verdict));
  const tr = w.court.transcript.map((t) => t.who); for (const who of ['BAILIFF', 'PROSECUTOR', 'PUBLIC DEFENDER', 'COURT REPORTER', 'JURY FOREPERSON']) assert.ok(tr.includes(who), who);
  c.verdict = 'GUILTY'; c.stage = 'verdict'; w.court.rule(c, { sentence: 'prison', days: 60 }); assert.equal(c.stage, 'closed'); assert.equal(p.facility, 'prison'); assert.equal(p.sentenced, 60);
  const q = w.justice.arrest('Overruled', 'spam'); const d = w.court.file(q.id); w.court.trial(d); d.verdict = 'GUILTY'; d.stage = 'verdict'; w.court.rule(d, { overrule: true }); assert.equal(d.judgeOverrode, true); assert.equal(q.status, 'released'); assert.ok(w.court.cases.length >= 2);
  const z = w.justice.arrest('Banish Me', 'trespass'); const e = w.court.file(z.id); e.stage = 'verdict'; e.verdict = 'GUILTY'; w.court.rule(e, { sentence: 'banish' }); assert.equal(z.status, 'released'); assert.ok(w.court.bench().staff.length >= 7);
});

test('execution rooms: five dispatch rooms, judge schedules, last appeal can commute, the Warden carries it out, the roster drops them', () => {
  assert.equal(Object.keys(U.DISPATCH).length, 6); assert.ok(U.DISPATCH.bull);
  const w = new World(12); const p = w.justice.arrest('Condemned Test', 'arson'); const c = w.court.file(p.id); c.stage = 'verdict'; c.verdict = 'GUILTY'; w.court.rule(c, { sentence: 'execute', method: 'trapdoor' });
  const o = w.rooms.queue[0]; assert.ok(o && o.method === 'trapdoor' && p.status === 'condemned'); assert.ok(!U.roster(w).rows.some((r) => r.name === 'Condemned Test'));
  const q = w.justice.arrest('Spared Test', 'assault'); const d = w.court.file(q.id); d.stage = 'verdict'; d.verdict = 'GUILTY'; w.court.rule(d, { sentence: 'execute', method: 'ice' }); const o2 = w.rooms.queue.find((x) => x.pid === q.id); w.rooms.appeal(o2, true); assert.equal(q.status, 'held'); assert.equal(q.facility, 'prison');
  w.rooms.carryOut(o); assert.equal(p.status, 'executed'); assert.equal(w.rooms.done.length, 2); assert.ok(w.court.transcript.some((x) => x.who === 'WARDEN'));
});

test('traps: pendulum hits a standing player in its path, a crouch passes; spikes telegraph then hit; the snare is escaped by struggling', () => {
  const P = new U.PendulumTrap(); let hits = 0; for (let t = 0; t < 8; t += 0.02) P.update(0.02, t, {x: 0, pose: 'stand'}, () => hits++); assert.ok(hits >= 2);
  const Q = new U.PendulumTrap(); let h2 = 0; for (let t = 0; t < 8; t += 0.02) Q.update(0.02, t, {x: 0, pose: 'crouch'}, () => h2++); assert.equal(h2, 0);
  const S = new U.SpikeTrap({s0: 0, s1: 5}); let dmg = 0, ticks = 0; for (let i = 0; i < 100; i++) S.update(0.02, {s: 2, x: 0}, (d) => (dmg += d), () => ticks++); assert.equal(ticks, 1); assert.equal(dmg, 50);
  const S2 = new U.SpikeTrap({s0: 0, s1: 5}); let d2 = 0; for (let i = 0; i < 100; i++) S2.update(0.02, {s: 2, x: S2.state === 'IDLE' ? 0 : 1.2}, (d) => (d2 += d)); assert.equal(d2, 0);
  const R = new U.RestraintTrap(); R.capturePlayer(); let free = 0, dd = 0; for (let i = 0; i < 400 && R.isCaptured; i++) { if (i % 10 === 0) R.applyStruggleInput(12); R.update(0.02, (d) => (dd += d), () => free++); } assert.equal(free, 1);
});

test('covered pit: drops whoever steps on it, resets after its delay, and is missed by stepping aside', () => {
  const T = new U.PitTrap({ s0: 0, s1: 5 }); let d = 0; for (let i = 0; i < 20; i++) T.update(0.02, { s: 2, x: 0 }, (x) => (d += x)); assert.equal(d, 40); assert.equal(T.triggered, true); for (let i = 0; i < 300; i++) T.update(0.02, { s: 9, x: 0 }, () => {}); assert.equal(T.triggered, false);
  const U2 = new U.PitTrap({ s0: 0, s1: 5 }); let d2 = 0; for (let i = 0; i < 50; i++) U2.update(0.02, { s: 2, x: 1.3 }, (x) => (d2 += x)); assert.equal(d2, 0);
});

test('net snare: stepping in hoists the player and raises an alarm; four slashes cut free; stepping aside misses it', () => {
  const N = new U.NetSnareTrap({ s0: 0, s1: 5 }); let alarm = 0; N.update(0.02, { s: 2, x: 0 }, (a) => (alarm = a)); assert.equal(N.triggered, true); assert.equal(alarm, 3);
  assert.equal(N.slash(0.25), false); N.slash(0.25); N.slash(0.25); assert.equal(N.slash(0.25), true); assert.equal(N.triggered, false);
  const M = new U.NetSnareTrap({ s0: 0, s1: 5 }); M.update(0.02, { s: 2, x: 1.3 }, () => assert.fail('missed')); assert.equal(M.triggered, false);
});

test('laser grid: a standing player trips it, a cloak or EMP passes, a well-timed crawl can slip the gap', () => {
  const G = new U.LaserGrid({ s0: 0, s1: 5 }); let trips = 0; G.update(0.02, { s: 2, pose: 'stand' }, false, () => trips++); assert.equal(trips, 1);
  const C = new U.LaserGrid({ s0: 0, s1: 5 }); let c = 0; for (let i = 0; i < 100; i++) C.update(0.02, { s: 2, pose: 'stand' }, true, () => c++); assert.equal(c, 0);
  const E = new U.LaserGrid({ s0: 0, s1: 5 }); E.emp(5); let e = 0; for (let i = 0; i < 100; i++) E.update(0.02, { s: 2, pose: 'stand' }, false, () => e++); assert.equal(e, 0); for (let i = 0; i < 400; i++) E.update(0.02, { s: 9, pose: 'stand' }, false, () => {}); assert.equal(E.active, true);
  const K = new U.LaserGrid({ s0: 0, s1: 5 }); let free = 0; for (let i = 0; i < 400; i++) { let hit = 0; K.update(0.02, { s: 2, pose: 'crawl' }, false, () => hit++); if (!hit && K.alarm <= 0) free++; } assert.ok(free > 0);
});

test('gadget belt: four gadgets on cooldowns; EMP stops the grid, cloak lasts 4.5 s, lure quiets noise, grapple pulls you forward', () => {
  const B = new U.GadgetBelt(); assert.equal(B.gadgets.length, 4); assert.equal(B.activate('cloak'), true); assert.equal(B.cloaked, true); assert.equal(B.activate('cloak'), false); B.update(4.6); assert.equal(B.cloaked, false); B.update(10); assert.equal(B.ready('cloak'), true);
  const e = new Expedition({ seed: 4 }); assert.equal(e.gadget('lure'), true); assert.equal(e.gadget('lure'), false); const s0 = e.s; e.gadget('grapple'); assert.ok(e.s > s0); e.gadget('emp'); assert.equal(e.grid.active, false);
});

test('ice sheet: cracks under weight, breaks past the grace window and drops you in the water, refreezes; a quick sprint crosses', () => {
  const I = new U.IceSheetTrap({ s0: 0, s1: 5 }); let falls = 0; for (let i = 0; i < 120; i++) I.update(0.02, { s: 2, grounded: true }, () => falls++); assert.equal(falls, 1); assert.equal(I.status, 'broken'); for (let i = 0; i < 400; i++) I.update(0.02, { s: 9, grounded: true }, () => {}); assert.equal(I.status, 'intact');
  const J = new U.IceSheetTrap({ s0: 0, s1: 5 }); let f2 = 0; for (let i = 0; i < 50; i++) J.update(0.02, { s: 2, grounded: true }, () => f2++); for (let i = 0; i < 50; i++) J.update(0.02, { s: 9, grounded: true }, () => f2++); assert.equal(f2, 0);
  const K = new U.IceSheetTrap({ s0: 0, s1: 5 }); let f3 = 0; for (let i = 0; i < 200; i++) K.update(0.02, { s: 2, grounded: false }, () => f3++); assert.equal(f3, 0);
});

test('stalactites: tremor warns, then it falls and hits only whoever stays under it; it regrows', () => {
  const H = new U.StalactiteHazard({ s: 5, x: 0 }); let hits = 0; for (let i = 0; i < 200; i++) H.update(0.02, { s: 5, x: 0 }, () => hits++); assert.equal(hits, 1); assert.equal(H.state, 'shattered'); for (let i = 0; i < 400; i++) H.update(0.02, { s: 40, x: 0 }, () => {}); assert.equal(H.state, 'idle');
  const G = new U.StalactiteHazard({ s: 5, x: 0 }); let h2 = 0; for (let i = 0; i < 200; i++) G.update(0.02, { s: 5, x: i < 20 ? 0 : 1.4 }, () => h2++); assert.equal(h2, 0);
});

test('bat swarm: loud walking wakes the roost and inverts steering; quiet passage and the Sonic Lure rules hold', () => {
  const B = new U.BatSwarm({ s: 5 }); B.update(0.02, { s: 5 }, false); assert.equal(B.mode, 'swarming'); assert.equal(B.disoriented, true); for (let i = 0; i < 300; i++) B.update(0.02, { s: 5 }, false); assert.equal(B.disoriented, false); assert.ok(['scattering', 'gone'].includes(B.mode));
  const Q = new U.BatSwarm({ s: 5 }); for (let i = 0; i < 100; i++) Q.update(0.02, { s: 5 }, true); assert.equal(Q.mode, 'roosting');
  const e = new Expedition({ seed: 6 }); e.i = e.cave.findIndex((x) => x.kind === 'bats'); if (e.i < 0) { e.cave[1] = { ...e.cave[1], kind: 'bats', L: 40 }; e.i = 1; } e.update(0.02, { fwd: 0, lamp: 'red' }); assert.ok(e.bat); e.gadget('lure'); assert.equal(e.bat.disoriented, true);
});

test('orbit bay: lunar gravity jumps higher and drifts, vents shove a floating player off the deck, grapple reels back', async () => {
  writeFileSync(join(dir, 'orbit.mjs'), readFileSync('axiom0-casino/floor/orbit-core.js', 'utf8')); const O = await import(pathToFileURL(join(dir, 'orbit.mjs')).href);
  const a = new O.OrbitBay(); a.jump(); let ma = 0; for (let i = 0; i < 100; i++) { a.update(0.02); ma = Math.max(ma, a.p.y); }
  const b = new O.OrbitBay(); b.toggleMagBoots(); b.jump(); let mb = 0; for (let i = 0; i < 300; i++) { b.update(0.02); mb = Math.max(mb, b.p.y); } assert.ok(mb > ma, 'lunar jump is higher');
  const c = new O.OrbitBay(); c.toggleMagBoots(); c.p = { x: -3.4, y: 1.2, z: -8 }; c.v = { x: 0, y: 0, z: 0 }; c.vents[0].c = 0.1; let moved = 0; for (let i = 0; i < 30; i++) { c.p.y = 1.2; c.update(0.02); moved = c.v.x; } assert.ok(moved > 0, 'vent pushed ' + moved);
  const d = new O.OrbitBay(); d.p = { x: 6, y: 0.5, z: 0 }; assert.equal(d.grapple(), true); assert.ok(d.v.x < 0);
});

test('crawlspace: standing input in a crawl or squeeze segment is forced into a crawl at crawl speed', () => {
  const e = new Expedition({ seed: 2 }); e.i = e.cave.findIndex((x) => x.kind === 'crawl'); e.s = 0; e.update(1, { fwd: 1, pose: 'stand' }); assert.equal(e.pose, 'crawl'); assert.equal(e.forcedCrawl, true); assert.ok(e.s > 0.5 && e.s <= 0.95, 'crawl speed ' + e.s);
});

test('flooded sump: swimming through drains oxygen but a healthy swimmer makes it; dawdling or fever drowns; air recovers on the far ledge', () => {
  const run = (sick) => { const e = new Expedition({ seed: 2 }); e.i = e.cave.findIndex((x) => x.kind === 'sump'); if (e.i < 0) { e.cave[1] = { ...e.cave[1], kind: 'sump', L: 40 }; e.i = 1; } e.s = 6; e.sick = sick; let minO = 100; for (let i = 0; i < 30 * 12 && e.seg.kind === 'sump'; i++) { e.update(1 / 30, { fwd: 1, lamp: 'red', sprint: true }); minO = Math.min(minO, e.oxygen); } return { e, minO }; };
  const ok = run(0); assert.ok(ok.minO > 0 && ok.minO < 100 && ok.e.hp > 90, 'made it with ' + ok.minO);
  const bad = new Expedition({ seed: 2 }); bad.i = bad.cave.findIndex((x) => x.kind === 'sump'); if (bad.i < 0) { bad.cave[1] = { ...bad.cave[1], kind: 'sump', L: 40 }; bad.i = 1; } bad.s = 10; for (let i = 0; i < 30 * 12; i++) bad.update(1 / 30, { fwd: 0, lamp: 'red' }); assert.ok(bad.oxygen <= 0 && bad.hp < 100);
});

test('sump currents and eels: a current pushes a plain swimmer back, a sprint breaks through; an eel shock stuns and costs oxygen', () => {
  const mk = () => { const e = new Expedition({ seed: 2 }); e.cave[1] = { ...e.cave[1], kind: 'sump', L: 40 }; e.i = 1; e.s = 13; return e; };
  const a = mk(); for (let i = 0; i < 60; i++) a.update(1 / 30, { fwd: 1, lamp: 'red' }); assert.ok(a.s < 13.6, 'barely moves ' + a.s);
  const b = mk(); for (let i = 0; i < 60; i++) b.update(1 / 30, { fwd: 1, lamp: 'red', sprint: true }); assert.ok(b.s > 15, 'sprint breaks through ' + b.s);
  const E = new U.CaveEel({ s: 5, x: 0 }); let shocks = 0; for (let i = 0; i < 400; i++) E.update(0.02, { s: 5 + Math.cos(E.t * 1.4) * 1.8, x: Math.sin(E.t * 1.4) * 1.2 }, () => shocks++); assert.ok(shocks >= 2);
});
test('the Council meets and speaks by itself: real debate from focus and temper, the real roll call, the Mayor still decides', async () => {
  const { World, councilSession, COUNCIL } = await import(pathToFileURL(join(dir, 'core.mjs')).href);
  const w = new World(7), r = councilSession(w, 'curfew');
  assert.equal(r.bill.kind, 'curfew'); assert.ok(r.lines.length >= 8); assert.equal(r.lines[0].role, 'CHAIR');
  const names = new Set(COUNCIL.map((c) => c.name)), spoke = r.lines.filter((l) => names.has(l.who)); assert.ok(spoke.length >= 4, 'members debate');
  for (const l of spoke) { const c = COUNCIL.find((x) => x.name === l.who), pro = c.focus.includes('safety'), con = ['arts', 'commerce'].some((t) => c.focus.includes(t)) && !pro; if (con) assert.match(l.text, /no|not|down/i, l.who + ' against'); }
  assert.ok(r.bill.votes.length === 12 && ['passed', 'failed'].includes(r.bill.status), 'the vote is the real vote');
  assert.match(r.lines.at(-1).text, new RegExp(`${r.bill.yes} yes, ${r.bill.no} no`)); assert.notEqual(r.bill.status, 'law', 'only the Mayor signs');
  const again = councilSession(w); assert.notEqual(again.bill.kind, r.bill.status === 'passed' ? 'curfew' : '__', 'a passed item is not brought back');
});

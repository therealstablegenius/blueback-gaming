import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// The floor folder is CommonJS by package.json, so load these browser modules as ES modules from their text.
const esm = f => import('data:text/javascript;base64,' + Buffer.from(readFileSync(new URL(f, import.meta.url))).toString('base64'));
const { COURSES } = await esm('./axiom0-casino/floor/institute-catalog.js');
const { TESTS } = await esm('./axiom0-casino/floor/institute-tests.js');

test('every Institute course has a practice test, and every question is well formed', () => {
  for (const c of COURSES) {
    const bank = TESTS[c.id];
    assert.ok(bank && bank.length >= 3, c.id + ' needs at least 3 questions');
    for (const q of bank) {
      assert.equal(q.choices.length, 4, c.id + ': ' + q.q);
      assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < 4, c.id + ' answer index');
      assert.equal(new Set(q.choices).size, 4, c.id + ' duplicate choices: ' + q.q);
      assert.ok(q.why && q.src, c.id + ' explanation and source');
    }
  }
  assert.deepEqual(Object.keys(TESTS).sort(), COURSES.map(c => c.id).sort(), 'no banks for unknown courses');
});

test('the human body explorer ships every system model it lists, with the BodyParts3D credit', () => {
  const dir = new URL('./axiom0-casino/floor/anatomy/', import.meta.url);
  const m = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8'));
  assert.match(m.credit, /BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4\.0 International/);
  assert.ok(m.systems.length >= 6);
  for (const s of m.systems) {
    const glb = readFileSync(new URL(s.file, dir));
    assert.equal(glb.toString('ascii', 0, 4), 'glTF', s.file);
    assert.ok(glb.length < 2_000_000, s.file + ' stays under 2 MB');
  }
  assert.ok(m.parts.length > 1000);
  assert.ok(m.parts.every(p => m.systems.some(s => s.id === p.system)), 'every structure belongs to a shipped system');
  const page = readFileSync(new URL('./axiom0-casino/floor/anatomy.html', import.meta.url), 'utf8');
  assert.match(page, /BodyParts3D/);
});

const orCore = await esm('./axiom0-casino/floor/operating-room-core.js');
const { SoftTissueMPM } = await esm('./axiom0-casino/floor/operating-room-mpm.js');

test('operating room: a scalpel stroke splits the tissue and cuts the bindings across the blade', () => {
  const f = new orCore.TissueField({ shape: 'flat', grid: 16 });
  const before = f.vertexCount;
  const split = f.cut([-1, 0, 0.05], [1, 0, 0.05], 0);
  assert.ok(split > 10, 'triangles split: ' + split);
  assert.equal(f.cuts, 1);
  assert.ok(f.vertexCount > before);
  for (let v = before; v < f.vertexCount; v++) {
    const sum = [0, 1, 2, 3].reduce((s, j) => s + f.bW[v * 4 + j], 0);
    assert.ok(Math.abs(sum - 1) < 1e-6 || sum === 0, 'weights renormalised');
    assert.ok(f.side[v] === 1 || f.side[v] === -1);
  }
  const out = new Float32Array(f.vertexCount * 3);
  f.deform(out, null, 5);
  // the two lips of the wound have moved apart, toward their own sides
  const lips = [];
  for (let v = before; v < f.vertexCount; v++) lips.push((out[v * 3 + 2] - f.rest[v * 3 + 2]) * f.side[v]);
  assert.ok(lips.every(d => d > 0.03), 'both lips retract');
});

test('operating room: the soft-tissue solver is stable, deforms under an instrument and springs back', () => {
  const f = new orCore.TissueField({ shape: 'dome', grid: 12 });
  const m = new SoftTissueMPM({ maxParticles: f.particleCount });
  for (let i = 0; i < f.particleDomain.length; i += 3) m.addParticle(f.particleDomain[i], f.particleDomain[i + 1], f.particleDomain[i + 2]);
  const drift = () => { let d = 0; for (let i = 0; i < m.particleCount * 3; i++) d = Math.max(d, Math.abs(m.pos[i] - f.particleDomain[i])); return d; };
  for (let i = 0; i < 10; i++) m.step(1e-3, 8);
  assert.ok(drift() < 1e-3, 'at rest it stays put');
  m.toolActive = true; m.toolRadius = 0.12; m.toolPos.set(f.map.toDomain(0, f.h(0, 0) - 0.05, 0)); m.toolVel.set([0, -0.3, 0]);
  for (let i = 0; i < 30; i++) { m.step(1e-3, 8); m.toolPos[1] -= 0.0024; }
  const pressed = drift();
  assert.ok(pressed > 0.03, 'the instrument presses the tissue in: ' + pressed);
  m.toolActive = false;
  for (let i = 0; i < 200; i++) m.step(1e-3, 8);
  assert.ok(Array.from(m.pos.subarray(0, m.particleCount * 3)).every(Number.isFinite), 'no blow-ups');
  assert.ok(drift() < pressed * 0.6, 'it springs back');
});

test('operating room: motion meter measures path, straightness and every procedure is wired', () => {
  const mm = new orCore.MotionMeter();
  mm.down([0, 0, 0], 0);
  for (let i = 1; i <= 10; i++) mm.move([i * 0.1, 0, 0], i * 0.05);
  mm.up();
  assert.ok(Math.abs(mm.path - 20) < 1e-6, '1 unit = 20 mm');
  assert.ok(mm.economy > 0.99, 'a straight stroke is straight');
  const page = readFileSync(new URL('./axiom0-casino/floor/operating-room.html', import.meta.url), 'utf8');
  assert.ok(!/<script(?![^>]*src)/.test(page), 'no inline scripts (CSP)');
  assert.ok(!/unpkg|importmap/.test(readFileSync(new URL('./axiom0-casino/floor/operating-room.js', import.meta.url), 'utf8')), 'uses the shared three.module.js');
  assert.ok(orCore.PROCEDURES.length >= 7 && new Set(orCore.PROCEDURES.map(p => p.id)).size === orCore.PROCEDURES.length);
  const v = orCore.vitals({ hr: 72, loss: 0, bleeds: 3 }, 10);
  assert.ok(v.loss > 0 && v.hr > 72 && v.sys < 118, 'bleeding moves the training-model vitals');
});

const ekg = await esm('./axiom0-casino/floor/ekg-core.js');

test('EKG lab: every rhythm draws, and the strips measure the way the course teaches', () => {
  for (const id of Object.keys(ekg.RHYTHMS)) {
    const s = ekg.schedule(id, 12, 3);
    for (let t = 0; t < 12; t += 0.013) assert.ok(Number.isFinite(ekg.voltage(s, t)), id);
    const a = ekg.answers(s), R = ekg.RHYTHMS[id];
    if (R.rate[1] && !a.droppedP) assert.ok(a.rate >= R.rate[0] - 12 && a.rate <= R.rate[1] + 12, `${id} rate ${a.rate}`);
  }
  const nsr = ekg.answers(ekg.schedule('nsr', 12, 5));
  assert.ok(nsr.pr >= 0.12 && nsr.pr <= 0.2 && nsr.regular && nsr.droppedP === 0, 'normal sinus');
  assert.ok(ekg.answers(ekg.schedule('avb1', 12, 5)).pr > 0.2, 'first-degree block has a long PR');
  const w = ekg.schedule('avb2i', 12, 5).beats.filter(b => b.qrs != null && b.p != null).map(b => b.pr);
  assert.ok(w[1] > w[0] && w[2] > w[1], 'Wenckebach PR lengthens');
  assert.ok(ekg.answers(ekg.schedule('avb2i', 12, 5)).droppedP >= 1, 'and then drops a beat');
  assert.ok(!ekg.answers(ekg.schedule('afib', 12, 5)).regular, 'atrial fibrillation is irregular');
  assert.ok(ekg.schedule('afib', 12, 5).beats.every(b => b.p == null), 'with no P waves');
  assert.equal(ekg.rateFrom300(4), 75);
  assert.equal(ekg.rateFromRR(0.8), 75);
});

test('EKG lab: 12-lead placement checks the standard landmarks', () => {
  const v1 = ekg.ELECTRODES.find(e => e.id === 'V1'), v2 = ekg.ELECTRODES.find(e => e.id === 'V2'), v4 = ekg.ELECTRODES.find(e => e.id === 'V4');
  assert.ok(v1.x < 50 && v2.x > 50 && v1.y === v2.y, 'V1 and V2 sit either side of the sternum at the same space');
  assert.ok(['V5', 'V6'].every(id => ekg.ELECTRODES.find(e => e.id === id).y === v4.y), 'V5 and V6 are level with V4');
  assert.ok(ekg.checkPlacement('V4', v4.x + 1, v4.y + 1).ok && !ekg.checkPlacement('V4', v1.x, v1.y).ok);
  const page = readFileSync(new URL('./axiom0-casino/floor/ekg.html', import.meta.url), 'utf8');
  assert.ok(!/<script(?![^>]*src)/.test(page), 'no inline scripts');
});

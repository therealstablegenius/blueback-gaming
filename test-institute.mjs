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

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

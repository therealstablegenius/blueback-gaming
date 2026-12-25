import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir = mkdtempSync(join(tmpdir(), 'cl-'));
writeFileSync(join(dir, 'core.mjs'), readFileSync('axiom0-casino/floor/city-life-core.js', 'utf8'));
const L = await import(pathToFileURL(join(dir, 'core.mjs')).href);

test('every apartment gets a household with people, and kids and pets exist', () => {
  const hh = L.makeHouseholds(5, 600);
  assert.equal(hh.length, 600);
  assert.ok(hh.every((h) => h.members.length >= 1 && h.family));
  assert.ok(hh.some((h) => h.members.some((m) => m.role === 'child')), 'children');
  assert.ok(hh.some((h) => h.pets.length), 'pets');
  assert.ok(hh.some((h) => h.members.some((m) => m.role === 'grandparent')), 'grandparents');
  assert.deepEqual(L.makeHouseholds(5, 50), L.makeHouseholds(5, 50), 'deterministic');
});
test('the city is never empty at any hour, and the night is quieter than the evening', () => {
  const hh = L.makeHouseholds(9, 600);
  for (let h = 0; h < 24; h++) { assert.ok(L.walkerTarget(h) >= 10); assert.ok(L.streetCast(hh, h, 1).length >= 1, 'cast at ' + h); }
  assert.ok(L.walkerTarget(4) < L.walkerTarget(18));
});
test('schedules: kids at school on weekdays, night shift works at night, small children never out alone at night', () => {
  assert.equal(L.whereIs({ role: 'child', age: 9, job: 'school' }, 10), 'school');
  assert.equal(L.whereIs({ role: 'child', age: 9, job: 'school' }, 10, true), 'home');
  assert.equal(L.whereIs({ role: 'adult', age: 30, job: 'nurse', shift: 'night' }, 23), 'work');
  assert.equal(L.whereIs({ role: 'child', age: 3, job: 'school' }, 2), 'asleep');
  assert.equal(L.whereIs({ role: 'adult', age: 30, job: 'clerk', shift: 'day' }, 11), 'work');
});
test('snapshot adds up to everyone and lights are on in the evening', () => {
  const hh = L.makeHouseholds(3, 200), n = hh.reduce((a, h) => a + h.members.length, 0);
  for (const hr of [3, 11, 19]) { const s = L.snapshot(hh, hr); assert.equal(s.home + s.street + s.work + s.school + s.asleep, n); }
  assert.ok(L.snapshot(hh, 19).lit > 0);
});

// Keep the family renderer/contact regression inside the existing root city-life gate.
import "./test-citylife-family.mjs";

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runSolarChecks } from './checks.mjs';

for (const result of runSolarChecks()) {
  test(result.name, () => assert.ok(result.pass, result.error));
}
test('pinned provenance: exact vendored module and license digests', () => {
  const read = path => readFileSync(new URL(path, import.meta.url));
  const provenance = JSON.parse(read('./vendor/provenance.json'));
  const digest = path => createHash('sha256').update(read(path)).digest('hex');
  assert.equal(provenance.licenseSpdx, 'BSD-2-Clause');
  assert.equal(digest('./vendor/solar-position.mjs'), provenance.vendoredFile.sha256);
  assert.equal(digest('./vendor/LICENSE'), provenance.licenseFile.sha256);
});

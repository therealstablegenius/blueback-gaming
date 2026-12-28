import test from 'node:test';
import assert from 'node:assert/strict';
import { phaseFromSceneDirections, approximateEarthMoonPhase } from './phase.mjs';
import { runChecks } from './checks.mjs';
for (const result of runChecks(phaseFromSceneDirections, approximateEarthMoonPhase)) {
  test(result.name, () => assert.equal(result.pass, true, result.error));
}

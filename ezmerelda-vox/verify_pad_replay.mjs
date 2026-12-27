/**
 * [STAGED / GENERATED — NOT AUTHOR'S ORIGINAL CODE]
 * Fixture & replay verifier for PAD performance director.
 */

import assert from 'node:assert/strict';
import { validateAppraisalEvent, sha256Hex } from './appraisal_contract.js';
import { createPadDirector } from './pad_director.js';

const FIXTURE_EVENTS = [
  { tick: 1, dtSec: 0.5, eventId: 'E-01', appraiserId: 'tagger:kc-crowd-v1', dp: -0.25, da: 0.45, dd: -0.15, confidence: 0.9, scarA: 0.12 },
  { tick: 2, dtSec: 0.5, eventId: 'E-02', appraiserId: 'tagger:cue-bridge-v1', dp: 0.1, da: -0.2, dd: 0.2, confidence: 1.0, scarA: 0.0 },
  { tick: 3, dtSec: 1.0, eventId: 'E-03', appraiserId: 'tagger:kc-crowd-v1', dp: -0.4, da: 0.6, dd: -0.3, confidence: 0.85, scarA: 0.2 },
];

async function runTrace(seed = 2026) {
  const director = createPadDirector({ seed, noiseAmp: 0.02 });
  const trace = [];

  for (const raw of FIXTURE_EVENTS) {
    const check = validateAppraisalEvent(raw);
    assert.equal(check.ok, true, `Invalid fixture ${raw.eventId}: ${check.errors?.join(', ')}`);

    // Attempt unapproved baseline drift — must be ignored
    const out = director.step(raw.dtSec, check.normalized, {
      commitBaseline: { approvedByHuman: false, p: -0.9, a: 0.9, d: -0.9 },
    });
    assert.equal(out.baselineCommitted, false, 'Unapproved baseline mutation must not commit');
    trace.push(out);
  }

  const digest = await sha256Hex({ seed, trace });
  return { trace, digest };
}

const runA = await runTrace(2026);
const runB = await runTrace(2026);

assert.equal(runA.digest, runB.digest, 'Replay hash mismatch under identical seed & fixture');
assert.equal(
  runA.trace.at(-1).baselineCommitted,
  false,
  'Baseline remained frozen across replay'
);

// Reject missing appraiserId
const bad = validateAppraisalEvent({ tick: 1, eventId: 'E-BAD', dp: 0, da: 0, dd: 0 });
assert.equal(bad.ok, false, 'Appraiser provenance must be required');

console.log(
  JSON.stringify(
    {
      status: 'PASS',
      eventsVerified: FIXTURE_EVENTS.length,
      replaySha256: runA.digest,
      finalPad: runA.trace.at(-1).pad,
      finalScarLambdaScale: runA.trace.at(-1).scarLambdaScale,
    },
    null,
    2
  )
);

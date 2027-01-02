import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const evidence = JSON.parse(readFileSync(new URL('./evidence.json', import.meta.url), 'utf8'));
assert.equal(evidence.schemaVersion, 1);
assert.equal(evidence.candidate.pr, 752);
assert.deepEqual(evidence.courseIds, ['NPO-101', 'TAX-101', 'TAX-201']);
assert.equal(evidence.counts.courses, 3);
assert.equal(evidence.counts.lessonsPerCourse, 9);
assert.equal(evidence.counts.questionsPerCourse, 5);
assert.equal(evidence.counts.practiceMasteryPercent, 80);
assert.equal(evidence.checks.length, 10);
for (const check of evidence.checks) {
  assert.ok(['pass', 'hold', 'reported_not_independent'].includes(check.status), check.id);
  assert.ok(check.evidence.length > 20, check.id);
}
assert.equal(evidence.releaseDecision, 'hold_draft_no_merge_no_deploy');
console.log('business-tax QA evidence: 10 checks recorded; release held as required');

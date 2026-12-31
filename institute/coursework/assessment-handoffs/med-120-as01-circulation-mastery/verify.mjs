import fs from "node:fs";
import assert from "node:assert/strict";

const root = new URL(".", import.meta.url).pathname;
const assessment = JSON.parse(fs.readFileSync(root + "assessment.json", "utf8"));
const rubric = fs.readFileSync(root + "rubric.md", "utf8");

assert.equal(assessment.assessmentId, "MED-120-AS01-CIRCULATION-MASTERY");
assert.equal(assessment.questions.length, 8);
assert.equal(assessment.mastery.requiredCorrect, 6);
assert.deepEqual(assessment.mastery.criticalItems, [1, 5]);
assert.equal(assessment.capstone.rubric.length, 5);
assert.ok(assessment.capstone.rubric.every(item => item.points === 2 && item.evidence));
assert.match(assessment.privacy, /device-local/i);
assert.match(assessment.roomSeparation, /outside/i);
assert.match(rubric, /not a clinical skills test/i);
assert.match(rubric, /Metacognitive prompts/i);
for (const q of assessment.questions) {
  assert.equal(q.choices.length, 4);
  assert.ok(q.rationale && q.remediation);
}
console.log("MED-120-AS01 verify passed: 8 items, rationales, retries, mastery, capstone, and metacognition");

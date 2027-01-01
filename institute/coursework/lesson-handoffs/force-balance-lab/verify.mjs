import fs from "node:fs";
import assert from "node:assert/strict";

const root = new URL(".", import.meta.url).pathname;
const lesson = JSON.parse(fs.readFileSync(root + "lesson.json", "utf8"));
const assessment = JSON.parse(fs.readFileSync(root + "assessment.json", "utf8"));
const narration = fs.readFileSync(root + "narration.txt", "utf8");

assert.equal(lesson.id, "BBU-STEM-017");
assert.equal(lesson.outcomes.length, 4);
assert.equal(lesson.sources.length, 2);
assert.equal(lesson.activeLab.evidenceFields.length, 8);
assert.equal(lesson.assessment.items.length, 6);
assert.equal(assessment.questions.length, 6);
assert.deepEqual(assessment.mastery.criticalItems, [1, 2]);
assert.equal(assessment.mastery.requiredCorrect, 5);
assert.equal(lesson.accessibility.keyboardPath, true);
assert.equal(lesson.accessibility.nonVisualTableAlternative, true);
assert.equal(lesson.privacy.namesEmailsTelemetry, false);
assert.match(lesson.roomSeparation || lesson.activeLab.keyboardAlternative, /outside|Tab/i);
assert.match(narration, /net force/i);
assert.match(narration, /separate practice assessment/i);
for (const q of assessment.questions) {
  assert.equal(q.choices.length, 4);
  assert.ok(q.answerIndex >= 0 && q.answerIndex < 4);
  assert.ok(q.rationale && q.remediation);
}
assert.ok(lesson.lesson.every(section => section.instruction && section.check && section.answer));
console.log("BBU-STEM-017 verify passed: outcomes, sources, lab, narration, accessibility, assessment, and privacy boundary");

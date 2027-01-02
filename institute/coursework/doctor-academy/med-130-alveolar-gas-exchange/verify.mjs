import fs from "node:fs";
import assert from "node:assert/strict";

const dir = new URL(".", import.meta.url);
const read = (name) => fs.readFileSync(new URL(name, dir), "utf8");
const lesson = JSON.parse(read("lesson.json"));
const assessment = JSON.parse(read("assessment.json"));
const narration = read("narration.txt");
const readme = read("README.md");

assert.equal(lesson.courseId, "MED-130");
assert.equal(lesson.status, "complete_lesson_reserve");
assert.equal(lesson.room.mode, "action_based_3d");
assert.equal(lesson.room.components.length, 4);
assert.equal(lesson.room.actions.length, 4);
assert.ok(lesson.room.accessibleFallback.includes("keyboard"));
assert.ok(lesson.sources.some((s) => s.url.includes("openstax.org")));
assert.ok(lesson.sources.some((s) => s.url.includes("nhlbi.nih.gov")));
assert.equal(assessment.itemCount, 6);
assert.equal(assessment.items.length, 6);
assert.equal(assessment.mastery.threshold, 5);
assert.equal(assessment.mastery.outOf, 6);
assert.ok(assessment.mastery.criticalItems.includes("MED130-04"));
for (const item of assessment.items) {
  assert.equal(item.choices.length, 4);
  assert.ok(item.answerIndex >= 0 && item.answerIndex < item.choices.length);
  assert.ok(item.rationale.length > 20);
  assert.ok(item.remediation.length > 10);
}
assert.ok(narration.includes("Step O2"));
assert.ok(narration.includes("Step CO2"));
assert.ok(narration.includes("cannot diagnose"));
assert.ok(readme.includes("not a question-and-answer room"));
assert.ok(readme.includes("patient decisions"));
assert.equal(lesson.assessment.externalToSimulator, true);
console.log("MED-130 verifier: 17 checks passed");

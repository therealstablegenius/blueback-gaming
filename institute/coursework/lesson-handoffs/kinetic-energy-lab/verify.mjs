import fs from "node:fs";
import assert from "node:assert/strict";

const dir = new URL(".", import.meta.url);
const read = (name) => fs.readFileSync(new URL(name, dir), "utf8");
const lesson = JSON.parse(read("lesson.json"));
const assessment = JSON.parse(read("assessment.json"));
const narration = read("narration.txt");
const readme = read("README.md");

assert.equal(lesson.courseId, "BBU-STEM-018");
assert.equal(lesson.status, "complete_lesson_reserve");
assert.equal(lesson.gradeBand, "6-8");
assert.equal(lesson.standards[0].code, "MS-PS3-1");
assert.equal(lesson.lab.trials.length, 5);
assert.equal(lesson.lab.trials[4].expectedJ, 18);
assert.equal(assessment.itemCount, 6);
assert.equal(assessment.items.length, 6);
assert.equal(assessment.mastery.threshold, 5);
assert.equal(assessment.mastery.outOf, 6);
assert.ok(assessment.mastery.criticalItems.includes("KE-04"));
for (const item of assessment.items) {
  assert.equal(item.choices.length, 4);
  assert.ok(item.answerIndex >= 0 && item.answerIndex < item.choices.length);
  assert.ok(item.rationale.length > 20);
  assert.ok(item.remediation.length > 10);
}
assert.ok(narration.includes("Kinetic Energy Data Lab"));
assert.ok(narration.includes("table mode"));
assert.ok(readme.includes("Student-ready lesson") || readme.includes("Student-ready lesson"));
assert.ok(readme.includes("not a vehicle, sports, engineering, or safety qualification"));
assert.ok(lesson.sources.some((url) => url.includes("nextgenscience.org")));
assert.ok(lesson.sources.some((url) => url.includes("energy.gov")));
assert.equal(lesson.assessment.externalToSimulator, true);
console.log("BBU-STEM-018 verifier: 15 checks passed");

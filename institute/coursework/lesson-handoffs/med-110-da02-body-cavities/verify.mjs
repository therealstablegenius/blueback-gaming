import fs from "node:fs";
import assert from "node:assert/strict";

const root = new URL(".", import.meta.url).pathname;
const lesson = fs.readFileSync(root + "lesson.md", "utf8");
const assessment = JSON.parse(fs.readFileSync(root + "assessment.json", "utf8"));
const narration = fs.readFileSync(root + "narration.txt", "utf8");

for (const token of [
  "MED-110-DA02",
  "dorsal",
  "ventral",
  "cranial",
  "vertebral/spinal",
  "thoracic",
  "abdominopelvic",
  "Interactive 3D action room",
  "Accessible nonvisual fallback",
  "References",
  "diagnose",
  "licensure"
]) assert.ok(lesson.toLowerCase().includes(token.toLowerCase()), "missing lesson token: " + token);

assert.equal(assessment.lessonId, "MED-110-DA02");
assert.equal(assessment.questions.length, 6);
assert.equal(assessment.mastery.requiredCorrect, 5);
assert.deepEqual(assessment.mastery.criticalItems, [1, 4]);
assert.ok(assessment.questions.every(q => q.rationale && q.choices.length === 4));
assert.match(narration, /keyboard table/i);
assert.match(narration, /not diagnosis or treatment/i);

console.log("MED-110-DA02 verify passed: cavity hierarchy, action room, fallback, assessment, transcript, and clinical boundary");

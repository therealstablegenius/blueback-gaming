import fs from "node:fs";
const lesson = JSON.parse(fs.readFileSync(new URL("./lesson.json", import.meta.url), "utf8"));
const transcript = fs.readFileSync(new URL("./narration.txt", import.meta.url), "utf8");

const assert = (condition, message) => { if (!condition) throw new Error(message); };
assert(lesson.id === "BBU-STEM-016", "course id");
assert(lesson.status === "written-reserve" && lesson.studentReady === false && lesson.publishReady === false, "fail-closed status");
assert(lesson.outcomes.length === 4, "outcomes");
assert(lesson.sources.length === 2, "sources");
assert(lesson.lesson.length === 5, "lesson sections");
assert(lesson.activeLearning.evidenceFields.length === 8, "evidence fields");
assert(lesson.assessment.items.length === 6, "assessment count");
assert(lesson.assessment.items.every((i) => i.choices.length === 4 && i.choices.includes(i.answer) && i.rationale), "assessment integrity");
assert(lesson.narration.generatedAudio === false, "audio must not be claimed");
assert(transcript.includes("normal") && transcript.includes("diffuse reflection"), "transcript coverage");
console.log("BBU-STEM-016 verify passed: structure, source list, assessment integrity, transcript, and fail-closed release flags");

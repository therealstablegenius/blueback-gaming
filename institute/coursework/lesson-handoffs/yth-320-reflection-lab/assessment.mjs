import lesson from "./lesson.json" with { type: "json" };

const requiredKeys = ["id", "prompt", "choices", "answer", "rationale", "critical"];
const valid = lesson.assessment.items.every((item) =>
  requiredKeys.every((key) => Object.hasOwn(item, key)) &&
  item.choices.length === 4 &&
  item.choices.includes(item.answer) &&
  item.rationale.length > 20
);

if (!valid || lesson.assessment.items.length !== 6) {
  throw new Error("BBU-STEM-016 assessment schema failed");
}

const critical = lesson.assessment.items.filter((item) => item.critical).map((item) => item.id);
if (critical.join(",") !== "1,4") throw new Error("critical-item gate failed");
if (lesson.assessment.mastery !== "At least 5/6 on one complete attempt, including items 1 and 4; otherwise assign remediation. This is a course practice gate, not accreditation or professional qualification.") {
  throw new Error("mastery statement drift");
}

console.log("BBU-STEM-016 assessment checks passed: 6 items, 2 critical, rationales present");
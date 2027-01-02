import fs from "node:fs";
import assert from "node:assert/strict";

const report = fs.readFileSync(new URL("./answer-key-review.md", import.meta.url), "utf8");
const evidence = JSON.parse(fs.readFileSync(new URL("./answer-key-evidence.json", import.meta.url), "utf8"));

assert.match(report, /MED-120-AS01/);
assert.match(report, /All eight answer keys/);
assert.match(report, /No answer-key defect was found/);
assert.equal(evidence.assessmentId, "MED-120-AS01-CIRCULATION-MASTERY");
assert.equal(evidence.answerKeyReview.itemsReviewed, 8);
assert.equal(evidence.answerKeyReview.itemsPassing, 8);
assert.equal(evidence.answerKeyReview.itemsWithKeyDefect, 0);
assert.equal(evidence.answerKeyReview.rationalesAligned, true);
assert.equal(evidence.answerKeyReview.remediationAligned, true);
assert.equal(evidence.answerKeyReview.criticalItemsAligned, true);
assert.equal(evidence.answerKeyReview.capstoneScoringAligned, true);
assert.equal(evidence.sourceCheck.result, "pass");
assert.equal(evidence.releaseDecision, "HOLD");
console.log("MED-120 answer-key review passed: 8/8 keys, rationales, remediation, critical gate, capstone, and source check");

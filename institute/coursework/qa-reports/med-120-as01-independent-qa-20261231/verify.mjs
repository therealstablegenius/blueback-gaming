import fs from "node:fs";
import assert from "node:assert/strict";

const root = new URL(".", import.meta.url).pathname;
const evidence = JSON.parse(fs.readFileSync(root + "qa-evidence.json", "utf8"));
const report = fs.readFileSync(root + "qa-report.md", "utf8");

assert.equal(evidence.qaId, "BBU-QA-MED-120-AS01-INDEPENDENT-20261231");
assert.equal(evidence.status, "static-pass-reserve-hold");
assert.equal(evidence.candidatePr, 731);
assert.equal(evidence.evidence.questionCount, 8);
assert.deepEqual(evidence.evidence.criticalItems, [1, 5]);
assert.equal(evidence.evidence.requiredCorrect, 6);
assert.equal(evidence.evidence.capstoneCriteria, 5);
assert.ok(Object.values(evidence.checks).every(v => v === "pass"));
assert.match(report, /static checks passed/i);
assert.match(report, /publication remains held/i);
assert.match(report, /screen-reader/i);
assert.match(evidence.mapSafety, /No map files/i);

console.log("MED-120 independent QA verify passed: 10 static gates and release hold evidence");

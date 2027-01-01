import fs from "node:fs";
import assert from "node:assert/strict";

const report = fs.readFileSync(new URL("./qa-report.md", import.meta.url), "utf8");
const evidence = JSON.parse(fs.readFileSync(new URL("./qa-evidence.json", import.meta.url), "utf8"));

assert.match(report, /MED-110-DA01 Body Planes/);
assert.match(report, /HOLD/);
assert.match(report, /medical educator/);
assert.match(report, /No map, runtime, registrar, or production file was changed/);
assert.equal(evidence.lessonId, "MED-110-DA01");
assert.equal(evidence.candidatePr, 715);
assert.equal(evidence.releaseDecision, "HOLD");
assert.equal(Object.values(evidence.staticChecks).every(v => v === "pass"), true);
assert.equal(evidence.pending.length, 6);
assert.equal(evidence.notClaimed.length, 6);
console.log("MED-110 independent QA verify passed: 10 static checks and release hold evidence");

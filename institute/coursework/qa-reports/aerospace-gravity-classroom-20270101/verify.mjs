import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const e=JSON.parse(readFileSync(new URL('./evidence.json',import.meta.url),'utf8'));
assert.equal(e.schemaVersion,1); assert.equal(e.candidate.pr,735); assert.equal(e.checks.length,7);
for(const c of e.checks){assert.ok(['pass','hold','reported_not_independent'].includes(c.status));assert.ok(c.evidence.length>20)}
assert.equal(e.releaseDecision,'hold_draft_no_merge_no_deploy');
console.log('aerospace gravity QA: 7 checks recorded; release held');

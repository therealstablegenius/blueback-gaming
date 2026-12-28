// Historical offline regression evidence; set both fixture paths explicitly.
// These assertions verify the known failing gate, not release readiness.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit } from './check-transport-provider-boundary.mjs';
const air=process.env.BLUEBACK_OFFLINE_AIR, bridge=process.env.BLUEBACK_OFFLINE_BRIDGE;
const skip=!air||!bridge?'exact offline fixture paths required':false;
let report;
const result=()=>report??=audit(air,bridge);
test('pinned repository blobs, no provider calls or records', {skip}, async()=>{
 const r=await result();
 assert.equal(r.airBlob,'68301acdbc80c753d619f699502570e1820ef1a1');
 assert.equal(r.bridgeBlob,'0cffc3f233b47930d83875464a4b907fea1ec3eb');
 assert.equal(r.actualProviderRequests,0);
 assert.equal(r.concurrency.tracks,0);
});
test('actual single-host bridge coalesces four independent adapter heaps', {skip}, async()=>{
 const r=await result();assert.equal(r.singleHostPass,true);assert.equal(r.concurrency.sameHostExclusiveLock,true);
 assert.equal(r.concurrency.mockSourceReads,1);assert.equal(r.concurrency.availableEmpty,8);
 assert.equal(r.distributedCacheProven,false);
});
test('legacy 429 deadline not honored (known failure)', {skip}, async()=>{
 const r=await result();assert.equal(r.rateLimits[0].firstStatus,503);
 assert.equal(r.rateLimits[0].mockReadsBeforeDeadline,1);assert.equal(r.rateLimits[0].pass,false);
});
test('legacy restart loses backoff (known failure, strict gate stays red)', {skip}, async()=>{
 const r=await result();assert.equal(r.rateLimits[1].mockReadsBeforeDeadline,1);
 assert.equal(r.rateLimits[1].pass,false);assert.equal(r.gatePass,false);
});

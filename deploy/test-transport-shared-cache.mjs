// Test the diagnostic harness using current checked-out adapters. The expected
// report is a shared-budget BLOCKER until a real external broker is exercised.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {audit} from './check-transport-shared-cache.mjs';
const air=process.env.BLUEBACK_AIR_TEST_MODULE||new URL('../src/kmkc-air.mjs',import.meta.url).pathname;
const rail=process.env.BLUEBACK_RAIL_TEST_MODULE||new URL('../src/kc-rail.mjs',import.meta.url).pathname;
for(const [kind,file] of [['air',air],['rail',rail]]){
 test(kind+' one heap coalesces two request clients',async()=>{
  const x=await audit(kind,file,{workerCount:1});assert.equal(x.initialAccepted,2);assert.equal(x.bridgeRequests,1);
  assert.equal(x.mockSourceReads,1);assert.equal(x.localSingleFlight,true);assert.equal(x.sharedBudgetPass,true);
 });
 test(kind+' 4 independent heaps prove broker boundary, not a provider measurement',async()=>{
  const direct=await audit(kind,file),shared=await audit(kind,file,{sharedOracle:true});
  assert.equal(direct.initialAccepted,8);assert.equal(shared.initialAccepted,8);
  assert.equal(direct.bridgeRequests,4);assert.equal(shared.bridgeRequests,4);
  assert.equal(direct.mockSourceReads,4);assert.equal(shared.mockSourceReads,1);
  assert.equal(direct.sharedBudgetPass,false);assert.equal(shared.sharedBudgetPass,true);
  assert.equal(direct.gatePass,false);
  assert.equal(direct.expiredTracks,shared.expiredTracks);assert.equal(direct.staleRejected,shared.staleRejected);
  assert.equal(direct.freshnessPass,shared.freshnessPass);
  if(process.env.BLUEBACK_EXPECT_FRESH==='yes'){
    assert.equal(shared.freshnessPass,true);assert.equal(shared.expiredTracks,0);assert.equal(shared.staleRejected,4);assert.equal(shared.gatePass,true);
  }else if(process.env.BLUEBACK_EXPECT_FRESH==='no'){
    assert.equal(shared.freshnessPass,false);assert.equal(shared.expiredTracks,4);assert.equal(shared.staleRejected,0);assert.equal(shared.gatePass,false);
  }
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {TUFT_HEIGHTS,CUTTER_FACE_OFFSET,CUTTER_BOX_Y,CUTTER_BOX_HEIGHT,RING_Y,RING_TUBE,guardClearance,guardOriginOffset,initial,latch,power,sweep,totals,selectRow} from './barber-chair-core.js';
test('three distinct exact fictional clearances and aligned ring lower envelope',()=>{
 assert.deepEqual(TUFT_HEIGHTS,[0,.038,.088,.15]);
 assert.deepEqual([1,2,3].map(guardClearance),[.038,.088,.15]);
 for(const g of [1,2,3]){
  const origin=guardOriginOffset(g);
  assert(Math.abs(origin+CUTTER_BOX_Y-CUTTER_BOX_HEIGHT/2-TUFT_HEIGHTS[g])<1e-12);
  assert(Math.abs(origin+RING_Y-RING_TUBE-TUFT_HEIGHTS[g])<1e-12);
  assert(origin+RING_Y-RING_TUBE>0);
 }
 assert.equal(CUTTER_FACE_OFFSET,.035);
});
test('unsupported grade rejected without implicit clearance',()=>{
 for(const g of [undefined,null,0,4,1.5,NaN,Infinity,'2'])assert.throws(()=>guardClearance(g),RangeError);
});
test('changing fictional clearance never alters patch state; local grade contact remains irreversible',()=>{
 const s=initial();latch(s);power(s,true);
 const before=JSON.stringify(s);for(const g of [1,2,3])guardOriginOffset(g);
 assert.equal(JSON.stringify(s),before);
 assert.equal(sweep(s,5,3).changed,0);
 assert.equal(sweep(s,0,2).changed,1);
 assert.equal(sweep(s,5,1).changed,1);
 assert.equal(sweep(s,0,3).changed,0);
 assert.equal(totals(s).short,1);
 selectRow(s,1);assert.equal(s.enabled,false);
});

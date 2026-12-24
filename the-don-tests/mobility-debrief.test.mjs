import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,createMobility,begin,stepMobility,useAux,toggleMobilityPause,mobilitySnapshot,mobilityDebrief} from '../public/the-don/mobility-core.js';
import {recordMobility,readGarden} from '../public/the-don/garden-profile.js';

test('each checkpoint is recorded once and matches actual scoring across all 522 craft/role/episode combinations',()=>{
 for(const craft of FLEET)for(const role of ['ally','don'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(craft.id,role,episode)),relief=Boolean(s.support);
  for(let i=0;i<5;i++){
   const g=s.gates[i];
   Object.assign(s.player,{x:g.x,y:g.y,z:g.z+10});
   // Accept a signal on rings 1, 2 and 5 before reaching the ring.
   if(relief&&[0,1,4].includes(i)){
    s.energy=100;s.auxCooldown=0;assert.ok(useAux(s),craft.id);
   }
   Object.assign(s.player,{x:g.x+([1,3].includes(i)?g.r+1:0),z:g.z+.01});
   stepMobility(s,.06);
   assert.equal(s.checkpoints.length,i+1);
   assert.equal(s.gate,i+1);
  }
  assert.equal(s.status,'complete');assert.equal(s.cleared,3);assert.equal(s.missed,2);
  if(relief)assert.equal(s.support.completed,2);
  const results=mobilitySnapshot(s).checkpoints;
  assert.deepEqual(results.map(r=>r.ring),[1,2,3,4,5]);
  assert.deepEqual(results.map(r=>r.outcome),['cleared','outside-radius','cleared','outside-radius','cleared']);
  assert.deepEqual(results.map(r=>r.support),relief?['completed','signal-lost','no-signal','not-completed','completed']:[null,null,null,null,null]);
  assert.equal(results.filter(r=>r.outcome==='cleared').length,s.cleared);
  assert.equal(results.filter(r=>r.support==='completed').length,s.support?.completed??0);
  const before=JSON.stringify(s),view=mobilityDebrief(s);
  assert.equal(view.rows.length,5);
  assert.deepEqual(view.rows.map(r=>r.cleared),[true,false,true,false,true]);
  assert.equal(view.rows[1].result,'Missed · outside radius');
  assert.equal(view.rows[1].support,relief?'Signal lost with missed ring':null);
  view.rows[0].result='Changed';results[0].outcome='changed';
  assert.equal(JSON.stringify(s),before);
  stepMobility(s,.06,{aux:true,x:1});assert.equal(JSON.stringify(s),before);
 }
});

test('paused, skipped and restarted courses retain exactly their own records',()=>{
 const s=begin(createMobility('cairn','don',9));const g=s.gates[0];
 Object.assign(s.player,{x:g.x,y:g.y,z:g.z+1});
 toggleMobilityPause(s);const frozen=mobilitySnapshot(s);
 stepMobility(s,.06);assert.deepEqual(mobilitySnapshot(s),frozen);
 toggleMobilityPause(s);s.player.z=g.z-.1;
 stepMobility(s,.06);
 assert.equal(s.missed,1);
 assert.equal(mobilityDebrief(s).rows[0].result,'Missed · ring skipped');
 s.time=125.9;assert.equal(mobilityDebrief(s).elapsed,'2:05');
 const reset=createMobility(s.craft.id,s.role,s.episode);
 assert.deepEqual(mobilityDebrief(reset),{elapsed:'0:00',rows:[]});
 assert.equal(reset.cleared,0);assert.equal(reset.missed,0);
});

test('the debrief is session only; the Garden persists existing best totals and no checkpoint journal',()=>{
 const bag=new Map(),storage={getItem:key=>bag.get(key),setItem:(key,value)=>bag.set(key,value)};
 const s=begin(createMobility('mosaic','ally',4)),g=s.gates[0];
 Object.assign(s.player,{x:g.x,y:g.y,z:g.z+.01});
 assert.ok(useAux(s));stepMobility(s,.06);
 const view=mobilityDebrief(s);
 assert.equal(view.rows[0].support,'Support credited');
 const profile=recordMobility(storage,s.craft.id,s.cleared,s.support.completed);
 assert.equal(profile.courses.mosaic,1);assert.equal(profile.support.mosaic,1);
 assert.equal(readGarden(storage).checkpoints,undefined);
 assert.ok([...bag.values()].every(value=>!value.includes('checkpoints')));
});

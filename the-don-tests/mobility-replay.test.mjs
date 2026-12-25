import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,begin,createMobility,stepMobility,useAux,replayMobility,previousAttemptLabel} from '../public/the-don/mobility-core.js';
import {recordMobility,readGarden} from '../public/the-don/garden-profile.js';

test('replay resets each of the 540 craft/episode/role courses, retaining only the preceding summary',()=>{
 for(const craft of FLEET)for(const role of ['ally','don'])for(let episode=1;episode<=9;episode++){
  const s=begin(createMobility(craft.id,role,episode));
  assert.equal(replayMobility(s),null);
  for(let i=0;i<s.gates.length;i++){
   const g=s.gates[i];
   Object.assign(s.player,{x:g.x,y:g.y,z:g.z+.01});
   if(s.support&&i===0)assert.ok(useAux(s));
   if(i===2)s.player.x+=g.r+1;
   stepMobility(s,.06);
  }
  assert.equal(s.status,'complete');assert.equal(s.cleared,4);
  s.lights=false;s.view='chase';s.energy=32;
  const before=JSON.stringify(s),replay=replayMobility(s);
  assert.deepEqual(replay.state,createMobility(craft.id,role,episode));
  assert.deepEqual(replay.previous,{cleared:4,total:5,supported:s.support?1:null});
  assert.equal(previousAttemptLabel(replay.previous),'Previous attempt: 4/5 rings'+(s.support?' · 1/5 support':''));
  assert.equal(JSON.stringify(s),before);
  assert.equal(replay.state.status,'ready');
  assert.equal(replay.state.checkpoints.length,0);
  assert.equal(replay.state.energy,100);
  assert.equal(replay.state.auxUses,0);
  assert.ok(replay.state.lights&&replay.state.view==='station');
  assert.ok(replay.state.gates!==s.gates&&replay.state.player!==s.player&&replay.state.checkpoints!==s.checkpoints);
  if(s.support)assert.deepEqual(replay.state.support,{marked:-1,completed:0,held:false});
 }
});

test('only completed courses replay, a fresh session has no comparison, and records do not grow',()=>{
 const s=createMobility('deepwatch','don',3);
 for(const status of ['ready','playing','paused']){s.status=status;assert.equal(replayMobility(s),null)}
 assert.equal(replayMobility(null),null);assert.equal(previousAttemptLabel(null),'');
 const bag=new Map(),storage={getItem:k=>bag.get(k),setItem:(k,v)=>bag.set(k,v)};
 const first=begin(createMobility('cairn','don',9));
 for(const g of first.gates){Object.assign(first.player,{x:g.x,y:g.y,z:g.z+.01});stepMobility(first,.06)}
 recordMobility(storage,first.craft.id,first.cleared,first.support.completed);
 const saved=JSON.stringify([...bag]),retry=replayMobility(first);
 assert.equal(previousAttemptLabel(retry.previous),'Previous attempt: 5/5 rings · 0/5 support');
 assert.equal(JSON.stringify([...bag]),saved);
 const second=begin(retry.state);
 for(const g of second.gates){Object.assign(second.player,{x:g.x+g.r+1,y:g.y,z:g.z+.01});stepMobility(second,.06)}
 assert.equal(second.cleared,0);
 recordMobility(storage,second.craft.id,second.cleared,second.support.completed);
 assert.equal(readGarden(storage).courses.cairn,5);
 assert.equal(JSON.stringify([...bag]),saved);
 assert.equal(previousAttemptLabel(replayMobility(second).previous),'Previous attempt: 0/5 rings · 0/5 support');
 assert.equal(previousAttemptLabel(retry.previous),'Previous attempt: 5/5 rings · 0/5 support');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,createMobility,begin,stepMobility,useAux,mobilityDebrief} from '../public/the-don/mobility-core.js';

// The synthetic fixtures use existing abstract course units and steady arcade
// pace so the crossing occurs exactly one quarter of each simulated frame.
function approach(craft,role,episode,dt,inside,axis='x'){
 const s=begin(createMobility(craft.id,role,episode)),g=s.gates[0];
 s.speed=craft.speed*(.45+.55*s.throttle);
 const motion=axis==='y'?(craft.kind==='sub'?10:17):22;
 const travel=motion*craft.handling*dt,sign=axis==='y'&&craft.kind==='sub'?-1:1,dir=sign*(inside?1:-1);
 Object.assign(s.player,{x:g.x,y:g.y,z:g.z+s.speed*dt*.25});
 s.player[axis]=g[axis]+sign*g.r-dir*travel*.5;
 return {s,g,dir};
}

test('crossing inside wins even if end position is outside, in all 594 fictional courses',()=>{
 for(const craft of FLEET)for(const role of ['ally','don'])for(let episode=1;episode<=9;episode++)for(const dt of [.016,.033,.06]){
  const {s,g,dir}=approach(craft,role,episode,dt,true);
  if(s.support)assert.ok(useAux(s));
  stepMobility(s,dt,{x:dir});
  assert.ok(s.player.x>g.x+g.r,craft.id);
  assert.equal(s.cleared,1,craft.id);
  assert.equal(s.checkpoints[0].outcome,'cleared',craft.id);
  assert.equal(s.support?.completed??0,s.support?1:0);
 }
});

test('crossing outside misses even if end position is inside, in all 594 fictional courses',()=>{
 for(const craft of FLEET)for(const role of ['ally','don'])for(let episode=1;episode<=9;episode++)for(const dt of [.016,.033,.06]){
  const {s,g,dir}=approach(craft,role,episode,dt,false);
  stepMobility(s,dt,{x:dir});
  assert.ok(s.player.x<g.x+g.r,craft.id);
  assert.equal(s.cleared,0,craft.id);
  assert.equal(s.missed,1,craft.id);
  assert.equal(mobilityDebrief(s).rows[0].result,'Missed · outside radius');
 }
});

test('vertical crossings use the interpolated position for air, personal flight and underwater craft',()=>{
 for(const craft of FLEET.filter(c=>['air','personal','sub'].includes(c.kind)))for(const inside of [true,false]){
  const {s,g,dir}=approach(craft,'don',9,.06,inside,'y');
  stepMobility(s,.06,{y:dir});
  assert.equal(Math.abs(s.player.y-g.y)>g.r,inside,craft.id);
  assert.equal(s.cleared,Number(inside),craft.id);
 }
});

test('ring plane boundary is inclusive; an already passed ring remains skipped',()=>{
 const craft=FLEET.find(c=>c.id==='zephyr');
 for(const behind of [false,true]){
  const s=begin(createMobility(craft.id)),g=s.gates[0];
  Object.assign(s.player,{x:g.x+g.r,y:g.y,z:g.z-(behind ? .1 : 0)});
  stepMobility(s,.06,{x:1});
  assert.equal(s.cleared,behind?0:1);
  assert.equal(s.checkpoints[0].outcome,behind?'skipped':'cleared');
 }
});

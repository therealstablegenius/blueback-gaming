import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,reliefInfo,supportStatus,createMobility,begin,useAux,stepMobility,toggleMobilityPause} from '../public/the-don/mobility-core.js';
import {readGarden,recordMobility,recordCourse,normalizeGarden} from '../public/the-don/garden-profile.js';
const fleet=FLEET.filter(c=>reliefInfo(c.id));
const steer=(n)=>Math.min(1,Math.max(-1,n/5));
test('all 198 relief craft/episode/role combinations can clear five support checkpoints',()=>{
 assert.equal(fleet.length*9*2,198);
 for(const c of fleet)for(let episode=1;episode<=9;episode++)for(const role of ['don','ally']){
  const s=begin(createMobility(c.id,role,episode));
  for(let i=0;i<5000&&s.status==='playing';i++){
   const gate=s.gates[s.gate],status=supportStatus(s);
   if(status.phase==='ready')assert.ok(useAux(s),c.id);
   stepMobility(s,.06,{x:steer(gate.x-s.player.x),power:1});
  }
  assert.equal(s.status,'complete',c.id);assert.equal(s.cleared,5,c.id);
  assert.equal(s.support.completed,5,c.id);assert.equal(s.auxUses,5,c.id);
  assert.equal(supportStatus(s).phase,'complete',c.id);
 }
});
test('support interactions reject out-of-window, cooldown, duplicate and paused scoring',()=>{
 const s=begin(createMobility('cairn','don'));
 assert.equal(supportStatus(s).phase,'approach');
 assert.ok(useAux(s));assert.equal(s.support.marked,-1);assert.equal(s.support.completed,0);
 s.player.z=-80;s.player.x=30;s.auxCooldown=0;
 assert.equal(supportStatus(s).phase,'align');
 assert.ok(useAux(s));assert.equal(s.support.marked,-1);
 s.player.x=0;assert.equal(supportStatus(s).phase,'recharge');
 s.auxCooldown=0;assert.equal(supportStatus(s).phase,'ready');
 toggleMobilityPause(s);assert.equal(useAux(s),false);assert.equal(s.support.marked,-1);
 toggleMobilityPause(s);assert.ok(useAux(s));assert.equal(supportStatus(s).phase,'marked');
 s.auxCooldown=0;assert.ok(useAux(s));assert.equal(s.support.completed,0); // mark not yet scored
 s.player.z=-99.5;s.player.x=40;stepMobility(s,.06);
 assert.equal(s.gate,1);assert.equal(s.missed,1);assert.equal(s.support.completed,0);
 assert.equal(supportStatus(begin(createMobility('zephyr'))),null);
 assert.equal(reliefInfo('constructor'),null);
});
test('held button spends one charge until release, support best is bounded and local',()=>{
 const s=begin(createMobility('silt'));
 for(let i=0;i<70;i++)stepMobility(s,.06,{aux:true});
 assert.equal(s.auxUses,1);
 stepMobility(s,.06,{aux:false});stepMobility(s,.06,{aux:true});
 assert.equal(s.auxUses,2);
 const bag=new Map(),storage={getItem:k=>bag.get(k),setItem:(k,v)=>bag.set(k,v)};
 recordCourse(storage,'zephyr',5);recordMobility(storage,'silt',4,5);
 recordMobility(storage,'silt',2,1);recordMobility(storage,'zephyr',5,5);
 recordMobility(storage,'bogus',5,5);
 const p=readGarden(storage);assert.equal(p.courses.silt,4);assert.equal(p.support.silt,4);
 assert.equal(p.courses.zephyr,5);assert.equal(p.support.zephyr,undefined);
 assert.equal(p.support.bogus,undefined);
 assert.deepEqual(normalizeGarden({support:{cairn:100,silt:-1,puffer:NaN,bogus:4}}).support,{cairn:5,silt:0,puffer:0});
});

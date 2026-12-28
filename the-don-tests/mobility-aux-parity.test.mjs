import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,reliefInfo,begin,createMobility,stepMobility,useAux,supportStatus,mobilitySnapshot} from '../public/the-don/mobility-core.js';

const reliefFleet=FLEET.filter(c=>reliefInfo(c.id));
const contexts=function*(){
 for(const c of reliefFleet)for(const role of ['don','ally'])for(let chapter=1;chapter<=9;chapter++)for(const dt of [.016,.033,.06])yield {c,role,chapter,dt};
};
function pair({c,role,chapter,dt},offset,configure=()=>{}){
 const make=()=>{
  const s=begin(createMobility(c.id,role,chapter)),g=s.gates[0];
  s.speed=c.speed*(.45+.55*s.throttle);
  Object.assign(s.player,{x:g.x,y:g.y,z:g.z+offset(s,dt)});
  configure(s,g,dt);return s;
 };
 return [make(),make()];
}
function assertParity(direct,held,dt,motion={}){
 useAux(direct);stepMobility(direct,dt,motion);
 stepMobility(held,dt,{...motion,aux:true});
 assert.deepEqual(mobilitySnapshot(held),mobilitySnapshot(direct),held.craft.id);
 for(const key of ['auxCooldown','auxTime'])assert.equal(held[key],direct[key]);
 assert.equal(held.support.held,true);
}
test('a ready keyboard signal at the last frame earns the same credit as a controller/button press',()=>{
 for(const context of contexts()){
  const {dt}=context;
  const [direct,held]=pair(context,(s,dt)=>s.speed*dt*.25);
  assert.equal(supportStatus(held).phase,'ready');
  assertParity(direct,held,dt);
  assert.equal(held.gate,1);assert.equal(held.cleared,1);assert.equal(held.support.completed,1);
  assert.equal(held.checkpoints[0].support,'completed');
 }
});
test('an early press cannot mark a ring merely because movement enters the window later that frame',()=>{
 for(const context of contexts()){
  const {dt}=context;
  const [direct,held]=pair(context,(s,dt)=>24+s.speed*dt*.5);
  assert.equal(supportStatus(held).phase,'approach');
  assertParity(direct,held,dt);
  assert.equal(held.support.marked,-1);
  assert.equal(held.auxUses,1);
 }
});
test('cooldown and reserve must be ready when sampled, not just at the end of a frame',()=>{
 for(const context of contexts())for(const wait of ['cooldown','reserve']){
  const {dt}=context;
  const [direct,held]=pair(context,()=>10,(s,g,dt)=>{
   if(wait==='cooldown')s.auxCooldown=dt*.5;
   else s.energy=10-dt;
  });
  assert.equal(supportStatus(held).phase,'recharge');
  assertParity(direct,held,dt);
  assert.equal(held.auxUses,0);assert.equal(held.support.marked,-1);
  // The same held button is not replayed just because availability changed.
  stepMobility(held,dt,{aux:true});assert.equal(held.auxUses,0);
  stepMobility(held,dt,{aux:false});stepMobility(held,dt,{aux:true});
  assert.equal(held.auxUses,1);assert.equal(held.support.marked,0);
 }
});

test('alignment is sampled consistently while steering into or out of the eligible radius',()=>{
 for(const context of contexts())for(const inside of [true,false]){
  const {c,dt}=context,nudge=22*c.handling*dt*.5;
  const [direct,held]=pair(context,()=>10,(s,g)=>{s.player.x=g.x+g.r+(inside?-nudge:nudge)});
  assert.equal(supportStatus(held).phase,inside?'ready':'align');
  assertParity(direct,held,dt,{x:inside?1:-1});
  assert.equal(held.support.marked,inside?0:-1);
  assert.equal(held.auxUses,1);
 }
});

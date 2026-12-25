import test from 'node:test';import assert from 'node:assert/strict';
import {FLEET,CAVES,createMobility,begin,stepMobility,toggleMobilityPause,useAux,partnerName,mobilitySnapshot} from '../public/the-don/mobility-core.js';
test('30 original selectable vehicles, ten personal machines, three jets and nine cave regions',()=>{
 assert.equal(FLEET.length,30);assert.equal(new Set(FLEET.map(v=>v.id)).size,30);
 assert.equal(FLEET.filter(v=>v.kind==='personal').length,10);assert.equal(FLEET.filter(v=>v.name.includes('Jet')||v.name.includes('Fighter')).filter(v=>v.kind==='air').length,3);
 assert.equal(CAVES.length,9);
});
test('all craft enter gameplay in both roles, steer and complete an abstract checkpoint course',()=>{
 for(const craft of FLEET)for(const role of ['ally','don']){
   let s=createMobility(craft.id,role,4);assert.equal(partnerName(s),role==='ally'?'THE DON':'COALITION PARTNER');begin(s);const y=s.player.y;
   stepMobility(s,.06,{x:1,y:1,power:1});assert.ok(s.player.x>0);assert.ok(s.player.z<0);
   if(['land','surface','ground'].includes(craft.kind))assert.equal(s.player.y,y);else assert.ok(s.player.y>y);
   for(let i=0;i<3000&&s.status==='playing';i++){const g=s.gates[s.gate];stepMobility(s,.04,{x:Math.max(-1,Math.min(1,(g.x-s.player.x)/5)),y:Math.max(-1,Math.min(1,(g.y-s.player.y)/5))})}
   assert.equal(s.status,'complete',craft.id);assert.equal(s.cleared,5,craft.id);assert.equal(s.missed,0);assert.ok(Number.isFinite(s.wing.z));assert.equal(mobilitySnapshot(s).id,craft.id)
 }
});
test('pause freezes, auxiliary is game-balanced, submarine bounded, no invalid values',()=>{
 const s=begin(createMobility('deepwatch'));assert.ok(useAux(s));assert.equal(s.energy,90);assert.equal(useAux(s),false);
 toggleMobilityPause(s);const snap=mobilitySnapshot(s);stepMobility(s,.06,{x:1,y:1,power:1});assert.deepEqual(mobilitySnapshot(s),snap);
 toggleMobilityPause(s);for(let i=0;i<300;i++)stepMobility(s,.06,{y:-1,power:NaN,x:Infinity});assert.ok(s.player.y>=-58);assert.ok(Number.isFinite(s.player.x));assert.ok(s.energy<=100);
 for(let i=1;i<=9;i++)assert.equal(createMobility('dustkart','ally',i).cave.id,i);
});


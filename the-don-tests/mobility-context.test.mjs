import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,CAVES,createMobility,mobilityOperationHref,resolveMobilityEntry,partnerName} from '../public/the-don/mobility-core.js';
import {vehicleOperationHref} from '../public/the-don/arsenal.js';
const params=href=>new URL(href,'https://example.invalid/the-don/index.html').searchParams;
test('briefing, catalog and embedded cave handoffs carry the selected role and all nine chapters despite opposing stored preferences',()=>{
 for(const role of ['don','ally'])for(const chapter of CAVES){
  const episode=chapter.id,savedRole=role==='don'?'ally':'don';
  const general=mobilityOperationHref({role,episode});
  assert.deepEqual(resolveMobilityEntry(params(general),{savedRole}),{role,episode,vehicle:'zephyr'});
  for(const craft of FLEET){
   const direct=vehicleOperationHref(craft.id,role,episode);
   assert.equal(direct,mobilityOperationHref({vehicle:craft.id,role,episode}));
   const context=resolveMobilityEntry(params(direct),{savedRole});
   assert.deepEqual(context,{vehicle:craft.id,role,episode});
   const run=createMobility(context.vehicle,context.role,context.episode);
   assert.equal(run.role,role);assert.equal(run.episode,episode);
   assert.equal(partnerName(run),role==='don'?'COALITION PARTNER':'THE DON');
   if(craft.kind==='land'){
    const href=mobilityOperationHref({vehicle:craft.id,role,episode,embedded:true});
    assert.equal(params(href).get('embedded'),'1');
    assert.deepEqual(resolveMobilityEntry(params(href),{savedRole,embedded:true}),context);
   }else assert.equal(mobilityOperationHref({vehicle:craft.id,role,episode,embedded:true}),null);
  }
 }
});
test('legacy links, malformed contexts and embedded-only fleet restrictions resolve deterministically without changing roles',()=>{
 const resolved=(query,options)=>resolveMobilityEntry(new URLSearchParams(query),options);
 assert.deepEqual(resolved('',{savedRole:'don'}),{vehicle:'zephyr',role:'don',episode:1});
 assert.deepEqual(resolved('embedded=1&vehicle=zephyr&role=ally&episode=9',{embedded:false,savedRole:'don'}),{vehicle:'zephyr',role:'ally',episode:9});
 assert.deepEqual(resolved('embedded=1&vehicle=zephyr&role=don&episode=9',{embedded:true,savedRole:'ally'}),{vehicle:'dustkart',role:'don',episode:9});
 for(const episode of ['','0','10','2.5','NaN','Infinity','unknown'])assert.equal(resolved('episode='+episode).episode,1);
 assert.deepEqual(resolved('vehicle=missing&role=other&episode=2',{savedRole:'invalid'}),{vehicle:'zephyr',role:'ally',episode:2});
 assert.equal(mobilityOperationHref({vehicle:'bad'}),null);
 assert.equal(vehicleOperationHref(null,'don',9),null);
 assert.deepEqual(resolved('role=don&episode=2',{savedRole:null}),{vehicle:'zephyr',role:'don',episode:2});
});

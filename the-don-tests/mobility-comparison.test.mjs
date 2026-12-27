import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,reliefInfo} from '../public/the-don/mobility-core.js';
import {normalizeGarden} from '../public/the-don/garden-profile.js';
import {fleetComparison,renderFleetComparison} from '../public/the-don/mobility-hangar.js';

test('comparison reads exact fictional fleet and existing course records for every pair',()=>{
 const before=JSON.stringify(FLEET);
 const profile=normalizeGarden({courses:{zephyr:0,cairn:4,puffer:5},support:{cairn:0,puffer:3}});
 const original=JSON.stringify(profile);
 for(const reference of FLEET)for(const selected of FLEET){
  const view=fleetComparison(reference.id,selected.id,{profile});
  assert.equal(view.reference,reference.name);
  assert.equal(view.referenceId,reference.id);
  assert.equal(view.selected,reference===selected?null:selected.name);
  assert.equal(view.selectedId,reference===selected?null:selected.id);
  const rows=Object.fromEntries(view.rows.map(([k,...values])=>[k,values]));
  for(const [i,craft] of [reference,selected].entries()){
   if(i===1&&craft===reference){assert.ok(view.rows.every(row=>row[2]==='—'));continue}
   assert.equal(rows.Station[i],craft.station);
   assert.equal(rows['Arcade pace'][i],String(craft.speed));
   assert.equal(rows['Arcade steering'][i],craft.handling.toFixed(2)+'×');
   assert.equal(rows['Course activity'][i],reliefInfo(craft.id)?.[2]??'Checkpoint rings');
   assert.equal(rows['Best rings'][i],Object.hasOwn(profile.courses,craft.id)?profile.courses[craft.id]+'/5':'Not recorded');
   assert.equal(rows['Best support'][i],!reliefInfo(craft.id)?'Not applicable':Object.hasOwn(profile.support,craft.id)?profile.support[craft.id]+'/5':'Not recorded');
  }
  assert.match(view.note,/all roles and episodes.*Fictional arcade values/);
 }
 assert.equal(JSON.stringify(FLEET),before);assert.equal(JSON.stringify(profile),original);
});

test('comparison cannot admit non-cave craft to an embedded operation or invent an unknown reference',()=>{
 for(const id of [null,'unknown','toString','__proto__'])assert.equal(fleetComparison(id,'zephyr'),null);
 for(const reference of FLEET)for(const selected of FLEET){
  const view=fleetComparison(reference.id,selected.id,{embedded:true,persistent:false});
  if(reference.kind!=='land'){assert.equal(view,null);continue}
  assert.equal(view.reference,reference.name);
  assert.equal(view.selected,selected.kind==='land'&&selected!==reference?selected.name:null);
  assert.equal(view.referenceId,reference.id);
  assert.equal(view.selectedId,selected.kind==='land'&&selected!==reference?selected.id:null);
  if(view.selected===null)assert.ok(view.rows.every(row=>row[2]==='—'));
  assert.match(view.note,/local save unavailable/);
 }
 const empty=fleetComparison('puffer',null);
 assert.equal(empty.selected,null);assert.equal(empty.selectedId,null);assert.ok(empty.rows.every(row=>row[2]==='—'));
});

test('comparison markup uses scoped row headers and clears old data rather than retaining a stale candidate',()=>{
 const doc={createElement:tag=>({tag,children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v},append(...nodes){this.children.push(...nodes)}})};
 const body={ownerDocument:doc,children:[],replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)}};
 const view=fleetComparison('puffer','cairn',{profile:normalizeGarden({courses:{puffer:0,cairn:5},support:{puffer:0,cairn:4}})});
 renderFleetComparison(body,view);
 assert.equal(body.children.length,7);
 assert.deepEqual(body.children.map(row=>row.children.map(n=>n.textContent)),view.rows);
 assert.ok(body.children.every(row=>row.children[0].tag==='th'&&row.children[0].attrs.scope==='row'));
 const filtered=fleetComparison('puffer',null);
 renderFleetComparison(body,filtered);
 assert.equal(body.children.length,7);assert.ok(body.children.every(row=>row.children[2].textContent==='—'));
 renderFleetComparison(body,null);assert.equal(body.children.length,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,reliefInfo} from '../public/the-don/mobility-core.js';
import {normalizeGarden} from '../public/the-don/garden-profile.js';
import {browseFleet,fleetRecord,orderedFleet,renderFleetList,FLEET_PROGRESS_LABELS} from '../public/the-don/mobility-hangar.js';

const ids=list=>list.map(c=>c.id);
test('all 33 craft distinguish unrecorded, zero-ring, partial and maxed bests',()=>{
 const original=JSON.stringify(FLEET);
 for(const c of FLEET){
  const relief=Boolean(reliefInfo(c.id));
  for(const rings of [undefined,0,3,5])for(const support of [undefined,0,2,5]){
   const profile=normalizeGarden({
    courses:rings===undefined?{}:{[c.id]:rings},
    support:support===undefined?{}:{[c.id]:support}
   }),before=JSON.stringify(profile);
   const record=fleetRecord(c,profile);
   assert.deepEqual(record,{attempted:rings!==undefined,rings:rings??null,
    support:relief?support??null:null,relief,goalsMet:rings===5&&(!relief||support===5)});
   const select=progress=>ids(orderedFleet({profile,progress})).includes(c.id);
   assert.equal(select('all'),true);
   assert.equal(select('unknown'),true);
   assert.equal(select('untried'),rings===undefined);
   assert.equal(select('rings'),rings!==undefined&&rings<5);
   assert.equal(select('support'),rings!==undefined&&relief&&support!==5);
   assert.equal(select('complete'),record.goalsMet);
   assert.equal(JSON.stringify(profile),before);
  }
 }
 assert.equal(JSON.stringify(FLEET),original);
});
test('record filters compose with category, existing order, multiword search and embedded cave restrictions',()=>{
 const profile=normalizeGarden({courses:{cairn:5,bastion:2,puffer:5,dustkart:0,shieldkart:5,albatross:5},support:{cairn:5,bastion:0,puffer:3}});
 assert.deepEqual(ids(orderedFleet({profile,progress:'support',kind:'relief',query:'supply deliveries'})),['bastion','albatross']);
 assert.deepEqual(ids(orderedFleet({profile,progress:'complete',kind:'relief'})),['cairn']);
 assert.deepEqual(ids(orderedFleet({profile,progress:'support',kind:'surface'})),['puffer','albatross']);
 assert.deepEqual(ids(orderedFleet({profile,progress:'rings',order:'pace'})),['dustkart','bastion']);
 for(const kind of ['all','air','personal','surface','ground','land','sub','relief']){
  assert.deepEqual(ids(orderedFleet({profile,progress:'complete',embedded:true,kind})),['shieldkart']);
  assert.deepEqual(ids(orderedFleet({profile,progress:'rings',embedded:true,kind})),['dustkart']);
  assert.deepEqual(ids(orderedFleet({profile,progress:'support',embedded:true,kind})),[]);
 }
 assert.equal(orderedFleet({progress:'untried'}).length,33);
 assert.equal(orderedFleet({progress:'complete'}).length,0);
});
test('list view exposes available score or absent record without pretending missing support is zero',()=>{
 const doc={createElement:tag=>({tag,dataset:{},attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v},append(...nodes){this.children.push(...nodes)}})};
 const host={ownerDocument:doc,children:[],replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)}};
 const profile=normalizeGarden({courses:{zephyr:0,cairn:5,puffer:5},support:{puffer:0}});
 const before=JSON.stringify(profile);let chosen;
 renderFleetList(host,FLEET,'cairn',id=>{chosen=id},profile);
 const cards=Object.fromEntries(host.children.map(b=>[b.dataset.craft,b]));
 const label=id=>cards[id].children.find(n=>n.className==='fleet-record').textContent;
 assert.equal(label('zephyr'),'Best rings 0/5');
 assert.equal(label('aster'),'No available course record');
 assert.equal(label('cairn'),'Best rings 5/5 · Support not recorded');
 assert.equal(label('puffer'),'Best rings 5/5 · Support 0/5');
 assert.equal(cards.cairn.attrs['aria-pressed'],'true');cards.puffer.onclick();assert.equal(chosen,'puffer');
 assert.equal(JSON.stringify(profile),before);
});

test('availability facets reflect category and text before progress selection, including overlapping goals and embedded scope',()=>{
 const profile=normalizeGarden({courses:{cairn:5,bastion:2,puffer:5,dustkart:0,shieldkart:5,albatross:5},support:{cairn:5,bastion:0,puffer:3}}),before=JSON.stringify(profile);
 const fixtures=[
  [{},{all:33,untried:27,rings:2,support:3,complete:2}],
  [{kind:'relief'},{all:12,untried:8,rings:1,support:3,complete:1}],
  [{kind:'relief',query:'supply deliveries'},{all:2,untried:0,rings:1,support:2,complete:0}],
  [{embedded:true,kind:'air'},{all:2,untried:0,rings:1,support:0,complete:1}],
  [{query:'no such craft'},{all:0,untried:0,rings:0,support:0,complete:0}]
 ];
 for(const [scope,counts] of fixtures)for(const order of ['catalog','pace','steering','untried'])for(const progress of Object.keys(FLEET_PROGRESS_LABELS)){
  const view=browseFleet({...scope,order,progress,profile});
  assert.deepEqual(view.counts,counts);
  assert.equal(view.crafts.length,counts[progress]);
  assert.deepEqual(view.crafts,orderedFleet({...scope,order,progress,profile}));
 }
 assert.equal(JSON.stringify(profile),before);
 assert.deepEqual(browseFleet({}).counts,{all:33,untried:33,rings:0,support:0,complete:0});
});

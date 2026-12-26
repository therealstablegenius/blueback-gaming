import test from 'node:test';
import assert from 'node:assert/strict';
import {FLEET,reliefInfo} from '../public/the-don/mobility-core.js';
import {readGarden,recordMobility,normalizeGarden} from '../public/the-don/garden-profile.js';
import {orderedFleet,fleetSelection,renderFleetList} from '../public/the-don/mobility-hangar.js';

test('the entire flight, maritime and relief fleet sorts deterministically without changing the catalog',()=>{
 const original=JSON.stringify(FLEET);
 const profile=normalizeGarden({courses:{zephyr:0,aster:5,cairn:3,deepwatch:2},support:{cairn:2}});
 for(const kind of ['all','air','personal','surface','ground','land','sub']) {
  const expected=FLEET.filter(c=>kind==='all'||c.kind===kind);
  for(const order of ['catalog','pace','steering','untried','unknown']) {
   const actual=orderedFleet({kind,order,profile});
   assert.deepEqual(actual.map(c=>c.id).sort(),expected.map(c=>c.id).sort());
   if(order==='catalog'||order==='unknown')assert.deepEqual(actual,expected);
   for(let i=1;i<actual.length;i++){
    const a=actual[i-1],b=actual[i];
    const difference=order==='pace'?a.speed-b.speed:order==='steering'?a.handling-b.handling:order==='untried'?Number(Object.hasOwn(profile.courses,b.id))-Number(Object.hasOwn(profile.courses,a.id)):0;
    assert.ok(difference>=0);
    if(!difference)assert.ok(FLEET.indexOf(a)<FLEET.indexOf(b));
   }
  }
 }
 assert.equal(JSON.stringify(FLEET),original);
});

test('embedded cave missions never expose non-cave craft regardless of category or sort',()=>{
 for(const kind of ['all','air','personal','surface','ground','land','sub','invalid']){
  for(const order of ['catalog','pace','steering','untried','unknown']){
   const ids=orderedFleet({kind,order,embedded:true}).map(c=>c.id).sort();
   assert.deepEqual(ids,['dustkart','shieldkart']);
  }
 }
});

test('read-only hangar records reflect real arcade values, zero records, and existing relief highs',()=>{
 const bag=new Map(),storage={getItem:k=>bag.get(k),setItem:(k,v)=>bag.set(k,v)};
 recordMobility(storage,'zephyr',0);
 recordMobility(storage,'cairn',4,3);
 const before=JSON.stringify([...bag]),profile=readGarden(storage);
 for(const c of FLEET){
  const view=fleetSelection(c,profile);
  assert.equal(view.stats,'Max arcade pace '+c.speed+' · Steering '+c.handling.toFixed(2)+'×');
  if(c.id==='zephyr')assert.ok(view.record.endsWith('0/5 rings'));
  else if(c.id==='cairn')assert.ok(view.record.endsWith('4/5 rings · 3/5 support'));
  else assert.ok(view.record.endsWith('No recorded course'));
  assert.equal(view.record.includes('/5 support'),c.id==='cairn');
  if(!reliefInfo(c.id))assert.ok(!view.record.includes('/5 support'));
 }
 orderedFleet({order:'untried',profile});
 assert.equal(JSON.stringify([...bag]),before);
 assert.ok(fleetSelection(FLEET[0],readGarden({getItem(){throw Error('unavailable')}})).record.endsWith('No recorded course'));
});

test('fleet buttons use actual labels and route selection callbacks after changing order',()=>{
 const doc={createElement:tag=>({tag,dataset:{},attributes:{},children:[],setAttribute(k,v){this.attributes[k]=v},append(...nodes){this.children.push(...nodes)}})};
 const host={ownerDocument:doc,children:[],replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)}};
 let selected=null;
 for(const order of ['catalog','pace','steering','untried']){
  const crafts=orderedFleet({order});
  renderFleetList(host,crafts,'deepwatch',id=>{selected=id});
  assert.equal(host.children.length,33);
  assert.equal(host.children.filter(b=>b.attributes['aria-pressed']==='true').length,1);
  assert.deepEqual(host.children.map(b=>b.dataset.craft),crafts.map(c=>c.id));
  const active=host.children.find(b=>b.attributes['aria-pressed']==='true');
  assert.equal(active.dataset.craft,'deepwatch');assert.equal(active.type,'button');
  assert.ok(active.children[2].textContent.includes('Pace 24'));
  active.onclick();assert.equal(selected,'deepwatch');
 }
});


test('relief category selects exactly the twelve support-course craft across domains',()=>{
 const expected=FLEET.filter(c=>reliefInfo(c.id));
 assert.equal(expected.length,12);
 assert.deepEqual([...new Set(expected.map(c=>c.kind))].sort(),['ground','surface']);
 for(const order of ['catalog','pace','steering','untried']){
  const rows=orderedFleet({kind:'relief',order});
  assert.deepEqual(rows.map(c=>c.id),orderedFleet({order}).filter(c=>reliefInfo(c.id)).map(c=>c.id));
  assert.deepEqual(orderedFleet({kind:'relief',order,embedded:true}).map(c=>c.id),['dustkart','shieldkart']);
 }
 const doc={createElement:tag=>({tag,dataset:{},attributes:{},children:[],setAttribute(k,v){this.attributes[k]=v},append(...nodes){this.children.push(...nodes)}})};
 const host={ownerDocument:doc,children:[],replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)}};
 renderFleetList(host,FLEET,'cairn',()=>{});
 assert.equal(host.children.length,33);
 for(const button of host.children){
  const info=reliefInfo(button.dataset.craft),label=button.children.find(c=>c.className==='fleet-support');
  if(info)assert.equal(label.textContent,info[2]);else assert.equal(label,undefined);
 }
});

// Search is presentation-only and intersects the category, not the other
// way around: no query can admit a non-cave craft to an embedded operation.
test('fleet search intersects domain, sort and fictional support metadata',()=>{
 const ids=items=>items.map(c=>c.id);
 const profile=normalizeGarden({courses:{bastion:4}});
 for(const c of FLEET)assert.ok(ids(orderedFleet({query:c.id})).includes(c.id),c.id);
 assert.deepEqual(ids(orderedFleet({query:'  REMOTE   survey  '})),['kite','mosaic','puffer']);
 assert.deepEqual(ids(orderedFleet({query:'SUPPLY deliveries',kind:'relief'})),['bastion','albatross']);
 assert.deepEqual(ids(orderedFleet({query:'supply deliveries',kind:'relief',order:'untried',profile})),['albatross','bastion']);
 assert.deepEqual(ids(orderedFleet({query:'water surveys',kind:'surface'})),['puffer']);
 assert.deepEqual(ids(orderedFleet({query:'water surveys',kind:'ground'})),[]);
 assert.deepEqual(ids(orderedFleet({query:'submarine',embedded:true})),[]);
 assert.deepEqual(ids(orderedFleet({query:'shieldrunner',kind:'sub',embedded:true})),['shieldkart']);
 assert.deepEqual(ids(orderedFleet({query:'  '})),ids(FLEET));
 assert.deepEqual(ids(orderedFleet({query:'nonexistent vehicle 999'})),[]);
});

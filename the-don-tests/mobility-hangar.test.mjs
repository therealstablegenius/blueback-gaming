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

test('unchanged fleet ordering keeps mounted controls and updates only changed record labels',()=>{
 let created=0,replaced=0,labelWrites=0,focus=null,oldCalls=0,newCalls=[];
 const doc={createElement(tag){
  created++;let text='';
  return {tag,dataset:{},attributes:{},children:[],setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return this.attributes[k]},append(...nodes){this.children.push(...nodes)},
   set textContent(v){if(this.className==='fleet-record')labelWrites++;text=v},get textContent(){return text},focus(){focus=this}};
 }};
 const host={ownerDocument:doc,children:[],replaceChildren(){replaced++;if(this.children.includes(focus))focus=null;this.children=[]},append(...nodes){this.children.push(...nodes)}};
 const record=(id)=>host.children.find(b=>b.dataset.craft===id).children.find(c=>c.className==='fleet-record');
 const initial=normalizeGarden({courses:{zephyr:0}});
 renderFleetList(host,orderedFleet({profile:initial}),'zephyr',()=>oldCalls++,initial);
 const rows=[...host.children],beforeCreated=created,beforeReplaced=replaced,beforeWrites=labelWrites;
 assert.equal(rows.length,FLEET.length);
 const active=rows.find(b=>b.dataset.craft==='cairn');active.focus();
 const next=normalizeGarden({courses:{zephyr:0,cairn:4,puffer:5},support:{cairn:0,puffer:3}});
 renderFleetList(host,orderedFleet({profile:next}),'cairn',id=>newCalls.push(id),next);
 assert.equal(created,beforeCreated,'unchanged membership allocates no DOM elements');
 assert.equal(replaced,beforeReplaced,'unchanged membership avoids detach/rebuild');
 assert.equal(focus,active,'focused controller/keyboard control remains mounted');
 assert.ok(host.children.every((b,i)=>b===rows[i]),'all rows retain identity');
 assert.equal(labelWrites-beforeWrites,2,'only two changed records update text');
 assert.equal(record('zephyr').textContent,'Best rings 0/5');
 assert.equal(record('cairn').textContent,'Best rings 4/5 · Support 0/5');
 assert.equal(record('puffer').textContent,'Best rings 5/5 · Support 3/5');
 assert.equal(active.attributes['aria-pressed'],'true');
 assert.equal(rows.find(b=>b.dataset.craft==='zephyr').attributes['aria-pressed'],'false');
 active.onclick();assert.equal(oldCalls,0);assert.deepEqual(newCalls,['cairn']);
 const count=labelWrites;
 renderFleetList(host,orderedFleet({profile:next}),'cairn',()=>{},next);
 assert.equal(labelWrites,count,'unchanged snapshot writes no record text');
 const reset=normalizeGarden({});
 renderFleetList(host,orderedFleet({profile:reset}),'cairn',()=>{},reset);
 assert.equal(record('cairn').textContent,'No available course record');
 assert.equal(focus,active);assert.equal(created,beforeCreated);
});

test('fleet row reuse invalidates on reorder, filter, profile-shape or external DOM changes',()=>{
 let rebuilt=0;
 const doc={createElement:tag=>({tag,dataset:{},attributes:{},children:[],setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return this.attributes[k]},append(...nodes){this.children.push(...nodes)}})};
 const host={ownerDocument:doc,children:[],replaceChildren(){rebuilt++;this.children=[]},append(...nodes){this.children.push(...nodes)}};
 const profile=normalizeGarden({});
 const render=(crafts,records=profile)=>renderFleetList(host,crafts,'zephyr',()=>{},records);
 const original=orderedFleet(),paced=orderedFleet({order:'pace'}),caves=orderedFleet({embedded:true});
 render(original);assert.equal(rebuilt,1);
 render(paced);assert.equal(rebuilt,2);assert.deepEqual(host.children.map(b=>b.dataset.craft),paced.map(c=>c.id));
 render(caves);assert.equal(rebuilt,3);assert.deepEqual(host.children.map(b=>b.dataset.craft),caves.map(c=>c.id));
 render(caves);assert.equal(rebuilt,3);
 render(caves,null);assert.equal(rebuilt,4);assert.ok(host.children.every(b=>!b.children.some(c=>c.className==='fleet-record')));
 render(caves);assert.equal(rebuilt,5);assert.ok(host.children.every(b=>b.children.some(c=>c.className==='fleet-record')));
 host.children.reverse();render(caves);assert.equal(rebuilt,6);assert.deepEqual(host.children.map(b=>b.dataset.craft),caves.map(c=>c.id));
 render([]);assert.equal(rebuilt,7);assert.equal(host.children.length,0);
 render([]);assert.equal(rebuilt,7);
});

function fleetCallbackFixture(){
 const doc={createElement:tag=>({tag,dataset:{},attributes:{},children:[],setAttribute(k,v){this.attributes[k]=v},getAttribute(k){return this.attributes[k]},append(...nodes){this.children.push(...nodes)}})};
 const host={ownerDocument:doc,children:[],replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)}};
 return {doc,host};
}
// Full fleet refreshes keep exactly one click handler per mounted row.
test('fleet rows retain event handlers across repeated refreshes and dispatch the latest callback',()=>{
 const {host}=fleetCallbackFixture();
 const crafts=orderedFleet();
 const first=normalizeGarden({courses:{shieldkart:0}});
 let oldCalls=0,newCalls=[];
 renderFleetList(host,crafts,'shieldkart',()=>oldCalls++,first);
 const rows=[...host.children],handlers=rows.map(b=>b.onclick);
 const next=normalizeGarden({courses:{shieldkart:5}});
 let changes=0;
 for(let i=0;i<20;i++){
  renderFleetList(host,crafts,'shieldkart',id=>newCalls.push(id),next);
  changes+=rows.filter((row,i)=>host.children[i]!==row||row.onclick!==handlers[i]).length;
 }
 assert.equal(rows.length,33);
 assert.equal(changes,0,'all 33 original handlers remain mounted across 20 refreshes');
 const index=crafts.findIndex(c=>c.id==='shieldkart');
 rows[index].onclick();assert.equal(oldCalls,0);assert.deepEqual(newCalls,['shieldkart']);
});
// Nested damage cannot strand a stale record label or mismatched craft identity.
test('fleet row cache repairs detached record labels, metadata and stale static text',()=>{
 const {doc,host}=fleetCallbackFixture(),crafts=orderedFleet({embedded:true});
 const next=normalizeGarden({courses:{shieldkart:5}});
 renderFleetList(host,crafts,'shieldkart',()=>{},next);
 const rows=[...host.children],index=crafts.findIndex(c=>c.id==='shieldkart');
 const oldLabel=rows[index].children.at(-1);
 rows[index].children[rows[index].children.length-1]=doc.createElement('small');
 renderFleetList(host,crafts,'shieldkart',()=>{},next);
 assert.notEqual(host.children[index],rows[index],'detached nested record label invalidates the cached row');
 assert.equal(host.children[index].children.at(-1).textContent,'Best rings 5/5');
 assert.notEqual(host.children[index].children.at(-1),oldLabel);
 const repaired=host.children[index];
 repaired.dataset.craft='dustkart';
 renderFleetList(host,crafts,'shieldkart',()=>{},next);
 assert.notEqual(host.children[index],repaired);
 assert.equal(host.children[index].dataset.craft,'shieldkart');
 const relabelled=host.children[index];
 relabelled.children[0].textContent='Stale title';
 renderFleetList(host,crafts,'shieldkart',()=>{},next);
 assert.equal(host.children[index].children[0].textContent,crafts[index].name);
});

test('rebuilt fleet restores surviving row focus or a safe filter without stealing outside focus',()=>{
 const doc={activeElement:null,body:{},createElement(tag){return {
  tag,dataset:{},attributes:{},children:[],setAttribute(k,v){this.attributes[k]=v},
  getAttribute(k){return this.attributes[k]},append(...nodes){this.children.push(...nodes)},focus(){doc.activeElement=this}
 }}};
 const host={ownerDocument:doc,children:[],replaceChildren(){
  if(this.children.includes(doc.activeElement))doc.activeElement=doc.body;this.children=[]
 },append(...nodes){this.children.push(...nodes)}};
 const fallback=doc.createElement('select'),elsewhere=doc.createElement('input');
 let calls=0;
 const render=(crafts,profile)=>renderFleetList(host,crafts,'cairn',()=>calls++,profile,fallback);
 const initial=normalizeGarden({}),next=normalizeGarden({courses:{cairn:1},support:{cairn:0}});
 render(orderedFleet({order:'untried',profile:initial}),initial);
 const first=host.children.find(b=>b.dataset.craft==='cairn');first.focus();
 render(orderedFleet({order:'untried',profile:next}),next);
 const replacement=host.children.find(b=>b.dataset.craft==='cairn');
 assert.notEqual(first,replacement);
 assert.ok(doc.activeElement===replacement,'surviving focused row should regain focus after reorder');
 assert.equal(calls,0);
 render(orderedFleet({progress:'untried',profile:next}),next);
 assert.ok(doc.activeElement===fallback,'filtered-out craft must return focus to safe filter');
 assert.equal(calls,0);
 elsewhere.focus();
 render([],next);
 assert.ok(doc.activeElement===elsewhere,'do not steal focus from another control');
 assert.equal(calls,0);
});

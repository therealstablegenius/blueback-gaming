import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,catalogMatches,catalogCanInspect,CATALOG_DOMAINS,CATALOG_READINESS_LABELS,browseEquipment,itemFor,UTILITY,utilityChapterFit,utilityAvailability,utilityStatus} from '../public/the-don/arsenal.js';
test('equipment search matches case-insensitive words across name, domain and description',()=>{
 const matching=(filter,query)=>ARSENAL.filter(item=>catalogMatches(item,filter,query)).map(item=>item.id);
 assert.equal(matching('all','').length,58);
 assert.equal(matching('all','   ').length,58);
 assert.deepEqual(matching('vehicle','  CAIRN   land '),['cairn']);
 assert.deepEqual(matching('utility','GLYPH espionage'),['glyph']);
 assert.deepEqual(matching('utility','Float rescue'),['float']);
 assert.deepEqual(matching('all','neverexists'),[]);
 assert.deepEqual(matching('vehicle','glyph'),[]);
 assert.equal(matching('utility','').length,20);
 assert.equal(matching('vehicle','').length,33);
 assert.equal(matching('baseline','').length,2);
 assert.equal(matching('concept','').length,3);
});
test('every equipment identity is searchable with its own readiness, and unknown values fail closed',()=>{
 for(const item of ARSENAL){
  assert.ok(catalogMatches(item,item.ready,item.id),item.id);
  assert.ok(catalogMatches(item,'all',item.name),item.name);
  assert.equal(catalogMatches(item,'invalid',''),false);
 }
 assert.equal(catalogMatches(null,'all',''),false);
 assert.equal(catalogMatches(itemFor('iris'),'concept','iris'),false);
});

test('equipment facet counts predict actual results across all chapters, searches, domains and readiness choices',()=>{
 const readinessKeys=Object.keys(CATALOG_READINESS_LABELS),domainKeys=['all',...CATALOG_DOMAINS];
 const expected=(ready,query,domain,chapter,models)=>ARSENAL.filter(item=>catalogMatches(item,ready,query,domain,models,chapter)).map(item=>item.id);
 for(const chapter of EPISODES)for(const [query,domain] of [['','all'],['  FLOAT rescue ','Rescue'],['triage','Medical'],['deepwatch','Sea'],['absent','Air']])for(const readiness of readinessKeys){
  const view=browseEquipment({readiness,query,domain,modelIds:MODEL_IDS,chapter});
  assert.deepEqual(view.ids,expected(readiness,query,domain,chapter,MODEL_IDS));
  for(const key of readinessKeys)assert.equal(view.readinessCounts[key],expected(key,query,domain,chapter,MODEL_IDS).length);
  for(const key of domainKeys)assert.equal(view.domainCounts[key],expected(readiness,query,key,chapter,MODEL_IDS).length);
  assert.equal(view.ids.length,view.readinessCounts[readiness]);assert.equal(view.ids.length,view.domainCounts[domain]);
 }
 const unavailable=browseEquipment({readiness:'unmodeled',modelIds:[],chapter:EPISODES[0]});
 assert.equal(unavailable.ids.length,3);assert.equal(unavailable.readinessCounts.prototype,0);
 assert.equal(browseEquipment({readiness:'chapter-utility'}).ids.length,0);
 assert.equal(browseEquipment({domain:'invalid'}).ids.length,0);
 assert.equal(browseEquipment({readiness:'invalid'}).ids.length,0);
});

// Minimal DOM-contract harness (not a browser or layout test). It executes
// the actual UI event handlers without WebGL or external dependencies.
import {createArsenalUI} from '../public/the-don/arsenal-ui.js';
import {MODEL_IDS} from '../public/the-don/arsenal-models.js';
import {navigateMenu} from '../public/the-don/arsenal-menu-pad.js';
class Element extends EventTarget{
 constructor(tag='div'){super();this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.dataset={};this.attrs={};this.hidden=false;this.value='';this.textContent='';this.disabled=false;}
 append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this}}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.append(...nodes)}
 before(n){const p=this.parent;if(!p)throw Error('missing parent');p.children.splice(p.children.indexOf(this),0,n);n.parent=p}
 setAttribute(k,v){this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 querySelectorAll(q){
  const result=[];const matches=n=>q==='section'?n.tagName==='SECTION':q==='[data-asset-id]'?!!n.dataset.assetId:q==='[data-vehicle]'?!!n.dataset.vehicle:false;
  const walk=n=>{for(const c of n.children){if(matches(c))result.push(c);walk(c)}};walk(this);return result
 }
 focus(){this.focused=true}
 click(){if(!this.disabled)this.dispatchEvent(new Event('click'))}
}
test('catalog handlers equip, search, combine filters, release preview and preserve role selection',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const store={};let closes=0,opened=[];
  const storage={getItem:k=>store[k],setItem:(k,v)=>{store[k]=v}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onPreview:id=>opened.push(id),onClosePreview:()=>closes++,onMessage:()=>{},previewButton});
  const control=wrapper.children.find(n=>n.id==='equipment-controls');
  const byId=id=>control.children.find(n=>n.id===id);
  const search=byId('equipment-search'),filter=byId('equipment-filter'),clear=byId('equipment-clear'),results=byId('equipment-results');
  const rows=catalog.querySelectorAll('[data-asset-id]');
  const row=id=>rows.find(n=>n.dataset.assetId===id);
  const equip=id=>row(id).children.find(n=>n.dataset.equip===id);
  const visible=()=>rows.filter(n=>!n.hidden).map(n=>n.dataset.assetId);
  assert.ok(control.hidden&&catalog.hidden);
  ui.setRole('don',9);catalogToggle.click();
  assert.equal(results.textContent,'58 of 58 equipment entries');assert.equal(visible().length,58);
  const support=['veil-vest','dune-mask','lightbridge'];
  assert.equal(rows.filter(r=>r.children.some(n=>n.dataset.preview)).length,58);
  filter.value='baseline';filter.dispatchEvent(new Event('change'));
  assert.deepEqual(visible(),['lumen-pulse','aegis-field']);
  for(const id of visible()){
   const item=row(id);assert.equal(item.dataset.readiness,'baseline');
   assert.ok(item.children.some(n=>n.textContent==='Standard issue'),id);
   assert.equal(equip(id),undefined,id);assert.equal(item.children.find(n=>n.dataset.vehicle),undefined,id);
   const button=item.children.find(n=>n.dataset.preview===id);assert.ok(button,id);button.click();
   assert.equal(opened.at(-1),id);
  }
  filter.value='concept';filter.dispatchEvent(new Event('change'));
  for(const id of support){
   const item=row(id);assert.ok(visible().includes(id),id);
   assert.equal(item.dataset.readiness,'concept');
   assert.ok(item.children.some(n=>n.textContent==='3D prototype · inspection only'),id);
   assert.equal(equip(id),undefined,id);assert.equal(item.children.find(n=>n.dataset.vehicle),undefined,id);
   const button=item.children.find(n=>n.dataset.preview===id);assert.ok(button,id);button.click();
   assert.equal(opened.at(-1),id);
  }
  assert.equal(ui.selection('don'),'harbor');assert.equal(ui.selection('ally'),'mender');
  opened.length=0;clear.click();
  search.value='deepwatch';search.dispatchEvent(new Event('input'));filter.value='vehicle';filter.dispatchEvent(new Event('change'));
  assert.deepEqual(visible(),['deepwatch']);
  assert.match(row('deepwatch').children.find(n=>n.dataset.vehicle).href,/role=don&episode=9$/);
  row('deepwatch').children.find(n=>n.dataset.preview).click();
  assert.deepEqual(opened,['deepwatch']);const before=closes;
  filter.value='concept';filter.dispatchEvent(new Event('change'));
  assert.ok(closes>before);assert.ok(catalog.hidden&&!control.hidden);assert.match(results.textContent,/No equipment matches/);
  clear.click();assert.ok(search.focused&&!catalog.hidden);assert.equal(visible().length,58);
  filter.value='utility';filter.dispatchEvent(new Event('change'));
  search.value='bridge guard';search.dispatchEvent(new Event('input'));
  assert.deepEqual(visible(),['bridge-guard']);equip('bridge-guard').click();assert.equal(ui.selection('don'),'bridge-guard');
  search.value='iris reconnaissance';search.dispatchEvent(new Event('input'));
  assert.deepEqual(visible(),['iris']);
  equip('iris').click();assert.equal(ui.selection('don'),'iris');assert.equal(ui.selection('ally'),'mender');
  assert.equal(select.value,'iris');assert.equal(equip('iris').getAttribute('aria-pressed'),'true');
  assert.equal(equip('harbor').getAttribute('aria-pressed'),'false');
  select.value='glyph';select.dispatchEvent(new Event('change'));
  assert.equal(equip('glyph').getAttribute('aria-pressed'),'true');assert.equal(equip('iris').getAttribute('aria-pressed'),'false');
  const closeCount=closes;catalogToggle.click();assert.ok(closes>closeCount&&control.hidden&&catalog.hidden);
  ui.setRole('ally',5);catalogToggle.click();
  assert.equal(search.value,'');assert.equal(filter.value,'all');assert.equal(select.value,'mender');
  assert.match(row('deepwatch').children.find(n=>n.dataset.vehicle).href,/role=ally&episode=5$/);
  equip('glimpse').click();assert.equal(ui.selection('don'),'glyph');assert.equal(ui.selection('ally'),'glimpse');
  storage.setItem=()=>{throw Error('storage blocked')};equip('iris').click();
  assert.equal(ui.selection('ally'),'iris');assert.match(description.textContent,/local saving is unavailable/);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

import {createRun,triggerShield,step} from '../public/the-don/game-core.js';
import {EPISODES} from '../public/the-don/campaign.js';
test('HUD exposes contextual readiness, preserves input labels, and clears stale hints as the game state changes',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const messages=[];
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:null,onPreview:()=>{},onClosePreview:()=>{},onMessage:m=>messages.push(m),previewButton});
  assert.equal(action.getAttribute('aria-describedby'),'utility-status utility-guide');
  for(const role of ['don','ally']){
   const run=id=>createRun(EPISODES[0],role,'runner',id);
   const expect=(s,disabled,hint,title)=>{
    ui.update(s);
    assert.equal(action.getAttribute('aria-disabled'),String(disabled));
    assert.equal(guide.textContent,hint);assert.equal(action.title,title);
   };
   const heal=run('mender');
   expect(heal,true,'Needs an injured teammate in reach.','No injured teammate in reach.');
   assert.equal(ui.activate(heal).ok,false);assert.equal(messages.at(-1),'No injured teammate in reach.');
   heal.ally.hp=60;expect(heal,false,'','');assert.ok(ui.activate(heal).ok);
   assert.equal(action.getAttribute('aria-disabled'),'true');assert.equal(action.title,'Utility on cooldown.');
   assert.match(status.textContent,/2\/3 charges left · 20s cooldown/);assert.equal(guide.textContent,'');
   const relay=run('whisper');expect(relay,true,'Shield reserve full.','Shield energy is already full.');
   relay.shield=80;expect(relay,false,'','');assert.ok(ui.activate(relay).ok);
   const rendezvous=run('relay-tower');Object.assign(rendezvous.ally,rendezvous.player);
   expect(rendezvous,true,'Companion is already nearby.','Companion is already nearby.');
   assert.equal(action.textContent,'Locate companion · V');
   assert.equal(action.getAttribute('aria-label'),'Activate Relay Crown companion guide');
   rendezvous.ally.x+=5;expect(rendezvous,false,'','');assert.ok(ui.activate(rendezvous).ok);
   assert.equal(guide.textContent,'Companion · E · 5 arena units');
   rendezvous.ally.hp=0;ui.update(rendezvous);assert.match(guide.textContent,/Companion down/);
   const reserve=run('field-grid');
   expect(reserve,true,'Field Grid: available at 25% shield or less.','Emergency reserve requires shield at 25% or less.');
   assert.equal(action.textContent,'Restore shield · V');
   assert.equal(action.getAttribute('aria-label'),'Activate Field Grid emergency shield reserve');
   reserve.shield=25;reserve.shieldActive=1;
   expect(reserve,true,'Field Grid: wait for the active field to expire.','Wait for the active protective field to expire.');
   reserve.shieldActive=0;expect(reserve,false,'Field Grid ready · +55 shield points','');
   assert.ok(ui.activate(reserve).ok);assert.equal(reserve.shield,80);
   expect(reserve,true,'','Utility on cooldown.');assert.match(status.textContent,/1\/2 charges left · 24s cooldown/);
   const shelter=run('shelter');
   expect(shelter,true,'Shelter Arc · Staging pad · reserves full','Personal health and shield are full.');
   assert.equal(action.textContent,'Rest at shelter · V');
   assert.equal(action.getAttribute('aria-label'),'Activate Shelter Arc restorative aid');
   shelter.player.z=20;shelter.shield=80;
   expect(shelter,true,'Shelter Arc · Staging pad · S · 11 arena units','Shelter Arc: move to Staging pad.');
   shelter.player.z=31;shelter.player.hp=80;
   expect(shelter,false,'Shelter Arc · Staging pad · +18 health · +20 shield','');
   assert.ok(ui.activate(shelter).ok);
   expect(shelter,true,'','Utility on cooldown.');assert.match(status.textContent,/1\/2 charges left · 24s cooldown/);
   const medsling=run('medsling');
   expect(medsling,true,'MedSling: needs a downed companion.','Companion is not down.');
   assert.equal(action.textContent,'Recover companion · V');
   assert.equal(action.getAttribute('aria-label'),'Recover downed fictional companion with MedSling');
   medsling.ally.hp=0;Object.assign(medsling.ally,{x:medsling.player.x+6,z:medsling.player.z});
   expect(medsling,true,'MedSling · Companion down · E · 6 arena units','Move within five arena units of your companion.');
   assert.equal(ui.activate(medsling).ok,false);assert.equal(medsling.inventory.charges,2);
   medsling.ally.x=medsling.player.x+4;
   expect(medsling,false,'MedSling ready · Recover companion to 20 game health','');
   assert.ok(ui.activate(medsling).ok);assert.equal(medsling.ally.hp,20);
   assert.equal(messages.at(-1),'Companion +20 HP');
   expect(medsling,true,'','Utility on cooldown.');assert.match(status.textContent,/1\/2 charges left · 24s cooldown/);
   const petal=run('float');
   expect(petal,true,'Contact a survivor first.','Contact a survivor before activating Float Petal.');
   assert.equal(action.textContent,'Escort beacon · V');
   assert.equal(action.getAttribute('aria-label'),'Activate Float Petal fictional escort-group beacon');
   const survivor=petal.objects[0];survivor.state='following';
   Object.assign(survivor,{x:petal.player.x+7,z:petal.player.z});
   expect(petal,false,'Float Petal ready · 8s escort-group status','');
   assert.ok(ui.activate(petal).ok);assert.equal(petal.inventory.charges,1);
   assert.equal(guide.textContent,'Escort 1 · 1 separated · 0/3 safe');
   assert.match(status.textContent,/16s cooldown · 8s active/);
   expect(petal,true,'Escort 1 · 1 separated · 0/3 safe','Utility on cooldown.');
   survivor.x=petal.player.x+5;ui.update(petal);assert.match(guide.textContent,/Group together/);
   petal.time=8;expect(petal,true,'','Utility on cooldown.');
   const wrongChapter=createRun(EPISODES[1],role,'runner','float');
   expect(wrongChapter,true,'Choose Float Petal for survivor chapters.','Float Petal is for rescue and escort chapters.');
   const care=run('caretaker');
   Object.assign(care.ally,{x:care.player.x+6,z:care.player.z});
   expect(care,true,'Care 0/2 · Companion · E · 6 units','Move within 4.5 arena units of the indicated recipient.');
   assert.equal(action.textContent,'Care check-in · V');
   assert.equal(action.getAttribute('aria-label'),'Check in with nearby fictional teammate or escorted survivor');
   assert.equal(ui.activate(care).ok,false);
   care.ally.x=care.player.x+4;
   expect(care,false,'Care 0/2 · Companion in reach · +30 pts','');
   assert.ok(ui.activate(care).ok);assert.equal(messages.at(-1),'Care check-in +30 pts');
   expect(care,true,'Care 1/2 · Cooldown','Utility on cooldown.');
   care.time=12;expect(care,true,'Care 1/2 · Contact a survivor first','No unchecked living teammate or contacted survivor is available.');
   assert.equal(status.textContent,'Caretaker · 1 check-in left');
   const single=createRun(EPISODES[8],role,'runner','caretaker');
   assert.ok(ui.activate(single).ok);
   expect(single,true,'Care 1/1 · Complete','All available Caretaker check-ins recorded.');
   assert.equal(status.textContent,'Caretaker · 0 check-ins left');
   const field=run('harbor');triggerShield(field);expect(field,true,'Protective field active.','Protective field already active.');
   field.shieldActive=0;expect(field,false,'','');assert.ok(ui.activate(field).ok);
   const glyph=run('glyph');assert.ok(ui.activate(glyph).ok);
   assert.equal(action.getAttribute('aria-disabled'),'false');assert.equal(action.title,'');
   assert.equal(action.textContent,'Match glyph · V');assert.match(guide.textContent,/Target:/);
   const supply=run('supply');ui.update(supply);
   assert.equal(action.getAttribute('aria-disabled'),'false');assert.equal(action.textContent,'Deliver supplies · V');
   supply.player.x=30;ui.update(supply);assert.equal(action.getAttribute('aria-disabled'),'true');assert.match(guide.textContent,/Staging pad/);
   const archive=run('storybox');ui.update(archive);
   assert.equal(action.textContent,'Record milestone · V');
   assert.equal(action.getAttribute('aria-label'),'Record a completed fictional mission milestone with Storybox');
   assert.equal(action.getAttribute('aria-disabled'),'true');
   assert.match(guide.textContent,/Storybox 0\/2 · Awaiting:/);
   assert.equal(ui.activate(archive).ok,false);
   // Complete only the first milestone of the actual chapter's mode.
   archive.objects[0].state='following';
   ui.update(archive);assert.equal(action.getAttribute('aria-disabled'),'false');
   assert.match(guide.textContent,/Ready to record:/);
   assert.ok(ui.activate(archive).ok);
   assert.match(guide.textContent,/Storybox 1\/2 · Recorded:/);
   assert.match(status.textContent,/1\/2 charges left · 8s cooldown/);
   assert.equal(action.getAttribute('aria-disabled'),'true');
   assert.equal(action.title,'Utility on cooldown.');
   const iris=run('iris');expect(iris,false,'','');assert.equal(action.textContent,'Guide objective · V');
   assert.equal(action.getAttribute('aria-label'),'Activate Iris Compass fictional objective guide');
   assert.ok(ui.activate(iris).ok);assert.match(guide.textContent,/Objective · Survivor contact/);
   const lifeline=run('lifeline');expect(lifeline,false,'','');assert.equal(action.textContent,'Guide evacuation · V');
   assert.equal(action.getAttribute('aria-label'),'Activate Lifeline Beacon fictional evacuation guide');
   assert.ok(ui.activate(lifeline).ok);assert.match(guide.textContent,/Evacuation · Gate · Objective pending/);
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});


test('domain and inspection filters partition the catalog without inventing playable access',()=>{
 const domains=['Air','Communications','Engineering','Espionage','Infantry','Land','Logistics','Medical','Protection','Reconnaissance','Rescue','Sea'];
 assert.deepEqual(CATALOG_DOMAINS,domains);
 const modes=['all','vehicle','utility','baseline','concept','inspectable','prototype','unmodeled'];
 const ids=(mode,domain='all',query='')=>ARSENAL.filter(item=>catalogMatches(item,mode,query,domain,MODEL_IDS)).map(item=>item.id);
 const knownModel=item=>item.ready==='vehicle'||MODEL_IDS.includes(item.id);
 for(const [mode,count] of [['all',58],['vehicle',33],['utility',20],['baseline',2],['concept',3],['inspectable',58],['prototype',3],['unmodeled',0]])assert.equal(ids(mode).length,count,mode);
 for(const d of domains)for(const m of modes){
  const expected=ARSENAL.filter(item=>item.domain===d&&(
   m==='all'||m===item.ready||(m==='inspectable'&&knownModel(item))||
   (m==='prototype'&&item.ready==='concept'&&knownModel(item))||
   (m==='unmodeled'&&item.ready==='concept'&&!knownModel(item)))).map(item=>item.id);
  assert.deepEqual(ids(m,d),expected,d+' / '+m);
 }
 for(const item of ARSENAL){
  assert.equal(catalogCanInspect(item,MODEL_IDS),knownModel(item),item.id);
  assert.ok(ids(item.ready,item.domain,item.id).includes(item.id),item.id);
 }
 assert.deepEqual(ids('utility','Engineering','Shelter Arc'),['shelter']);
 assert.deepEqual(ids('prototype','Engineering','Shelter Arc'),[]);
 assert.deepEqual(ids('prototype','Medical','TRIAGE'),[]);
 assert.deepEqual(ids('utility','Medical','TRIAGE'),['triage']);
 assert.deepEqual(ids('utility','Communications','Relay Crown'),['relay-tower']);
 assert.deepEqual(ids('prototype','Communications','Relay Crown'),[]);
 assert.deepEqual(ids('inspectable','Logistics','field grid'),['field-grid']);
 assert.deepEqual(ids('unmodeled','Sea','bluehaven'),[]);
 assert.deepEqual(ids('prototype','Sea','bluehaven'),[]);
 assert.deepEqual(ids('vehicle','Sea','bluehaven'),['bluehaven']);
 assert.deepEqual(ids('prototype','Air',''),[]);
 assert.deepEqual(ids('all','not-a-domain'),[]);
 assert.equal(catalogCanInspect(null,MODEL_IDS),false);
 assert.equal(ids('inspectable').length,ids('vehicle').length+ids('utility').length+ids('prototype').length+ids('baseline').length);
});

test('locker combines domain, preview readiness and search, resets all filters, and retains unsaved role choices',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const data={};let deny=false,closes=0,opened=[];
  const storage={getItem:k=>data[k],setItem:(k,v)=>{if(deny)throw Error('blocked');data[k]=v}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onPreview:id=>opened.push(id),onClosePreview:()=>closes++,onMessage:()=>{},previewButton});
  const controls=wrapper.children.find(n=>n.id==='equipment-controls'),at=id=>controls.children.find(n=>n.id===id);
  const domain=at('equipment-domain'),filter=at('equipment-filter'),search=at('equipment-search'),clear=at('equipment-clear'),results=at('equipment-results');
  const rows=catalog.querySelectorAll('[data-asset-id]'),visible=()=>rows.filter(n=>!n.hidden).map(n=>n.dataset.assetId),row=id=>rows.find(n=>n.dataset.assetId===id);
  const change=(el,value,type='change')=>{el.value=value;el.dispatchEvent(new Event(type))};
  assert.deepEqual(domain.children.map(n=>n.value),['all',...CATALOG_DOMAINS]);
  assert.equal(domain.value,'all');assert.ok(clear.disabled);
  for(const role of ['don','ally']){
   for(const ep of EPISODES){
    ui.setRole(role,ep.id);catalogToggle.click();
    assert.equal(domain.value,'all');assert.equal(filter.value,'all');assert.equal(search.value,'');
    assert.ok(clear.disabled);assert.equal(visible().length,58);
    change(domain,'Medical');assert.deepEqual(visible(),['mender','triage']);assert.equal(results.textContent,'2 of 58 equipment entries');
    change(filter,'prototype');assert.deepEqual(visible(),[]);
    change(filter,'utility');change(search,'triage','input');assert.deepEqual(visible(),['triage']);
    const preview=row('triage').children.find(n=>n.dataset.preview==='triage');preview.click();assert.equal(opened.at(-1),'triage');
    assert.ok(row('triage').children.some(n=>n.dataset.equip==='triage'));
    assert.equal(row('triage').children.some(n=>n.dataset.vehicle),false);
    const before=closes;change(search,'absent','input');assert.ok(closes>before&&catalog.hidden&&!controls.hidden);
    assert.match(results.textContent,/No equipment matches/);assert.ok(!clear.disabled);
    clear.click();assert.ok(search.focused&&!catalog.hidden&&clear.disabled);
    assert.equal(domain.value,'all');assert.equal(filter.value,'all');assert.equal(search.value,'');assert.equal(visible().length,58);
    change(filter,'unmodeled');assert.equal(visible().length,0);assert.ok(catalog.hidden&&!controls.hidden);assert.match(results.textContent,/No equipment matches/);
    change(filter,'inspectable');assert.equal(visible().length,58);assert.ok(visible().every(id=>row(id).children.some(n=>n.dataset.preview)));
    change(domain,'Sea');assert.ok(visible().includes('deepwatch'));
    assert.match(row('deepwatch').children.find(n=>n.dataset.vehicle).href,new RegExp('role='+role+'&episode='+ep.id+'$'));
   }
  }
  assert.equal(ui.selection('don'),'harbor');assert.equal(ui.selection('ally'),'mender');
  deny=true;ui.setRole('don',9);change(select,'glyph');
  assert.match(description.textContent,/local saving is unavailable/);
  ui.setRole('ally',4);assert.match(description.textContent,/local saving is unavailable/);
  assert.equal(select.value,'mender');ui.setRole('don',3);assert.equal(select.value,'glyph');assert.match(description.textContent,/local saving is unavailable/);
  deny=false;change(select,'iris');assert.ok(!description.textContent.includes('local saving is unavailable'));ui.setRole('ally',2);
  assert.ok(!description.textContent.includes('local saving is unavailable'));assert.equal(ui.selection('don'),'iris');
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('locker updates both facet labels in place without equipping, persisting or disabling zero-count choices',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let writes=0;const store={};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:k=>store[k],setItem:(k,v)=>{writes++;store[k]=v}},onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const controls=wrapper.children.find(n=>n.id==='equipment-controls'),at=id=>controls.children.find(n=>n.id===id);
  const domain=at('equipment-domain'),filter=at('equipment-filter'),search=at('equipment-search'),clear=at('equipment-clear');
  const option=(el,key)=>el.children.find(node=>node.value===key);
  const change=(el,value,type='change')=>{el.value=value;el.dispatchEvent(new Event(type))};
  const chapterOption=option(filter,'chapter-utility'),allDomains=option(domain,'all');
  for(const role of ['don','ally'])for(const ep of EPISODES){
   ui.setRole(role,ep.id);catalogToggle.click();
   const count=ep.mode==='boss'?17:18;
   assert.equal(chapterOption.textContent,`Chapter-compatible utilities (${count})`);
   assert.equal(allDomains.textContent,'All domains (58)');
   change(domain,'Medical');assert.equal(option(filter,'utility').textContent,'Playable utilities (2)');
   assert.equal(option(filter,'prototype').textContent,'Prototype concepts (0)');
   change(filter,'utility');change(search,'triage','input');
   assert.equal(allDomains.textContent,'All domains (1)');assert.equal(option(domain,'Medical').textContent,'Medical (1)');
   assert.equal(option(domain,'Air').textContent,'Air (0)');assert.equal(option(domain,'Air').disabled,false);
   change(domain,'Air');assert.equal(option(filter,'all').textContent,'All (0)');assert.ok(catalog.hidden);
   assert.equal(filter.value,'utility');assert.equal(domain.value,'Air');
   clear.click();assert.equal(allDomains.textContent,'All domains (58)');assert.equal(chapterOption.textContent,`Chapter-compatible utilities (${count})`);
   assert.equal(option(filter,'chapter-utility'),chapterOption);assert.equal(option(domain,'all'),allDomains);
   assert.equal(writes,0);assert.equal(ui.selection(role),role==='don'?'harbor':'mender');
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

// Two separate briefing sessions sharing one local loadout key. The DOM double
// executes the real dropdown and role/episode handlers; no layout claims.
function locker(storage){
 const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
 wrapper.append(select,description,catalogToggle,catalog,previewButton);
 const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
 return {ui,select,description,equip(id){select.value=id;select.dispatchEvent(new Event('change'))}};
}
const LOADOUT_KEY='bb-the-don-loadout-v1';
test('sequential edits from separate lockers preserve the opposite role and the visible mission choice',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  let record=JSON.stringify({don:'harbor',ally:'mender'}),writes=0;
  const storage={getItem:key=>{assert.equal(key,LOADOUT_KEY);return record},setItem:(key,value)=>{assert.equal(key,LOADOUT_KEY);record=value;writes++}};
  const a=locker(storage),b=locker(storage);
  a.ui.setRole('don',9);b.ui.setRole('ally',5);
  a.equip('glyph');b.equip('iris');
  assert.deepEqual(JSON.parse(record),{don:'glyph',ally:'iris'});
  // A launched run must keep the shown loadout until the next briefing.
  b.equip('lifeline');a.equip('harbor');
  assert.equal(b.ui.selection('ally'),b.select.value);
  assert.equal(b.ui.selection('ally'),'lifeline');
  assert.deepEqual(JSON.parse(record),{don:'harbor',ally:'lifeline'});
  a.ui.setRole('ally',2);assert.equal(a.select.value,'lifeline');
  b.equip('supply');
  assert.equal(a.select.value,'lifeline');assert.equal(a.ui.selection('ally'),'lifeline');
  assert.equal(JSON.parse(record).ally,'supply');
  a.ui.setRole('ally',3);assert.equal(a.select.value,'supply');
  b.ui.setRole('don',1);assert.equal(b.select.value,'harbor');
  assert.equal(writes,5,'entering a briefing does not write preferences');
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});
test('a blocked or malformed loadout read never replaces stored role choices; pending edits retry safely',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  let record=JSON.stringify({don:'whisper',ally:'lifeline'}),denied=true,writes=0;
  const storage={getItem:()=>{if(denied)throw Error('denied read');return record},setItem:(_key,value)=>{writes++;record=value}};
  const a=locker(storage);
  a.ui.setRole('don',1);a.equip('glyph');
  assert.equal(writes,0);assert.equal(a.ui.selection('don'),'glyph');
  assert.match(a.description.textContent,/local saving is unavailable/);
  denied=false;
  a.ui.setRole('ally',9);assert.equal(a.select.value,'lifeline');
  assert.match(a.description.textContent,/local saving is unavailable/);
  a.equip('iris');
  assert.deepEqual(JSON.parse(record),{don:'glyph',ally:'iris'});
  assert.equal(writes,1);assert.doesNotMatch(a.description.textContent,/local saving is unavailable/);
  record='broken json';
  a.ui.setRole('don',3);a.equip('echo');
  assert.equal(record,'broken json');assert.equal(writes,1);assert.equal(a.ui.selection('don'),'echo');
  assert.match(a.description.textContent,/local saving is unavailable/);
  // A repaired record is read before the next explicit equip. Unchanged
  // role data is retained even when the other role had a pending choice.
  record=JSON.stringify({don:'harbor',ally:'supply'});
  a.equip('glyph');assert.deepEqual(JSON.parse(record),{don:'glyph',ally:'supply'});
  assert.equal(writes,2);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});
test('a failed write retains session changes without clobbering an externally updated untouched role',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  let record=JSON.stringify({don:'harbor',ally:'mender'}),fail=true;
  const storage={getItem:()=>record,setItem:(_key,value)=>{if(fail)throw Error('quota');record=value}};
  const a=locker(storage);a.ui.setRole('don',1);a.equip('glyph');
  record=JSON.stringify({don:'harbor',ally:'glimpse'});fail=false;
  a.ui.setRole('ally',2);assert.equal(a.select.value,'glimpse');
  a.ui.setRole('don',3);assert.equal(a.select.value,'glyph');assert.match(a.description.textContent,/local saving is unavailable/);
  a.equip('echo');
  assert.deepEqual(JSON.parse(record),{don:'echo',ally:'glimpse'});
  assert.doesNotMatch(a.description.textContent,/local saving is unavailable/);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});


test('all 58 model triggers have distinct accessible names and provide their own explicit return-focus target',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const opened=[];
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:null,onPreview:(id,trigger)=>opened.push({id,trigger}),onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const names=new Set();
  ui.setRole('don',9);catalogToggle.click();
  for(const row of catalog.querySelectorAll('[data-asset-id]')){
   const id=row.dataset.assetId,b=row.children.find(n=>n.dataset.preview===id);
   const name=b.getAttribute('aria-label');
   assert.equal(name,'Inspect '+itemFor(id).name+' 3D model');
   assert.equal(b.getAttribute('aria-controls'),'asset-preview');
   assert.equal(b.getAttribute('aria-expanded'),'false');
   names.add(name);b.click();assert.deepEqual(opened.at(-1),{id,trigger:b});
  }
  assert.equal(names.size,58);
  for(const utility of ARSENAL.filter(i=>i.ready==='utility')){
   select.value=utility.id;select.dispatchEvent(new Event('change'));
   assert.equal(previewButton.getAttribute('aria-label'),'Inspect '+utility.name+' 3D model');
   assert.equal(previewButton.getAttribute('aria-controls'),'asset-preview');
   assert.equal(previewButton.getAttribute('aria-expanded'),'false');
   previewButton.click();assert.deepEqual(opened.at(-1),{id:utility.id,trigger:previewButton});
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

// The real locker HUD distinguishes a live timed effect from its much
// longer cooldown, and does not rewrite accessible names on every HUD tick.
test('utility HUD distinguishes active time from cooldown for both roles in all nine chapters',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let nameWrites=0;const setAttribute=action.setAttribute.bind(action);
  action.setAttribute=(key,value)=>{if(key==='aria-label')nameWrites++;setAttribute(key,value)};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:null,onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const timed=[['iris',6],['echo',1.5],['harbor',3],['glimpse',8],['lifeline',8],['relay-tower',10]];
  for(const ep of EPISODES)for(const role of ['don','ally'])for(const [id,duration] of timed){
   const run=createRun(ep,role,'runner',id);
   ui.update(run);assert.doesNotMatch(status.textContent,/active|cooldown/);
   assert.ok(ui.activate(run).ok,id);
   const cooldown=itemFor(id).cooldown;
   assert.match(status.textContent,new RegExp(cooldown+'s cooldown · '+Math.ceil(duration)+'s active'),id);
   const count=nameWrites;
   for(let tick=0;tick<20;tick++)ui.update(run);
   assert.equal(nameWrites,count,'unchanged HUD should not mutate its accessible name');
   run.status='paused';const frozen=run.time;step(run,.08);assert.equal(run.time,frozen);ui.update(run);
   assert.match(status.textContent,new RegExp(Math.ceil(duration)+'s active'));
   run.status='playing';run.time=duration-.01;ui.update(run);
   assert.match(status.textContent,/1s active$/);
   run.time=duration;ui.update(run);
   assert.doesNotMatch(status.textContent,/active/);
   assert.match(status.textContent,/cooldown/);
   run.time=cooldown;run.shieldActive=0;ui.update(run);
   assert.doesNotMatch(status.textContent,/active|cooldown/);
  }
  const glyph=createRun(EPISODES[0],'don','runner','glyph');
  assert.ok(ui.activate(glyph).ok);
  assert.match(status.textContent,/24s until next start/);
  assert.doesNotMatch(status.textContent,/active/,'the live glyph target already has its own timer');
  assert.match(guide.textContent,/21s/);
  const mender=createRun(EPISODES[0],'ally','runner','mender');
  mender.player.hp=50;assert.ok(ui.activate(mender).ok);
  assert.match(status.textContent,/20s cooldown/);assert.doesNotMatch(status.textContent,/active/);
  const supply=createRun(EPISODES[0],'ally','runner','supply');
  assert.ok(ui.activate(supply).ok);assert.match(status.textContent,/10s cooldown/);
  assert.doesNotMatch(status.textContent,/active/);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});


test('chapter-compatible filter uses real chapter modes and never promises instantaneous activation',()=>{
 for(const ep of EPISODES)for(const role of ['don','ally']){
  const escort=['rescue','escort'].includes(ep.mode);
  const compatible=ARSENAL.filter(item=>catalogMatches(item,'chapter-utility','','all',MODEL_IDS,ep));
  assert.equal(compatible.length,ep.mode==='boss'?17:18);
  assert.ok(compatible.every(item=>item.ready==='utility'));
  assert.equal(compatible.some(item=>item.id==='float'),escort);
  assert.equal(catalogMatches(itemFor('float'),'chapter-utility','float rescue','Rescue',MODEL_IDS,ep),escort);
  assert.equal(catalogMatches(itemFor('float'),'chapter-utility','float rescue','Medical',MODEL_IDS,ep),false);
  for(const item of UTILITY){
   const s=createRun(ep,role,'runner',item.id);
   const before=JSON.stringify(s);
   const fit=utilityChapterFit(item,ep);
   assert.equal(fit.compatible,(item.id!=='float'||escort)&&(item.id!=='trace-gloves'||ep.mode==='collect')&&(item.id!=='sable-kit'||ep.mode==='defend'));
   assert.equal(fit.capacity,(item.id==='float'&&!escort||item.id==='trace-gloves'&&ep.mode!=='collect'||item.id==='sable-kit'&&ep.mode!=='defend')?0:item.id==='caretaker'&&!escort?1:item.charges);
   if(item.id==='float')assert.equal(utilityAvailability(s).code,escort?'no-escort':'escort-only');
   if(item.id==='caretaker')assert.equal(utilityStatus(s).care.limit,fit.capacity);
   assert.equal(JSON.stringify(s),before);
  }
 }
 assert.equal(ARSENAL.filter(item=>catalogMatches(item,'chapter-utility','','all',MODEL_IDS)).length,0);
 assert.equal(utilityChapterFit(itemFor('float'),{mode:'invalid'}).compatible,false);
});
test('briefing and locker warn of a chapter-incompatible utility, retain role preferences, and show the effective check-in capacity',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const store={};let writes=0,opened=[];
  const storage={getItem:k=>store[k],setItem:(k,v)=>{writes++;store[k]=v}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onPreview:id=>opened.push(id),onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const filter=wrapper.children.find(n=>n.id==='equipment-controls').children.find(n=>n.id==='equipment-filter');
  const rows=catalog.querySelectorAll('[data-asset-id]'),row=id=>rows.find(n=>n.dataset.assetId===id);
  const detail=id=>row(id).children.find(n=>n.tagName==='SMALL').textContent;
  const equip=id=>row(id).children.find(n=>n.dataset.equip===id);
  for(const role of ['don','ally']){
   ui.setRole(role,1);catalogToggle.click();equip('float').click();
   assert.match(description.textContent,/Contact a survivor first/);
   assert.equal(ui.selection(role),'float');
   const before=writes;
   ui.setRole(role,2);catalogToggle.click();
   assert.equal(writes,before);assert.equal(select.value,'float');
   assert.match(description.textContent,/Not usable in this episode/);
   assert.match(detail('float'),/Not usable in this episode/);
   previewButton.click();assert.equal(opened.at(-1),'float');
   filter.value='chapter-utility';filter.dispatchEvent(new Event('change'));
   assert.equal(rows.filter(n=>!n.hidden).length,18);assert.ok(row('float').hidden);
   filter.value='utility';filter.dispatchEvent(new Event('change'));
   assert.equal(rows.filter(n=>!n.hidden).length,20);assert.equal(row('float').hidden,false);
   equip('caretaker').click();
   assert.match(description.textContent,/1 available check-in per attempt · 12s cooldown/);
   assert.match(detail('caretaker'),/Only the companion is eligible/);
   ui.setRole(role,4);
   assert.match(description.textContent,/2 available check-ins per attempt · 12s cooldown/);
   assert.match(detail('float'),/Contact a survivor first/);
   assert.doesNotMatch(description.textContent,/Only the companion is eligible/);
   catalogToggle.click();filter.value='chapter-utility';filter.dispatchEvent(new Event('change'));
   assert.equal(rows.filter(n=>!n.hidden).length,18);
  }
  assert.equal(ui.selection('don'),'caretaker');assert.equal(ui.selection('ally'),'caretaker');
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});


test('HUD never promises incompatible or exhausted charges; a final active effect and glyph challenge may finish',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:null,onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  for(const ep of EPISODES)for(const role of ['don','ally']){
   const escort=['rescue','escort'].includes(ep.mode);
   const petal=createRun(ep,role,'runner','float'),before=JSON.stringify(petal);
   ui.update(petal);
   assert.equal(status.textContent,escort?'Float Petal · 2/2 charges left':'Float Petal · Not usable in this episode');
   assert.equal(JSON.stringify(petal),before);
   if(!escort){assert.equal(action.getAttribute('aria-disabled'),'true');assert.match(guide.textContent,/survivor chapters/);assert.equal(ui.activate(petal).ok,false);assert.equal(JSON.stringify(petal),before);}
   const iris=createRun(ep,role,'runner','iris');
   for(let i=0;i<3;i++){iris.time=i*8;assert.ok(ui.activate(iris).ok);}
   assert.equal(status.textContent,'Iris Compass · 0/3 charges left · Depleted this attempt · 6s active');
   assert.match(guide.textContent,/Objective/);assert.equal(action.getAttribute('aria-disabled'),'true');
   iris.time+=6;ui.update(iris);
   assert.equal(status.textContent,'Iris Compass · 0/3 charges left · Depleted this attempt');assert.equal(guide.textContent,'No charges remaining this attempt.');
   assert.equal(ui.activate(iris).ok,false);
   const glyph=createRun(ep,role,'runner','glyph');
   assert.ok(ui.activate(glyph).ok);glyph.time=24;assert.ok(ui.activate(glyph).ok);
   assert.equal(status.textContent,'Glyph Key · 0/2 charges left · Final sequence');assert.match(guide.textContent,/Target:/);
   assert.equal(action.getAttribute('aria-disabled'),'false');
   glyph.time=45;ui.update(glyph);assert.equal(status.textContent,'Glyph Key · 0/2 charges left · Depleted this attempt');
   assert.equal(action.getAttribute('aria-disabled'),'true');assert.equal(ui.activate(glyph).ok,false);
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('briefing comparison is chapter-aware, read-only until explicitly equipped, and isolated by role',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let writes=0;const store={};const storage={getItem:k=>store[k],setItem:(k,v)=>{writes++;store[k]=v}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const panel=wrapper.children.find(n=>n.id==='utility-compare');
  const compare=panel.children.find(n=>n.id==='utility-compare-select'),body=panel.children.find(n=>n.id==='utility-compare-body');
  const cards=body.children[0],commit=body.children.find(n=>n.id==='utility-compare-equip');
  const compareWith=id=>{compare.value=id;compare.dispatchEvent(new Event('change'))};
  ui.setRole('don',9);
  assert.equal(select.value,'harbor');assert.ok(body.hidden);
  assert.equal(compare.children.length,20);assert.ok(!compare.children.some(n=>n.value==='harbor'));
  compareWith('float');
  assert.equal(body.hidden,false);assert.equal(writes,0);assert.equal(ui.selection('don'),'harbor');
  assert.equal(cards.children[0].dataset.utilityId,'harbor');assert.equal(cards.children[1].dataset.compatible,'false');
  assert.match(cards.children[1].children[2].textContent,/0 charges.*Not applicable/);
  assert.equal(commit.getAttribute('aria-label'),'Equip Float Petal for The Don');
  commit.click();
  assert.equal(writes,1);assert.equal(ui.selection('don'),'float');assert.equal(ui.selection('ally'),'mender');
  assert.ok(!body.hidden&&select.focused);assert.equal(compare.value,'harbor');assert.ok(!compare.children.some(n=>n.value==='float'));
  ui.setRole('ally',1);assert.ok(body.hidden);assert.equal(compare.value,'');assert.equal(select.value,'mender');
  compareWith('caretaker');assert.equal(cards.children[1].dataset.compatible,'true');assert.match(cards.children[1].children[2].textContent,/2 check-ins/);
  const before=writes;compareWith('cairn');assert.ok(body.hidden);commit.click();assert.equal(writes,before);
  // Switching the existing equip select preserves a distinct comparison and
  // refreshes its equipped column, rather than creating a second slot.
  compareWith('iris');select.value='whisper';select.dispatchEvent(new Event('change'));
  assert.equal(cards.children[0].dataset.utilityId,'whisper');assert.equal(cards.children[1].dataset.utilityId,'iris');
  assert.equal(ui.selection('ally'),'whisper');assert.equal(ui.selection('don'),'float');
 }finally{globalThis.document=previous;}
});

test('comparison inspection reuses canonical preview, closes before replacing openers, and never equips implicitly',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const store={};let writes=0,opener=null,opened=[],closed=[];
  const storage={getItem:k=>store[k],setItem:(k,v)=>{writes++;store[k]=v}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,
   onPreview:(id,trigger)=>{opener?.setAttribute('aria-expanded','false');opener=trigger;trigger.setAttribute('aria-expanded','true');opened.push(id)},
   onClosePreview:()=>{if(opener){assert.ok(opener.parent?.parent?.parent,'close occurs before card removal');opener.setAttribute('aria-expanded','false');closed.push(opener.dataset.comparePreview);opener=null}},
   onMessage:()=>{},previewButton});
  const section=wrapper.children.find(n=>n.id==='utility-compare'),compare=section.children.find(n=>n.id==='utility-compare-select'),body=section.children.find(n=>n.id==='utility-compare-body'),cards=body.children[0];
  const choose=id=>{compare.value=id;compare.dispatchEvent(new Event('change'))};
  const button=index=>cards.children[index].children.find(n=>n.dataset.comparePreview);
  // Every distinct utility has a model and can be inspected independently,
  // including Float Petal when incompatible in the final chapter.
  for(const [role,chapter] of [['don',9],['ally',1]]){
   ui.setRole(role,chapter);
   const equipped=select.value;
   for(const item of UTILITY.filter(i=>i.id!==equipped)){
    choose(item.id);
    const current=button(0),candidate=button(1);
    assert.ok(current&&candidate,'comparison cards expose both model controls');
    assert.equal(current.dataset.comparePreview,equipped);
    assert.equal(candidate.dataset.comparePreview,item.id);
    assert.equal(candidate.getAttribute('aria-controls'),'asset-preview');
    assert.equal(candidate.getAttribute('aria-label'),'Inspect '+item.name+' 3D model');
    current.click();assert.equal(opened.at(-1),equipped);
    candidate.click();assert.equal(opened.at(-1),item.id);
    assert.equal(current.getAttribute('aria-expanded'),'false');
    assert.equal(candidate.getAttribute('aria-expanded'),'true');
    choose('');
    assert.equal(candidate.getAttribute('aria-expanded'),'false');
    assert.equal(closed.at(-1),item.id);
    assert.equal(body.hidden,true);
    assert.equal(ui.selection(role),equipped);
   }
  }
  assert.equal(writes,0);
 }finally{globalThis.document=previous;}
});

test('catalog utility shortcuts compare all other utilities in every role and chapter without changing loadouts',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const store={};let writes=0,opener=null,closed=0;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:k=>store[k],setItem:(k,v)=>{writes++;store[k]=v}},
    onPreview:(id,trigger)=>{opener=trigger;trigger.setAttribute('aria-expanded','true')},
    onClosePreview:()=>{if(opener){assert.ok(opener.parent?.parent?.parent,'preview closes before comparison card removal');opener.setAttribute('aria-expanded','false');opener=null;closed++}},
    onMessage:()=>{},previewButton});
  const section=wrapper.children.find(n=>n.id==='utility-compare'),compare=section.children.find(n=>n.id==='utility-compare-select'),body=section.children.find(n=>n.id==='utility-compare-body'),cards=body.children[0];
  const controls=wrapper.children.find(n=>n.id==='equipment-controls');
  const search=controls.children.find(n=>n.id==='equipment-search'),filter=controls.children.find(n=>n.id==='equipment-filter'),domain=controls.children.find(n=>n.id==='equipment-domain');
  const rows=catalog.querySelectorAll('[data-asset-id]');
  const direct=id=>rows.find(r=>r.dataset.assetId===id).children.find(n=>n.dataset.compareUtility===id);
  assert.equal(rows.filter(r=>r.children.some(n=>n.dataset.compareUtility)).length,UTILITY.length);
  for(const role of ['don','ally'])for(const chapter of EPISODES){
   ui.setRole(role,chapter.id);catalogToggle.click();
   const equipped=ui.selection(role);
   assert.ok(direct(equipped).disabled);
   assert.equal(compare.value,'');assert.ok(body.hidden);
   for(const item of UTILITY.filter(i=>i.id!==equipped)){
    search.value=item.name;search.dispatchEvent(new Event('input'));
    filter.value='utility';filter.dispatchEvent(new Event('change'));
    domain.value=item.domain;domain.dispatchEvent(new Event('change'));
    const button=direct(item.id);
    assert.ok(!button.disabled);
    assert.equal(button.getAttribute('aria-label'),'Compare '+item.name+' with equipped utility');
    assert.equal(button.getAttribute('aria-controls'),'utility-compare-body');
    button.click();
    assert.equal(compare.value,item.id);assert.ok(compare.focused&&!body.hidden);
    assert.equal(cards.children[0].dataset.utilityId,equipped);
    assert.equal(cards.children[1].dataset.utilityId,item.id);
    assert.equal(cards.children[1].dataset.compatible,String(utilityChapterFit(item,chapter).compatible));
    assert.equal(search.value,item.name);assert.equal(filter.value,'utility');assert.equal(domain.value,item.domain);
    assert.equal(select.value,equipped);assert.equal(ui.selection(role),equipped);assert.equal(writes,0);
    const preview=cards.children[1].children.find(n=>n.dataset.comparePreview===item.id);
    preview.click();assert.equal(preview.getAttribute('aria-expanded'),'true');
    const before=closed;button.click();assert.equal(closed,before+1);assert.equal(preview.getAttribute('aria-expanded'),'false');
   }
  }
  ui.setRole('don',9);catalogToggle.click();direct('float').click();
  body.children.find(n=>n.id==='utility-compare-equip').click();assert.equal(writes,1);
  assert.equal(ui.selection('don'),'float');assert.equal(ui.selection('ally'),'mender');
  assert.equal(compare.value,'harbor');assert.ok(!body.hidden);
  assert.ok(direct('float').disabled);assert.ok(!direct('harbor').disabled);
 }finally{globalThis.document=previous;}
});

test('comparison return follows only a visible originating row without changing selection or filters',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let writes=0,closes=0;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>null,setItem:()=>writes++},onPreview:()=>{},onClosePreview:()=>closes++,onMessage:()=>{},previewButton});
  const section=wrapper.children.find(n=>n.id==='utility-compare'),compare=section.children.find(n=>n.id==='utility-compare-select'),body=section.children.find(n=>n.id==='utility-compare-body');
  const back=body.children.find(n=>n.id==='utility-compare-return');assert.ok(back,'explicit return action exists');
  const controls=wrapper.children.find(n=>n.id==='equipment-controls');
  const search=controls.children.find(n=>n.id==='equipment-search'),filter=controls.children.find(n=>n.id==='equipment-filter'),domain=controls.children.find(n=>n.id==='equipment-domain');
  const direct=id=>catalog.querySelectorAll('[data-asset-id]').find(r=>r.dataset.assetId===id).children.find(n=>n.dataset.compareUtility===id);
  for(const role of ['don','ally'])for(const chapter of EPISODES){
   ui.setRole(role,chapter.id);assert.ok(back.hidden);catalogToggle.click();
   const equipped=select.value;
   filter.value='utility';filter.dispatchEvent(new Event('change'));
   domain.value='Reconnaissance';domain.dispatchEvent(new Event('change'));
   search.value='Iris Compass';search.dispatchEvent(new Event('input'));
   const source=direct('iris');source.focused=false;source.click();
   assert.equal(compare.value,'iris');assert.ok(!back.hidden);
   assert.equal(back.getAttribute('aria-label'),'Back to Iris Compass in equipment catalog');
   const before=closes;back.click();
   assert.ok(source.focused);assert.equal(closes,before+1);
   assert.equal(compare.value,'iris');assert.equal(select.value,equipped);
   assert.equal(filter.value,'utility');assert.equal(domain.value,'Reconnaissance');assert.equal(search.value,'Iris Compass');
   search.value='Iris';search.dispatchEvent(new Event('input'));assert.ok(!back.hidden);
   search.value='absent';search.dispatchEvent(new Event('input'));assert.ok(back.hidden);
   search.value='Iris';search.dispatchEvent(new Event('input'));assert.ok(back.hidden);
   source.click();assert.ok(!back.hidden);
   compare.value='glyph';compare.dispatchEvent(new Event('change'));assert.ok(back.hidden);
   source.click();assert.ok(!back.hidden);
   catalogToggle.click();assert.ok(back.hidden);
   catalogToggle.click();assert.ok(back.hidden);
   source.click();assert.ok(!back.hidden);
   assert.equal(writes,0);
  }
  ui.setRole('don',9);catalogToggle.click();direct('iris').click();assert.ok(!back.hidden);
  body.children.find(n=>n.id==='utility-compare-equip').click();assert.ok(back.hidden);assert.ok(!body.hidden);assert.equal(compare.value,'harbor');assert.equal(writes,1);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('explicit comparison equipment swap retains the prior item for reversible review, with one saved slot per role',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let writes=0,opener=null,closed=0;
  const store={};const storage={getItem:k=>store[k],setItem:(k,v)=>{writes++;store[k]=v}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,
   onPreview:(id,trigger)=>{opener=trigger;trigger.setAttribute('aria-expanded','true')},
   onClosePreview:()=>{if(opener){assert.ok(opener.parent?.parent?.parent);opener.setAttribute('aria-expanded','false');opener=null;closed++}},onMessage:()=>{},previewButton});
  const section=wrapper.children.find(n=>n.id==='utility-compare'),compare=section.children.find(n=>n.id==='utility-compare-select'),body=section.children.find(n=>n.id==='utility-compare-body');
  const cards=body.children[0],equip=body.children.find(n=>n.id==='utility-compare-equip'),back=body.children.find(n=>n.id==='utility-compare-return');
  const controls=wrapper.children.find(n=>n.id==='equipment-controls');
  const search=controls.children.find(n=>n.id==='equipment-search'),filter=controls.children.find(n=>n.id==='equipment-filter'),domain=controls.children.find(n=>n.id==='equipment-domain');
  for(const role of ['don','ally'])for(const chapter of EPISODES){
   ui.setRole(role,chapter.id);const original=select.value,other=role==='don'?'ally':'don',otherValue=ui.selection(other),candidate='float';
   if(original===candidate)throw Error('test must start from a distinct original');
   catalogToggle.click();search.value='Float Petal';search.dispatchEvent(new Event('input'));
   filter.value='utility';filter.dispatchEvent(new Event('change'));domain.value='Rescue';domain.dispatchEvent(new Event('change'));
   const row=catalog.querySelectorAll('[data-asset-id]').find(r=>r.dataset.assetId===candidate);
   row.children.find(n=>n.dataset.compareUtility===candidate).click();assert.equal(compare.value,candidate);assert.ok(!back.hidden);
   const before=writes,prevClosed=closed,preview=cards.children[1].children.find(n=>n.dataset.comparePreview===candidate);
   preview.click();assert.equal(preview.getAttribute('aria-expanded'),'true');
   equip.click();
   assert.equal(writes,before+1);assert.equal(closed,prevClosed+1);assert.equal(preview.getAttribute('aria-expanded'),'false');
   assert.equal(ui.selection(role),candidate);assert.equal(ui.selection(other),otherValue);assert.equal(select.value,candidate);
   assert.equal(compare.value,original);assert.equal(cards.children[0].dataset.utilityId,candidate);assert.equal(cards.children[1].dataset.utilityId,original);
   assert.equal(equip.textContent,'Equip '+itemFor(original).name);assert.ok(!body.hidden&&back.hidden&&select.focused);
   assert.equal(search.value,'Float Petal');assert.equal(filter.value,'utility');assert.equal(domain.value,'Rescue');
   assert.equal(cards.children[0].dataset.compatible,String(utilityChapterFit(itemFor(candidate),chapter).compatible));
   assert.match(cards.children[0].children[2].textContent,/per attempt.*Cooldown:/);
   assert.match(cards.children[1].children[2].textContent,/per attempt.*Cooldown:/);
   // Revert is an explicit action; no second inventory slot or implicit write.
   equip.click();assert.equal(writes,before+2);assert.equal(ui.selection(role),original);assert.equal(ui.selection(other),otherValue);
   assert.equal(compare.value,candidate);assert.equal(cards.children[0].dataset.utilityId,original);
   assert.equal(JSON.parse(store['bb-the-don-loadout-v1'])[role],original);
   compare.value='';compare.dispatchEvent(new Event('change'));assert.ok(body.hidden);assert.equal(writes,before+2);
  }
 }finally{globalThis.document=previous;}
});

test('finite utility stock does not regenerate when cooldown ends, while a fresh attempt restores the selected inventory',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const store={};const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},onMessage:()=>{},onPreview:()=>{},onClosePreview:()=>{},previewButton});
  const item=itemFor('iris');
  for(const role of ['don','ally'])for(const ep of EPISODES){
   ui.setRole(role,ep.id);select.value=item.id;select.dispatchEvent(new Event('change'));
   assert.match(description.textContent,/3 charges per attempt · 8s cooldown between uses \(no refill\)/);
   const run=createRun(ep,role,'runner',ui.selection(role));
   for(let used=1;used<=item.charges;used++){
    assert.ok(ui.activate(run).ok);assert.equal(run.inventory.charges,item.charges-used);
    run.time=run.inventory.nextAt;
    ui.update(run);assert.equal(run.inventory.charges,item.charges-used);
   }
   assert.equal(utilityAvailability(run).code,'empty');assert.match(status.textContent,/Depleted/);
   assert.equal(ui.activate(run).ok,false);
   const fresh=createRun(ep,role,'runner',ui.selection(role));assert.equal(fresh.inventory.charges,item.charges);assert.equal(fresh.inventory.nextAt,0);
  }
 }finally{globalThis.document=previous;}
});

// A live Glyph sequence can be operated while its next-start timer is still
// running. Expiry must not confuse that timer with refilling a spent charge.
test('Glyph HUD distinguishes current puzzle, cooldown after expiry, and permanent depletion in all role/chapter contexts',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:null,onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  for(const ep of EPISODES)for(const role of ['don','ally']){
   const run=createRun(ep,role,'runner','glyph');ui.update(run);
   assert.equal(status.textContent,'Glyph Key · 2/2 charges left');
   assert.ok(ui.activate(run).ok);
   assert.equal(status.textContent,'Glyph Key · 1/2 charges left · 24s until next start');
   assert.equal(action.getAttribute('aria-disabled'),'false','matching remains available during next-start delay');
   run.time=21;ui.update(run);
   assert.equal(status.textContent,'Glyph Key · 1/2 charges left · 3s cooldown');
   assert.equal(action.getAttribute('aria-disabled'),'true');assert.equal(action.title,'Utility on cooldown.');
   run.time=24;ui.update(run);
   assert.equal(status.textContent,'Glyph Key · 1/2 charges left');
   assert.ok(ui.activate(run).ok);
   assert.equal(status.textContent,'Glyph Key · 0/2 charges left · Final sequence');
   run.time=100;ui.update(run);
   assert.equal(status.textContent,'Glyph Key · 0/2 charges left · Depleted this attempt');
   assert.equal(action.getAttribute('aria-disabled'),'true');assert.equal(action.title,'No charges remaining this attempt.');
   assert.equal(ui.activate(run).ok,false);
   const retry=createRun(ep,role,'runner','glyph');ui.update(retry);
   assert.equal(status.textContent,'Glyph Key · 2/2 charges left');
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('briefing pin button scopes dropdown, compare and catalog equip to one episode; clear restores role default',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const store={},storage={getItem:k=>store[k],setItem:(k,v)=>{store[k]=v}};
  let closes=0;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onPreview:()=>{},onClosePreview:()=>closes++,onMessage:()=>{},previewButton});
  const scope=wrapper.children.find(n=>n.id==='utility-scope');
  const [pin,label]=scope.children,compare=wrapper.children.find(n=>n.id==='utility-compare');
  const candidate=compare.children.find(n=>n.id==='utility-compare-select'),body=compare.children.find(n=>n.id==='utility-compare-body');
  const swap=body.children.find(n=>n.id==='utility-compare-equip');
  const change=(id)=>{select.value=id;select.dispatchEvent(new Event('change'))};
  const record=()=>JSON.parse(store[LOADOUT_KEY]);
  assert.equal(pin.getAttribute('aria-describedby'),label.id);
  for(const role of ['don','ally'])for(const ep of EPISODES){
   ui.setRole(role,ep.id);
   assert.equal(pin.textContent,'Pin to episode '+ep.id);
   const initial=select.value,other=role==='don'?'ally':'don',otherInitial=ui.selection(other);
   const before=closes;pin.click();assert.ok(closes>before&&pin.focused);
   assert.equal(pin.textContent,'Use role default');
   assert.match(label.textContent,new RegExp('Episode '+ep.id+' only'));
   change('float');
   assert.equal(ui.selection(role),'float');
   assert.equal(record()[role],initial);
   assert.equal(record().episodeOverrides[role][ep.id],'float');
   assert.equal(ui.selection(other),otherInitial);
   // Comparison and catalog are existing equip event paths, not separate
   // inventory slots or writes to the role default.
   candidate.value='supply';candidate.dispatchEvent(new Event('change'));swap.click();
   assert.equal(select.value,'supply');
   assert.equal(record().episodeOverrides[role][ep.id],'supply');
   catalogToggle.click();
   const row=catalog.querySelectorAll('[data-asset-id]').find(r=>r.dataset.assetId==='caretaker');
   row.children.find(n=>n.dataset.equip==='caretaker').click();
   assert.equal(select.value,'caretaker');
   assert.equal(record().episodeOverrides[role][ep.id],'caretaker');
   const outside=ep.id===9?1:ep.id+1;
   ui.setRole(role,outside);
   assert.equal(select.value,initial);
   assert.equal(pin.textContent,'Pin to episode '+outside);
   ui.setRole(role,ep.id);
   assert.equal(select.value,'caretaker');
   pin.click();assert.equal(select.value,initial);
   assert.equal(pin.textContent,'Pin to episode '+ep.id);
   assert.equal(Object.hasOwn(record().episodeOverrides[role],ep.id),false);
  }
  // Hook the actual generated scope button to the existing controller
  // navigator (DOM doubles, not a physical controller or browser layout).
  const doc={activeElement:select};
  for(const target of [select,pin]){
   target.tabIndex=0;target.closest=()=>null;target.getClientRects=()=>[{}];
   target.focus=()=>{doc.activeElement=target};
  }
  const root={ownerDocument:doc,querySelectorAll:()=>[select,pin]};
  ui.setRole('don',9);select.focus();
  assert.ok(navigateMenu(root,[13]));
  assert.equal(doc.activeElement,pin);
  assert.ok(navigateMenu(root,[0]));
  assert.equal(pin.textContent,'Use role default');
  assert.equal(record().episodeOverrides.don[9],select.value);
  assert.ok(navigateMenu(root,[0]));
  assert.equal(pin.textContent,'Pin to episode 9');
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('optional campaign loadout plan stays read-only, refreshes on existing equip/pin actions and follows role/chapter without hidden rows',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let raw=JSON.stringify({don:'float',ally:'caretaker',episodeOverrides:{don:{2:'iris'},ally:{5:'harbor'}}}),writes=0;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:(k,v)=>{writes++;raw=v}},onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const toggle=wrapper.children.find(n=>n.id==='utility-plan-toggle'),plan=wrapper.children.find(n=>n.id==='utility-campaign-plan'),summary=plan.children[0],list=plan.children.find(n=>n.id==='utility-campaign-list');
  const pin=wrapper.children.find(n=>n.id==='utility-scope').children[0];
  assert.equal(toggle.getAttribute('aria-controls'),plan.id);
  assert.equal(toggle.getAttribute('aria-expanded'),'false');assert.ok(plan.hidden);assert.equal(list.children.length,0);
  ui.setRole('don',2);assert.equal(select.value,'iris');
  const initial=raw;toggle.click();assert.equal(raw,initial);assert.equal(writes,0);
  assert.equal(toggle.getAttribute('aria-expanded'),'true');assert.equal(plan.hidden,false);assert.equal(list.children.length,9);
  const current=()=>list.children.filter(row=>row.getAttribute('aria-current')==='step');
  assert.equal(current().length,1);assert.equal(current()[0].dataset.episode,'2');
  assert.match(current()[0].children[1].textContent,/Iris Compass · Pinned/);
  assert.match(summary.textContent,/The Don · 1 pinned · \d+ incompatible episodes/);
  assert.match(list.children[2].children[2].textContent,/Not usable in this episode/);
  assert.equal(list.children[2].dataset.compatible,'false');
  select.value='mender';select.dispatchEvent(new Event('change'));
  assert.match(current()[0].children[1].textContent,/Mender Pod · Pinned/);
  assert.equal(JSON.parse(raw).don,'float');assert.equal(writes,1);
  pin.click();assert.match(current()[0].children[1].textContent,/Float Petal · Role default/);
  assert.equal(current()[0].dataset.compatible,'false');assert.equal(writes,2);
  assert.match(summary.textContent,/0 pinned/);
  toggle.click();assert.ok(plan.hidden);assert.equal(list.children.length,0);assert.equal(writes,2);
  const doc={activeElement:toggle};toggle.tabIndex=0;toggle.closest=()=>null;toggle.getClientRects=()=>[{}];
  assert.ok(navigateMenu({ownerDocument:doc,querySelectorAll:()=>[toggle]},[0]));assert.ok(!plan.hidden);assert.equal(writes,2);
  ui.setRole('ally',5);assert.ok(plan.hidden);assert.equal(list.children.length,0);assert.equal(select.value,'harbor');
  toggle.click();assert.match(summary.textContent,/Companion · 1 pinned · 0 incompatible episodes/);
  assert.match(current()[0].children[1].textContent,/Harbor Lens · Pinned/);
  assert.match(list.children[1].children[2].textContent,/1 check-in per attempt/);
  assert.equal(writes,2);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('campaign pin editor previews and explicitly saves a single role/episode, without changing defaults or launching',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let raw=JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:{2:'iris'},ally:{5:'harbor'}},future:true}),writes=0,denied=false;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:(k,v)=>{if(denied)throw Error('blocked');writes++;raw=v}},onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const change=(node,value)=>{node.value=value;node.dispatchEvent(new Event('change'))};
  const record=()=>JSON.parse(raw);
  ui.setRole('don',2);find('utility-plan-toggle').click();
  const edit=find('utility-plan-edit'),editor=find('utility-plan-editor'),chapter=find('utility-pin-episode'),candidate=find('utility-pin-choice'),info=find('utility-pin-review'),save=find('utility-pin-save'),reset=find('utility-pin-reset');
  assert.ok(editor.hidden);assert.equal(edit.getAttribute('aria-expanded'),'false');
  edit.click();assert.ok(!editor.hidden);assert.equal(edit.getAttribute('aria-expanded'),'true');
  assert.equal(chapter.value,'2');assert.equal(candidate.value,'iris');assert.ok(save.disabled);assert.ok(!reset.disabled);
  change(chapter,'4');assert.equal(candidate.value,'harbor');assert.ok(!save.disabled&&reset.disabled);
  change(candidate,'float');assert.match(info.textContent,/Float Petal.*charges.*cooldown/);assert.equal(writes,0);
  // Browsing and cancelling never writes the pending candidate.
  edit.click();assert.ok(editor.hidden);assert.equal(writes,0);
  edit.click();assert.equal(chapter.value,'2');assert.equal(candidate.value,'iris');
  change(chapter,'3');change(candidate,'float');assert.match(info.textContent,/Not usable in this episode/);assert.ok(save.disabled);save.click();assert.equal(writes,0);
  change(chapter,'4');change(candidate,'float');save.click();
  assert.equal(writes,1);assert.deepEqual(record(),{don:'harbor',ally:'mender',episodeOverrides:{don:{2:'iris',4:'float'},ally:{5:'harbor'}},future:true});
  assert.equal(select.value,'iris');assert.equal(ui.selection('don',4),'float');assert.ok(save.disabled);assert.ok(!reset.disabled);
  assert.match(find('utility-campaign-list').children[3].children[1].textContent,/Float Petal · Pinned/);
  assert.ok(candidate.focused,'after save, focus returns to the native selection');
  // The active mission pin also synchronizes the main briefing, without a second write.
  change(chapter,'2');change(candidate,'glyph');save.click();
  assert.equal(writes,2);assert.equal(select.value,'glyph');assert.equal(ui.selection('don',2),'glyph');assert.equal(record().don,'harbor');
  reset.click();assert.equal(writes,3);assert.equal(select.value,'harbor');assert.equal(record().episodeOverrides.don[2],undefined);
  assert.equal(record().episodeOverrides.don[4],'float');
  // Simulated concurrent tab updates survive the scoped write.
  raw=JSON.stringify({...record(),episodeOverrides:{...record().episodeOverrides,ally:{5:'harbor',8:'glyph'}}});
  change(chapter,'7');change(candidate,'caretaker');assert.match(info.textContent,/check-ins/);save.click();
  assert.equal(writes,4);assert.equal(record().episodeOverrides.ally[8],'glyph');assert.equal(record().episodeOverrides.don[7],'caretaker');
  find('utility-plan-toggle').click();assert.ok(editor.hidden);assert.equal(edit.getAttribute('aria-expanded'),'false');
  ui.setRole('ally',5);find('utility-plan-toggle').click();edit.click();
  assert.equal(chapter.value,'5');assert.equal(candidate.value,'harbor');assert.equal(select.value,'harbor');
  // Controller A invokes the existing native save button, not a second input path.
  change(chapter,'8');change(candidate,'mender');
  save.tabIndex=0;save.closest=()=>null;save.getClientRects=()=>[{}];
  const doc={activeElement:save};assert.ok(navigateMenu({ownerDocument:doc,querySelectorAll:()=>[save]},[0]));
  assert.equal(writes,5);assert.equal(record().episodeOverrides.ally[8],'mender');assert.equal(record().episodeOverrides.don[7],'caretaker');
  // Storage denial is an honest session-only pin, not a reported durable write.
  denied=true;change(chapter,'9');change(candidate,'glyph');save.click();
  assert.equal(writes,5);assert.equal(ui.selection('ally',9),'glyph');assert.equal(record().episodeOverrides.ally[9],undefined);
  assert.match(find('utility-campaign-plan').children[0].textContent,/Session only/);
  assert.match(info.textContent,/session only/i);
  ui.setRole('don',9);assert.ok(editor.hidden);assert.ok(find('utility-campaign-plan').hidden);assert.equal(select.value,'harbor');
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('campaign pin editor checks all 360 role/chapter/utility previews without storage mutation',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let writes=0,cases=0;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>null,setItem:()=>writes++},onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const set=(node,value)=>{node.value=value;node.dispatchEvent(new Event('change'))};
  for(const role of ['don','ally']){
   ui.setRole(role,1);find('utility-plan-toggle').click();find('utility-plan-edit').click();
   const chapter=find('utility-pin-episode'),choice=find('utility-pin-choice'),info=find('utility-pin-review'),save=find('utility-pin-save');
   for(const ep of EPISODES){
    set(chapter,String(ep.id));
    for(const item of UTILITY){
     set(choice,item.id);
     const fit=utilityChapterFit(item,ep);
     assert.equal(save.disabled,!fit.compatible,role+'/'+ep.id+'/'+item.id);
     assert.ok(info.textContent.includes(item.name));
     if(fit.compatible){
      const noun=item.effect==='care-checkin'?'check-in':'charge';
      assert.ok(info.textContent.includes(fit.capacity+' '+noun+(fit.capacity===1?'':'s')+' per attempt · '+item.cooldown+'s cooldown'));
     }else assert.ok(info.textContent.includes(fit.note));
     cases++;
    }
   }
  }
  assert.equal(cases,360);assert.equal(writes,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('Trace Gloves exposes the collection-only fit, model and live HUD through the existing role/episode UI',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const store={},opened=[];
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},onPreview:id=>opened.push(id),onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const row=()=>catalog.querySelectorAll('[data-asset-id]').find(n=>n.dataset.assetId==='trace-gloves');
  for(const role of ['don','ally']){
   ui.setRole(role,3);catalogToggle.click();
   row().children.find(n=>n.dataset.preview).click();assert.equal(opened.at(-1),'trace-gloves');
   row().children.find(n=>n.dataset.equip).click();
   assert.equal(select.value,'trace-gloves');assert.match(description.textContent,/Secure a fictional data module first/);
   const state=createRun(EPISODES[2],role,'runner',ui.selection(role,3));
   ui.update(state);
   assert.equal(action.textContent,'Inspect module · V');assert.match(action.getAttribute('aria-label'),/already-secured fictional data module/);
   assert.equal(action.getAttribute('aria-disabled'),'true');assert.match(guide.textContent,/Secure a module first/);
   const target=state.objects[0];target.state='secured';Object.assign(state.player,{x:target.x,z:target.z});
   ui.update(state);assert.equal(action.getAttribute('aria-disabled'),'false');assert.ok(ui.activate(state).ok);
   assert.match(status.textContent,/1\/2 charges left · 10s cooldown/);assert.match(guide.textContent,/1\/2 · Cooldown/);
   ui.setRole(role,9);assert.equal(select.value,'trace-gloves');assert.match(description.textContent,/Collection chapters only/);
   const incompatible=createRun(EPISODES[8],role,'runner',ui.selection(role,9));
   ui.update(incompatible);assert.match(status.textContent,/Not usable in this episode/);assert.equal(action.getAttribute('aria-disabled'),'true');
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('Sable Kit briefing and live HUD expose relay-only restoration and charge readiness without changing saved preferences',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const store={},opened=[];
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},onPreview:id=>opened.push(id),onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const row=()=>catalog.querySelectorAll('[data-asset-id]').find(n=>n.dataset.assetId==='sable-kit');
  for(const role of ['don','ally']){
   ui.setRole(role,2);catalogToggle.click();
   row().children.find(n=>n.dataset.preview).click();assert.equal(opened.at(-1),'sable-kit');
   row().children.find(n=>n.dataset.equip).click();
   assert.equal(select.value,'sable-kit');assert.match(description.textContent,/2 charges per attempt · 18s cooldown/);
   const s=createRun(EPISODES[1],role,'runner',ui.selection(role,2));
   ui.update(s);assert.equal(action.textContent,'Restore relay · V');
   assert.match(action.getAttribute('aria-label'),/game integrity.*relief beacon/);
   assert.equal(action.getAttribute('aria-disabled'),'true');assert.match(guide.textContent,/integrity is already full/);
   s.beacon.hp=50;Object.assign(s.player,{x:s.beacon.x,z:s.beacon.z});
   ui.update(s);assert.equal(action.getAttribute('aria-disabled'),'false');assert.match(guide.textContent,/Restore 24 game integrity/);
   assert.ok(ui.activate(s).ok);assert.equal(s.beacon.hp,74);
   assert.match(status.textContent,/1\/2 charges left · 18s cooldown/);assert.match(guide.textContent,/74% · Cooldown/);
   ui.setRole(role,9);assert.equal(select.value,'sable-kit');assert.match(description.textContent,/Relief relay chapters only/);
   const incompatible=createRun(EPISODES[8],role,'runner',ui.selection(role,9));ui.update(incompatible);
   assert.match(status.textContent,/Not usable in this episode/);assert.equal(action.getAttribute('aria-disabled'),'true');
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('comparison offers a deliberate compatible episode-only pin without replacing the role default or other chapter choices',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let raw=JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:{9:'supply'},ally:{9:'glyph'}},future:true}),writes=0,denied=false;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:(k,v)=>{if(denied)throw Error('blocked');writes++;raw=v}},onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const compare=find('utility-compare-select'),pin=find('utility-compare-pin'),scope=find('utility-compare-scope'),equip=find('utility-compare-equip');
  assert.ok(pin&&scope,'comparison exposes the episode-only action and explicit scope');
  const choose=value=>{compare.value=value;compare.dispatchEvent(new Event('change'))};
  const record=()=>JSON.parse(raw);
  assert.equal(pin.getAttribute('aria-describedby'),scope.id);
  assert.equal(equip.getAttribute('aria-describedby'),scope.id);
  const starting=raw;
  let examined=0;
  for(const role of ['don','ally'])for(const ep of EPISODES){
   ui.setRole(role,ep.id);
   const pinned=ep.id===9;
   for(const item of UTILITY.filter(item=>item.id!==select.value)){
    choose(item.id);examined++;
    assert.equal(pin.hidden,pinned,role+'/'+ep.id+'/'+item.id);
    if(!pinned){
     const fit=utilityChapterFit(item,ep);
     assert.equal(pin.disabled,!fit.compatible);
     assert.match(scope.textContent,/8 unpinned episodes/);
     assert.ok(pin.textContent.includes('episode '+ep.id+' only'));
     if(!fit.compatible){
      pin.click();
      assert.equal(raw,starting,'incompatible candidate cannot pin');
     }
    }else assert.match(scope.textContent,/existing episode 9 pin/);
   }
  }
  assert.equal(examined,18*(UTILITY.length-1));
  assert.equal(writes,0);assert.equal(raw,starting);
  ui.setRole('don',3);choose('trace-gloves');
  const affected=EPISODES.filter(ep=>ep.id!==9),unavailable=affected.filter(ep=>!utilityChapterFit(itemFor('trace-gloves'),ep).compatible).map(ep=>ep.id);
  assert.ok(scope.textContent.includes('Not usable in affected episodes '+unavailable.join(', ')+'.'));
  assert.ok(scope.textContent.includes(unavailable.length+' newly unavailable'));
  assert.equal(writes,0);
  assert.equal(pin.disabled,false);assert.equal(pin.hidden,false);
  // Preserve a later unrelated edit from another tab.
  raw=JSON.stringify({...record(),episodeOverrides:{...record().episodeOverrides,ally:{9:'glyph',6:'iris'}}});
  pin.tabIndex=0;pin.closest=()=>null;pin.getClientRects=()=>[{}];
  const doc={activeElement:pin};
  assert.ok(navigateMenu({ownerDocument:doc,querySelectorAll:()=>[pin]},[0]));
  assert.equal(writes,1);assert.equal(select.value,'trace-gloves');assert.equal(compare.value,'harbor');
  assert.deepEqual(record(),{don:'harbor',ally:'mender',episodeOverrides:{don:{3:'trace-gloves',9:'supply'},ally:{6:'iris',9:'glyph'}},future:true});
  assert.ok(pin.hidden);assert.match(scope.textContent,/existing episode 3 pin/);assert.ok(select.focused);
  assert.match(scope.textContent,/Usable in all affected episodes/);
  assert.doesNotMatch(scope.textContent,/Not usable in affected episodes/);
  choose('float');assert.match(scope.textContent,/Not usable in affected episode 3\./);
  assert.match(scope.textContent,/1 newly unavailable/);
  choose('harbor');
  assert.equal(ui.selection('don',2),'harbor');assert.equal(ui.selection('ally',3),'mender');
  // Existing compare/revert path now edits only the pinned episode.
  equip.click();assert.equal(writes,2);assert.equal(record().episodeOverrides.don[3],'harbor');assert.equal(record().don,'harbor');
  find('utility-scope-button').click();assert.equal(writes,3);assert.equal(record().episodeOverrides.don[3],undefined);
  ui.setRole('ally',1);choose('float');denied=true;pin.click();
  assert.equal(writes,3);assert.equal(ui.selection('ally',1),'float');assert.equal(ui.selection('ally',2),'mender');
  assert.match(description.textContent,/local saving is unavailable/);
  assert.equal(record().episodeOverrides.ally[1],undefined);
  assert.equal(createRun(EPISODES[0],'ally','runner',ui.selection('ally',1)).inventory.id,'float');
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('active briefing scope only creates chapter-compatible pins; disabled and stale actions never save',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let raw=null,writes=0,closes=0,cases=0;
  const storage={getItem:()=>raw,setItem:(k,v)=>{writes++;raw=v}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage,onPreview:()=>{},onClosePreview:()=>closes++,onMessage:()=>{},previewButton});
  const [pin,label]=wrapper.children.find(n=>n.id==='utility-scope').children;
  for(const role of ['don','ally'])for(const ep of EPISODES)for(const item of UTILITY){
   const other=role==='don'?'ally':'don',outside=ep.id===9?1:ep.id+1;
   raw=JSON.stringify({don:'harbor',ally:'mender',[role]:item.id,episodeOverrides:{[role]:{[outside]:'glyph'},[other]:{[ep.id]:'iris'}},future:true});
   ui.setRole(role,ep.id);
   const fit=utilityChapterFit(item,ep),before=[writes,closes,raw];
   assert.equal(select.value,item.id);
   assert.equal(pin.disabled,!fit.compatible,role+'/'+ep.id+'/'+item.id);
   if(!fit.compatible){
    assert.match(label.textContent,/Choose a chapter-compatible utility to pin/);
    pin.click();pin.dispatchEvent(new Event('click')); // synthetic event bypasses native disabled behavior
    assert.deepEqual([writes,closes,raw],before);
    assert.equal(ui.selection(role,ep.id),item.id,'keep a valid default preference even when chapter fit is unavailable');
   }else{
    pin.click();
    assert.equal(writes,before[0]+1);assert.equal(pin.disabled,false);
    assert.equal(JSON.parse(raw).episodeOverrides[role][ep.id],item.id);
    assert.match(label.textContent,/Role default is chapter-compatible/);
    pin.click();
    assert.equal(writes,before[0]+2);assert.equal(pin.disabled,false);
    assert.deepEqual(JSON.parse(raw),JSON.parse(before[2]));
   }
   cases++;
  }
  assert.equal(cases,360);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('both reset controls forecast the actual inherited utility even if the pin candidate differs; unavailable fallback remains explicit and focusable',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let raw=JSON.stringify({don:'float',ally:'sable-kit',episodeOverrides:{don:{3:'iris',5:'glyph'},ally:{1:'iris',3:'float'}},future:true}),writes=0;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:(k,v)=>{writes++;raw=v}},onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const pin=find('utility-scope-button'),label=find('utility-scope-text');
  const change=(node,value)=>{node.value=value;node.dispatchEvent(new Event('change'))};
  ui.setRole('don',3);
  assert.equal(select.value,'iris');assert.equal(pin.disabled,false);
  assert.match(label.textContent,/Float Petal/);assert.match(label.textContent,/Not usable in this episode/);
  find('utility-plan-toggle').click();find('utility-plan-edit').click();
  const choice=find('utility-pin-choice'),review=find('utility-pin-review'),reset=find('utility-pin-reset');
  change(choice,'caretaker');
  assert.match(review.textContent,/Caretaker/);
  assert.match(review.textContent,/Clearing this pin restores Float Petal.*Not usable in this episode/);
  assert.equal(reset.disabled,false);assert.equal(writes,0);
  reset.click();
  assert.equal(writes,1);assert.equal(select.value,'float');assert.equal(pin.disabled,true);
  assert.equal(JSON.parse(raw).episodeOverrides.don[3],undefined);assert.equal(JSON.parse(raw).episodeOverrides.don[5],'glyph');
  assert.equal(JSON.parse(raw).episodeOverrides.ally[1],'iris');assert.equal(JSON.parse(raw).future,true);
  assert.equal(choice.focused,true);
  ui.setRole('ally',1);assert.equal(pin.disabled,false);
  assert.match(label.textContent,/Sable Kit.*Not usable in this episode/);
  pin.click();assert.equal(writes,2);assert.equal(select.value,'sable-kit');assert.equal(pin.disabled,true);
  assert.equal(select.focused,true,'after clearing, focus moves off the disabled pin button');
  assert.equal(JSON.parse(raw).episodeOverrides.ally[3],'float','legacy incompatible pins elsewhere remain intact');
  ui.setRole('ally',3);assert.equal(pin.disabled,false,'an existing incompatible pin can always be cleared');
  assert.equal(select.value,'float');pin.click();assert.equal(writes,3);
  assert.equal(JSON.parse(raw).episodeOverrides.ally[3],undefined);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('native utility selectors forecast chapter allowance before selection without disabling saved preferences',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let raw=JSON.stringify({don:'float',ally:'sable-kit',episodeOverrides:{don:{3:'trace-gloves'},ally:{4:'caretaker'}},future:true}),writes=0;
  const starting=raw;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:(k,v)=>{writes++;raw=v}},onPreview:()=>{},onClosePreview:()=>{},onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const comparison=find('utility-compare-select'),editEpisode=find('utility-pin-episode'),pinChoice=find('utility-pin-choice');
  const change=(node,value)=>{node.value=value;node.dispatchEvent(new Event('change'))};
  const verify=(node,chapter,excluded)=>{
   const options=node.children.filter(option=>option.value);
   assert.deepEqual(options.map(option=>option.value),UTILITY.filter(item=>item.id!==excluded).map(item=>item.id),'keep catalog order and every existing choice');
   for(const option of options){
    const item=itemFor(option.value),fit=utilityChapterFit(item,chapter);
    const allowance=fit.compatible?fit.capacity+' '+(item.effect==='care-checkin'?'check-in':'charge')+(fit.capacity===1?'':'s'):'Unavailable here';
    assert.equal(option.textContent,item.name+' · '+allowance+' · '+item.domain,chapter.id+'/'+item.id);
    assert.equal(option.disabled,false,'chapter-incompatible choices remain inspectable and reusable');
   }
   return options.length;
  };
  let audited=0;
  for(const role of ['don','ally'])for(const active of EPISODES){
   ui.setRole(role,active.id);
   const equipped=select.value;
   assert.equal(equipped,ui.selection(role,active.id));
   audited+=verify(select,active);
   audited+=verify(comparison,active,equipped);
   assert.equal(comparison.children[0].textContent,'No comparison');
   const choice=UTILITY.find(item=>item.id!==equipped).id;
   change(comparison,choice);
   assert.equal(comparison.value,choice);
   find('utility-plan-toggle').click();find('utility-plan-edit').click();
   for(const edited of EPISODES){
    change(editEpisode,String(edited.id));
    audited+=verify(pinChoice,edited);
    assert.equal(pinChoice.value,ui.selection(role,edited.id));
    assert.equal(select.value,equipped,'editing a different episode does not alter the active choice');
    assert.equal(comparison.value,choice,'editing a different episode does not alter the comparison');
    verify(select,active);verify(comparison,active,equipped);
   }
   find('utility-plan-toggle').click();
  }
  assert.equal(audited,2*EPISODES.length*(UTILITY.length+UTILITY.length-1+EPISODES.length*UTILITY.length));
  assert.equal(raw,starting);assert.equal(writes,0,'browse-only labels never persist a loadout');
  ui.setRole('don',3);find('utility-plan-toggle').click();find('utility-plan-edit').click();
  change(editEpisode,'3');change(pinChoice,'float');
  assert.equal(find('utility-pin-save').disabled,true,'an unavailable choice may still be reviewed but may not be pinned');
  assert.match(find('utility-pin-review').textContent,/Not usable in this episode/);
  assert.equal(writes,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('find-equipped shortcut locates the effective role/chapter utility without writing or opening a model',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const record={don:'harbor',ally:'mender',episodeOverrides:{don:{1:'trace-gloves'},ally:{4:'float'}},unrelated:'preserve'};
  const raw=JSON.stringify(record);let writes=0,opens=0,closes=0;
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:()=>writes++},onPreview:()=>opens++,onClosePreview:()=>closes++,onMessage:()=>{},previewButton});
  const locate=wrapper.children.find(n=>n.id==='equipment-locate');
  assert.ok(locate,'find-equipped shortcut must exist');
  const controls=wrapper.children.find(n=>n.id==='equipment-controls');
  const at=id=>controls.children.find(n=>n.id===id),search=at('equipment-search'),filter=at('equipment-filter'),domain=at('equipment-domain');
  const rows=catalog.querySelectorAll('[data-asset-id]'),row=id=>rows.find(n=>n.dataset.assetId===id);
  const inspect=id=>row(id).children.find(n=>n.dataset.preview===id);
  const change=(el,value,type='change')=>{el.value=value;el.dispatchEvent(new Event(type))};
  for(const role of ['don','ally'])for(const ep of EPISODES){
   ui.setRole(role,ep.id);const id=ui.selection(role,ep.id),item=itemFor(id),target=inspect(id);
   assert.equal(locate.getAttribute('aria-label'),'Find equipped utility: '+item.name+' in equipment catalog');
   assert.ok(controls.hidden&&catalog.hidden);
   target.focused=false;locate.click();
   assert.ok(!controls.hidden&&!catalog.hidden&&!row(id).hidden&&target.focused);
   assert.deepEqual([filter.value,domain.value,search.value],['all','all','']);
   // A compatible exact query and facets must be preserved.
   change(filter,'utility');change(domain,item.domain);change(search,item.name,'input');
   target.focused=false;locate.click();
   assert.deepEqual([filter.value,domain.value,search.value],['utility',item.domain,item.name]);
   assert.ok(target.focused&&!row(id).hidden);
   // A zero-result filter must intentionally reopen the selected domain
   // even for an incompatible, previously saved chapter pin.
   change(filter,'vehicle');change(domain,'Air');change(search,'no matching equipment','input');
   assert.ok(catalog.hidden);target.focused=false;const closed=closes;locate.click();
   assert.equal(closes,closed+1);
   assert.deepEqual([filter.value,domain.value,search.value],['utility',item.domain,'']);
   assert.ok(target.focused&&!catalog.hidden&&!row(id).hidden);
   assert.equal(ui.selection(role,ep.id),id);assert.equal(select.value,id);
   assert.equal(writes,0);assert.equal(opens,0);
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('campaign-plan model inspection follows each role and episode without equipping, opening stale rows, or writing storage',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const raw=JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:{1:'trace-gloves',2:'glyph'},ally:{4:'float',6:'sable-kit'}},future:true});
  let writes=0,opener=null,opens=[],closes=0;
  const close=()=>{if(opener){opener.setAttribute('aria-expanded','false');opener=null;closes++}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:()=>writes++},onPreview:(id,button)=>{close();opener=button;button.setAttribute('aria-expanded','true');opens.push(id)},onClosePreview:close,onMessage:()=>{},previewButton});
  const plan=wrapper.children.find(n=>n.id==='utility-campaign-plan'),toggle=wrapper.children.find(n=>n.id==='utility-plan-toggle'),list=plan.children.find(n=>n.id==='utility-campaign-list');
  let checks=0;
  for(const role of ['don','ally'])for(const active of EPISODES){
   ui.setRole(role,active.id);toggle.click();
   assert.equal(list.children.length,9);
   const selected=select.value;
   for(const ep of EPISODES){
    const id=ui.selection(role,ep.id),row=list.children[ep.id-1],button=row.children.find(n=>n.dataset.planPreview===String(ep.id));
    assert.ok(button&&MODEL_IDS.includes(id),id);
    assert.equal(button.getAttribute('aria-label'),'Inspect 3D model: '+itemFor(id).name+' · Episode '+ep.id);
    assert.equal(button.getAttribute('aria-controls'),'asset-preview');
    button.click();assert.equal(opens.at(-1),id);assert.equal(opener,button);
    assert.equal(select.value,selected);assert.equal(writes,0);
    checks++;
   }
   const stale=opener,prior=opens.length,priorCloses=closes;
   toggle.click();
   assert.ok(plan.hidden&&toggle.focused);assert.equal(opener,null);
   assert.equal(closes,priorCloses+1);assert.equal(stale.getAttribute('aria-expanded'),'false');
   stale.click();assert.equal(opens.length,prior);
   toggle.click();stale.click();assert.equal(opens.length,prior);
   toggle.click();
  }
  assert.equal(checks,162);assert.equal(writes,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('plan row pin shortcuts open the exact chapter editor without writing, restore live focus, and reject stale rows',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  let raw=JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:{2:'glyph'},ally:{4:'float'}},future:true}),writes=0,opener=null,closed=0;
  const close=()=>{if(opener){opener.setAttribute('aria-expanded','false');opener=null;closed++}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:(k,v)=>{raw=v;writes++}},onPreview:(id,button)=>{close();opener=button;button.setAttribute('aria-expanded','true')},onClosePreview:close,onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const change=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change'))};
  const list=find('utility-campaign-list'),toggle=find('utility-plan-toggle'),editor=find('utility-plan-editor'),edit=find('utility-plan-edit'),ep=find('utility-pin-episode'),choice=find('utility-pin-choice'),save=find('utility-pin-save'),reset=find('utility-pin-reset'),back=find('utility-pin-close');
  const rowEdit=id=>list.children[id-1]?.children.find(n=>n.dataset.planEdit===String(id));
  const rowPreview=id=>list.children[id-1]?.children.find(n=>n.dataset.planPreview===String(id));
  assert.ok(back,'editor needs a local return action');
  const initial=raw;
  let checks=0;
  for(const role of ['don','ally'])for(const active of EPISODES){
   ui.setRole(role,active.id);toggle.click();
   const selected=select.value;
   for(const chapter of EPISODES){
    const button=rowEdit(chapter.id);
    assert.ok(button,'missing chapter edit shortcut');
    assert.equal(button.getAttribute('aria-controls'),'utility-plan-editor');
    assert.match(button.getAttribute('aria-label'),new RegExp('Episode '+chapter.id+'$'));
    choice.focused=false;button.focused=false;button.click();
    assert.ok(!editor.hidden&&choice.focused);
    assert.equal(ep.value,String(chapter.id));assert.equal(choice.value,ui.selection(role,chapter.id));
    assert.equal(select.value,selected);assert.equal(raw,initial);assert.equal(writes,0);
    back.click();assert.ok(editor.hidden&&button.focused);checks++;
   }
   const stale=rowEdit(4);toggle.click();stale.click();assert.ok(editor.hidden);
   toggle.click();stale.click();assert.ok(editor.hidden);
   toggle.click();
  }
  assert.equal(checks,162);
  // Open a model, then go directly from the same chapter row to its editor.
  ui.setRole('don',3);toggle.click();rowPreview(4).click();
  const old=rowEdit(4);old.click();assert.equal(closed,1);assert.equal(opener,null);
  assert.equal(ep.value,'4');change(choice,'float');assert.ok(!save.disabled);save.click();
  assert.equal(writes,1);assert.equal(select.value,'harbor');assert.equal(JSON.parse(raw).episodeOverrides.don[4],'float');
  assert.equal(JSON.parse(raw).episodeOverrides.ally[4],'float');assert.equal(JSON.parse(raw).don,'harbor');
  const live=rowEdit(4);assert.notEqual(old,live);assert.match(live.textContent,/Edit pin/);
  old.click();assert.equal(ep.value,'4');assert.equal(writes,1);
  reset.click();assert.equal(writes,2);assert.equal(JSON.parse(raw).episodeOverrides.don[4],undefined);
  back.click();assert.ok(editor.hidden&&rowEdit(4).focused);assert.notEqual(rowEdit(4),live);
  old.click();live.click();assert.ok(editor.hidden);
  // Closing the generic editor returns to its own toggle; cancelling any
  // uncommitted candidate never writes a preference.
  edit.click();assert.equal(ep.value,'3');change(choice,'float');assert.ok(save.disabled);
  back.click();assert.ok(editor.hidden&&edit.focused);assert.equal(writes,2);
  rowEdit(8).click();toggle.click();assert.ok(editor.hidden&&toggle.focused);
  assert.equal(writes,2);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('pin editor inspects uncommitted candidates for every role and episode without saving or retaining stale previews',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const raw=JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:{2:'glyph'},ally:{4:'float'}},future:true});
  let writes=0,opener=null,opens=[];
  const close=()=>{if(opener){opener.setAttribute('aria-expanded','false');opener=null}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:()=>writes++},onPreview:(id,button)=>{close();opener=button;button.setAttribute('aria-expanded','true');opens.push(id)},onClosePreview:close,onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const change=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change'))};
  const plan=find('utility-campaign-plan'),toggle=find('utility-plan-toggle'),edit=find('utility-plan-edit'),editor=find('utility-plan-editor'),ep=find('utility-pin-episode'),choice=find('utility-pin-choice'),inspect=find('utility-pin-inspect'),save=find('utility-pin-save'),back=find('utility-pin-close');
  assert.ok(inspect,'episode candidates must have their own inspection action');
  assert.equal(inspect.getAttribute('aria-controls'),'asset-preview');
  let checked=0;
  for(const role of ['don','ally']){
   ui.setRole(role,1);toggle.click();edit.click();
   const active=select.value;
   for(const chapter of EPISODES){
    change(ep,String(chapter.id));
    for(const item of UTILITY){
     change(choice,item.id);
     assert.equal(opener,null,'changing the candidate releases its previous preview');
     assert.equal(inspect.disabled,false);
     assert.match(inspect.getAttribute('aria-label'),new RegExp('Episode '+chapter.id+'$'));
     assert.ok(inspect.getAttribute('aria-label').includes(item.name));
     inspect.click();
     assert.equal(opener,inspect);assert.equal(opens.at(-1),item.id);
     assert.equal(select.value,active);assert.equal(writes,0);
     checked++;
    }
   }
   change(ep,'3');change(choice,'float');assert.equal(save.disabled,true);
   inspect.click();assert.equal(opens.at(-1),'float','unavailable chapter choice is still inspectable');
   change(choice,'invalid-id');assert.equal(inspect.disabled,true);assert.equal(opener,null);
   const rejected=opens.length;inspect.dispatchEvent(new Event('click'));save.dispatchEvent(new Event('click'));
   assert.equal(opens.length,rejected);assert.equal(writes,0,'invalid input is non-mutating');
   change(choice,'iris');inspect.click();back.click();
   assert.ok(editor.hidden&&!plan.hidden);assert.equal(opener,null);
   const closed=opens.length;inspect.dispatchEvent(new Event('click'));assert.equal(opens.length,closed);
   edit.click();inspect.click();toggle.click();assert.equal(opener,null);
   inspect.dispatchEvent(new Event('click'));assert.equal(opens.length,closed+1);
   assert.ok(plan.hidden&&editor.hidden);
  }
  assert.equal(checked,2*EPISODES.length*UTILITY.length);assert.equal(writes,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('pin candidate compatibility filter is scoped, preserves current and pending choices, and never writes or silently equips',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const original=JSON.stringify({don:'float',ally:'sable-kit',episodeOverrides:{don:{3:'float'},ally:{4:'sable-kit'}},future:true});
  let raw=original,writes=0,opener=null;
  const close=()=>{if(opener){opener.setAttribute('aria-expanded','false');opener=null}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>raw,setItem:(k,v)=>{raw=v;writes++}},onPreview:(id,btn)=>{close();opener=btn;btn.setAttribute('aria-expanded','true')},onClosePreview:close,onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const toggle=find('utility-plan-toggle'),edit=find('utility-plan-edit'),episode=find('utility-pin-episode'),choice=find('utility-pin-choice'),filter=find('utility-pin-filter'),save=find('utility-pin-save'),inspect=find('utility-pin-inspect'),back=find('utility-pin-close');
  assert.ok(filter,'pin editor must have a compatible-only candidate filter');
  assert.equal(filter.getAttribute('aria-controls'),choice.id);
  const change=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change'))};
  const ids=()=>choice.children.map(o=>o.value);
  const all=UTILITY.map(item=>item.id);
  for(const role of ['don','ally'])for(const chapter of EPISODES){
   ui.setRole(role,1);const active=select.value;toggle.click();edit.click();change(episode,String(chapter.id));
   const effective=ui.selection(role,chapter.id);
   const usable=UTILITY.filter(item=>utilityChapterFit(item,chapter).compatible);
   const unavailable=UTILITY.find(item=>!utilityChapterFit(item,chapter).compatible&&item.id!==effective);
   assert.deepEqual(ids(),all);
   if(unavailable)change(choice,unavailable.id);
   const pending=choice.value;
   inspect.click();assert.equal(opener,inspect);
   filter.click();
   assert.equal(choice.value,pending,'filter must never choose gear');
   assert.equal(opener,inspect,'filtering the same choice must not replace the model');
   assert.deepEqual(ids(),UTILITY.filter(item=>utilityChapterFit(item,chapter).compatible||item.id===effective||item.id===pending).map(item=>item.id));
   assert.match(filter.textContent,/Show all/);
   if(unavailable)assert.equal(save.disabled,true);
   const replacement=usable.find(item=>item.id!==effective);
   assert.ok(replacement);
   change(choice,replacement.id);assert.equal(opener,null);
   assert.deepEqual(ids(),UTILITY.filter(item=>utilityChapterFit(item,chapter).compatible||item.id===effective).map(item=>item.id),'discard previous pending-only incompatible choice');
   assert.equal(choice.value,replacement.id);
   assert.equal(select.value,active);
   // A chapter change retains the filter but syncs to the new episode.
   const next=EPISODES[chapter.id%EPISODES.length];
   change(episode,String(next.id));
   const nextEffective=ui.selection(role,next.id);
   assert.equal(choice.value,nextEffective);
   assert.deepEqual(ids(),UTILITY.filter(item=>utilityChapterFit(item,next).compatible||item.id===nextEffective).map(item=>item.id));
   filter.click();assert.deepEqual(ids(),all);assert.equal(choice.value,nextEffective);
   filter.click();back.click();filter.dispatchEvent(new Event('click'));edit.click();
   assert.deepEqual(ids(),all,'a new editor session starts with all candidates');
   assert.equal(choice.value,active);assert.equal(select.value,active);
   toggle.click();
  }
  assert.equal(raw,original);assert.equal(writes,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

test('episode editor compares the current saved utility and pending candidate and inspects either without equipment writes',()=>{
 const previous=globalThis.document;globalThis.document={createElement:t=>new Element(t)};
 try{
  const wrapper=new Element(),select=new Element('select'),description=new Element(),catalogToggle=new Element('button'),catalog=new Element(),status=new Element(),guide=new Element(),action=new Element('button'),previewButton=new Element('button');
  wrapper.append(select,description,catalogToggle,catalog,previewButton);
  const original=JSON.stringify({don:'float',ally:'caretaker',episodeOverrides:{don:{3:'sable-kit'},ally:{4:'trace-gloves'}},future:true});
  let writes=0,opener=null,model=null;
  const close=()=>{if(opener){opener.setAttribute('aria-expanded','false');opener=null;model=null}};
  const ui=createArsenalUI({select,description,catalogToggle,catalog,status,guide,action,storage:{getItem:()=>original,setItem:()=>writes++},onPreview:(id,button)=>{close();opener=button;model=id;button.setAttribute('aria-expanded','true')},onClosePreview:close,onMessage:()=>{},previewButton});
  const find=(id,root=wrapper)=>root.id===id?root:root.children.map(child=>find(id,child)).find(Boolean);
  const toggle=find('utility-plan-toggle'),edit=find('utility-plan-edit'),ep=find('utility-pin-episode'),choice=find('utility-pin-choice'),review=find('utility-pin-review'),filter=find('utility-pin-filter'),current=find('utility-pin-current-inspect'),pending=find('utility-pin-inspect'),back=find('utility-pin-close');
  assert.ok(current,'current saved utility requires a dedicated read-only inspection action');
  assert.equal(current.getAttribute('aria-controls'),'asset-preview');
  const change=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change'))};
  let cases=0;
  for(const role of ['don','ally']){
   ui.setRole(role,1);toggle.click();edit.click();
   const active=select.value;
   for(const chapter of EPISODES){
    change(ep,String(chapter.id));
    const saved=itemFor(ui.selection(role,chapter.id)),fit=utilityChapterFit(saved,chapter);
    assert.ok(current.hidden&&current.disabled,'same choice does not duplicate inspection controls');
    for(const item of UTILITY){
     change(choice,item.id);assert.equal(opener,null);
     if(item.id===saved.id){
      assert.ok(current.hidden&&current.disabled);
      current.dispatchEvent(new Event('click'));assert.equal(opener,null);
     }else{
      assert.ok(!current.hidden&&!current.disabled);
      assert.ok(current.getAttribute('aria-label').includes(saved.name));
      assert.match(current.getAttribute('aria-label'),new RegExp('Episode '+chapter.id+'$'));
      assert.ok(review.textContent.includes('Current: '+saved.name));
      if(fit.compatible){
       const noun=saved.effect==='care-checkin'?'check-in':'charge';
       assert.ok(review.textContent.includes('Current allowance: '+fit.capacity+' '+noun+(fit.capacity===1?'':'s')+' per attempt · '+saved.cooldown+'s cooldown.'));
      }else assert.ok(review.textContent.includes('Current allowance: '+fit.note));
      current.click();assert.equal(model,saved.id);assert.equal(opener,current);
      filter.click();assert.equal(opener,current);assert.equal(model,saved.id);assert.equal(choice.value,item.id);
      filter.click();assert.equal(opener,current);
      pending.click();assert.equal(opener,pending);assert.equal(model,item.id);
     }
     assert.equal(select.value,active);assert.equal(writes,0);cases++;
    }
   }
   change(ep,'3');assert.equal(opener,null);change(choice,'iris');current.click();
   assert.equal(opener,current);back.click();assert.equal(opener,null);
   current.dispatchEvent(new Event('click'));assert.equal(opener,null);
   toggle.click();
  }
  assert.equal(cases,360);assert.equal(writes,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});

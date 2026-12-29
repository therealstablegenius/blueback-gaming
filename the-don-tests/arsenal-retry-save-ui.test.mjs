import test from 'node:test';
import assert from 'node:assert/strict';
import {createArsenalUI} from '../public/the-don/arsenal-ui.js';
import {STORE_KEY} from '../public/the-don/arsenal.js';

// Minimal event-handler fixture, not a browser or accessibility simulator.
// It exercises the real briefing UI without starting the renderer.
function fixture(){
 const doc={activeElement:null};
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.listeners={};this.hidden=false;this.disabled=false;this.value='';this.textContent='';}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
  before(node){node.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this),0,node);}
  replaceChildren(...nodes){this.children=[];this.append(...nodes)}
  setAttribute(key,value){this.attrs[key]=String(value)}
  getAttribute(key){return this.attrs[key]??null}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}
  fire(type){for(const fn of this.listeners[type]??[])fn()}
  focus(){doc.activeElement=this}
  querySelectorAll(selector){
   const match=node=>selector.startsWith('#')?node.id===selector.slice(1):
    selector.startsWith('[data-')?Object.hasOwn(node.dataset,selector.slice(6,-1).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())):node.tagName===selector.toUpperCase();
   const found=[];const walk=node=>{for(const child of node.children){if(match(child))found.push(child);walk(child)}};walk(this);return found;
  }
 }
 doc.createElement=tag=>new Element(tag);
 const root=doc.createElement('section');
 const controls={};
 for(const [key,tag,id] of [['select','select','utility-select'],['description','p','utility-description'],['catalogToggle','button','equipment-toggle'],['catalog','div','equipment-catalog'],['status','p','utility-status'],['guide','p','utility-guide'],['action','button','utility-action'],['previewButton','button','utility-preview']]){
  controls[key]=doc.createElement(tag);controls[key].id=id;root.append(controls[key]);
 }
 let raw=JSON.stringify({don:'harbor',ally:'mender'}),denied=false,readDenied=false,writes=0;
 const storage={getItem(key){assert.equal(key,STORE_KEY);if(readDenied)throw Error('read denied');return raw},setItem(key,value){assert.equal(key,STORE_KEY);if(denied)throw Error('denied');raw=value;writes++}};
 return {doc,root,controls,storage,deny(value){denied=value},denyRead(value){readDenied=value},replace(value){raw=value},get saved(){return JSON.parse(raw)},get writes(){return writes}};
}
test('briefing retry saves only explicit edits and restores focus without re-equipping',()=>{
 const f=fixture(),prior=globalThis.document;
 globalThis.document=f.doc;
 try{
  const ui=createArsenalUI({...f.controls,storage:f.storage,onMessage(){},onPreview(){},onClosePreview(){}});
  const {select,description}=f.controls;
  const retry=f.root.querySelectorAll('#utility-retry-save')[0];
  assert.ok(retry.hidden);
  assert.equal(retry.getAttribute('aria-describedby'),'utility-description utility-retry-changes');
  retry.fire('click');assert.equal(f.writes,0);
  ui.setRole('don',1);
  f.deny(true);
  select.value='iris';select.fire('change');
  assert.equal(retry.hidden,false);
  assert.match(description.textContent,/Retry saving/);
  retry.fire('click');assert.equal(f.doc.activeElement,retry);assert.equal(f.writes,0);
  assert.equal(ui.selection('don',1),'iris');
  f.replace(JSON.stringify({don:'echo',ally:'future-ally',episodeOverrides:{ally:{5:'float'}}}));
  f.deny(false);
  retry.fire('click');
  assert.equal(retry.hidden,true);assert.equal(f.doc.activeElement,select);
  assert.equal(select.value,'iris');assert.equal(f.writes,1);
  assert.deepEqual(f.saved,{don:'iris',ally:'future-ally',episodeOverrides:{ally:{5:'float'}}});
  assert.ok(!description.textContent.includes('local saving is unavailable'));
  retry.fire('click');assert.equal(f.writes,1);
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});

// A pin candidate under review is not one of the explicit pending writes.
// A retry is allowed to update the effective selection but not silently
// replace that candidate, regardless of the persistence outcome.
for(const succeeds of [false,true])test('retry '+(succeeds?'success':'failure')+' preserves the uncommitted episode-pin candidate and refreshed comparison',()=>{
 const f=fixture(),prior=globalThis.document;
 globalThis.document=f.doc;
 try{
  const ui=createArsenalUI({...f.controls,storage:f.storage,onMessage(){},onPreview(){},onClosePreview(){}});
  ui.setRole('don',1);
  const get=id=>f.root.querySelectorAll('#'+id)[0];
  const {select}=f.controls;
  f.deny(true);
  select.value='iris';select.fire('change');
  const retry=get('utility-retry-save');
  get('utility-plan-toggle').fire('click');get('utility-plan-edit').fire('click');
  const chapter=get('utility-pin-episode'),choice=get('utility-pin-choice'),filter=get('utility-pin-filter'),review=get('utility-pin-review'),save=get('utility-pin-save');
  chapter.value='2';chapter.fire('change');
  choice.value='whisper';choice.fire('change');filter.fire('click');
  assert.match(filter.textContent,/Show all/);
  assert.equal(ui.selection('don',2),'iris');
  assert.equal(f.writes,0);
  if(succeeds){
   f.replace(JSON.stringify({don:'harbor',ally:'future-ally',episodeOverrides:{don:{2:'mender'},ally:{5:'float'}}}));
   f.deny(false);
  }
  retry.fire('click');
  assert.equal(get('utility-plan-editor').hidden,false);
  assert.equal(chapter.value,'2');
  assert.equal(choice.value,'whisper');
  assert.match(filter.textContent,/Show all/);
  assert.match(review.textContent,/Whisper Bead/);
  assert.equal(save.disabled,false);
  assert.equal(retry.hidden,succeeds);
  assert.equal(f.doc.activeElement,succeeds?select:retry);
  assert.equal(f.writes,succeeds?1:0);
  if(succeeds){
   assert.match(review.textContent,/Current: Mender Pod \(pinned\)/);
   assert.deepEqual(f.saved,{don:'iris',ally:'future-ally',episodeOverrides:{don:{2:'mender'},ally:{5:'float'}}});
   save.fire('click');
   assert.equal(f.writes,2);
   assert.equal(f.saved.episodeOverrides.don[2],'whisper');
   assert.equal(f.saved.episodeOverrides.ally[5],'float');
  }else{
   assert.match(review.textContent,/Current: Iris Compass \(role default\)/);
   assert.deepEqual(f.saved,{don:'harbor',ally:'mender'});
  }
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});


// An independent briefing action may change what an unpinned chapter
// inherits. An already chosen pin candidate is not part of that action.
for(const role of ['don','ally'])test(role+' draft survives direct equip, scope pin and comparison equip until explicitly saved',()=>{
 const f=fixture(),prior=globalThis.document;
 globalThis.document=f.doc;
 try{
  const ui=createArsenalUI({...f.controls,storage:f.storage,onMessage(){},onPreview(){},onClosePreview(){}});
  ui.setRole(role,1);
  const get=id=>f.root.querySelectorAll('#'+id)[0];
  const {select}=f.controls;
  const other=role==='don'?'ally':'don',otherDefault=f.saved[other];
  get('utility-plan-toggle').fire('click');get('utility-plan-edit').fire('click');
  const chapter=get('utility-pin-episode'),choice=get('utility-pin-choice'),review=get('utility-pin-review');
  const filter=get('utility-pin-filter'),save=get('utility-pin-save'),reset=get('utility-pin-reset');
  chapter.value='2';chapter.fire('change');
  choice.value='whisper';choice.fire('change');filter.fire('click');
  assert.equal(f.writes,0);
  select.value='iris';select.fire('change');
  assert.equal(chapter.value,'2');
  assert.equal(choice.value,'whisper');
  assert.match(filter.textContent,/Show all/);
  assert.match(review.textContent,/Current: Iris Compass \(role default\)/);
  assert.equal(f.saved[role],'iris');
  assert.equal(f.saved.episodeOverrides,undefined);
  get('utility-scope-button').fire('click');
  assert.equal(choice.value,'whisper');
  assert.equal(f.saved.episodeOverrides[role][1],'iris');
  assert.equal(f.saved.episodeOverrides[role][2],undefined);
  const compare=get('utility-compare-select');
  compare.value='echo';compare.fire('change');get('utility-compare-equip').fire('click');
  assert.equal(choice.value,'whisper');
  assert.equal(f.saved.episodeOverrides[role][1],'echo');
  assert.equal(f.saved[role],'iris');
  assert.equal(f.saved[other],otherDefault);
  assert.equal(f.writes,3);
  assert.equal(save.disabled,false);
  save.fire('click');
  assert.equal(f.writes,4);
  assert.equal(f.saved.episodeOverrides[role][2],'whisper');
  assert.equal(f.saved.episodeOverrides[role][1],'echo');
  assert.equal(save.disabled,true);
  assert.equal(f.doc.activeElement,choice);
  reset.fire('click');
  assert.equal(f.writes,5);
  assert.equal(choice.value,'iris');
  assert.equal(f.saved.episodeOverrides[role][2],undefined);
  get('utility-scope-button').fire('click'); // Unpin briefing only.
  select.value='mender';select.fire('change');
  assert.equal(choice.value,'mender','a consumed draft follows the new effective default');
  assert.equal(ui.selection(role,2),'mender');
  assert.equal(f.saved[other],otherDefault);
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});

test('an untouched editor follows a concurrently saved effective pin after retry; changing chapter discards the old draft',()=>{
 const f=fixture(),prior=globalThis.document;
 globalThis.document=f.doc;
 try{
  const ui=createArsenalUI({...f.controls,storage:f.storage,onMessage(){},onPreview(){},onClosePreview(){}});
  ui.setRole('don',1);
  const get=id=>f.root.querySelectorAll('#'+id)[0];
  const {select}=f.controls;
  f.deny(true);
  select.value='iris';select.fire('change');
  get('utility-plan-toggle').fire('click');get('utility-plan-edit').fire('click');
  const chapter=get('utility-pin-episode'),choice=get('utility-pin-choice'),filter=get('utility-pin-filter');
  chapter.value='2';chapter.fire('change');filter.fire('click');
  assert.equal(choice.value,'iris');
  f.replace(JSON.stringify({don:'harbor',ally:'future-ally',episodeOverrides:{don:{2:'mender'}}}));
  f.deny(false);get('utility-retry-save').fire('click');
  assert.equal(choice.value,'mender');
  assert.match(filter.textContent,/Show all/);
  assert.match(get('utility-pin-review').textContent,/Current: Mender Pod \(pinned\)/);
  assert.equal(get('utility-pin-save').disabled,true);
  assert.equal(f.writes,1);
  choice.value='whisper';choice.fire('change');
  chapter.value='3';chapter.fire('change');
  assert.equal(choice.value,'iris');
  select.value='echo';select.fire('change');
  assert.equal(choice.value,'echo');
  assert.equal(f.saved.episodeOverrides.don[2],'mender');
  assert.equal(f.saved.ally,'future-ally');
  assert.equal(f.writes,2);
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});

test('briefing shows which role defaults, episode pins and removals retry will save, never an uncommitted draft',()=>{
 const f=fixture(),prior=globalThis.document;
 globalThis.document=f.doc;
 try{
  f.replace(JSON.stringify({don:'harbor',ally:'mender',episodeOverrides:{don:{2:'float'}}}));
  const ui=createArsenalUI({...f.controls,storage:f.storage,onMessage(){},onPreview(){},onClosePreview(){}});
  const get=id=>f.root.querySelectorAll('#'+id)[0];
  const receipt=get('utility-retry-changes'),retry=get('utility-retry-save'),{select}=f.controls;
  assert.ok(receipt.hidden);assert.equal(receipt.textContent,'');
  ui.setRole('don',1);f.deny(true);
  select.value='iris';select.fire('change');
  assert.match(receipt.textContent,/The Don · role default: Iris Compass/);
  get('utility-plan-toggle').fire('click');get('utility-plan-edit').fire('click');
  const chapter=get('utility-pin-episode'),choice=get('utility-pin-choice');
  chapter.value='2';chapter.fire('change');get('utility-pin-reset').fire('click');
  chapter.value='4';chapter.fire('change');choice.value='whisper';choice.fire('change');
  assert.equal(receipt.hidden,false);assert.match(receipt.textContent,/Unsaved changes \(2\)/);
  assert.match(receipt.textContent,/The Don · episode 2: use role default/);
  assert.ok(!receipt.textContent.includes('Whisper Bead'),'draft is not pending');
  ui.setRole('ally',1);select.value='glyph';select.fire('change');
  assert.match(receipt.textContent,/Companion · role default: Glyph Key/);
  assert.match(receipt.textContent,/Unsaved changes \(3\)/);
  assert.equal(f.writes,0);
  retry.fire('click');
  assert.equal(receipt.hidden,false);assert.match(receipt.textContent,/Unsaved changes \(3\)/);
  f.deny(false);retry.fire('click');
  assert.equal(receipt.hidden,true);assert.equal(receipt.textContent,'');assert.equal(retry.hidden,true);
  assert.deepEqual(f.saved,{don:'iris',ally:'glyph',episodeOverrides:{don:{}}});
  assert.equal(f.writes,1);
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});


// Storage may be temporarily unreadable even when the player has nothing
// to save. Offer an explicit read-only refresh on that briefing, not a
// forced equip or role switch. A reviewed pin is still only a draft.
for(const role of ['don','ally'])test(role+' can refresh a coherent loadout after a denied read without persisting any choice',()=>{
 const f=fixture(),prior=globalThis.document;globalThis.document=f.doc;
 try{
  const oldDefault=role==='don'?'harbor':'mender',other=role==='don'?'ally':'don';
  f.replace(JSON.stringify({[role]:oldDefault,[other]:'echo',episodeOverrides:{[role]:{2:'float'}}}));
  const ui=createArsenalUI({...f.controls,storage:f.storage,onMessage(){},onPreview(){},onClosePreview(){}});
  f.denyRead(true);ui.setRole(role,1);
  const get=id=>f.root.querySelectorAll('#'+id)[0],retry=get('utility-retry-save'),receipt=get('utility-retry-changes'),{select,description}=f.controls;
  assert.equal(retry.hidden,false);
  assert.equal(retry.textContent,'Refresh saved loadout');
  assert.ok(receipt.hidden);assert.equal(receipt.textContent,'');
  assert.match(description.textContent,/Refresh to read the saved loadout without changing it/);
  assert.equal(select.value,oldDefault);
  get('utility-plan-toggle').fire('click');get('utility-plan-edit').fire('click');
  const chapter=get('utility-pin-episode'),choice=get('utility-pin-choice');
  chapter.value='2';chapter.fire('change');choice.value='whisper';choice.fire('change');
  retry.fire('click');assert.equal(f.writes,0);assert.equal(f.doc.activeElement,retry);
  assert.equal(choice.value,'whisper');assert.equal(select.value,oldDefault);
  const healthy={[role]:'glyph',[other]:'iris',episodeOverrides:{[role]:{2:'mender'},[other]:{8:'future-pin'}},future:{version:2}};
  f.replace(JSON.stringify(healthy));f.denyRead(false);
  retry.fire('click');
  assert.equal(retry.hidden,true);assert.equal(f.doc.activeElement,select);
  assert.ok(receipt.hidden);assert.equal(select.value,'glyph');
  assert.equal(ui.selection(role,2),'mender');assert.equal(choice.value,'whisper');
  assert.match(get('utility-pin-review').textContent,/Current: Mender Pod \(pinned\)/);
  assert.equal(f.writes,0);assert.deepEqual(f.saved,healthy);
  retry.fire('click');assert.equal(f.writes,0);
  // Only a separate deliberate pin commit may write.
  get('utility-pin-save').fire('click');
  assert.equal(f.writes,1);assert.equal(f.saved.episodeOverrides[role][2],'whisper');
  assert.equal(f.saved.episodeOverrides[other][8],'future-pin');
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});

test('first-open malformed storage supports a read-only refresh; an explicit edit switches to save retry',()=>{
 const f=fixture(),prior=globalThis.document;globalThis.document=f.doc;
 try{
  f.replace(JSON.stringify({don:'iris',ally:'whisper',episodeOverrides:[]}));
  const ui=createArsenalUI({...f.controls,storage:f.storage,onMessage(){},onPreview(){},onClosePreview(){}});
  ui.setRole('don',1);
  const get=id=>f.root.querySelectorAll('#'+id)[0],retry=get('utility-retry-save'),receipt=get('utility-retry-changes'),{select}=f.controls;
  assert.equal(select.value,'iris');assert.equal(retry.hidden,false);
  assert.equal(retry.textContent,'Refresh saved loadout');
  retry.fire('click');assert.equal(f.writes,0);assert.ok(receipt.hidden);
  assert.deepEqual(f.saved.episodeOverrides,[]);
  select.value='glyph';select.fire('change');
  assert.equal(retry.textContent,'Retry saving loadout');assert.equal(retry.hidden,false);
  assert.match(receipt.textContent,/Glyph Key/);assert.equal(f.writes,0);
  f.replace(JSON.stringify({don:'iris',ally:'whisper',episodeOverrides:{ally:{9:'mender'}}}));
  retry.fire('click');
  assert.equal(f.writes,1);assert.equal(retry.hidden,true);
  assert.deepEqual(f.saved,{don:'glyph',ally:'whisper',episodeOverrides:{ally:{9:'mender'}}});
 }finally{if(prior===undefined)delete globalThis.document;else globalThis.document=prior}
});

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
 let raw=JSON.stringify({don:'harbor',ally:'mender'}),denied=false,writes=0;
 const storage={getItem(key){assert.equal(key,STORE_KEY);return raw},setItem(key,value){assert.equal(key,STORE_KEY);if(denied)throw Error('denied');raw=value;writes++}};
 return {doc,root,controls,storage,deny(value){denied=value},replace(value){raw=value},get saved(){return JSON.parse(raw)},get writes(){return writes}};
}
test('briefing retry is visible only for unsaved edits and restores focus without re-equipping',()=>{
 const f=fixture(),prior=globalThis.document;
 globalThis.document=f.doc;
 try{
  const ui=createArsenalUI({...f.controls,storage:f.storage,onMessage(){},onPreview(){},onClosePreview(){}});
  const {select,description}=f.controls;
  const retry=f.root.querySelectorAll('#utility-retry-save')[0];
  assert.ok(retry.hidden);
  assert.equal(retry.getAttribute('aria-describedby'),'utility-description');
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

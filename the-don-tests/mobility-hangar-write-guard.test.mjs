import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';

// Run the actual page module and event handlers. The DOM double records
// requested writes (even same-value writes). No WebGL or browser is claimed.
test('hangar refresh leaves unchanged fleet, selection and comparison presentation untouched',async()=>{
 const doc=new EventTarget(),win=new EventTarget(),ids=new Map();
 let mutations=[],allocations=0,storageWrites=0,focusCalls=[],onRowBlur=null;
 class Element extends EventTarget{
  constructor(tag,id=''){super();this.tagName=tag.toUpperCase();this.id=id;this.dataset={};this.attrs={};this.children=[];this.ownerDocument=doc;this._text='';this._hidden=false;this._disabled=false;this.value=''}
  key(){return this.id||this.dataset.craft||this.className||this.tagName}
  set textContent(value){mutations.push([this.key(),'textContent',String(value)]);this._text=String(value)}
  get textContent(){return this._text}
  set hidden(value){mutations.push([this.key(),'hidden',Boolean(value)]);this._hidden=Boolean(value)}
  get hidden(){return this._hidden}
  set disabled(value){mutations.push([this.key(),'disabled',Boolean(value)]);this._disabled=Boolean(value)}
  get disabled(){return this._disabled}
  setAttribute(k,v){mutations.push([this.key(),k,String(v)]);this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){mutations.push([this.key(),'replaceChildren']);if(this.children.includes(doc.activeElement)){doc.activeElement=doc.body;onRowBlur?.()}this.children=nodes}
  querySelectorAll(q){assert.equal(q,'button');return this.children.filter(n=>n.tagName==='BUTTON')}
  focus(opts){focusCalls.push([this.key(),opts]);doc.activeElement=this}
  getClientRects(){return this.hidden?[]:[{}]}
  click(){if(!this.disabled)this.onclick?.()}
 }
 doc.body={dataset:{}};doc.hidden=false;doc.activeElement=null;
 doc.getElementById=id=>{assert.ok(ids.has(id),id);return ids.get(id)};
 doc.createElement=tag=>new Element(tag);
 doc.querySelectorAll=()=>[];
 const $=doc.getElementById;
 const html=readFileSync(new URL('../public/the-don/mobility.html',import.meta.url),'utf8');
 for(const [,tag,id] of html.matchAll(/<([a-z]+)[^>]*?\bid="([^"]+)"[^>]*>/g))ids.set(id,new Element(tag,id));
 $('fleet-order').value='catalog';$('fleet-progress').value='all';
 $('fleet-progress').options=['all','untried','rings','support','complete'].map(value=>Object.assign(new Element('option','facet:'+value),{value}));
 const bag=new Map(),storage={getItem:k=>bag.get(k)??null,setItem:(k,v)=>{storageWrites++;bag.set(k,v)}};
 win.parent=win;win.localStorage=storage;
 const globals={document:doc,window:win,location:{search:'?vehicle=cairn&role=ally&episode=3'},localStorage:storage,requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{}};
 for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true});
 const preview={show(){allocations++},close(){}};
 globalThis.__hangarWriteProbe=preview;
 const hooks=registerHooks({resolve(specifier,context,next){
  if(context.parentURL?.endsWith('/mobility.js')){
   if(specifier==='./arsenal-preview.js')return {url:'data:text/javascript,export const createAssetPreview=()=>globalThis.__hangarWriteProbe',shortCircuit:true};
   if(specifier==='./mobility-render.js')return {url:'data:text/javascript,export class MobilityRenderer{constructor(){throw new Error("Unexpected graphics allocation")}}',shortCircuit:true};
  }
  return next(specifier,context);
 }});
 try{
  await import('../public/the-don/mobility.js');
  const host=$('fleet'),choice=host.children.find(e=>e.dataset.craft==='cairn');
  const firstRows=[...host.children];
  choice.focus();
  $('fleet-pin').click();
  assert.equal($('fleet-comparison').hidden,false);
  assert.equal($('selected-name').textContent,'Cairn 6 Armored Transport');
  const record=choice.children.at(-1),comparisonRows=[...$('comparison-rows').children];
  const scoreCell=comparisonRows.find(r=>r.children[0].textContent==='Best rings').children[1];
  const supportCell=comparisonRows.find(r=>r.children[0].textContent==='Best support').children[1];
  assert.equal(scoreCell.textContent,'Not recorded');
  assert.equal(supportCell.textContent,'Not recorded');
  mutations=[];
  for(let i=0;i<20;i++)$('fleet-order').dispatchEvent(new Event('change'));
  const unchanged=mutations.length;
  assert.deepEqual(host.children,firstRows);
  assert.equal(doc.activeElement,choice);
  mutations=[];
  choice.click();
  const repeatSelection=mutations.length;
  mutations=[];
  bag.set('bb-the-don-living-garden-v1',JSON.stringify({courses:{cairn:4},support:{cairn:2}}));
  const notification=new Event('storage');
  Object.defineProperties(notification,{key:{value:'bb-the-don-living-garden-v1'},storageArea:{value:storage}});
  focusCalls=[];
  win.dispatchEvent(notification);
  const unchangedFocus=focusCalls.slice();
  const updated=mutations.slice();
  assert.equal(record.textContent,'Best rings 4/5 · Support 2/5');
  assert.match($('selected-record').textContent,/4\/5 rings · 2\/5 support/);
  assert.equal(scoreCell.textContent,'4/5');
  assert.equal(supportCell.textContent,'2/5');
  assert.deepEqual(host.children,firstRows);
  assert.deepEqual($('comparison-rows').children,comparisonRows);
  assert.equal(doc.activeElement,choice);
  assert.equal(allocations,0);assert.equal(storageWrites,0);assert.equal(win.TheDonMobility.snapshot(),null);
  // Ensure the guards do not suppress actual changes: switching the selected
  // craft, filtering to zero, and restoring the result list all still work.
  $('fleet').children.find(e=>e.dataset.craft==='zephyr').click();
  assert.equal($('selected-name').textContent,'Zephyr Escort Jet');
  assert.equal($('comparison-selected').textContent,'Zephyr Escort Jet');
  assert.equal(choice.getAttribute('aria-pressed'),'false');
  assert.equal($('inspect-comparison-selection').getAttribute('aria-label'),'Inspect 3D model: Zephyr Escort Jet');
  $('fleet-search').value='not-a-fictional-craft';
  $('fleet-search').dispatchEvent(new Event('input'));
  assert.equal($('fleet-count').textContent,'0 craft');
  assert.equal($('fleet-empty').hidden,false);
  assert.equal($('selected-craft').hidden,true);
  assert.equal($('start').disabled,true);
  assert.equal($('inspect-comparison-selection').disabled,true);
  assert.equal($('inspect-reference').disabled,false);
  assert.equal($('fleet-comparison').hidden,false);
  assert.equal($('comparison-selected').textContent,'No other craft');
  $('fleet-clear').click();
  assert.equal(host.children.length,33);
  assert.equal($('fleet-empty').hidden,true);
  assert.equal($('start').disabled,false);
  assert.equal($('selected-craft').hidden,false);
  assert.equal($('inspect-comparison-selection').disabled,false);
  $('fleet-unpin').click();
  assert.equal($('fleet-comparison').hidden,true);
  assert.equal($('comparison-reference').textContent,'Reference');
  assert.equal($('comparison-selected').textContent,'Selection');
  assert.equal($('comparison-rows').children.length,0);
  assert.equal(storageWrites,0);assert.equal(allocations,0);
  // An asynchronous record refresh can change the untried ordering or
  // remove a craft from a progress filter while its native button is focused.
  // Keep focus on that exact craft if it survives; otherwise land on the
  // progress selector, never silently activate the newly selected craft.
  $('fleet-order').value='untried';
  $('fleet-order').dispatchEvent(new Event('change'));
  let zephyr=host.children.find(e=>e.dataset.craft==='zephyr');
  zephyr.focus();
  bag.set('bb-the-don-living-garden-v1',JSON.stringify({courses:{cairn:4,zephyr:1},support:{cairn:2}}));
  focusCalls=[];
  win.dispatchEvent(notification);
  const reorderedFocus=focusCalls.slice();
  const reordered=host.children.find(e=>e.dataset.craft==='zephyr');
  assert.notEqual(reordered,zephyr);
  assert.equal(doc.activeElement,reordered,'asynchronous untried-sort changes restore the exact surviving craft focus');
  assert.equal($('selected-name').textContent,'Zephyr Escort Jet');
  // A remaining-rings filter excludes a completed craft via a storage event.
  $('fleet-progress').value='rings';
  $('fleet-progress').dispatchEvent(new Event('change'));
  zephyr=host.children.find(e=>e.dataset.craft==='zephyr');zephyr.focus();
  bag.set('bb-the-don-living-garden-v1',JSON.stringify({courses:{cairn:4,zephyr:5},support:{cairn:2}}));
  focusCalls=[];
  win.dispatchEvent(notification);
  const removedFocus=focusCalls.slice();
  assert.equal(host.children.some(e=>e.dataset.craft==='zephyr'),false);
  assert.equal(doc.activeElement,$('fleet-progress'),'removed row returns focus to the safe filter control');
  assert.equal($('selected-name').textContent,'Cairn 6 Armored Transport');
  assert.equal(win.TheDonMobility.snapshot(),null);
  // When a keyboard or touch user is already in another control, a changed
  // list must not steal that focus, even as it becomes empty.
  $('fleet-search').focus();
  bag.set('bb-the-don-living-garden-v1',JSON.stringify({courses:{cairn:5,zephyr:5},support:{cairn:2}}));
  win.dispatchEvent(notification);
  assert.equal(host.children.length,0);
  assert.equal(doc.activeElement,$('fleet-search'));
  assert.equal($('start').disabled,true);
  assert.equal(storageWrites,0);assert.equal(allocations,0);
  // An unrelated focus owner may also carry a data-craft value. Only the
  // fleet renderer owns row focus; the page refresh must not steal it.
  $('fleet-progress').value='all';$('fleet-progress').dispatchEvent(new Event('change'));
  const external=new Element('button','other-craft-control');external.dataset.craft='zephyr';external.focus();
  bag.set('bb-the-don-living-garden-v1',JSON.stringify({courses:{cairn:3,zephyr:5},support:{cairn:2}}));
  win.dispatchEvent(notification);
  const outsideKept=doc.activeElement===external;
  // A synchronous blur handler can legitimately move focus while sorting.
  // The list renderer respects this; no second outer refocus may undo it.
  zephyr=host.children.find(e=>e.dataset.craft==='zephyr');zephyr.focus();
  onRowBlur=()=>$('fleet-search').focus();
  bag.set('bb-the-don-living-garden-v1',JSON.stringify({courses:{cairn:3},support:{cairn:2}}));
  win.dispatchEvent(notification);onRowBlur=null;
  const blurKept=doc.activeElement===$('fleet-search');
  // A genuine selected-operation control becomes unavailable on an async
  // progress change. That control still needs the existing safe fallback.
  $('fleet-progress').value='rings';$('fleet-progress').dispatchEvent(new Event('change'));
  $('start').focus();
  bag.set('bb-the-don-living-garden-v1',JSON.stringify({courses:{cairn:5},support:{cairn:2}}));
  win.dispatchEvent(notification);
  const disabledRecovered=doc.activeElement===$('fleet-progress');
  assert.equal(win.TheDonMobility.snapshot(),null);
  assert.deepEqual({unchangedFocus,reorderedFocus,removedFocus,outsideKept,blurKept,disabledRecovered},{
   unchangedFocus:[],reorderedFocus:[['zephyr',{preventScroll:true}]],removedFocus:[['fleet-progress',{preventScroll:true}]],
   outsideKept:true,blurKept:true,disabledRecovered:true});
  assert.equal(storageWrites,0);assert.equal(allocations,0);
  // The record notification updates only changed facet labels, the row
  // record, selected-record and two comparison cells.
  console.log(JSON.stringify({unchanged20:unchanged,repeatSelection,recordChangeWrites:updated.length}));
  assert.deepEqual({unchanged,repeatSelection,updated:updated.map(([id,key])=>[id,key])},
   {unchanged:0,repeatSelection:0,updated:[['facet:untried','textContent'],['facet:rings','textContent'],['facet:support','textContent'],['fleet-record','textContent'],['selected-record','textContent'],['TD','textContent'],['TD','textContent']]});
 }finally{
  hooks.deregister();
  for(const key of Object.keys(globals))delete globalThis[key];
  delete globalThis.__hangarWriteProbe;
 }
});

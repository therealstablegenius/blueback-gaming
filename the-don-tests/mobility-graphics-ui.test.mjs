// Actual mobility.js event handlers/frame loop, real course and graphics gate,
// minimal DOM + renderer double. Does not execute browser/GPU rendering.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {watchMobilityGraphics} from '../public/the-don/mobility-graphics.js';
import {createAssetPreview} from '../public/the-don/arsenal-preview.js';
import {MobilityRenderer} from '../public/the-don/mobility-render.js';

test('hangar preview uses the actual PBR adapter and releases it before live graphics; course loss stays recoverable',async()=>{
 class Element extends EventTarget{
  constructor(tag='div',id=''){super();this.tagName=tag.toUpperCase();this.id=id;this.dataset={};this.style={};this.children=[];this.attrs={};this.textContent='';this.hidden=false;this.disabled=false;this.value='';this.ownerDocument=doc}
  append(...nodes){for(const node of nodes){node.parent=this;this.children.push(node)}}
  get isConnected(){return Boolean(this.ownerDocument)}
  closest(q){assert.equal(q,'[hidden]');for(let el=this;el;el=el.parent)if(el.hidden)return el;return null}
  scrollIntoView(){}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(e=>e!==this);this.parent=null}}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  getClientRects(){return this.hidden?[]:[{}]}
  focus(){doc.activeElement=this}
  blur(){doc.activeElement=null}
  click(){if(!this.disabled){this.onclick?.();this.dispatchEvent(new Event('click'))}}
  querySelectorAll(q){return q==='button'||q==='button,select'?this.children.filter(e=>e.tagName==='BUTTON'||q==='button,select'&&e.tagName==='SELECT'):[]}
  querySelector(q){return q==='[aria-pressed=true]'?this.children.find(e=>e.attrs['aria-pressed']==='true'):null}
 }
 const ids=new Map(),doc=new EventTarget(),win=new EventTarget();
 doc.body={dataset:{},classList:{toggle(){}}};doc.hidden=false;doc.activeElement=null;
 const html=readFileSync(new URL('../public/the-don/mobility.html',import.meta.url),'utf8');
 for(const match of html.matchAll(/<([a-z]+)[^>]*?\bid="([^"]+)"[^>]*>/g)){
  const el=new Element(match[1],match[2]);el.hidden=/\bhidden\b/.test(match[0]);ids.set(el.id,el);
 }
 doc.getElementById=id=>{assert.ok(ids.has(id),'missing '+id);return ids.get(id)};
 doc.createElement=tag=>new Element(tag);
 doc.querySelectorAll=()=>[];
 const $=doc.getElementById;
 $('quality').value='auto';$('fleet-order').value='catalog';$('fleet-progress').value='all';$('fleet-progress').options=['all','untried','rings','support','complete'].map(value=>({value,textContent:''}));
 $('hangar').append($('inspect-vehicle'),$('start'),$('fleet-pin'),$('inspect-reference'),$('inspect-comparison-selection'),$('fleet-progress'),$('fleet-reset-filters'),$('categories'),$('vehicle-inspection'));
 $('vehicle-inspection').append(...['vehicle-preview-title','vehicle-preview-canvas','vehicle-preview-close','vehicle-preview-turn','vehicle-preview-turn-reverse','vehicle-preview-turn-reset','vehicle-preview-quality','vehicle-preview-stats'].map($));
 const saved=new Map();let writes=0;
 const storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>{writes++;saved.set(key,value)}};
 let buttons=[],axes=[0,0];
 let callback=null,clock=performance.now()+100;
 Object.defineProperties(globalThis,{
  document:{value:doc,configurable:true},window:{value:win,configurable:true},location:{value:{search:'?vehicle=deepwatch&role=don&episode=9'},configurable:true},
  localStorage:{value:storage,configurable:true},requestAnimationFrame:{value:fn=>{callback=fn;return 1},configurable:true},
  cancelAnimationFrame:{value:()=>{callback=null},configurable:true}
 });
 win.parent=win;win.localStorage=storage;
 Object.defineProperty(navigator,'getGamepads',{value:()=>[{index:0,id:'mock',connected:true,mapping:'standard',axes,buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i),value:+buttons.includes(i)}))}],configurable:true});
 const renders=[],inspections=[];
 globalThis.__donPreviewFactory=view=>createAssetPreview(view,{rendererFactory:()=>{
  const r={domElement:new Element('canvas'),info:{render:{calls:0,triangles:0}},draws:0,closed:false,lost:false,
   getContext(){return {isContextLost:()=>this.lost}},setPixelRatio(){},setSize(){},
   render(scene,camera){this.draws++;this.camera=camera;this.root=scene.children.at(-1);
    let calls=0,triangles=0;scene.traverseVisible(o=>{if(o.isMesh){calls++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
    this.info.render={calls,triangles};
   },dispose(){this.closed=true},forceContextLoss(){this.lost=true}
  };inspections.push(r);return r
 }});
 const watch=asset=>{let n=0;asset.addEventListener('dispose',()=>n++);return ()=>assert.equal(n,1)};

 class Renderer {
  constructor(host,quality,onChange,onViewportChange){
   assert.ok(inspections.every(r=>r.closed),'preview context must close before live graphics allocation');
   this.canvas=new EventTarget();this.host=host;this.lost=false;this.frames=0;this.onViewportChange=onViewportChange;
   this.gate=watchMobilityGraphics(this.canvas,()=>({isContextLost:()=>this.lost}),onChange);
   host.append(this.canvas);renders.push(this);
  }
  canRender(){return this.gate.ready()}
  setup(state){this.render(state)}
  render(){if(this.canRender())this.frames++}
  telemetry(){return this.canRender()?{drawCalls:1}:null}
  lossEvent(){return this.canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))}
  restore(){this.lost=false;this.canvas.dispatchEvent(new Event('webglcontextrestored'))}
  resize(){this.onViewportChange?.()}
  close(){this.gate.close();this.closed=true}
 }
 globalThis.__donGraphicsTestRenderer=Renderer;
 const hook=registerHooks({resolve(specifier,context,next){
  if(specifier==='./arsenal-preview.js'&&context.parentURL?.endsWith('/mobility.js'))
   return {url:'data:text/javascript,export const createAssetPreview=globalThis.__donPreviewFactory',shortCircuit:true};
  if(specifier==='./mobility-render.js'&&context.parentURL?.endsWith('/mobility.js'))
   return {url:'data:text/javascript,export const MobilityRenderer=globalThis.__donGraphicsTestRenderer',shortCircuit:true};
  return next(specifier,context);
 }});
 try{
  await import('../public/the-don/mobility.js');
  const tick=(n=1)=>{for(let i=0;i<n;i++){assert.ok(callback);clock+=16;callback(clock)}};
  const snap=()=>win.TheDonMobility.snapshot();
  const panel=$('vehicle-inspection'),trigger=$('inspect-vehicle'),canvas=$('vehicle-preview-canvas');
  assert.equal(inspections.length,0);assert.ok(panel.hidden);assert.equal(writes,0);
  trigger.click();assert.equal(inspections.length,1);assert.equal(panel.dataset.modelId,'deepwatch');assert.equal(snap(),null);
  const preview=inspections[0],watches=new Set();preview.root.traverse(o=>{if(o.isMesh){watches.add(o.geometry);watches.add(o.material)}});
  const released=[...watches].map(watch);
  const high=Number(panel.dataset.triangles);$('vehicle-preview-quality').click();assert.ok(Number(panel.dataset.triangles)<high);
  $('vehicle-preview-turn').click();assert.ok(preview.draws===3);tick(4);assert.equal(preview.draws,3,'no continuous hangar preview draws');assert.equal(writes,0);
  // Standard virtual controller activates the new preview controls without
  // leaking the interaction into the hangar or changing the selected LOD.
  $('vehicle-preview-turn-reverse').focus();buttons=[0];tick();buttons=[];tick();
  assert.equal(panel.dataset.rotation,'0');assert.equal(panel.dataset.lod,'low');
  $('vehicle-preview-turn-reverse').focus();buttons=[0];tick();buttons=[];tick();
  assert.equal(panel.dataset.rotation,'315');
  $('vehicle-preview-turn-reset').focus();buttons=[0];tick();buttons=[];tick();
  assert.equal(panel.dataset.rotation,'0');assert.equal(panel.dataset.lod,'low');
  assert.equal(preview.draws,6);assert.equal(snap(),null);assert.equal(writes,0);
  // Sorting the same selection retains the context; selecting another closes it.
  $('fleet-order').value='pace';$('fleet-order').dispatchEvent(new Event('change'));assert.equal(inspections.length,1);assert.equal(panel.dataset.modelId,'deepwatch');
  $('fleet').children.find(e=>e.dataset.craft==='cairn').click();assert.ok(panel.hidden&&preview.closed&&preview.lost);assert.equal(canvas.children.length,0);released.forEach(check=>check());
  trigger.click();assert.equal(panel.dataset.modelId,'cairn');
  // Virtual standard gamepad B closes the nonmodal inspector and returns focus.
  buttons=[1];tick();assert.ok(panel.hidden);assert.equal(doc.activeElement,trigger);buttons=[];tick();
  $('fleet').children.find(e=>e.dataset.craft==='deepwatch').click();trigger.click();assert.equal(panel.dataset.modelId,'deepwatch');
  // Pagehide releases the preview even without a live course.
  win.dispatchEvent(new Event('pagehide'));assert.ok(panel.hidden);assert.equal(canvas.children.length,0);win.dispatchEvent(new Event('pageshow'));
  trigger.click();assert.equal(panel.dataset.modelId,'deepwatch');
  // Real comparison handlers: pin is a presentation-only reference. A
  // controller action selects the focused control without allocating GL.
  assert.ok($('fleet-comparison').hidden);
  $('vehicle-preview-close').click();
  const previewAllocations=inspections.length;
  $('fleet-pin').focus();buttons=[];tick();buttons=[0];tick();buttons=[];tick();
  assert.equal($('fleet-comparison').hidden,false);
  assert.equal($('comparison-reference').textContent,'Deepwatch Explorer Submarine (reference)');
  assert.equal($('comparison-selected').textContent,'No other craft');
  assert.equal($('comparison-rows').children.length,7);
  const stale=$('fleet').children.find(e=>e.dataset.craft==='cairn');
  stale.click();assert.equal($('comparison-selected').textContent,'Cairn 6 Armored Transport');
  assert.equal($('fleet-pin').textContent,'Replace reference');
  const rows=()=>Object.fromEntries($('comparison-rows').children.map(row=>[row.children[0].textContent,row.children.slice(1).map(n=>n.textContent)]));
  assert.deepEqual(rows()['Arcade pace'],['24','26']);
  assert.deepEqual(rows()['Best support'],['Not applicable','Not recorded']);
  assert.equal($('comparison-reference').textContent,'Deepwatch Explorer Submarine (reference)');
  assert.equal(inspections.length,previewAllocations);assert.equal(renders.length,0);assert.equal(writes,0);
  // Inspect either pinned or selected craft without replacing the selection.
  const refButton=$('inspect-reference'),candidateButton=$('inspect-comparison-selection');
  assert.equal(refButton.getAttribute('aria-label'),'Inspect 3D model: Deepwatch Explorer Submarine');
  assert.equal(candidateButton.getAttribute('aria-label'),'Inspect 3D model: Cairn 6 Armored Transport');
  refButton.focus();buttons=[0];tick();buttons=[];tick();
  assert.equal(panel.dataset.modelId,'deepwatch');assert.equal(refButton.getAttribute('aria-expanded'),'true');
  const comparisonPreview=inspections.at(-1),refHigh=Number(panel.dataset.triangles);
  $('vehicle-preview-quality').click();assert.ok(Number(panel.dataset.triangles)<refHigh);
  $('vehicle-preview-turn').click();assert.equal(panel.dataset.rotation,'45');
  $('fleet-order').value='steering';$('fleet-order').dispatchEvent(new Event('change'));
  assert.equal(panel.dataset.rotation,'45');assert.equal(inspections.at(-1),comparisonPreview);
  candidateButton.click();assert.equal(inspections.at(-1),comparisonPreview);
  assert.equal(panel.dataset.modelId,'cairn');assert.equal(refButton.getAttribute('aria-expanded'),'false');
  assert.equal(candidateButton.getAttribute('aria-expanded'),'true');assert.equal(canvas.children.length,1);
  assert.equal($('selected-name').textContent,'Cairn 6 Armored Transport');assert.equal(snap(),null);
  buttons=[1];tick();buttons=[];tick();assert.ok(panel.hidden);assert.equal(doc.activeElement,candidateButton);
  assert.equal(candidateButton.getAttribute('aria-expanded'),'false');assert.equal(canvas.children.length,0);
  assert.equal(writes,0);assert.equal(renders.length,0);
  $('fleet').children.find(e=>e.dataset.craft==='deepwatch').click();
  trigger.click();assert.equal(panel.dataset.modelId,'deepwatch');
  // Search with a retained selection must keep the real preview context;
  // a zero-result search closes it and cannot launch the hidden craft, even
  // through a directly invoked handler. Clearing restores the last choice.
  const beforeSearch=inspections.at(-1),search=$('fleet-search');
  search.value='  DEEPWATCH  ';search.dispatchEvent(new Event('input'));
  assert.equal($('fleet').children.length,1);assert.equal(inspections.at(-1),beforeSearch);
  assert.equal(panel.dataset.modelId,'deepwatch');assert.equal(beforeSearch.closed,false);
  // A stale DOM callback from a removed result cannot change the selection
  // or comparison, even while another craft remains available.
  stale.onclick();assert.equal($('selected-name').textContent,'Deepwatch Explorer Submarine');
  assert.equal($('comparison-selected').textContent,'No other craft');
  search.value='no matching imaginary craft';search.dispatchEvent(new Event('input'));
  assert.equal($('fleet').children.length,0);assert.equal($('fleet-count').textContent,'0 craft');
  assert.equal($('fleet-empty').hidden,false);assert.equal($('selected-craft').hidden,true);
  assert.equal($('start').disabled,true);assert.equal(trigger.disabled,true);
  assert.equal($('fleet-pin').disabled,true);assert.equal($('fleet-comparison').hidden,false);
  assert.ok(Object.values(rows()).every(values=>values[1]==='—'));
  $('fleet-pin').onclick();assert.match($('comparison-reference').textContent,/Deepwatch/);
  // A pinned reference remains available even when zero craft match. The
  // unavailable candidate cannot open a stale model, including direct callbacks.
  assert.equal(refButton.disabled,false);assert.ok(candidateButton.disabled&&candidateButton.hidden);
  candidateButton.onclick();assert.ok(panel.hidden);
  refButton.click();assert.equal(panel.dataset.modelId,'deepwatch');assert.equal(canvas.children.length,1);
  const emptyPreview=inspections.at(-1);$('fleet-order').value='catalog';$('fleet-order').dispatchEvent(new Event('change'));
  assert.equal(panel.dataset.modelId,'deepwatch');assert.equal(inspections.at(-1),emptyPreview);assert.equal(emptyPreview.closed,false);
  $('fleet-unpin').onclick();assert.equal($('fleet-comparison').hidden,true);
  assert.ok(refButton.disabled&&refButton.hidden);assert.equal(refButton.getAttribute('aria-expanded'),'false');
  assert.equal($('comparison-rows').children.length,0);assert.equal(doc.activeElement,search);
  assert.ok(beforeSearch.closed&&panel.hidden&&canvas.children.length===0);
  $('start').onclick();trigger.onclick();assert.equal(snap(),null);assert.equal(renders.length,0);
  $('fleet-clear').click();assert.equal(search.value,'');assert.equal($('fleet').children.length,33);
  assert.equal($('fleet-empty').hidden,true);assert.equal($('selected-craft').hidden,false);
  assert.equal($('start').disabled,false);assert.equal(trigger.disabled,false);
  assert.equal($('fleet').children.find(e=>e.attrs['aria-pressed']==='true').dataset.craft,'deepwatch');
  assert.equal(writes,0);assert.equal(renders.length,0);
  // Course-record filters intersect search/category and cannot start a
  // hidden selection, allocate another preview, or change saved scores.
  const progress=$('fleet-progress'),gardenKey='bb-the-don-living-garden-v1';
  const changeProgress=value=>{progress.value=value;progress.dispatchEvent(new Event('change'))};
  const listIds=()=>$('fleet').children.map(e=>e.dataset.craft);
  const beforeProgress=inspections.length;
  // This fixture supplies just the native select's value/index reflection,
  // then routes a standard D-pad edge through the actual menu/frame logic.
  Object.defineProperty(progress,'selectedIndex',{get(){return this.options.findIndex(o=>o.value===this.value)},set(i){this.value=this.options[i].value}});
  const counts=()=>Object.fromEntries(progress.options.map(o=>[o.value,Number(o.textContent.match(/\((\d+)\)$/)?.[1])]));
  assert.deepEqual(counts(),{all:33,untried:33,rings:0,support:0,complete:0});
  changeProgress('all');progress.focus();
  buttons=[15];tick();buttons=[];tick();assert.equal(progress.value,'untried');
  assert.equal(listIds().length,33);assert.equal(doc.activeElement,progress);
  buttons=[15];tick();buttons=[];tick();assert.equal(progress.value,'rings');
  assert.deepEqual(listIds(),[]);assert.equal($('start').disabled,true);
  changeProgress('complete');assert.deepEqual(listIds(),[]);assert.equal($('start').disabled,true);
  $('start').onclick();assert.equal(snap(),null);assert.equal(inspections.length,beforeProgress);
  const seeded=JSON.stringify({courses:{deepwatch:0,cairn:5,puffer:5,aster:4},support:{cairn:3,puffer:5}});
  saved.set(gardenKey,seeded);
  changeProgress('rings');assert.deepEqual(listIds(),['aster','deepwatch']);
  assert.deepEqual(counts(),{all:33,untried:29,rings:2,support:1,complete:1});
  assert.equal($('selected-name').textContent,'Deepwatch Explorer Submarine');
  assert.match($('fleet').children[1].children.at(-1).textContent,/Best rings 0\/5/);
  changeProgress('support');assert.deepEqual(listIds(),['cairn']);
  assert.match($('fleet').children[0].children.at(-1).textContent,/Best rings 5\/5 · Support 3\/5/);
  const supportChoice=$('fleet').children[0];$('fleet-pin').click();
  changeProgress('complete');assert.deepEqual(listIds(),['puffer']);
  assert.equal($('comparison-reference').textContent,'Cairn 6 Armored Transport (reference)');
  assert.equal($('comparison-selected').textContent,'Puffer Survey Catamaran');
  supportChoice.onclick();assert.equal($('selected-name').textContent,'Puffer Survey Catamaran');
  search.value='ground';search.dispatchEvent(new Event('input'));assert.deepEqual(listIds(),[]);
  assert.ok($('inspect-comparison-selection').disabled);assert.equal($('inspect-reference').disabled,false);
  $('start').onclick();assert.equal(snap(),null);assert.equal(writes,0);
  $('fleet-clear').click();assert.deepEqual(listIds(),['puffer'],'clear search retains the course record filter');
  // Reset all discovery filters in one controller action, but never change
  // the reference, current role/chapter, quality, or ordering.
  $('categories').children.find(e=>e.dataset.group==='ground').click();
  assert.deepEqual(listIds(),[]);assert.deepEqual(counts(),{all:6,untried:5,rings:0,support:1,complete:0});
  search.value='not-a-craft';search.dispatchEvent(new Event('input'));
  assert.deepEqual(counts(),{all:0,untried:0,rings:0,support:0,complete:0});
  const resetFilters=$('fleet-reset-filters');assert.equal(resetFilters.disabled,false);
  $('fleet-order').value='steering';$('fleet-order').dispatchEvent(new Event('change'));
  resetFilters.focus();buttons=[0];tick();buttons=[];tick();
  assert.equal(resetFilters.disabled,true);assert.equal(progress.value,'all');assert.equal(search.value,'');
  assert.equal($('fleet-order').value,'steering');assert.equal($('role').value,'don');assert.equal($('episode').value,'9');assert.equal($('quality').value,'auto');
  assert.equal(doc.activeElement.dataset.group,'all');assert.equal(doc.activeElement.getAttribute('aria-pressed'),'true');
  assert.equal($('comparison-reference').textContent,'Cairn 6 Armored Transport (reference)');
  assert.deepEqual(counts(),{all:33,untried:29,rings:2,support:1,complete:1});
  assert.equal(inspections.length,beforeProgress);assert.equal(renders.length,0);assert.equal(writes,0);
  $('fleet-unpin').click();changeProgress('all');
  assert.equal(listIds().length,33);
  assert.equal(saved.get(gardenKey),seeded);assert.equal(writes,0);
  assert.equal($('fleet-record-source').hidden,true);assert.equal(inspections.length,beforeProgress);
  // Invalid storage stays read-only and discloses the limited record view.
  // Keep the last readable best until a successful refresh replaces it.
  saved.set(gardenKey,'{bad');changeProgress('complete');assert.deepEqual(listIds(),['puffer']);
  assert.match($('selected-record').textContent,/local save unavailable/);
  assert.equal($('fleet-record-source').hidden,false);assert.equal(saved.get(gardenKey),'{bad');
  saved.delete(gardenKey);changeProgress('complete');assert.deepEqual(listIds(),[]);
  assert.equal($('fleet-record-source').hidden,true);changeProgress('all');
  assert.equal(listIds().length,33);assert.equal(writes,0);
  // Another reference persists across sorting and launching a different
  // selection; it cannot substitute itself for the selected course.
  $('fleet').children.find(e=>e.dataset.craft==='cairn').click();$('fleet-pin').click();
  $('fleet').children.find(e=>e.dataset.craft==='deepwatch').click();
  assert.match($('comparison-reference').textContent,/Cairn/);
  assert.match($('comparison-selected').textContent,/Deepwatch/);
  refButton.click();assert.equal(panel.dataset.modelId,'cairn');assert.equal(snap(),null);
  $('start').click();assert.ok(panel.hidden);assert.equal(canvas.children.length,0);tick(3);assert.equal(snap().status,'playing');assert.equal(snap().id,'deepwatch');assert.equal(snap().role,'don');assert.equal(snap().episode,9);
  const renderer=renders[0];assert.equal(renders.length,1);
  buttons=[0];axes=[1,-1];tick();const before=snap();
  const beforeFrames=renderer.frames;
  // Loss flag takes effect before the loss event: no blind step or button activation.
  renderer.lost=true;buttons=[9];tick();
  assert.equal(snap().status,'paused');
  const frozen=snap();assert.deepEqual({...frozen,status:'playing'},before);
  assert.equal(renderer.frames,beforeFrames);assert.equal(renderer.lossEvent(),false);
  assert.equal($('graphics-status').dataset.phase,'lost');
  assert.equal(win.TheDonMobility.graphics(),null);
  for(const id of ['pause','camera','lights','aux','rescue','retry'])assert.equal($(id).disabled,true,id);
  // Rogue direct callbacks and held controller input do not bypass the guard.
  $('pause').onclick();$('camera').onclick();$('aux').onclick();$('rescue').onclick();$('lights').onclick();tick(10);
  assert.deepEqual(snap(),frozen);assert.equal(writes,0);
  renderer.restore();tick(5);assert.equal($('graphics-status').dataset.phase,'ready');
  assert.deepEqual(snap(),frozen);assert.equal(renderer.frames,beforeFrames+1,'paused recovery draws exactly once');
  assert.equal(renders.length,1);assert.equal($('pause').disabled,false);
  tick(10);assert.equal(renderer.frames,beforeFrames+1,'paused scene must not render continuously');
  renderer.resize();renderer.resize();tick(5);
  assert.equal(renderer.frames,beforeFrames+2,'paused viewport changes coalesce');
  assert.deepEqual(snap(),frozen);
  // Camera and light remain deliberate, visible inspection actions on a
  // paused frame, with no simulation step or extra redraw loop.
  $('camera').click();$('lights').click();tick(5);
  assert.equal(renderer.frames,beforeFrames+3,'paused camera/light changes coalesce');
  assert.notEqual(snap().view,frozen.view);assert.notEqual(snap().lights,frozen.lights);
  assert.deepEqual({...snap(),view:frozen.view,lights:frozen.lights},frozen);
  $('camera').click();$('lights').click();tick(5);
  assert.equal(renderer.frames,beforeFrames+4);assert.deepEqual(snap(),frozen);assert.equal(writes,0);
  buttons=[];axes=[0,0];tick();buttons=[9];tick();
  assert.equal(snap().status,'playing');assert.equal($('graphics-status').hidden,true);
  buttons=[];tick(4);assert.ok(snap().player.z<frozen.player.z);
  assert.equal(snap().auxUses,frozen.auxUses);
  // Manual pause also freezes the drawing loop and keeps explicit resume.
  const manualStart=renderer.frames;$('pause').click();const manual=snap();
  tick(6);assert.equal(renderer.frames,manualStart+1);
  tick(6);assert.equal(renderer.frames,manualStart+1);assert.deepEqual(snap(),manual);
  $('pause').click();tick(3);assert.equal(snap().status,'playing');
  assert.ok(renderer.frames>manualStart+1&&snap().player.z<manual.player.z);
  // Second loss: return to hangar remains available while context stays unavailable.
  renderer.lost=true;renderer.lossEvent();assert.equal(snap().status,'paused');
  $('reset').click();assert.equal(snap(),null);assert.equal(renderer.closed,true);
  assert.equal($('scene').children.length,0);assert.equal($('graphics-status').hidden,true);assert.equal(writes,0);
  assert.equal($('fleet-comparison').hidden,false);
  assert.match($('comparison-reference').textContent,/Cairn/);
  assert.match($('comparison-selected').textContent,/Deepwatch/);
  $('fleet-unpin').click();assert.equal($('fleet-comparison').hidden,true);assert.equal(doc.activeElement,$('fleet-pin'));
  renderer.restore();assert.equal($('graphics-status').hidden,true);
  $('start').click();tick();assert.equal(renders.length,2);assert.equal(snap().status,'playing');
  // Exercise completed-course interruption and exit; don't write scores a second time.
  for(let i=0;i<5000&&snap().status==='playing';i++)tick();
  assert.equal(snap().status,'complete');const result=snap(),afterWrites=writes;
  const finalRenderer=renders[1],lastFrame=finalRenderer.frames;
  tick(5);assert.equal(finalRenderer.frames,lastFrame,'completed view is static before interruption');
  renders[1].lost=true;renders[1].lossEvent();
  assert.equal($('retry').disabled,true);$('retry').onclick();tick();
  assert.deepEqual(snap(),result);assert.equal(writes,afterWrites);
  renders[1].restore();tick();assert.equal($('retry').disabled,false);assert.deepEqual(snap(),result);
  assert.equal(finalRenderer.frames,lastFrame+1,'the final scene is redrawn once after graphics recovery');
  tick(5);assert.equal(finalRenderer.frames,lastFrame+1,'recovery does not restart the continuous render loop');
  assert.equal(writes,afterWrites,'completed record remains exactly once');
  // A second restoration while the page is hidden retains the queued draw
  // until visibility returns, without advancing or recording the result.
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  finalRenderer.lost=true;finalRenderer.lossEvent();finalRenderer.restore();tick(3);
  assert.equal(finalRenderer.frames,lastFrame+1,'hidden page must defer the redraw');
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));tick(3);
  assert.equal(finalRenderer.frames,lastFrame+2,'visible page redraws only once');
  assert.deepEqual(snap(),result);assert.equal(writes,afterWrites);
  // Multiple viewport notifications in one frame coalesce to one completed
  // draw; the result and record are still immutable.
  finalRenderer.resize();finalRenderer.resize();tick(3);
  assert.equal(finalRenderer.frames,lastFrame+3,'viewport resize redraws the final scene once');
  assert.deepEqual(snap(),result);assert.equal(writes,afterWrites);
  $('retry').click();assert.equal(snap().status,'playing');assert.equal(renders.length,2);assert.equal(writes,afterWrites);
 }finally{hook.deregister();delete globalThis.__donGraphicsTestRenderer;delete globalThis.__donPreviewFactory}
});

test('actual mobility resize updates canvas and projection only when viewport dimensions change',()=>{
 const sizes=[],aspects=[],notifications=[];
 const r={host:{clientWidth:390,clientHeight:844},renderer:{setSize(w,h,style){sizes.push([w,h,style])}},
  camera:{aspect:0,updateProjectionMatrix(){aspects.push(this.aspect)}},onViewportChange(){notifications.push(this.camera.aspect)}};
 const resize=()=>MobilityRenderer.prototype.resize.call(r);
 resize();resize();assert.deepEqual(sizes,[[390,844,false]]);
 assert.deepEqual(aspects,[390/844]);assert.deepEqual(notifications,aspects);
 r.host.clientWidth=844;r.host.clientHeight=390;
 resize();resize();assert.deepEqual(sizes,[[390,844,false],[844,390,false]]);
 assert.deepEqual(notifications,[390/844,844/390]);
 r.host.clientWidth=0;r.host.clientHeight=0;resize();resize();
 assert.deepEqual(sizes.at(-1),[1,1,false]);assert.equal(notifications.length,3);
});

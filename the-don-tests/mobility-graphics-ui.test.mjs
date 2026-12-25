// Actual mobility.js event handlers/frame loop, real course and graphics gate,
// minimal DOM + renderer double. Does not execute browser/GPU rendering.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {watchMobilityGraphics} from '../public/the-don/mobility-graphics.js';

test('vehicle screen freezes blind input, preserves course, restores only on command and permits hangar exit',async()=>{
 class Element extends EventTarget{
  constructor(tag='div',id=''){super();this.tagName=tag.toUpperCase();this.id=id;this.dataset={};this.style={};this.children=[];this.attrs={};this.textContent='';this.hidden=false;this.disabled=false;this.value='';this.ownerDocument=doc}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]??null}
  getClientRects(){return this.hidden?[]:[{}]}
  focus(){doc.activeElement=this}
  blur(){doc.activeElement=null}
  click(){if(!this.disabled)this.onclick?.()}
  querySelectorAll(q){return q==='button'?this.children.filter(e=>e.tagName==='BUTTON'):[]}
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
 $('quality').value='auto';$('fleet-order').value='catalog';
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
 const renders=[];
 class Renderer {
  constructor(host,quality,onChange){
   this.canvas=new EventTarget();this.host=host;this.lost=false;this.frames=0;
   this.gate=watchMobilityGraphics(this.canvas,()=>({isContextLost:()=>this.lost}),onChange);
   host.append(this.canvas);renders.push(this);
  }
  canRender(){return this.gate.ready()}
  setup(state){this.render(state)}
  render(){if(this.canRender())this.frames++}
  telemetry(){return this.canRender()?{drawCalls:1}:null}
  lossEvent(){return this.canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))}
  restore(){this.lost=false;this.canvas.dispatchEvent(new Event('webglcontextrestored'))}
  close(){this.gate.close();this.closed=true}
 }
 globalThis.__donGraphicsTestRenderer=Renderer;
 const hook=registerHooks({resolve(specifier,context,next){
  if(specifier==='./mobility-render.js'&&context.parentURL?.endsWith('/mobility.js'))
   return {url:'data:text/javascript,export const MobilityRenderer=globalThis.__donGraphicsTestRenderer',shortCircuit:true};
  return next(specifier,context);
 }});
 try{
  await import('../public/the-don/mobility.js');
  const tick=(n=1)=>{for(let i=0;i<n;i++){assert.ok(callback);clock+=16;callback(clock)}};
  const snap=()=>win.TheDonMobility.snapshot();
  $('start').click();tick(3);assert.equal(snap().status,'playing');assert.equal(snap().id,'deepwatch');assert.equal(snap().role,'don');assert.equal(snap().episode,9);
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
  assert.deepEqual(snap(),frozen);assert.ok(renderer.frames>beforeFrames);
  assert.equal(renders.length,1);assert.equal($('pause').disabled,false);
  buttons=[];axes=[0,0];tick();buttons=[9];tick();
  assert.equal(snap().status,'playing');assert.equal($('graphics-status').hidden,true);
  buttons=[];tick(4);assert.ok(snap().player.z<frozen.player.z);
  assert.equal(snap().auxUses,frozen.auxUses);
  // Second loss: return to hangar remains available while context stays unavailable.
  renderer.lost=true;renderer.lossEvent();assert.equal(snap().status,'paused');
  $('reset').click();assert.equal(snap(),null);assert.equal(renderer.closed,true);
  assert.equal($('scene').children.length,0);assert.equal($('graphics-status').hidden,true);assert.equal(writes,0);
  renderer.restore();assert.equal($('graphics-status').hidden,true);
  $('start').click();tick();assert.equal(renders.length,2);assert.equal(snap().status,'playing');
  // Exercise completed-course interruption and exit; don't write scores a second time.
  for(let i=0;i<5000&&snap().status==='playing';i++)tick();
  assert.equal(snap().status,'complete');const result=snap(),afterWrites=writes;
  renders[1].lost=true;renders[1].lossEvent();
  assert.equal($('retry').disabled,true);$('retry').onclick();tick();
  assert.deepEqual(snap(),result);assert.equal(writes,afterWrites);
  renders[1].restore();tick();assert.equal($('retry').disabled,false);assert.deepEqual(snap(),result);
  $('retry').click();assert.equal(snap().status,'playing');assert.equal(renders.length,2);assert.equal(writes,afterWrites);
 }finally{hook.deregister();delete globalThis.__donGraphicsTestRenderer}
});

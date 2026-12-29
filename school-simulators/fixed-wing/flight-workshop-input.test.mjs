import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as core from '../../dist-school-preview/casino-floor/flight-workshop-core.js';
const source=readFileSync(process.env.FLIGHT_HANDLER_SOURCE||new URL('./flight-workshop.js',import.meta.url),'utf8');
// Actual controller input, metrics, frame and page lifecycle; only DOM, renderer,
// ResizeObserver and requestAnimationFrame are doubles. No GPU claim.
function fixture(){
 const a=source.indexOf('const $='),b=source.indexOf('function material(',a);
 const f=source.indexOf('function frame('),g=source.indexOf('try{renderer=',f),h=source.lastIndexOf("addEventListener('pagehide'");
 assert.ok(a>=0&&b>a&&f>b&&g>f&&h>g);
 const nodes=new Map(),counts={capture:0,dispose:0,observe:0,disconnect:0,cancelSpeech:0,resize:0,render:0},frames=new Map();let frameId=0;
 function target(){const handlers=new Map();return {handlers,children:[],dataset:{},disabled:false,textContent:'',active:false,
  addEventListener(type,fn){if(!handlers.has(type))handlers.set(type,[]);handlers.get(type).push(fn);},
  fire(type,fields={}){const e={preventDefault(){},...fields};for(const fn of handlers.get(type)||[])fn(e);},
  append(el){this.children.push(el);},setAttribute(){},classList:{toggle:()=>{}},setPointerCapture(){counts.capture++;if(this.failCapture)throw Error('capture failed');}
 };}
 const get=id=>{if(!nodes.has(id)){const t=target();t.classList.toggle=(_,v)=>t.active=v;nodes.set(id,t);}return nodes.get(id);};
 const doc=target();doc.getElementById=get;doc.createElement=()=>{const t=target();t.classList.toggle=(_,v)=>t.active=v;return t;};doc.hidden=false;get('view').focus=()=>doc.activeElement=get('view');
 const global=target(),speech={cancel(){counts.cancelSpeech++;}},request=fn=>{frames.set(++frameId,fn);return frameId;},cancel=id=>frames.delete(id);
 const renderer={dispose(){counts.dispose++;},render(){counts.render++;}},obs={observe(){counts.observe++;},disconnect(){counts.disconnect++;}};
 const body=source.slice(a,b)+source.slice(f,g)+source.slice(h)+`
 ready=true;renderer=fixtureRenderer;observer=fixtureObserver;scene={};camera={};
 function pose(){} function resize(){counts.resize++;}
 metrics();raf=requestAnimationFrame(frame);
 return {command,clear,getState:()=>c, getStamp:()=>lastStamp};`;
 const fn=new Function('document','window','speechSynthesis','addEventListener','requestAnimationFrame','cancelAnimationFrame','fixtureRenderer','fixtureObserver','counts',...Object.keys(core),body);
 const r=fn(doc,{speechSynthesis:speech},speech,global.addEventListener.bind(global),request,cancel,renderer,obs,counts,...Object.values(core));
 const button=code=>get('controls').children.find(x=>x.dataset.key===code);
 function step(t){const callbacks=[...frames.values()];frames.clear();for(const fn of callbacks)fn(t);}
 get('start').onclick();return {...r,get,doc,global,button,counts,frames,step};
}
const pointer=(b,t,id,button=0,buttons=1,more={})=>b.fire(t,{pointerId:id,button,buttons,...more});
const key=(b,t,code,repeat=false)=>b.fire(t,{code,repeat});
test('secondary mouse and pen buttons never command or capture; primary does',()=>{
 const q=fixture(),b=q.button('KeyR');
 for(const [id,btn,type] of [[1,2,'mouse'],[2,1,'mouse'],[3,5,'pen']]){pointer(b,'pointerdown',id,btn,2,{pointerType:type});assert.equal(q.command().power,0);}
 assert.equal(q.counts.capture,0);pointer(b,'pointerdown',4);assert.equal(q.command().power,1);pointer(b,'pointerup',4);assert.equal(q.command().power,0);
});
test('primary release during mouse chord neutralizes the command',()=>{
 const q=fixture(),b=q.button('KeyD');pointer(b,'pointerdown',1);pointer(b,'pointermove',1,-1,3);assert.equal(q.command().roll,1);
 pointer(b,'pointermove',1,0,2);assert.equal(q.command().roll,0);
});
test('wrong station cannot steal or release a captured pointer; failed capture cannot queue',()=>{
 const q=fixture(),a=q.button('KeyS'),b=q.button('KeyD');pointer(a,'pointerdown',1);pointer(b,'pointerdown',1);pointer(b,'lostpointercapture',1);
 assert.equal(q.command().pitch,1);assert.equal(q.command().roll,0);pointer(a,'pointercancel',1);assert.equal(q.command().pitch,0);
 b.failCapture=true;pointer(b,'pointerdown',2);assert.equal(q.command().roll,0);
});
test('two independent touch contacts, including nonprimary, compose and release separately',()=>{
 const q=fixture(),a=q.button('KeyS'),b=q.button('KeyD');
 pointer(a,'pointerdown',1,0,1,{pointerType:'touch',isPrimary:true});pointer(b,'pointerdown',2,0,1,{pointerType:'touch',isPrimary:false});
 assert.deepEqual(q.command(),{pitch:1,roll:1,rudder:0,power:0});pointer(a,'lostpointercapture',1);assert.equal(q.command().pitch,0);assert.equal(q.command().roll,1);
 pointer(b,'pointerup',2);assert.equal(q.command().roll,0);
});
test('Space and Enter on one station are independent ownerships in either release order',()=>{
 for(const first of ['Space','Enter']){const q=fixture(),b=q.button('KeyR'),other=first==='Space'?'Enter':'Space';key(b,'keydown',first);key(b,'keydown',other);key(b,'keyup',first);assert.equal(q.command().power,1);key(b,'keyup',other);assert.equal(q.command().power,0);}
});
test('mixed pointer and keyboard input releases independently; blur clears both key owners',()=>{
 const q=fixture(),b=q.button('KeyR');pointer(b,'pointerdown',1);key(b,'keydown','Space');key(b,'keydown','Enter');b.fire('blur');
 assert.equal(q.command().power,1);pointer(b,'pointerup',1);assert.equal(q.command().power,0);
});
test('auto-repeat after explicit reset or suspend cannot create fresh command',()=>{
 const q=fixture(),b=q.button('KeyR');key(b,'keydown','Space');q.clear();key(b,'keydown','Space',true);assert.equal(q.command().power,0);key(b,'keyup','Space');key(b,'keydown','Space');assert.equal(q.command().power,1);
 q.clear();q.get('view').focus();key(q.global,'keydown','KeyD',true);assert.equal(q.command().roll,0);key(q.global,'keydown','KeyD');assert.equal(q.command().roll,1);key(q.global,'keyup','KeyD');assert.equal(q.command().roll,0);
});
test('cached history pause retains session and rendering; no tick gap or duplicate frame chain',()=>{
 const q=fixture();q.step(0);q.step(20);const t=q.getState().tick;assert.ok(t>0);const b=q.button('KeyS');pointer(b,'pointerdown',1);
 q.global.fire('pagehide',{persisted:true});assert.equal(q.counts.dispose,0);assert.equal(q.frames.size,0);assert.equal(q.getState().mode,'paused');assert.equal(q.command().pitch,0);assert.equal(q.get('resume').disabled,true);
 q.get('resume').onclick();assert.equal(q.getState().mode,'paused');pointer(b,'pointerdown',2);assert.equal(q.command().pitch,0);
 q.global.fire('pageshow',{persisted:true});q.global.fire('pageshow',{persisted:true});assert.equal(q.frames.size,1);assert.equal(q.counts.observe,1);assert.equal(q.counts.resize,1);assert.equal(q.get('resume').disabled,false);
 q.step(500000);assert.equal(q.getState().tick,t);q.step(500020);assert.equal(q.getState().tick,t);
 q.get('resume').onclick();q.step(500030);q.step(500050);assert.ok(q.getState().tick>t);assert.equal(q.command().pitch,0);assert.equal(q.getState().discardedUs,0);
});
test('ordinary unload disposes once and does not rearm; invalid controls fail closed',()=>{
 const q=fixture();q.global.fire('pagehide',{persisted:false});q.global.fire('pagehide',{persisted:false});q.global.fire('pageshow',{persisted:true});
 assert.equal(q.counts.dispose,1);assert.equal(q.counts.cancelSpeech,1);assert.equal(q.frames.size,0);assert.equal(q.get('resume').disabled,true);
});

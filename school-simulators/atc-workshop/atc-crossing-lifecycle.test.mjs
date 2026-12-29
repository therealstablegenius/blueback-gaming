import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ui=readFileSync(new URL('./atc-crossing.js',import.meta.url),'utf8');
const core=readFileSync(new URL('./atc-crossing-core.js',import.meta.url),'utf8');

// Real UI and state transition source; browser surfaces are explicit test doubles.
// No actual GPU, browser cache, speech or time performance is inferred.
function fixture(source=ui,{motionReduced=false,hidden=false,initFailure=false}={}){
 const stats={boardDispose:0,rendererDispose:0,disconnect:0,updates:0,renders:0,afterDispose:0,speaks:0,cancels:0,boardCreates:0};
 function target(){
  const map=new Map();
  return {addEventListener(type,fn,opt){if(!map.has(type))map.set(type,[]);map.get(type).push({fn,once:opt?.once});},
   removeEventListener(type,fn){map.set(type,(map.get(type)||[]).filter(h=>h.fn!==fn));},
   emit(type,props={}){const e={preventDefault(){this.prevented=true;},...props};for(const h of [...(map.get(type)||[])]){if(h.once)this.removeEventListener(type,h.fn);h.fn(e);}return e;},
   count(type){return (map.get(type)||[]).length;}};
 }
 const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{...target(),disabled:false,textContent:'',dataset:{},clientWidth:800,clientHeight:600,value:'angled',setAttribute(k,v){this[k]=v;}});return els.get(id);};
 const win=target(),doc={...target(),getElementById:$,hidden},motion={...target(),matches:motionReduced},synth={...target(),getVoices:()=>[{localService:true,lang:'en-US'}],cancel(){stats.cancels++;},speak(){stats.speaks++;}};
 const frames=new Map();let next=0,observerFn;
 class Renderer{constructor(){if(initFailure)throw Error('fixture failure');this.info={render:{calls:1,triangles:2}};}setSize(){}setPixelRatio(){}render(){stats.renders++;if(stats.rendererDispose)stats.afterDispose++;}dispose(){stats.rendererDispose++;}}
 class Scene{add(){}}
 class Light{constructor(){this.position={set(){}};}}
 class Camera{constructor(){this.position={set(){}};}lookAt(){}updateProjectionMatrix(){}}
 const THREE={WebGLRenderer:Renderer,Scene,Color:class{},HemisphereLight:Light,DirectionalLight:Light,OrthographicCamera:Camera};
 const createBoard=()=>{stats.boardCreates++;return {root:{},update(){stats.updates++;if(stats.boardDispose)stats.afterDispose++;},dispose(){stats.boardDispose++;}};};
 class Observer{constructor(fn){observerFn=fn;}observe(){}disconnect(){stats.disconnect++;}}
 class Voice{}
 const deps={THREE,solo:{},createBoard,document:doc,window:{speechSynthesis:synth,SpeechSynthesisUtterance:Voice},SpeechSynthesisUtterance:Voice,matchMedia:()=>motion,devicePixelRatio:1,ResizeObserver:Observer,addEventListener:win.addEventListener.bind(win),removeEventListener:win.removeEventListener.bind(win),requestAnimationFrame:fn=>{frames.set(++next,fn);return next;},cancelAnimationFrame:id=>frames.delete(id)};
 const state=new Function(core.replace(/^export /gm,'')+'\nreturn {initial,command,advance,status,finished,IDS,TICK_HZ,MAX_TICKS};')();
 const body=source.replace(/^import .*;\s*$/gm,'');
 new Function(...Object.keys(deps),...Object.keys(state),body)(...Object.values(deps),...Object.values(state));
 const click=id=>$(id).emit('click'), key=key=>$('view').emit('keydown',{key}), frame=now=>{const items=[...frames.values()];frames.clear();for(const f of items)f(now);};
 return {$,win,doc,motion,synth,stats,frames,click,key,frame,resize:()=>observerFn?.()};
}
const controlIds=['run','step','reset','camera','amber-request','amber-link','azure-request','azure-link','narrate'];
const allDisabled=f=>assert(controlIds.every(id=>f.$(id).disabled));
const boardSnapshot=f=>({...f.$('view').dataset});
test('persisted hide preserves a gate reservation and simulated model position, pauses RAF, restores once',()=>{
 const f=fixture();f.click('amber-request');f.click('azure-request');for(let n=0;n<5;n++)f.click('step');
 const before=boardSnapshot(f);assert.equal(before.tick,'60');assert.equal(before.owner,'amber');
 f.click('run');f.frame(100);assert.equal(f.frames.size,1);
 f.win.emit('pagehide',{persisted:true});allDisabled(f);assert.equal(f.frames.size,0);
 assert.equal(f.stats.boardDispose,0);assert.equal(f.stats.rendererDispose,0);assert.equal(f.stats.disconnect,0);
 assert.deepEqual(boardSnapshot(f),before);
 const draws=f.stats.renders;f.win.emit('pageshow',{persisted:true});
 assert.deepEqual(boardSnapshot(f),before);assert.equal(f.stats.renders,draws+1);assert.equal(f.frames.size,0);
 assert.equal(f.$('step').disabled,false);assert.equal(f.$('run').textContent,'Start');
 assert.equal(f.stats.boardCreates,1);assert.equal(f.stats.afterDispose,0);
 f.click('step');assert.equal(f.$('view').dataset.tick,'72');assert.equal(f.$('view').dataset.owner,'amber');
});
test('all synthetic input routes, resize and narration are inert while cached',()=>{
 const f=fixture();f.click('amber-request');const before=boardSnapshot(f);const draws=f.stats.renders;
 f.win.emit('pagehide',{persisted:true});for(const id of controlIds)f.click(id);
 for(const k of ['a','d',' ','n'])f.key(k);
 f.$('camera').emit('change');f.resize();f.synth.emit('voiceschanged');f.frame(1000000);
 allDisabled(f);assert.equal(f.stats.renders,draws);assert.deepEqual(boardSnapshot(f),before);assert.equal(f.stats.speaks,0);
 f.win.emit('pageshow',{persisted:false});allDisabled(f);
 f.win.emit('pageshow',{persisted:true});assert.equal(f.$('narrate').disabled,false);f.click('narrate');assert.equal(f.stats.speaks,1);
});
test('repeated cached trips retain one scene; terminal pagehide disposes exactly once and removes listeners',()=>{
 const f=fixture();for(let i=0;i<3;i++){f.win.emit('pagehide',{persisted:true});f.win.emit('pageshow',{persisted:true});}
 assert.equal(f.stats.boardCreates,1);assert.equal(f.stats.boardDispose,0);
 f.win.emit('pagehide',{persisted:false});allDisabled(f);assert.equal(f.stats.boardDispose,1);assert.equal(f.stats.rendererDispose,1);assert.equal(f.stats.disconnect,1);
 assert.equal(f.win.count('pagehide'),0);assert.equal(f.win.count('pageshow'),0);
 assert.equal(f.motion.count('change'),0);assert.equal(f.doc.count('visibilitychange'),0);assert.equal(f.synth.count('voiceschanged'),0);assert.equal(f.$('view').count('webglcontextlost'),0);
 const before=boardSnapshot(f);f.win.emit('pagehide',{persisted:false});f.win.emit('pageshow',{persisted:true});f.click('reset');f.click('step');f.resize();f.key('a');
 assert.deepEqual(boardSnapshot(f),before);assert.equal(f.stats.boardDispose,1);assert.equal(f.stats.rendererDispose,1);assert.equal(f.stats.afterDispose,0);
});
test('hidden tab blocks input and pauses without wall-clock catch-up; explicit restart uses new epoch',()=>{
 const f=fixture();f.click('amber-request');f.click('run');f.frame(0);f.frame(20);const before=boardSnapshot(f);assert.equal(before.tick,'1');
 f.doc.hidden=true;f.doc.emit('visibilitychange');allDisabled(f);assert.equal(f.frames.size,0);f.click('step');f.click('reset');f.key('a');f.resize();assert.deepEqual(boardSnapshot(f),before);
 f.doc.hidden=false;f.doc.emit('visibilitychange');assert.deepEqual(boardSnapshot(f),before);assert.equal(f.frames.size,0);
 f.click('run');f.frame(3600000);assert.deepEqual(boardSnapshot(f),before);f.frame(3600020);assert.equal(f.$('view').dataset.tick,'2');
});
test('context loss during cache suspension cannot be resurrected; terminal disposal still works',()=>{
 const f=fixture();f.win.emit('pagehide',{persisted:true});const loss=f.$('view').emit('webglcontextlost');assert(loss.prevented);
 const draws=f.stats.renders;f.win.emit('pageshow',{persisted:true});f.doc.emit('visibilitychange');f.synth.emit('voiceschanged');allDisabled(f);assert.equal(f.stats.renders,draws);assert.match(f.$('graphics').textContent,/context lost/);
 f.win.emit('pagehide',{persisted:false});assert.equal(f.stats.boardDispose,1);assert.equal(f.stats.rendererDispose,1);assert.equal(f.stats.afterDispose,0);
});
test('reduced-motion cache restoration retains manual stepping and disables automatic run',()=>{
 const f=fixture(ui,{motionReduced:true});assert(f.$('run').disabled);f.win.emit('pagehide',{persisted:true});f.win.emit('pageshow',{persisted:true});assert(f.$('run').disabled);assert(!f.$('step').disabled);
 f.click('run');assert.equal(f.frames.size,0);f.click('step');assert.equal(f.$('view').dataset.tick,'12');
});
test('cached page shown while hidden stays inert until actual visibility returns, with no auto-run',()=>{
 const f=fixture();const before=boardSnapshot(f);f.win.emit('pagehide',{persisted:true});f.doc.hidden=true;f.win.emit('pageshow',{persisted:true});allDisabled(f);f.key('n');assert.deepEqual(boardSnapshot(f),before);
 f.doc.hidden=false;f.doc.emit('visibilitychange');assert(!f.$('step').disabled);assert.equal(f.frames.size,0);f.click('step');assert.equal(f.$('view').dataset.tick,'12');
});
test('initial graphics failure cannot re-enable any controls even after returning from history',()=>{
 const f=fixture(ui,{initFailure:true});allDisabled(f);f.win.emit('pagehide',{persisted:true});f.win.emit('pageshow',{persisted:true});allDisabled(f);assert.match(f.$('graphics').textContent,/unavailable/);assert.equal(f.stats.renders,0);f.win.emit('pagehide',{persisted:false});assert.equal(f.stats.boardCreates,0);
});

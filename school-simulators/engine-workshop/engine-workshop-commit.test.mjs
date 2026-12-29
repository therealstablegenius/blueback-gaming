import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initialState, step, setFault, comparison, dialAngles } from './engine-workshop-core.js';
const source=readFileSync(process.env.ENGINE_HANDLER_SOURCE||new URL('./engine-workshop.js',import.meta.url),'utf8');
// Run exact handler and exact draw closure, with explicit DOM/renderer doubles.
// Does not imply actual Three rendering or GPU presentation.
function fixture(initialFailure=null){
 const elements=new Map(),spools=[];
 function element(id){
  if(!elements.has(id))elements.set(id,{id,value:'',textContent:'',disabled:false,hidden:false,handlers:{},dataset:{},clientWidth:640,clientHeight:400,addEventListener(type,fn){this.handlers[type]=fn;},setAttribute(k,v){this[k]=v;}});
  return elements.get(id);
 }
 for(const spool of ['fan','core'])for(const dir of [-1,1]){const b=element(spool+dir);b.dataset={spool,dir:String(dir)};spools.push(b);}
 element('camera').value='overview';
 const doc={getElementById:element,querySelectorAll:()=>spools};
 const head=source.slice(0,source.indexOf('const audio=')).replace(/^import .*;\n/gm,'');
 const unavailable=source.slice(source.indexOf('function unavailable('),source.indexOf('function environment('));
 const drawing=source.slice(source.indexOf('  let w0=0,h0=0;'),source.indexOf('\n }catch{clean();unavailable('));
 assert(head.includes('function index(')&&drawing.includes('renderer.render(scene,camera)')&&drawing.includes('observer.observe(viewport)'));
 const run=new Function('document','initialState','step','setFault','comparison','dialAngles','initialFailure',head+'\n'+unavailable+`
 let lost=false,mode=initialFailure,rendered=null,count=0,tornDown=false,resize,observer;
 class Vec{clone(){return new Vec()}normalize(){return this}multiplyScalar(){return this}add(){return this}copy(){return this}}
 const THREE={Vector3:Vec},target=new Vec(),vectors={overview:target,front:target,side:target},scene={},low=false;
 const camera={aspect:1,position:new Vec(),lookAt(){},updateProjectionMatrix(){}};
 const model={gauge:{position:new Vec()},fan:{rotation:{}},core:{rotation:{}},coreDial:{rotation:{}},indicatorDial:{rotation:{}},
 setAngles(f,c,i){if(mode==='pose')return false;this.fan.rotation.x=f;this.core.rotation.x=c;this.coreDial.rotation.z=-c;this.indicatorDial.rotation.z=-i;return true;}};
 const renderer={info:{render:{calls:12,triangles:100}},getContext(){return {isContextLost:()=>lost}},setSize(){},render(){
  if(mode==='throw')throw Error('synthetic renderer failure');
  if(mode==='loss'){lost=true;return}
  rendered=[model.fan.rotation.x,model.core.rotation.x,model.coreDial.rotation.z,model.indicatorDial.rotation.z];count++;
 }};
 class ResizeObserver{constructor(fn){resize=()=>fn([])}observe(){}disconnect(){}}
 const clean=()=>{tornDown=true;};
 function install(){try{`+drawing+`}catch{clean();unavailable('3D unavailable · exercise paused');}}
 install();
 return {state:()=>JSON.parse(JSON.stringify(s)),rendered:()=>rendered&&[...rendered],count:()=>count,
   inject:m=>mode=m,restore:()=>{mode=null;lost=false;tornDown=false;install()},resize:()=>resize(),
   click:id=>document.getElementById(id).handlers.click(),
   key:code=>canvas.handlers.keydown({code,repeat:false,preventDefault(){}}),
   camera:()=>document.getElementById('camera').handlers.change()};
 `);
 return {...run(doc,initialState,step,setFault,comparison,dialAngles,initialFailure),element};
}
const witness=f=>({state:f.state(),rendered:f.rendered(),text:['fan','core','indicator'].map(id=>f.element(id).value),comparison:f.element('comparison').textContent,
 dataset:Object.fromEntries(['fanAngle','coreAngle','coreDialAngle','indicatorDialAngle'].map(k=>[k,f.element('view').dataset[k]]))});
const paused=f=>{assert(f.element('fault').disabled);assert(f.element('reset').disabled);assert(f.element('camera').disabled);assert(f.element('view').hidden);assert(!f.element('fallback').hidden);};
for(const failure of ['throw','loss','pose'])for(const action of ['core1','fault','reset','key'])test(failure+' during '+action+' preserves last committed witness',()=>{
 const f=fixture();f.click('core1');f.click('fault');const before=witness(f),count=f.count();
 assert.equal(before.state.core,1);assert.equal(before.state.fault,true);
 f.inject(failure);assert.doesNotThrow(()=>action==='key'?f.key('KeyJ'):f.click(action));
 assert.deepEqual(witness(f),before);assert.equal(f.count(),count);paused(f);
 // Healthy rebuilt renderer presents the exact committed state; the failed action never replays.
 f.restore();assert.deepEqual(witness(f),before);assert.equal(f.element('fault').disabled,false);
 f.click('core1');assert.equal(f.state().core,2);assert.equal(f.element('core').value,'30°');
});
for(const action of ['camera','resize'])test(action+' render throw fails closed without a state change',()=>{
 const f=fixture();f.click('fan1');const before=witness(f);f.inject('throw');
 assert.doesNotThrow(()=>f[action]());assert.deepEqual(witness(f),before);paused(f);
});
test('first submit loses context before readiness; restore enables same initial pose',()=>{
 const f=fixture('loss');assert.deepEqual(f.state(),initialState());paused(f);
 assert.equal(f.element('view').dataset.coreAngle,undefined);
 f.restore();assert.equal(f.element('fault').disabled,false);assert.equal(f.element('core').value,'0°');
});
test('healthy command path renders once before updating labels; independent shafts/fault unchanged',()=>{
 const f=fixture(),n=f.count();f.click('fan1');f.key('KeyJ');f.click('fault');
 assert.equal(f.count(),n+3);assert.deepEqual(f.state(),{fan:1,core:23,fault:true,actions:2});
 assert.equal(f.element('fan').value,'15°');assert.equal(f.element('core').value,'345°');assert.equal(f.element('indicator').value,'15°');
 assert.equal(f.element('view').dataset.coreAngle,String(23*Math.PI/12));
 f.camera();f.resize();assert.equal(f.count(),n+5);assert.equal(f.state().actions,2);
 f.click('reset');assert.deepEqual(f.state(),initialState());
});

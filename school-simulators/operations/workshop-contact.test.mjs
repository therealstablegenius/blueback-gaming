// Exact original scene constructors and fixed-step core, not a real crane model.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=resolve(process.env.OPS_TEST_ROOT||'dist-school-preview/casino-floor');
const use=n=>import(pathToFileURL(resolve(dir,n)).href);
const THREE=await use('three.module.js'),C=await use('workshop-core.js'),{box,model,environment}=await use('practice3d-models.js');
const src=readFileSync(resolve(dir,'workshop.js'),'utf8');
const pick=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const init=new Function('THREE','C','box','model','environment',`
const base=C.QUARANTINE,reserve=C.RESERVE,scene=new THREE.Scene(),pallets={},keys={},hits=[],lights=[],tools=[],displays=[];
let bridge,trolley,cable,hook,hookLamp;
function textPlate(){return new THREE.Object3D()}
function key(){}
${pick('function metal(', 'function key(')}
${pick('function cartridge(', 'function make()')}
${pick(' const table=model', ' new ResizeObserver')}
return {scene,tools,hook,pallets};
`);
const {scene,tools,hook,pallets}=init(THREE,C,box,model,environment);
const bb=o=>{o.updateWorldMatrix(true,true);return new THREE.Box3().setFromObject(o,true)};
const near=(a,b,tol=1e-7)=>assert(Math.abs(a-b)<tol,`${a} != ${b}`);
const is=(o,w,h,d)=>o.geometry?.parameters?.width===w&&o.geometry.parameters.height===h&&o.geometry.parameters.depth===d;
const deck=bb(scene.children.find(o=>is(o,7.56,.15,4.48)));
const pads=scene.children.filter(o=>is(o,.62,.03,.58)).map(bb);
const rails=scene.children.filter(o=>is(o,.04,.06,.8)||is(o,1,.03,.86)).map(bb);
const ov=(a,b,k)=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]);
const support=(p)=>pads.find(b=>p[0]>=b.min.x&&p[0]<=b.max.x&&p[2]>=b.min.z&&p[2]<=b.max.z)||deck;
function poses(s){return C.cartridgePositions(s).map((p,i)=>{tools[i].position.set(...p);return {p,b:bb(tools[i])}})}
function start(bay){
 const s=C.create(true);assert(C.select(s,'B'));assert(C.dispatch(s,bay));for(let i=0;i<90;i++)assert(C.tick(s));assert(C.canRecover(s));return s;
}
const samples=[];let maxHook=0;
for(const bay of [0,1]){
 let s=start(bay);const parked=()=>{
  const q=C.cranePose(s);
  poses(s).forEach(({p,b},i)=>{
   const sup=support(p),gap=b.min.y-sup.max.y;
   const stationaryAtSupport=Math.abs(p[0]-C.toolAt(0)[0])<1e-8&&Math.abs(p[2]-C.toolAt(0)[2])<1e-8||
    Math.abs(p[0]-C.toolAt(1)[0])<1e-8&&Math.abs(p[2]-C.toolAt(1)[2])<1e-8||
    p[0]===C.RESERVE[0]&&p[2]===C.RESERVE[2]||p[0]===C.QUARANTINE[0]&&p[2]===C.QUARANTINE[2];
   const carried=q.engaged&&((s.transfer?.elapsed??0)<30?i===bay:i===2);
   if(stationaryAtSupport&&!carried)samples.push({gap,inside:ov(b,sup,'x')>0&&ov(b,sup,'z')>0,clear:rails.every(r=>!(ov(b,r,'x')>1e-7&&ov(b,r,'z')>1e-7)),bay,i});
   if(carried){hook.position.set(...q.hook);maxHook=Math.max(maxHook,Math.abs(bb(hook).min.y-b.max.y));}
  });
 };
 parked();assert(C.recover(s));for(let i=0;i<=60;i++){parked();if(i<60)assert(C.tick(s))}
 assert.equal(s.tick,150);assert.equal(s.repairCount,1);assert.equal(s.jobs.B.remaining,115);assert.equal(C.tools(s).quarantined,1);
}
console.log(JSON.stringify({stationarySamples:samples.length,hover:samples.filter(x=>x.gap>1e-7).length,maxAbsGap:Math.max(...samples.map(x=>Math.abs(x.gap))),maxHookGap:maxHook,tools:tools.length,pallets:Object.keys(pallets).length}));
test('both installed and both parking supports seat stationary cartridges across both repair paths',()=>{assert(samples.length>200);for(const x of samples){near(x.gap,0);assert(x.inside)}});
test('parked cartridge mesh stays outside original bay pads and guide rails',()=>{assert(samples.every(x=>x.clear))});
test('engaged hook touches actual cartridge top and original three pallets/three cartridges remain',()=>{near(maxHook,0);assert.equal(tools.length,3);assert.equal(Object.keys(pallets).length,3)});

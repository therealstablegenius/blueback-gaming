// Exact built scene assembly and selected authored transforms, no real facility data.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=resolve(process.env.CORRECTIONS_TEST_ROOT||'dist-school-preview/casino-floor');
const use=name=>import(pathToFileURL(resolve(dir,name)).href);
const T=await use('three.module.js'),C=await use('accountability-core.js'),{model,box,environment}=await use('practice3d-models.js');
const src=readFileSync(resolve(dir,'accountability.js'),'utf8');
const assembly=src.slice(src.indexOf('scene=new THREE.Scene()'),src.indexOf(' observer=new ResizeObserver'));
const visuals=src.slice(src.indexOf('function visuals()'),src.indexOf('function sync()'));
// Isolate the actual model construction and pose code. Skip only canvas labels,
// renderer creation and pointer bindings; the actual browser test measures those.
const setup=new Function('THREE','C','model','box','environment',`
 let scene,camera,packet,summary,packetRideY,s=null,dirty=false;
 const xPos=C.MODEL.positions,buttons={},label=()=>{},key=()=>{};
 ${assembly}
 ${visuals}
 return {scene,packet,summary,pose(state){s=state;visuals();}};
`);
const bounds=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true)};
const overlap=(a,b,k)=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k]);
const eps=1e-6;
function survey(){
 const {scene,packet,summary,pose}=setup(T,C,model,box,environment);
 const isBox=(o,w,h,d)=>o.geometry?.parameters?.width===w&&o.geometry.parameters.height===h&&o.geometry.parameters.depth===d;
 const rail=scene.children.find(o=>isBox(o,6.25,.035,.052)&&o.position.z===-.22);
 const guards=scene.children.filter(o=>isBox(o,1.66,.07,.035)||isBox(o,.045,.55,.70)).map(bounds);
 assert.equal(guards.length,7); assert.ok(rail);
 const r=bounds(rail);let n=0,hover=0,penetrating=0,maxAbsGap=0,maxPenetration=0,minOverlapX=Infinity,minOverlapZ=Infinity;
 const s=C.create('missing');
 function sample(){
  pose(s);assert.equal(packet.position.x,C.position(s,'packet'));
  assert.equal(packet.children.find(o=>o.userData.marker).visible,s.complete);
  assert.equal(summary.position.y,1.47);assert.equal(summary.position.z,.36);
  const foot=bounds(packet.children[0]),gap=foot.min.y-r.max.y;
  maxAbsGap=Math.max(maxAbsGap,Math.abs(gap));if(gap>eps)hover++;
  minOverlapX=Math.min(minOverlapX,overlap(foot,r,'x'));minOverlapZ=Math.min(minOverlapZ,overlap(foot,r,'z'));
  let depth=0;
  for(const b of packet.children.filter(o=>o.visible).map(bounds))for(const a of guards){const v=['x','y','z'].map(k=>overlap(a,b,k));if(v.every(x=>x>eps))depth=Math.max(depth,Math.min(...v));}
  if(depth>eps)penetrating++;maxPenetration=Math.max(maxPenetration,depth);n++;
 }
 const step=a=>{assert.ok(C.act(s,a));while(s.active){assert.ok(C.tick(s));sample();}};
 sample();step('toReview');assert.ok(C.act(s,'inspect'));step('returnPacket');assert.ok(C.act(s,'repair'));step('toReview');
 assert.ok(C.act(s,'inspect'));assert.ok(C.act(s,'sendSummary'));while(s.active)C.tick(s);assert.ok(C.act(s,'ack'));assert.ok(C.act(s,'record'));pose(s);
 const report=C.report(s);return{n,hover,penetrating,maxAbsGap,maxPenetration,minOverlapX,minOverlapZ,report,packetChildren:packet.children.length,summaryChildren:summary.children.length};
}
const result=survey();console.log(JSON.stringify(result));
test('actual original packet base contacts rear guide throughout three fixed-step transfers',()=>{assert.equal(result.n,361);assert.equal(result.hover,0);assert.ok(result.maxAbsGap<eps);assert.ok(result.minOverlapX>.89&&result.minOverlapZ>.0519);});
test('every visible component clears the original guards and divider at sampled poses',()=>{assert.equal(result.penetrating,0);assert.ok(result.maxPenetration<eps);});
test('existing separate summary pose, original meshes and fictional audit semantics remain intact',()=>{assert.equal(result.packetChildren,9);assert.equal(result.summaryChildren,3);assert.equal(result.report.fixedTicks,480);assert.ok(result.report.repaired&&result.report.privateRecordRemainedAtReview&&result.report.trainingOnly&&result.report.summaryAcknowledged);});

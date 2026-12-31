import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [beforeRoot, afterRoot] = process.argv.slice(2);
assert.ok(beforeRoot && afterRoot, 'usage: node mirror-mount-native.mjs BASELINE CANDIDATE');
const low = process.env.QUALITY !== 'high';
globalThis.location={search:low?'?quality=low&kit=off':'?quality=high&kit=off'};
globalThis.matchMedia=()=>({matches:false});
const file=(root,name)=>resolve(root,'axiom0-casino/floor',name);
const source=[beforeRoot,afterRoot].map(r=>readFileSync(file(r,'black-salt.js'),'utf8'));
const THREE=await import(pathToFileURL(file(beforeRoot,'three.module.js')));
const N=await import(pathToFileURL(file(beforeRoot,'noir-models.js')));
const ext=source[1].match(/function mountCabMirror\(room\) \{[\s\S]*?\n\}/)[0];
const mount=new Function('N',ext+'; return mountCabMirror;')(N);
const V=THREE.Vector3, box=o=>new THREE.Box3().setFromObject(o), rnd=n=>+n.toFixed(6);
function metrics(room,expectMount){
  room.updateMatrixWorld(true);
  const {gallery, mirror}=room.userData;
  const glass=mirror.glass;
  const backing=room.children.find(o=>o.geometry?.parameters?.width===.45&&o.geometry?.parameters?.height===.16);
  const roof=room.children.find(o=>o.geometry?.parameters?.width===2.4&&o.geometry?.parameters?.depth===7.6);
  assert.ok(backing&&roof);
  const head=box(roof), frame=box(backing);
  const stem=room.getObjectByName('salt-mirror-stem'), plate=room.getObjectByName('salt-mirror-roof-plate');
  assert.equal(!!stem,expectMount);assert.equal(!!plate,expectMount);
  const stemBox=stem&&box(stem),plateBox=plate&&box(plate);
  const gap=expectMount?Math.max(0,stemBox.min.y-frame.max.y,plateBox.min.y-stemBox.max.y,head.min.y-plateBox.max.y):head.min.y-frame.max.y;
  let rayHits=0;
  if(stem) for(const eye of [new V(-.55,2.02,-2.3),new V(.55,2,-2.3),new V(0,2,-.7)]) {
    for(let i=0;i<=10;i++)for(let j=0;j<=6;j++){
      const p=glass.localToWorld(new V(-.21+i*.042,-.065+j*.13/6,0));
      const ray=new THREE.Raycaster(eye,p.clone().sub(eye).normalize(),0,eye.distanceTo(p)-.0001);
      if(ray.intersectObjects([stem,plate]).length)rayHits++;
    }
  }
  let meshes=0, triangles=0;room.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
  return {gapM:rnd(gap),roofBottomM:rnd(head.min.y),frameTopM:rnd(frame.max.y),stemLengthM:stem?rnd(stem.geometry.parameters.height):null,stemRadiusM:stem?.geometry.parameters.radiusTop??null,lowerOverlapM:stem?rnd(frame.max.y-stemBox.min.y):null,upperOverlapM:plate?rnd(plateBox.max.y-head.min.y):null,jointOverlapM:plate?rnd(stemBox.max.y-plateBox.min.y):null,mirrorViewRayHits:rayHits,meshCount:meshes,triangles,glassPosition:glass.position.toArray(),glassQuaternion:glass.quaternion.toArray(),cameraPosition:mirror.c.position.toArray(),cameraQuaternion:mirror.c.quaternion.toArray(),target:[mirror.rt.width,mirror.rt.height]};
}
test('existing mirror is supported at both ends without blocking viewing rays',()=>{
 for(const lab of [false,true]){
  const a=N.cab({lab}), b=N.cab({lab});mount(b);
  const before=metrics(a,false),after=metrics(b,true);
  console.log(JSON.stringify({quality:low?'low':'high',lab,before,after}));
  assert.ok(before.gapM>.28);assert.equal(after.gapM,0);
  assert.ok(after.lowerOverlapM>.005&&after.upperOverlapM>.003&&after.jointOverlapM>.004);
  assert.equal(after.mirrorViewRayHits,0);
  assert.equal(after.meshCount-before.meshCount,2);
  assert.equal(after.triangles-before.triangles,44);
  for(const k of ['glassPosition','glassQuaternion','cameraPosition','cameraQuaternion','target'])assert.deepEqual(after[k],before[k]);
 }
});
test('only the title-local mount is added, original grip and all other source inputs unchanged',()=>{
 assert.equal(source[1].replace(/\/\/ This fictional cab's existing mirror[\s\S]*?\n(?=let gaze = null)/,'').replace(' mountCabMirror(r);',''),source[0]);
 for(const f of ['salt-core.js','noir-models.js','black-salt.html','black-salt.css','story-kit.js','walk-kit.js','truth-ave-humans.js']) assert.deepEqual(readFileSync(file(beforeRoot,f)),readFileSync(file(afterRoot,f)));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const floor=resolve(process.env.SIMKIT_FIXTURE||'dist-casino/casino-floor'),load=p=>import(pathToFileURL(resolve(floor,p)).href);
const THREE=await load('three.module.js'),{solo}=await load('motor-pool.js');
const {SCENARIOS,LAST,getFrame,replayFrame,history,cameraPose,createReplayScene}=await load('kc3d/simkit-atc-replay-model.js');
test('all scenes retain exact recorded samples and conflict',()=>{
 for(const s of SCENARIOS)for(let n=0;n<=LAST;n++)assert.deepEqual(replayFrame(s.id,n),getFrame(s.id,n));
 assert.equal(getFrame('gap',2).azure,null);assert.equal(getFrame('gap',3).azure,null);assert.match(getFrame('conflict',3).note,/disagrees/);
 assert.throws(()=>getFrame('unknown',0));assert.equal(getFrame('complete',NaN).step,0);
});
test('gaps are not interpolated or connected; history cannot show future',()=>{
 for(const t of [1.01,1.5,2,2.5,3,3.9])assert.equal(replayFrame('gap',t).azure,null);
 assert.deepEqual(history('gap',6,'azure').map(p=>p.length),[2,3]);
 assert.deepEqual(history('gap',3.5,'azure').map(p=>p.length),[2]);
 assert.deepEqual(history('complete',0,'amber'),[[[-19,-8]]]);
});
test('deterministic illustration and reduced motion',()=>{
 for(let t=0;t<=6;t+=.125){assert.deepEqual(replayFrame('complete',t),replayFrame('complete',t));assert.deepEqual(replayFrame('complete',t,{reduced:true}),getFrame('complete',Math.round(t)));}
 assert.deepEqual(replayFrame('complete',.5).amber,[-15.5,-8]);
});
test('camera board visible at typical narrow and wide aspects',()=>{
 for(const view of ['overview','oblique'])for(const aspect of [.75,1.4,1.8]){
  const p=cameraPose(THREE,view,aspect),c=new THREE.OrthographicCamera(p.left,p.right,p.top,p.bottom,.1,150);c.position.copy(p.position);c.lookAt(p.target);c.updateMatrixWorld();
  for(const x of [-26,26])for(const z of [-19,19]){const v=new THREE.Vector3(x,0,z).project(c);assert.ok(Math.abs(v.x)<=1&&Math.abs(v.y)<=1,JSON.stringify(v));}
 }
 assert.throws(()=>cameraPose(THREE,'invalid',1));
});
test('existing original aircraft geometry, visibility, trails and resource disposal',()=>{
 for(const low of [false,true]){
  const m=createReplayScene(THREE,solo,{low}),scene=new THREE.Scene();scene.add(m.root);
  let triangles=0;const resources=new Set(),shared=new Set();
  m.root.traverse(o=>{if(o.geometry){resources.add(o.geometry);assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}if(o.material)for(const mat of [].concat(o.material))(mat.userData.keep?shared:resources).add(mat);});
  assert.ok(triangles>1000&&triangles<30000);console.log('scene triangles',low?'low':'standard',triangles);
  for(const s of SCENARIOS)for(let n=0;n<=6;n++){m.set(s.id,n);assert.equal(m.models.azure.visible,!!getFrame(s.id,n).azure);}
  m.set('gap',6);assert.equal(m.trails.azure.filter(t=>t.visible).length,3);
  const counts=new Map();for(const r of [...resources,...shared])r.addEventListener('dispose',()=>counts.set(r,(counts.get(r)||0)+1));
  m.dispose();m.dispose();assert.equal(scene.children.length,0);assert.ok([...resources].every(r=>counts.get(r)===1));assert.ok([...shared].every(r=>!counts.has(r)));
 }
});

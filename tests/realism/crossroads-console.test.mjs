import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// Match the root package's Three.js 0.170.0; for a scoped unpacked browser build,
// point BLUEBACK_THREE at the exact local Three module.
const THREE = process.env.BLUEBACK_THREE ? await import(process.env.BLUEBACK_THREE) : await import('three');
const F='axiom0-casino/floor/';
const inline = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
const {buildStudioConsole,consoleTier,CHANNELS}=await import(inline(readFileSync(F+'crossroads-console.js','utf8')));
const tol=1e-6, near=(a,b)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const metrics=[];
for(const tier of ['mobile','medium','high']) test('metric footprint, connected controls and batch budget: '+tier,()=>{
  const g=buildStudioConsole(THREE,tier);g.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(g), [deck,tracks,caps,knobs,ticks,marks]=g.children;
  near(box.min.x,-1.1);near(box.max.x,1.1);near(box.min.y,.90);near(box.max.y,1.046);near(box.min.z,-1.55);near(box.max.z,-.85);
  assert.equal(CHANNELS,16);assert.deepEqual([tracks.count,caps.count,knobs.count,ticks.count,marks.count],[16,16,48,48,80]);
  let triangles=0;for(const m of g.children){assert.ok(m.material.isMeshStandardMaterial);assert.ok(m.material.roughness>=.3 && m.material.roughness<=1);assert.ok(m.material.metalness>=0 && m.material.metalness<=1);triangles+=m.geometry.index.count/3*(m.isInstancedMesh?m.count:1);}
  assert.equal(g.children.length,6);
  const expected={mobile:3468,medium:4236,high:5772}; // Box 12; 16+16+48+80 boxes and 48 closed cylinders (4*segments tris).
  assert.equal(triangles,expected[tier]);
  near(new THREE.Box3().setFromObject(tracks).min.y,1.02);
  near(new THREE.Box3().setFromObject(caps).min.y,1.022);
  near(new THREE.Box3().setFromObject(knobs).min.y,1.02);
  near(new THREE.Box3().setFromObject(ticks).min.y,1.044);
  const matrix=new THREE.Matrix4(), pos=new THREE.Vector3();
  for(let i=0;i<CHANNELS;i++){caps.getMatrixAt(i,matrix);pos.setFromMatrixPosition(matrix);near(pos.x,-1+i*.133);assert.ok(pos.z>=-.955-.045-tol&&pos.z<=-.955+.045+tol);}
  metrics.push({tier,triangles,batches:6});
});
test('quality tier and shared story scene wiring',()=>{
  assert.equal(consoleTier(true,'high'),'mobile');assert.equal(consoleTier(false,'high'),'high');assert.equal(consoleTier(false,null),'medium');
  assert.throws(()=>buildStudioConsole(THREE,'unknown'),RangeError);
  const src=readFileSync(F+'crossroads.js','utf8');
  assert.match(src,/g0.add\(buildStudioConsole\(THREE,/);assert.match(src,/i < 16; i\+\+/);
  assert.match(src,/S\.userData\.reel\.visible = false/);assert.match(src,/studioSet\(true\)/);
  assert.match(readFileSync('deploy/build-casino.mjs','utf8'),/'crossroads-console.js'/);
});

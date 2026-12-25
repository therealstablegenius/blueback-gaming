import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, copyFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Exercise the real browser scene-builder with the pinned Three runtime, not a second model.
const dir = mkdtempSync(join(tmpdir(), 'heavell-contact-'));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
for (const f of readdirSync('axiom0-casino/floor')) if (f.endsWith('.js')) copyFileSync(join('axiom0-casino/floor', f), join(dir, f));
copyFileSync('node_modules/three/build/three.module.js', join(dir, 'three.module.js'));
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
globalThis.matchMedia = () => ({matches:false});
globalThis.document = {
  createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => (o[k] = v, true) }) })
};
const imp = (f) => import(pathToFileURL(join(dir, f)).href);
const THREE = await imp('three.module.js'), { VeilZone } = await imp('heavell-kit.js');
function scene(low) {
  const scene = new THREE.Scene(), zone = Object.assign(Object.create(VeilZone.prototype), {g: new THREE.Group(), tick: [], low, scene, base: {dispose(){}}});
  scene.add(zone.g);zone.home();scene.updateMatrixWorld(true);return zone;
}
const near = (a,b,t=1e-6) => assert.ok(Math.abs(a-b)<=t, a+' != '+b);
const seats = (z) => z.g.children.filter(o=>o.geometry?.parameters?.width===0.44 && o.geometry?.parameters?.height===0.06);
const supports = z => z.g.getObjectByName('home-chair-supports');
function bounds(mesh,i) {
  const m=new THREE.Matrix4();mesh.getMatrixAt(i,m);m.premultiply(mesh.matrixWorld);
  const g=mesh.geometry;g.computeBoundingBox();return g.boundingBox.clone().applyMatrix4(m);
}
for(const low of [false,true]) {
  const label=low?'low':'default';
  test(label+': the legacy seat and rug positions remain exact',()=>{
    const z=scene(low),ss=seats(z);
    assert.equal(ss.length,4);
    assert.deepEqual(ss.map(s=>s.position.toArray()),[[-1.25,0.46,0.35],[1.25,0.46,0.35],[-1.25,0.46,-1.5],[1.25,0.46,-1.5]]);
    const rug=z.g.children.find(o=>o.geometry?.parameters?.width===4.6);
    near(rug.position.y,.012);near(ss[0].position.y+.03,.49);
  });
  test(label+': all four support legs meet seat and rug, aprons meet legs, no footprint expansion',()=>{
    const z=scene(low),ss=seats(z),m=supports(z);
    assert.ok(m?.isInstancedMesh);assert.equal(m.count,32);assert.equal(m.material,ss[0].material);
    for(let j=0;j<4;j++) {
      const s=ss[j], x=s.position.x,z=s.position.z, list=Array.from({length:8},(_,i)=>bounds(m,j*8+i));
      for(const b of list) {
        assert.ok(b.min.x>=x-.22&&b.max.x<=x+.22&&b.min.z>=z-.22&&b.max.z<=z+.22);
        near(b.max.y,.43);
      }
      for(const b of list.slice(0,4)) near(b.min.y,.012);
      for(const b of list.slice(4)){
        near(b.min.y,.364);
        const joints=list.slice(0,4).filter(l=>l.clone().expandByScalar(1e-6).intersectsBox(b));
        assert.equal(joints.length,2);
      }
    }
    assert.equal(m.geometry.index.count/3*m.count,384);
    assert.equal(m.material.metalness,.03);near(m.material.roughness,.6);
    assert.ok(m.boundingBox && m.boundingSphere && !m.castShadow);
  });
  test(label+': instance resources are disposed when the original home zone is cleared',()=>{
    const z=scene(low),m=supports(z);assert.ok(m);let disposed=0,instancesDisposed=0;
    m.geometry.addEventListener('dispose',()=>disposed++);m.addEventListener('dispose',()=>instancesDisposed++);z.dispose();
    assert.equal(disposed,1);assert.equal(instancesDisposed,1);assert.equal(z.scene.children.length,0);
  });
}

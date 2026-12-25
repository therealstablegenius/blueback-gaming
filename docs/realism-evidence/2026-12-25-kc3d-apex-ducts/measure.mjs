import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
// Run against two directories containing exact parent/candidate floor modules,
// and a copy/symlink of the same installed three 0.170.0 build in each.
const [parentDir, candidateDir] = process.argv.slice(2);
if (!parentDir || !candidateDir) throw Error('Usage: node measure.mjs <parent-floor> <candidate-floor>');
const load = (d, f) => import(pathToFileURL(resolve(d,f)).href);
const [P,C,T] = await Promise.all([load(parentDir,'aero-vehicles.js'),load(candidateDir,'aero-vehicles.js'),load(candidateDir,'three.module.js')]);
assert.equal(T.REVISION,'170');
const craft = [P.buildCraft(), C.buildCraft(undefined,{ductDetail:'high'}),C.buildCraft(undefined,{ductDetail:'low'})];
const ducts = r => r.userData.body.children.filter(x=>x.isGroup&&Math.abs(x.position.x)>1.7);
const wall = d => d.children.find(m=>m.material?.color?.getHex()===0x98a3b0);
const fan = d => d.children.find(x=>x.isGroup).children[0];
const meshSignature = r => {const s=[]; r.traverse(o=>{if(o.isMesh)s.push({position:o.position.toArray(),rot:o.rotation.toArray(),positionBytes:Array.from(o.geometry.attributes.position.array),normalBytes:Array.from(o.geometry.attributes.normal.array),material:o.material.color?.getHex()})});return s;};
function topology(g){
  const p=g.attributes.position, E=new Map(), key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join(',');
  for(let i=0;i<p.count;i+=3)for(const [a,b] of [[i,i+1],[i+1,i+2],[i+2,i]]){const k=[key(a),key(b)].sort().join('|');E.set(k,(E.get(k)||0)+1)}
  return {boundary:[...E.values()].filter(n=>n===1).length,nonmanifold:[...E.values()].filter(n=>n>2).length};
}
function measure(r){
  r.updateMatrixWorld(true);let triangles=0,draws=0;const b=new T.Box3();
  r.traverse(o=>{if(o.isMesh&&o.visible){draws++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;b.expandByObject(o,true)}});
  const ds=ducts(r);assert.equal(ds.length,4);
  const detail=ds.map(d=>{
    const w=wall(d),a=w.geometry.attributes.position,n=w.geometry.attributes.normal;
    assert.ok([...a.array,...n.array].every(Number.isFinite));
    const f=fan(d).geometry.attributes.position;let rotorRadius=0;
    for(let i=0;i<f.count;i++)rotorRadius=Math.max(rotorRadius,Math.hypot(f.getX(i),f.getZ(i)));
    // Actual ring-plane intersection of each mesh triangle edge, including inner
    // and outer walls. Radius minimum on each crossed section segment includes
    // the polygonal chord (not just the vertices).
    const radii=[];let outer=0;
    for(let i=0;i<a.count;i+=3){
      const pts=[];
      for(const [j,k] of [[i,i+1],[i+1,i+2],[i+2,i]]){const y=a.getY(j),z=a.getY(k),h=.03;if((y<h)===(z<h))continue;const t=(h-y)/(z-y);pts.push([a.getX(j)+(a.getX(k)-a.getX(j))*t,a.getZ(j)+(a.getZ(k)-a.getZ(j))*t])}
      if(pts.length!==2)continue;
      const [p,q]=pts, dx=q[0]-p[0],dz=q[1]-p[1],u=Math.max(0,Math.min(1,-(p[0]*dx+p[1]*dz)/(dx*dx+dz*dz||1)));
      radii.push(Math.hypot(p[0]+dx*u,p[1]+dz*u));
      outer=Math.max(outer,Math.hypot(...p),Math.hypot(...q));
    }
    const inner=Math.min(...radii);
    return {...topology(w.geometry),tris:a.count/3,inner,outer,rotorRadius,radialGap:inner-rotorRadius,metalness:w.material.metalness,roughness:w.material.roughness};
  });
  return {triangles,draws,bounds:[b.min.toArray(),b.max.toArray()],detail};
}
const metrics=craft.map(measure);
test('opt-in leaves legacy mesh, normals, material and caller contract unchanged',()=>assert.deepEqual(meshSignature(craft[0]),meshSignature(C.buildCraft())));
test('four original open shells become closed manifold surfaces, high and low',()=>{
  for(const d of metrics[0].detail) assert.ok(d.boundary===64&&d.nonmanifold===0);
  for(const m of metrics.slice(1))for(const d of m.detail){assert.equal(d.boundary,0);assert.equal(d.nonmanifold,0);assert.ok(d.outer-d.inner>.035);}
});
test('unchanged rotor fits inside both rendered shell tiers at rotor plane',()=>{
  for(const m of metrics.slice(1))for(const d of m.detail){assert.ok(d.radialGap>.009&&d.radialGap<.03);assert.equal(d.rotorRadius,metrics[0].detail[0].rotorRadius);}
});
test('no new draws or downloads, fixed total bounds and mobile budget',()=>{
  for(const m of metrics.slice(1)){assert.deepEqual(m.bounds,metrics[0].bounds);assert.equal(m.draws,metrics[0].draws);assert.ok(m.detail.every(d=>d.roughness===.28&&d.metalness===.85));}
  assert.ok(metrics[1].triangles<15000);assert.ok(metrics[2].triangles<metrics[0].triangles);
});
test('same live model pose, tilt, rotor direction, timing across tiers',()=>{
  const state=new C.DuctedCraft();for(let i=0;i<720;i++){const input=i<120?{up:1}:i<480?{ahead:1,turn:.3}:{up:-1};state.step(1/60,input);for(const r of craft)r.userData.aero.update(1/60,state);}
  for(const r of craft.slice(1)){assert.deepEqual(r.position.toArray(),craft[0].position.toArray());assert.deepEqual(r.userData.body.rotation.toArray(),craft[0].userData.body.rotation.toArray());for(let i=0;i<4;i++){assert.deepEqual(ducts(r)[i].rotation.toArray(),ducts(craft[0])[i].rotation.toArray());assert.deepEqual(ducts(r)[i].children[0].rotation.toArray(),ducts(craft[0])[i].children[0].rotation.toArray());}}
});
test('KC3D activates only the two supported tiers without changing other flight code',()=>{
 const a=readFileSync(resolve(parentDir,'kc-3d.js'),'utf8'),b=readFileSync(resolve(candidateDir,'kc-3d.js'),'utf8');
 assert.equal(b.replace("buildCraft(undefined, { ductDetail: LOW ? 'low' : 'high' })",'buildCraft()'),a);
});
console.log(JSON.stringify({legacy:metrics[0],high:metrics[1],low:metrics[2]}));

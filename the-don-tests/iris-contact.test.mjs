import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built){
 const pinned=import.meta.resolve('three');
 registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:pinned,shortCircuit:true};return next(specifier,context)}})
}
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const {buildCharacterRig,updateCharacterRig}=await import('../public/the-don/character-rig.js');
const actor=Object.freeze({x:4,z:-6,heading:0,hp:100});
const tri=o=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
function firstZ(opening,x,y,mesh){
 const ray=new T.Raycaster(opening.localToWorld(new T.Vector3(x,y,.07)),
   new T.Vector3(0,0,-1).transformDirection(opening.matrixWorld));
 const hit=ray.intersectObject(mesh,false)[0];
 return hit?opening.worldToLocal(hit.point.clone()).z:null;
}
test('Don iris and circular pupil have shallow continuous indexed relief, radial color and lower triangle count',t=>{
 const rig=buildCharacterRig(true);
 updateCharacterRig(rig,actor,0,true);rig.updateMatrixWorld(true);
 const pairs=rig.userData.eyes.map(e=>e.gaze.children);
 const metrics=pairs.map(([iris,pupil])=>({triangles:tri(iris)+tri(pupil),vertices:iris.geometry.attributes.position.count+pupil.geometry.attributes.position.count,pupilAspect:pupil.scale.x/pupil.scale.y,colorVertices:iris.geometry.attributes.color?.count??0}));
 t.diagnostic(JSON.stringify(metrics));
 for(const [iris,pupil] of pairs){
  assert.equal(iris.name,'don-iris-surface');assert.equal(pupil.name,'don-pupil-surface');
  assert.equal(iris.geometry.attributes.color.count,160);
  assert.ok(new Set(iris.geometry.attributes.color.array).size>32);
  assert.equal(iris.material.vertexColors,true);
  assert.equal(iris.material.metalness,0);assert.equal(pupil.material.metalness,0);
  assert.equal(pupil.scale.x,pupil.scale.y);
  assert.equal(tri(iris)+tri(pupil),288);
  for(const part of [iris,pupil]){
   const g=part.geometry;assert.ok(g.attributes.normal.array.every(Number.isFinite));
   const a=new T.Vector3(),b=a.clone(),c=a.clone();
   for(let i=0;i<g.index.count;i+=3){
    a.fromBufferAttribute(g.attributes.position,g.index.array[i]);b.fromBufferAttribute(g.attributes.position,g.index.array[i+1]);c.fromBufferAttribute(g.attributes.position,g.index.array[i+2]);
    assert.ok(b.sub(a).cross(c.sub(a)).z>1e-7,'nondegenerate outward triangles');
   }
  }
 }
 for(const other of [buildCharacterRig(false),buildCharacterRig(false,true)])for(const e of other.userData.eyes){
  assert.equal(e.gaze.children.length,2);assert.equal(e.gaze.children[0].geometry.type,'SphereGeometry');
  assert.equal(e.gaze.children[1].scale.y,.012);
 }
});
test('actual sclera ray contact across neutral, gaze extremes and expression pairs: no iris gap or bead protrusion',t=>{
 let minLift=Infinity,maxLift=-Infinity,samples=0,misses=0,maxGaze=0;
 for(const context of [null,'humor','wounded','opening','checkin'])for(const side of [-1,0,1]){
  const rig=buildCharacterRig(true),u=rig.userData;
  updateCharacterRig(rig,actor,0,true,null,context,false);
  if(side)for(let n=1;n<=5;n++)updateCharacterRig(rig,actor,.02,false,{heading:side*1.4,elapsed:n*.02},context);
  rig.updateMatrixWorld(true);maxGaze=Math.max(maxGaze,Math.abs(u.gazeX));
  for(const e of u.eyes){
   const [iris,pupil]=e.gaze.children;
   for(const [part,radii] of [[pupil,[0,.006,.0089]],[iris,[.010,.013,.016,.0175]]]){
    for(const r of radii)for(let i=0;i<12;i++){
     const a=i*Math.PI/6,x=e.gaze.position.x+r*Math.cos(a),y=r*Math.sin(a);
     const sclera=firstZ(e.opening,x,y,e.opening.children[0]),color=firstZ(e.opening,x,y,part);
     if(sclera===null||color===null){misses++;continue}
     const lift=color-sclera;
     minLift=Math.min(minLift,lift);maxLift=Math.max(maxLift,lift);samples++;
    }
   }
  }
 }
 t.diagnostic(JSON.stringify({minLift,maxLift,misses,samples,maxGaze}));
 assert.ok(maxGaze>.017);
 assert.equal(misses,0);
 assert.ok(minLift>0&&maxLift<.0022,'colored surfaces overlap and follow the actual sclera rather than projecting as detached beads');
});

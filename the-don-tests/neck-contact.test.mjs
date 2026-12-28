import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built)registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:import.meta.resolve('three'),shortCircuit:true};return next(specifier,context)}});
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const R=await import('../public/the-don/character-rig.js');
const actor={x:0,z:0,heading:0,hp:100};
function neck(r){return r.getObjectByName('don-supported-neck')||r.userData.chest.children.find(o=>o.geometry?.type==='CylinderGeometry'&&o.material===r.userData.headSkin.material);}
function endpoints(r){
 const o=neck(r), p=o.geometry.attributes.position;
 const min=Math.min(...Array.from({length:p.count},(_,i)=>p.getY(i))),max=Math.max(...Array.from({length:p.count},(_,i)=>p.getY(i)));
 // Use the original indexed rim rows rather than selecting a deformed pose by world-Y.
 if(o.name==='don-supported-neck')return [Array.from({length:o.userData.segments},(_,i)=>i),Array.from({length:o.userData.segments},(_,i)=>(o.userData.rings-1)*o.userData.segments+i)];
 let lo=[],hi=[];
 for(let i=0;i<p.count;i++){
  if(Math.hypot(p.getX(i),p.getZ(i))<.001)continue;
  if(Math.abs(p.getY(i)-min)<1e-6)lo.push(i);
  if(Math.abs(p.getY(i)-max)<1e-6)hi.push(i);
 }
 return [lo.slice(0,12),hi.slice(0,12)];
}
const proxies=new WeakMap();
function depth(mesh,point,center){
 let proxy=proxies.get(mesh);if(!proxy){proxy=new T.Mesh(mesh.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));proxies.set(mesh,proxy);}
 proxy.matrixWorld.copy(mesh.matrixWorld);if(mesh.morphTargetInfluences)proxy.morphTargetInfluences=mesh.morphTargetInfluences.slice();
 const ray=new T.Raycaster(),dir=point.clone().sub(center).normalize();
 ray.set(center.clone().addScaledVector(dir,2),dir.clone().negate());
 let hits=ray.intersectObject(proxy,false);assert.ok(hits.length,'missing surface');
 return point.distanceTo(center)-hits[0].point.distanceTo(center);
}
test('actual lower rim buried in jacket and upper rim inside skull; quantify rest contact',()=>{
 const r=R.buildCharacterRig(true);R.updateCharacterRig(r,actor,0,true);r.updateMatrixWorld(true);
 const o=neck(r),[lower,upper]=endpoints(r),p=o.geometry.attributes.position;
 const chest=r.userData.chest,torso=chest.children.find(o=>o.geometry?.type==='SphereGeometry');
 const head=r.userData.headSkin,lowerDepth=[],upperDepth=[];
 for(const j of lower){const v=o.localToWorld(new T.Vector3().fromBufferAttribute(p,j));
  lowerDepth.push(depth(torso,v,torso.getWorldPosition(new T.Vector3())));
 }
 console.log(JSON.stringify({lowerSamples:lower.length,lowerOutside:lowerDepth.filter(x=>x>0).length,lowerMax:Math.max(...lowerDepth)}));
 for(const j of upper){const v=o.localToWorld(new T.Vector3().fromBufferAttribute(p,j));
  upperDepth.push(depth(head,v,head.getWorldPosition(new T.Vector3())));
 }
 console.log(JSON.stringify({lowerSamples:lower.length,lowerOutside:lowerDepth.filter(x=>x>0).length,lowerMax:Math.max(...lowerDepth),upperSamples:upper.length,upperOutside:upperDepth.filter(x=>x>0).length,upperMax:Math.max(...upperDepth)}));
 assert.ok(Math.max(...lowerDepth)<-.001,'lower neck boundary protrudes beyond jacket');
 assert.ok(Math.max(...upperDepth)<-.001,'upper neck boundary protrudes beyond head');
});
test('one welded, finite outward-facing PBR neck; same mesh count and unchanged other rig types',()=>{
 const r=R.buildCharacterRig(true),o=neck(r);assert.equal(o.name,'don-supported-neck');
 const {segments,rings,rest,weights}=o.userData,g=o.geometry,p=g.attributes.position,n=g.attributes.normal,edges=new Map();
 assert.equal(p.count,segments*rings+2);assert.equal(g.index.count/3,segments*rings*2);
 for(let i=0;i<g.index.count;i+=3){
  let ids=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];
  const [a,b,c]=ids.map(j=>new T.Vector3().fromBufferAttribute(p,j));
  assert.ok(b.clone().sub(a).cross(c.clone().sub(a)).length()>1e-7);
  for(let k=0;k<3;k++){let key=[ids[k],ids[(k+1)%3]].sort((a,b)=>a-b).join(',');edges.set(key,(edges.get(key)||0)+1);}
 }
 assert.ok([...edges.values()].every(v=>v===2));
 for(let i=segments;i<segments*(rings-1);i++){
  const normal=new T.Vector3().fromBufferAttribute(n,i), radial=new T.Vector3(p.getX(i),0,p.getZ(i)+.006).normalize();
  assert.ok(normal.dot(radial)>.6);
 }
 assert.equal(o.material,r.userData.headSkin.material);assert.ok(o.material.isMeshStandardMaterial&&o.material.map===null);
 assert.equal(rest.length,p.count*3);assert.equal(weights.length,p.count);
 for(const [don,civilian] of [[false,false],[false,true]])assert.notEqual(neck(R.buildCharacterRig(don,civilian)).name,'don-supported-neck');
 console.log(JSON.stringify({vertices:p.count,triangles:g.index.count/3,edges:edges.size,closed:true}));
});
test('root stays fixed and upper ring follows actual head pose through check-in, gait and recovery',()=>{
 const r=R.buildCharacterRig(true),o=neck(r);assert.equal(o.name,'don-supported-neck');
 const {segments,rings,rest}=o.userData,p=o.geometry.attributes.position,[lower,upper]=endpoints(r),head=r.userData.head;
 const headSkin=r.userData.headSkin, v=new T.Vector3(),center=new T.Vector3(),prior=new T.Vector3();
 let tested=0,maxHeadDepth=-Infinity,maxError=0,maxMovement=0,baseError=0;
 for(let i=0;i<210;i++){
  let hp=i>=130&&i<170?0:100;
  let actorNow={...actor,x:i>=80&&i<130?(i-80)*.11:0,hp};
  let check=i<80?{heading:1.1,elapsed:i*.02}:null;
  R.updateCharacterRig(r,actorNow,.02,false,check,'checkin',true,check?.heading??null,.55);r.updateMatrixWorld(true);
  for(const j of lower){
   const d=v.fromBufferAttribute(p,j).distanceTo(new T.Vector3().fromArray(rest,j*3));baseError=Math.max(baseError,d);
  }
  for(const j of upper){
   const expected=new T.Vector3().fromArray(rest,j*3).sub(head.position).applyQuaternion(head.quaternion).add(head.position);
   v.fromBufferAttribute(p,j);maxError=Math.max(maxError,v.distanceTo(expected));
   maxMovement=Math.max(maxMovement,v.distanceTo(new T.Vector3().fromArray(rest,j*3)));
   if(i%10===0){const w=o.localToWorld(v.clone());maxHeadDepth=Math.max(maxHeadDepth,depth(headSkin,w,headSkin.getWorldPosition(center)));tested++;}
  }
  assert.ok(Number.isFinite(o.geometry.boundingSphere.radius));
 }
 console.log(JSON.stringify({tested,maxHeadDepth,maxError,maxMovement,baseError}));
 assert.ok(baseError<1e-7);assert.ok(maxError<1e-7);assert.ok(maxMovement>.01);assert.ok(maxHeadDepth<-.001);
});

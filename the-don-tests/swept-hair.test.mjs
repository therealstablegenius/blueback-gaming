import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
const built=existsSync(new URL('../public/casino-floor/three.module.js',import.meta.url));
if(!built)registerHooks({resolve(specifier,context,next){if(specifier==='../casino-floor/three.module.js'&&context.parentURL?.endsWith('/the-don/character-rig.js'))return {url:import.meta.resolve('three'),shortCircuit:true};return next(specifier,context)}});
const T=await import(built?'../public/casino-floor/three.module.js':'three');
const R=await import('../public/the-don/character-rig.js');
const capOf=r=>r.getObjectByName('don-swept-hair');
const actor={x:0,z:0,heading:0,hp:100};
test('one indexed original hair cap with shared seams, finite outward normals and bounded geometry',()=>{
 const rig=R.buildCharacterRig(true), cap=capOf(rig);
 assert.ok(cap?.isMesh);assert.equal(cap.parent,rig.userData.head);
 assert.equal(rig.userData.head.children.filter(o=>o.name==='don-swept-hair').length,1);
 const g=cap.geometry,{columns,rings}=cap.userData,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
 assert.equal(p.count,1+columns*rings);assert.equal(c.count,p.count);
 assert.equal(g.index.count/3,columns*(2*rings-1));
 const edges=new Map();
 for(let i=0;i<g.index.count;i+=3){
  const tri=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];
  assert.equal(new Set(tri).size,3);
  const [a,b,d]=tri.map(j=>new T.Vector3().fromBufferAttribute(p,j));
  assert.ok(b.sub(a).cross(d.sub(a)).length()>1e-7);
  for(let j=0;j<3;j++){const k=[tri[j],tri[(j+1)%3]].sort((a,b)=>a-b).join(',');edges.set(k,(edges.get(k)||0)+1);}
 }
 const open=[...edges.entries()].filter(([k,v])=>v===1);
 assert.equal(open.length,columns);
 assert.ok(open.every(([k])=>k.split(',').every(i=>Number(i)>=1+(rings-1)*columns)));
 assert.ok([...edges.values()].every(v=>v===1||v===2));
 const dot=[];
 for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(p,i).sub(new T.Vector3(0,.02,0));
  const normal=new T.Vector3().fromBufferAttribute(n,i);
  assert.ok(Number.isFinite(normal.length())&&Math.abs(normal.length()-1)<1e-5);
  dot.push(normal.dot(v.normalize()));
 }
 assert.ok(Math.min(...dot)>0.12,Math.min(...dot));
 assert.ok(cap.material.isMeshStandardMaterial&&cap.material.vertexColors&&cap.material.roughness===.78&&cap.material.metalness===0);
 assert.equal(cap.material.map,null);assert.ok(cap.castShadow&&cap.receiveShadow);
 assert.ok(g.boundingBox.max.y<.405&&g.boundingBox.max.y>.38);
 console.log(JSON.stringify({vertices:p.count,triangles:g.index.count/3,openRimEdges:open.length,minimumNormalDot:Math.min(...dot),bounds:g.boundingBox.min.toArray().concat(g.boundingBox.max.toArray())}));
});
test('all 64 boundary points lie beneath the original head in rest and every expression pose; visible cap remains above skin',()=>{
 const rig=R.buildCharacterRig(true),cap=capOf(rig);assert.ok(cap,'hair cap missing');
 const skin=rig.userData.headSkin, proxy=new T.Mesh(skin.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));proxy.position.copy(skin.position);proxy.updateMatrixWorld(true);
 const ray=new T.Raycaster(),center=new T.Vector3(0,.02,0),v=new T.Vector3(),direction=new T.Vector3(),p=cap.geometry.attributes.position;
 const {columns,rings}=cap.userData;let minEdge=Infinity,maxEdge=-Infinity,minCap=Infinity,maxCap=-Infinity,edgeCount=0,capCount=0;
 for(let pose=-1;pose<proxy.morphTargetInfluences.length;pose++){
  proxy.morphTargetInfluences.fill(0);if(pose>=0)proxy.morphTargetInfluences[pose]=1;
  for(let ring of [2,6,10,12,rings]){
   for(let j=0;j<columns;j++){
    v.fromBufferAttribute(p,1+(ring-1)*columns+j);direction.copy(v).sub(center).normalize();
    ray.set(center.clone().addScaledVector(direction,1),direction.clone().negate());
    const hit=ray.intersectObject(proxy,false)[0];assert.ok(hit,`no skin sample ${pose}/${ring}/${j}`);
    const delta=v.distanceTo(center)-hit.point.distanceTo(center);
    if(ring===rings){edgeCount++;minEdge=Math.min(minEdge,delta);maxEdge=Math.max(maxEdge,delta);assert.ok(delta<-.001,`exposed rim pose ${pose}/${j} ${delta}`);}
    else{capCount++;minCap=Math.min(minCap,delta);maxCap=Math.max(maxCap,delta);assert.ok(delta>.003,`scalp pokethrough ${pose}/${ring}/${j} ${delta}`);}
   }
  }
 }
 console.log(JSON.stringify({edgeCount,capCount,minEdge,maxEdge,minCap,maxCap}));
});
test('cap follows the articulated head; other character silhouettes keep prior topology',()=>{
 const rig=R.buildCharacterRig(true),cap=capOf(rig);assert.ok(cap);
 const v=new T.Vector3(0,.39,0);rig.updateMatrixWorld(true);const prior=cap.localToWorld(v.clone());
 for(let i=0;i<45;i++)R.updateCharacterRig(rig,{...actor,x:4,z:3,heading:2},.02,false,{heading:1.5,elapsed:i*.02},'humor');
 rig.updateMatrixWorld(true);const current=cap.localToWorld(v.clone());
 assert.ok(prior.distanceTo(current)>3);
 assert.ok(cap.localToWorld(v.clone()).distanceTo(rig.userData.head.localToWorld(v.clone()))<1e-8);
 for(const [don,civilian] of [[false,false],[false,true]])assert.equal(capOf(R.buildCharacterRig(don,civilian)),undefined);
});

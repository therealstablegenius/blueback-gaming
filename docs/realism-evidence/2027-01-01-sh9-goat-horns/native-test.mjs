import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const root=path.resolve(process.argv[2]||'.');
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('/casino-floor/')) {
  const v=ctx.parentURL.includes('/candidate/')?'candidate':'baseline';
  return next(pathToFileURL(path.join(root,v,spec.slice(1))).href,ctx);
 }
 return next(spec,ctx);
}});
const versions=await Promise.all(['baseline','candidate'].map(async v=>({
 T:await import(pathToFileURL(path.join(root,v,'casino-floor/three.module.js'))),
 ...await import(pathToFileURL(path.join(root,v,'slaughterhouse9/infected.js'))),
 ...await import(pathToFileURL(path.join(root,v,'slaughterhouse9/fight.js')))
})));
const round=x=>+x.toFixed(6);
const key=v=>v.toArray().map(x=>Math.round(x*1e6)).join(',');
function inspect(v,kind){
 const {T,studio,infected}=v,scene=new T.Scene(),kit=studio(scene);
 const horns=[],oldSegments=[],headLumps=[];
 const origRod=kit.rod,origMesh=kit.mesh,origLump=kit.lump;
 const isHead=p=>p===scene.children[0]?.children[1];
 kit.rod=(...args)=>{const m=origRod(...args);
  if(kind==='Goat'&&isHead(args[0])&&args[2][2]<0&&args[3][2]<0){
   horns.push(m); oldSegments.push([args[2],args[3]]);
  }
  return m;
 };
 kit.mesh=(...args)=>{const m=origMesh(...args);
  if(kind==='Goat'&&isHead(args[0])&&args[1].attributes.position.count===92)horns.push(m);
  return m;
 };
 kit.lump=(...args)=>{const m=origLump(...args);if(isHead(args[0]))headLumps.push(m);return m;};
 const rig=infected(kit,kind,1),body=rig.root.children[0],faces=[],poses=[];
 let triangleCount=0,draws=0;
 rig.root.traverse(o=>{if(!o.isMesh)return;draws++;
  const g=o.geometry,n=g.index?.count??g.attributes.position.count;triangleCount+=n/3;
  for(let i=0;i<n;i+=3){
   const a=[];for(let j=0;j<3;j++){const k=g.index?g.index.getX(i+j):i+j;
    for(const name of ['position','normal','color']){const f=g.attributes[name];if(f)a.push(f.getX(k),f.getY(k),f.getZ(k));}
   }
   faces.push(JSON.stringify([o.parent.type,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),o.material.color?.toArray()??[],a]));
  }
 });
 const shapes=[];
 for(const m of horns){
  m.updateMatrix();const g=m.geometry,n=g.index?.count??g.attributes.position.count;
  const edges=new Map(),vertices=new Set();let degenerate=0;
  for(let i=0;i<n;i+=3){
   const vs=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i+j):i+j).applyMatrix4(m.matrix));
   if(new T.Triangle(...vs).getArea()<1e-10)degenerate++;
   const ks=vs.map(key);ks.forEach(k=>vertices.add(k));
   for(let j=0;j<3;j++){const a=ks[j],b=ks[(j+1)%3],k=[a,b].sort().join('|');const old=edges.get(k)||[0,0];old[0]++;old[1]+=a<b?1:-1;edges.set(k,old);}
  }
  shapes.push({triangles:n/3,uniqueVertices:vertices.size,degenerate,nonManifold:[...edges.values()].filter(x=>x[0]!==2||x[1]!==0).length});
 }
 const ringMetrics=[];
 if(kind==='Goat'&&horns.length===2){
  const head=headLumps[0];head.updateMatrix();head.matrixWorld.copy(head.matrix);
  const prev=head.material;head.material=new T.MeshBasicMaterial({side:T.DoubleSide});
  for(const horn of horns){
   const g=horn.geometry,pts=g.attributes.position,centers=[],radii=[];
   for(let r=0;r<10;r++){
    const c=new T.Vector3();for(let j=0;j<8;j++)c.add(new T.Vector3().fromBufferAttribute(pts,r*9+j));c.multiplyScalar(1/8);centers.push(c);
    radii.push(new T.Vector3().fromBufferAttribute(pts,r*9).distanceTo(c));
   }
   centers.push(new T.Vector3().fromBufferAttribute(pts,91));
   const dirs=centers.slice(1).map((c,i)=>c.clone().sub(centers[i]).normalize());
   const turns=dirs.slice(1).map((d,i)=>d.angleTo(dirs[i])*180/Math.PI);
   let rootInside=0;
   for(let j=0;j<8;j++){
    const p=new T.Vector3().fromBufferAttribute(pts,j);
    const hit=new T.Raycaster(p,new T.Vector3(.238,.91,.34).normalize()).intersectObject(head);
    if(hit.length%2===1)rootInside++;
   }
   ringMetrics.push({baseRadius:round(radii[0]),lastRingRadius:round(radii.at(-1)),monotonic:radii.every((r,i)=>!i||r<radii[i-1]),maxBendDegrees:round(Math.max(...turns)),rootInside,root:centers[0].toArray().map(round),tip:centers.at(-1).toArray().map(round),length:round(centers.slice(1).reduce((a,c,i)=>a+c.distanceTo(centers[i]),0))});
  }
  head.material.dispose();head.material=prev;
 }
 const oldBends=[];
 for(let i=0;i<oldSegments.length;i+=3){
  const dirs=oldSegments.slice(i,i+3).map(([a,b])=>new T.Vector3(...b).sub(new T.Vector3(...a)).normalize());
  oldBends.push(round(Math.max(...dirs.slice(1).map((d,j)=>d.angleTo(dirs[j])*180/Math.PI))));
 }
 for(let i=0;i<72;i++){
  const height=rig.pose(i/24,12-i*.1,i<48?-1:(i-48)*.045,i%3*.28);
  const val=o=>[...o.position.toArray(),...o.rotation.toArray().slice(0,3),...o.scale.toArray()].map(round);
  poses.push({height:round(height),root:val(rig.root),joints:rig.root.children.filter(o=>o.isGroup).map(val),bodyJoints:body.children.filter(o=>o.isGroup).map(val)});
 }
 kit.dispose();
 return {draws,triangleCount,shapeCount:horns.length,shapes,ringMetrics,oldBends,poses,faces};
}
const models=[];
for(const kind of ['Goat','Tiger','Crow','Walker']){
 const [a,b]=versions.map(v=>inspect(v,kind));
 assert.deepEqual(a.poses,b.poses,kind);assert.equal(a.draws,b.draws,kind);
 const counts=new Map();for(const f of b.faces)counts.set(f,(counts.get(f)||0)+1);
 let retained=0;for(const f of a.faces){const c=counts.get(f)||0;if(c){retained++;counts.set(f,c-1)}}
 if(kind==='Goat'){
  assert.equal(a.shapeCount,6);assert.equal(b.shapeCount,2);
  assert.equal(a.shapes.every(s=>s.triangles===32),true);
  assert.equal(b.shapes.every(s=>s.triangles===160&&s.degenerate===0&&s.nonManifold===0),true);
  assert.equal(b.ringMetrics.length,2);
  b.ringMetrics.forEach((m,i)=>{
   let side=i===0?-1:1;
   assert.deepEqual(m.root,[side*.19,.18,-.03]);assert.deepEqual(m.tip,[side*.65,-.064,-.05]);
   assert.equal(m.baseRadius,.102);assert.equal(m.rootInside,8);
   assert.ok(m.monotonic);assert.ok(m.maxBendDegrees<a.oldBends[i]*.7);
  });
  assert.equal(retained,a.triangleCount-a.shapes.reduce((n,s)=>n+s.triangles,0));
  assert.equal(b.triangleCount-a.triangleCount,128);
 }else assert.deepEqual(a,b,kind);
 const trim=({poses,faces,...r})=>r;
 models.push({kind,before:trim(a),after:trim(b),samePoseSamples:a.poses.length,retainedTriangles:retained});
}
let steps=0,draws=0;const acts=[];
for(let act=1;act<=8;act++){
 const p=versions.map(v=>v.createFight({render(){draws++}},act));
 const inputs=[{pressLeft:true},{pressAction:true},{pressRight:true},{pressBlade:true},{pressRight:true},{pressAction:true},{pressLeft:true},{pressBlade:true},{}];
 for(let tick=0;tick<720;tick++){
  const c=tick%17===0?inputs[Math.floor(tick/17)%inputs.length]:{};
  p.forEach(g=>g.step(1/60,c));assert.deepEqual(p[0].status(),p[1].status(),act+' '+tick);
  if(tick%60===0)p.forEach(g=>g.draw(tick%120?390/844:1280/800,.25));steps++;
 }
 acts.push({act,status:p[1].status()});p.forEach(g=>g.dispose());
}
console.log(JSON.stringify({models,steps,drawCallbacks:draws,acts},null,2));

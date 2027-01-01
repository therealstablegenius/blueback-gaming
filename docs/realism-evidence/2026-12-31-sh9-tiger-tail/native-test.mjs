import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const root=path.resolve(process.argv[2]||'.');
registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('/casino-floor/')){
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
 const tails=[],bodyLumps=[];
 const origRod=kit.rod,origMesh=kit.mesh,origLump=kit.lump;
 kit.rod=(...args)=>{const m=origRod(...args);
  if(kind==='Tiger'&&args[0]===scene.children[0]?.children[0]&&args[2][2]<=-.59)tails.push(m);
  return m;
 };
 kit.mesh=(...args)=>{const m=origMesh(...args);
  if(kind==='Tiger'&&args[0]===scene.children[0]?.children[0]&&args[1].attributes.position.count>100)tails.push(m);
  return m;
 };
 kit.lump=(...args)=>{const m=origLump(...args);if(args[0]===scene.children[0]?.children[0])bodyLumps.push(m);return m;};
 const rig=infected(kit,kind,1);
 const body=rig.root.children[0],faces=[],poses=[],edges=new Map(),adj=new Map(),verts=new Set(),edgeFaces=new Map(),faceEdges=[];
 let triangleCount=0,draws=0,degenerate=0;
 rig.root.traverse(o=>{if(!o.isMesh)return; draws++;
  const g=o.geometry,n=g.index?.count??g.attributes.position.count;triangleCount+=n/3;
  for(let i=0;i<n;i+=3){
   const a=[];for(let j=0;j<3;j++){const k=g.index?g.index.getX(i+j):i+j;
    for(const name of ['position','normal','color']){const f=g.attributes[name];if(f)a.push(f.getX(k),f.getY(k),f.getZ(k));}
   }
   faces.push(JSON.stringify([o.parent.type,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),o.material.color?.toArray()??[],a]));
  }
 });
 for(const m of tails){
  m.updateMatrix();const g=m.geometry,n=g.index?.count??g.attributes.position.count;
  for(let i=0;i<n;i+=3){
   const vs=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i+j):i+j).applyMatrix4(m.matrix));
   if(new T.Triangle(...vs).getArea()<1e-10)degenerate++;
   const ks=vs.map(key);ks.forEach(k=>{verts.add(k);if(!adj.has(k))adj.set(k,new Set());});
   const es=[];const face=faceEdges.length;
   for(let j=0;j<3;j++){
    const a=ks[j],b=ks[(j+1)%3],k=[a,b].sort().join('|');const old=edges.get(k)||[0,0];old[0]++;old[1]+=a<b?1:-1;edges.set(k,old);adj.get(a).add(b);adj.get(b).add(a);es.push(k);if(!edgeFaces.has(k))edgeFaces.set(k,[]);edgeFaces.get(k).push(face);
   }
   faceEdges.push(es);
  }
 }
 let components=0;const seen=new Set();for(let k=0;k<faceEdges.length;k++){if(seen.has(k))continue;components++;const q=[k];seen.add(k);for(const x of q)for(const edge of faceEdges[x])for(const y of edgeFaces.get(edge)){if(!seen.has(y)){seen.add(y);q.push(y)}}}
 const nonManifold=[...edges.values()].filter(x=>x[0]!==2||x[1]!==0).length;
 let ringMetrics=null;
 if(kind==='Tiger'&&tails[0]?.geometry.attributes.position.count===119){
  const g=tails[0].geometry,pts=g.attributes.position,centers=[],radii=[];
  for(let r=0;r<=12;r++){
   const c=new T.Vector3();for(let j=0;j<8;j++)c.add(new T.Vector3().fromBufferAttribute(pts,r*9+j));c.multiplyScalar(1/8);centers.push(c);
   radii.push(new T.Vector3().fromBufferAttribute(pts,r*9).distanceTo(c));
  }
  const dirs=centers.slice(1).map((c,i)=>c.clone().sub(centers[i]).normalize());
  const turns=dirs.slice(1).map((d,i)=>d.angleTo(dirs[i])*180/Math.PI);
  const torso=bodyLumps[0];torso.updateMatrix();torso.matrixWorld.copy(torso.matrix);const old=torso.material;
  torso.material=new T.MeshBasicMaterial({side:T.DoubleSide});let insideRoot=0;
  for(let j=0;j<8;j++){
   const p=new T.Vector3().fromBufferAttribute(pts,j);
   const hit=new T.Raycaster(p,new T.Vector3(.238,.91,.34).normalize()).intersectObject(torso);
   if(hit.length%2===1)insideRoot++;
  }
  torso.material.dispose();torso.material=old;
  ringMetrics={rings:13,baseRadius:round(radii[0]),tipRadius:round(radii.at(-1)),maxBendDegrees:round(Math.max(...turns)),insideRoot,root:centers[0].toArray().map(round),tip:centers.at(-1).toArray().map(round),monotonic:radii.every((r,i)=>!i||r<radii[i-1])};
 }
 for(let i=0;i<72;i++){
  const height=rig.pose(i/24,12-i*.1,i<48?-1:(i-48)*.045,i%3*.28);
  const val=o=>[...o.position.toArray(),...o.rotation.toArray().slice(0,3),...o.scale.toArray()].map(round);
  poses.push({height:round(height),root:val(rig.root),joints:rig.root.children.filter(o=>o.isGroup).map(val),bodyJoints:body.children.filter(o=>o.isGroup).map(val)});
 }
 const tailTriangles=tails.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0);
 kit.dispose();
 return {draws,triangleCount,tailTriangles,components,degenerate,nonManifold,ringMetrics,poses,faces};
}
const models=[];
for(const kind of ['Tiger','Crow','Walker','Goat']){
 const [a,b]=versions.map(v=>inspect(v,kind));
 assert.deepEqual(a.poses,b.poses,kind);assert.equal(a.draws,b.draws,kind);
 const counts=new Map();for(const f of b.faces)counts.set(f,(counts.get(f)||0)+1);
 let retained=0;for(const f of a.faces){const c=counts.get(f)||0;if(c){retained++;counts.set(f,c-1)}}
 if(kind==='Tiger'){
  assert.equal(a.tailTriangles,64);assert.equal(a.components,2);
  assert.equal(b.tailTriangles,208);assert.equal(b.components,1);
  assert.equal(b.degenerate,0);assert.equal(b.nonManifold,0);
  assert.equal(b.ringMetrics.insideRoot,8);assert.equal(b.ringMetrics.monotonic,true);
  assert.ok(b.ringMetrics.maxBendDegrees<40);assert.equal(b.ringMetrics.baseRadius,.072);assert.equal(b.ringMetrics.tipRadius,.036);
  assert.equal(retained,a.triangleCount-a.tailTriangles);assert.equal(b.triangleCount-a.triangleCount,144);
 } else {assert.deepEqual(a,b,kind);}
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

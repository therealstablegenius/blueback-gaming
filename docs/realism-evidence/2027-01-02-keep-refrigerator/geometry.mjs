// Exact Three.js geometry from the original View.prop with no renderer or simulated physics.
import {mkdtempSync,copyFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [repo,parent,candidate,three,output]=process.argv.slice(2).map(x=>resolve(x));
const dir=mkdtempSync(join(tmpdir(),'keep-fridge-'));
const url=p=>pathToFileURL(join(dir,p)).href;
const near=(a,b)=>Math.abs(a-b)<1e-6;
try{
  writeFileSync(join(dir,'package.json'),'{"type":"module"}');
  for(const file of ['keep-core.js','keep-levels.js','keep-book.js','truth-ave-humans.js']){
    copyFileSync(join(repo,'axiom0-casino/floor',file),join(dir,file));
  }
  copyFileSync(three,join(dir,'three.module.js'));
  copyFileSync(parent,join(dir,'parent.js'));
  copyFileSync(candidate,join(dir,'candidate.js'));
  const T=await import(url('three.module.js')); assert.equal(T.REVISION,'170');
  const {level}=await import(url('keep-levels.js'));
  const touch=process.env.KEEP_TOUCH==='1';
  globalThis.matchMedia=()=>({matches:touch});globalThis.innerWidth=touch?390:1280;
  const modules=await Promise.all([import(url('parent.js')),import(url('candidate.js'))]);
  const cases=[];
  for(let n=1;n<=13;n++){const L=level(n);for(const p of L.props) if(p.kind==='fridge')cases.push({n,L,p});}
  assert.equal(cases.length,1);
  const {n,L,p}=cases[0];assert.equal(n,1);
  const x=(p.x+p.w*.55)/40;
  const room=L.rooms[p.room];
  const capture=(V,p,L)=>{
    const v=Object.create(V.prototype);v.set=new T.Group();v.anim=[];v.prop(p,L);v.set.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(v.set);
    const meshes=v.set.children.map(m=>{
      assert.ok(m.isMesh);const b=new T.Box3().setFromObject(m);
      return {min:b.min.toArray(),max:b.max.toArray(),position:m.position.toArray(),scale:m.scale.toArray(),
        triangles:m.geometry.index.count/3,color:m.material.color.getHex(),roughness:m.material.roughness,metalness:m.material.metalness,
        geometry:m.geometry.type,map:!!m.material.map,castShadow:m.castShadow,receiveShadow:m.receiveShadow};
    });
    return {bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},meshes,triangleCount:meshes.reduce((a,z)=>a+z.triangles,0),anim:v.anim.length};
  };
  const [before,after]=modules.map(m=>capture(m.View,p,L));
  assert.equal(before.meshes.length,1);assert.equal(after.meshes.length,14);
  for(const axis of ['min','max'])for(let i=0;i<3;i++)assert.ok(near(before.bounds[axis][i],after.bounds[axis][i]));
  const [f1,f2,f3,f4,cab,seal,lower,pad1,pad2,handle,upper,pad3,pad4,handle2]=after.meshes;
  const feet=[f1,f2,f3,f4],fits=(a,b,axis)=>a.min[axis]>=b.min[axis]-1e-6&&a.max[axis]<=b.max[axis]+1e-6;
  const feetGround=feet.every(f=>near(f.min[1],0)&&near(f.max[1],cab.min[1])&&fits(f,cab,0)&&fits(f,cab,2));
  const stableFloor=feet.every(f=>L.floors.some(([a,b])=>40*f.min[0]>=a&&40*f.max[0]<=b));
  const doorSeam=upper.min[1]-lower.max[1];
  const doorAttached=[lower,upper].every(d=>near(d.min[2],seal.max[2])&&fits(d,seal,0)&&fits(d,seal,1))&&near(seal.min[2],cab.max[2]);
  const gripsAttached=[[lower,pad1,pad2,handle],[upper,pad3,pad4,handle2]].every(([door,a,b,h])=>[a,b].every(p=>near(p.min[2],door.max[2])&&near(p.max[2],h.min[2])&&fits(p,door,0)&&fits(p,door,1)&&fits(h,door,0)&&fits(h,door,1)&&fits(p,h,1)));
  assert.ok(feetGround&&stableFloor&&doorAttached&&gripsAttached);
  assert.ok(near(doorSeam,.012));assert.ok(near(after.bounds.min[2]+2.4,.05));
  assert.ok(after.bounds.min[0]>=room.x0/40&&after.bounds.max[0]<=room.x1/40);
  assert.ok(near(after.bounds.max[1],1.8));assert.equal(after.anim,0);
  assert.ok(after.meshes.every(m=>m.geometry==='BoxGeometry'&&!m.map&&m.castShadow===!touch&&m.receiveShadow===!touch));
  // Compare exact existing decorative prop geometry on every authored level where no canvas/light needed.
  const staticKinds=new Set(['door','sofa','stove','table','table-full','table-six','chair','chair-altar','your-chair','pipes','slippers','tub','claws','desk','pump','stairs','bones','caps','shelf-dry','plates-porch','perch','bowls','beds-closet','suitcases','stocking','corner','chairs-eleven','counter','umbrellas','glass-eye','rings','phone']);
  let unchanged=0;
  for(let n=1;n<=13;n++){const L=level(n);for(const p of L.props)if(staticKinds.has(p.kind)){
    assert.deepEqual(capture(modules[0].View,p,L),capture(modules[1].View,p,L),p.kind+' tale '+n);unchanged++;
  }}
  const result={revision:T.REVISION,touch,n,room:room.name,x,after,before,feetGround,stableFloor,doorSeam,doorAttached,gripsAttached,unchanged,
    measuredRearClearance:after.bounds.min[2]+2.4,dimensions:after.bounds.max.map((v,i)=>v-after.bounds.min[i])};
  writeFileSync(output,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({touch,n,room:room.name,dimensions:result.dimensions,beforeMeshes:before.meshes.length,afterMeshes:after.meshes.length,beforeTriangles:before.triangleCount,afterTriangles:after.triangleCount,feetGround,stableFloor,doorSeam,doorAttached,gripsAttached,unchanged,measuredRearClearance:result.measuredRearClearance},null,2));
}finally{rmSync(dir,{recursive:true,force:true});}

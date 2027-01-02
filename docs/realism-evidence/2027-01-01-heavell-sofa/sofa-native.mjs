import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const [root, parent, candidate, out] = process.argv.slice(2).map(x=>path.resolve(x));
const floor=path.join(root,'axiom0-casino/floor'), url=f=>pathToFileURL(path.join(floor,f)).href;
const noop=()=>{}, ctx=new Proxy({}, {get(t,k){if(k==='measureText')return s=>({width:s.length*20}); if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>({addColorStop:noop}); return t[k]??noop;}});
globalThis.location={search:''};globalThis.matchMedia=()=>({matches:false});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx}),createElementNS:()=>({addEventListener:noop,removeEventListener:noop,set src(v){}})};
const T=await import(url('three.module.js'));
assert.equal(T.REVISION,'170');
const C=await import(url('heavell-core.js'));
const input=path.join(floor,'heavell-kit.js'), original=fs.readFileSync(input);
const near=(a,b)=>Math.abs(a-b)<1e-5, approx=(a,b)=>assert.ok(near(a,b),`${a} vs ${b}`);
const box=m=>{const b=new T.Box3().setFromObject(m);return {min:b.min.toArray(),max:b.max.toArray()};};
const meshRecord=(m,mat=new T.Matrix4())=>{
 const p=m.geometry.attributes.position,n=m.geometry.attributes.normal, arr=[]; const v=new T.Vector3(), norm=new T.Vector3(), nm=new T.Matrix3().getNormalMatrix(mat);
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mat);norm.fromBufferAttribute(n,i).applyNormalMatrix(nm);arr.push([...v.toArray(),...norm.toArray()]);}
 const ids=m.geometry.index?Array.from(m.geometry.index.array):Array.from({length:p.count},(_,i)=>i);
 assert.ok(arr.every(a=>a.every(Number.isFinite))); for(const a of arr)approx(Math.hypot(...a.slice(3)),1);
 return {name:m.name,vertices:arr,indices:ids,color:m.material.color.getHexString(),roughness:m.material.roughness,metalness:m.material.metalness};
};
const all=[];
try {
 for(const [label,source] of [['parent',parent],['candidate',candidate]]) {
  fs.writeFileSync(input,fs.readFileSync(source));
  const {VeilZone}=await import(url('heavell-kit.js')+'?variant='+label);
  for(const low of [false,true]){
   const game=new C.Saga(1),scene=new T.Scene(),stage=game.play.stage;
   const zone=new VeilZone(scene, stage,{low,still:true});
   scene.updateMatrixWorld(true);
   const entry=zone.base.tiles.sets.find(({ids})=>ids.length===1&&zone.base.tiles.solids[ids[0]].look==='bar');
   const proxy=entry.t, matrix=new T.Matrix4();proxy.getMatrixAt(0,matrix);matrix.premultiply(proxy.matrixWorld);
   const pbox=new T.Box3().setFromBufferAttribute(proxy.geometry.attributes.position).applyMatrix4(matrix);
   const parts=zone.g.children.filter(m=>m.isMesh&&m.name.startsWith('home-sofa-'));
   const bounds=Object.fromEntries(parts.map(m=>[m.name.slice(10),box(m)]));
   const old=zone.g.children.filter(m=>m.isMesh&&m.geometry.type==='BoxGeometry'&&((near(m.position.x,-3.9)&&near(m.position.y,.55)&&near(m.position.z,1.6))||(near(m.position.x,-4.3)&&near(m.position.y,.95)&&near(m.position.z,1.6))));
   assert.equal(proxy.visible,label==='parent'); assert.equal(old.length,label==='parent'?2:0);
   const geom=label==='parent'?[meshRecord(proxy,matrix),...old.map(m=>meshRecord(m,m.matrixWorld))]:parts.map(m=>meshRecord(m,m.matrixWorld));
   const tri=geom.reduce((n,r)=>n+r.indices.length/3,0);
   const checks={feet:0,footDeck:0,seatDeck:0,backFrame:0,armsDeck:0};
   if(label==='candidate'){
     assert.equal(parts.length,15); assert.equal(tri,low?1140:3060);
     const deck=bounds.deck, back=bounds['back-frame'];
     for(let i=0;i<5;i++){const b=bounds['foot-'+i]; approx(b.min[1],0);checks.feet++;approx(b.max[1],deck.min[1]);checks.footDeck++;for(const k of [0,2])assert.ok(b.min[k]>deck.min[k]&&b.max[k]<deck.max[k]);}
     for(let i=0;i<3;i++){const b=bounds['seat-'+i], bb=bounds['back-'+i];approx(b.min[1],deck.max[1]);approx(b.max[1],.73);checks.seatDeck++;assert.ok(bb.min[0]<back.max[0]&&bb.max[0]>back.min[0]&&bb.min[1]<back.max[1]&&bb.max[1]>back.min[1]);checks.backFrame++; if(i<2)approx(bounds['seat-'+(i+1)].min[2]-b.max[2],.02);}
     for(let i=0;i<2;i++){const b=bounds['arm-'+i];approx(b.min[1],deck.max[1]);approx(b.max[1],.75);checks.armsDeck++;}
     for(const b of Object.values(bounds))for(const i of [0,1,2]){assert.ok(b.min[i]>=pbox.min.getComponent(i)-1e-5);assert.ok(b.max[i]<=(i===1?1.25:pbox.max.getComponent(i))+1e-5);}
     approx(back.max[1],1.25); assert.ok(parts.every(m=>m.castShadow&&m.receiveShadow&&m.material.metalness===0&&m.material.roughness>=.68));
     // Every actual triangle is nondegenerate, winding agrees with its supplied normals.
     for(const r of geom)for(let i=0;i<r.indices.length;i+=3){
       const a=r.vertices[r.indices[i]],b=r.vertices[r.indices[i+1]],c=r.vertices[r.indices[i+2]];
       const ab=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),ac=new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2]),cross=ab.cross(ac);
       assert.ok(cross.lengthSq()>1e-16,r.name); assert.ok(cross.dot(new T.Vector3(a[3]+b[3]+c[3],a[4]+b[4]+c[4],a[5]+b[5]+c[5]))>0,r.name);
     }
   } else assert.equal(tri,36);
   const unaffected=zone.g.children.filter(m=>!parts.includes(m)&&!old.includes(m)).map(m=>[m.name,m.type,m.geometry?.type,m.position.toArray()]);
   const key=label+'-'+(low?'low':'normal');
   fs.writeFileSync(path.join(out,key+'.geometry.json'),JSON.stringify(geom));
   const result={key,tri,parts:parts.length||3,checks,bounds,proxy:{min:pbox.min.toArray(),max:pbox.max.toArray(),visible:proxy.visible},story:{ledger:game.ledger.pack(),goal:game.play.goal().text,solids:game.play.stage.solids},unaffected};
   all.push(result);console.log(key,tri,JSON.stringify(checks));
   // Check disposal of newly allocated geometry and materials.
   const disposed=new Set(); for(const m of parts) m.geometry.addEventListener('dispose',()=>disposed.add(m.name));
   zone.dispose(); assert.equal(disposed.size,parts.length); assert.equal(scene.children.length,0);
  }
  // One-centimetre collider edit is not the known sofa and must retain original geometry.
  const game=new C.Saga(1); const stage=structuredClone(game.play.stage);
  stage.solids.find(s=>s.look==='bar').x1+=.01;
  const z=new VeilZone(new T.Scene(),stage,{low:true,still:true});
  assert.ok(z.base.tiles.sets.find(({ids})=>ids.length===1&&z.base.tiles.solids[ids[0]].look==='bar').t.visible);
  assert.equal(z.g.children.filter(m=>m.name.startsWith('home-sofa-')).length,0);z.dispose();
 }
 for(const low of ['normal','low']){
  const b=all.find(a=>a.key==='parent-'+low),c=all.find(a=>a.key==='candidate-'+low);
  assert.deepEqual(b.story,c.story);assert.deepEqual(b.unaffected,c.unaffected);assert.deepEqual(b.proxy.min,c.proxy.min);assert.deepEqual(b.proxy.max,c.proxy.max);
 }
 fs.writeFileSync(path.join(out,'native-geometry.json'),JSON.stringify(all.map(({unaffected,...rest})=>rest),null,2));
 console.log('PASS: four native scene builds, original proxy/goal/ledger/solids/unaffected child invariants, fallback, positive contact, topology and disposal.');
} finally {fs.writeFileSync(input,original);}

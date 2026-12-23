import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
const mod = await readFile(new URL('../axiom0-casino/floor/london-claw-model.js',import.meta.url),'utf8');
const {createWolfHandAssets,createWolfHand,frameWolfHands} = await import('data:text/javascript;base64,'+Buffer.from(mod).toString('base64'));
test('original claws have five curved components, intact indices, regular normals and a compact shared mesh budget',()=>{
 const a=createWolfHandAssets(T);
 for (const g of [a.fur,a.horn]) {
  const p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
  assert.equal(p.count,n.count); assert.equal(p.count,c.count); assert.equal(p.count,g.attributes.uv.count);
  for(const attr of [p,n,c,g.attributes.uv]) assert.ok([...attr.array].every(Number.isFinite));
  assert.ok([...g.index.array].every(i=>i>=0&&i<p.count));
  for(let i=0;i<n.count;i++) assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<1e-5);
  // Each closed loft has exactly two triangles at every edge (not a watertight union).
  const edges=new Map(),links=Array.from({length:p.count},()=>[]);
  for(let i=0;i<g.index.count;i+=3){
   const tri=[...g.index.array.slice(i,i+3)];
   const v=tri.map(j=>new T.Vector3().fromBufferAttribute(p,j));
   assert.ok(v[1].sub(v[0]).cross(v[2].sub(v[0])).lengthSq()>1e-14,'nondegenerate triangle');
   for(let k=0;k<3;k++){const x=tri[k],y=tri[(k+1)%3],key=[Math.min(x,y),Math.max(x,y)].join(':'); edges.set(key,(edges.get(key)||0)+1);links[x].push(y);links[y].push(x);}
  }
  assert.ok([...edges.values()].every(x=>x===2));
  const visited=new Set(),components=[];
  for(let i=0;i<p.count;i++) if(!visited.has(i)){const stack=[i],vs=[];visited.add(i);while(stack.length){const v=stack.pop();vs.push(v);for(const j of links[v])if(!visited.has(j)){visited.add(j);stack.push(j);}}components.push(vs);}
  assert.equal(components.length,g===a.fur?6:5);
  assert.ok(g.boundingBox.min.z>-.31&&g.boundingBox.max.z<.30);
  assert.ok(g.boundingBox.min.x>-.15&&g.boundingBox.max.x<.12);
  assert.equal(g.groups.length,0);
 }
 const l=createWolfHand(T,a,-1),r=createWolfHand(T,a,1);
 assert.equal(l.children.length,2);assert.equal(r.children.length,2);
 for(let i=0;i<2;i++){assert.equal(l.children[i].geometry,r.children[i].geometry);assert.equal(l.children[i].material,r.children[i].material);assert.equal(l.children[i].scale.x,-1);assert.equal(r.children[i].scale.x,1);}
 assert.equal(l.position.x,-r.position.x);
 assert.equal(a.furMaterial.metalness,0);assert.equal(a.hornMaterial.metalness,0);assert.ok(a.furMaterial.roughness>a.hornMaterial.roughness);
 assert.equal(a.furMaterial.map.image.data.length,64*128*4);
 assert.ok(a.furMaterial.map.generateMipmaps);
 assert.ok(new Set(a.furMaterial.map.image.data).size>32);
 frameWolfHands([l,r],390/844);assert.ok(Math.abs(l.position.x)<.2);assert.equal(l.position.x,-r.position.x);
 assert.ok(l.scale.x>.55 && l.scale.x<1);
 frameWolfHands([l,r],1280/720);assert.equal(l.position.x,-.34);assert.equal(l.scale.x,1);
 const tris=(a.fur.index.count+a.horn.index.count)/3*2;assert.ok(tris<=1600);console.log({triangles:tris,draws:4,vertices:a.fur.attributes.position.count+a.horn.attributes.position.count});
});

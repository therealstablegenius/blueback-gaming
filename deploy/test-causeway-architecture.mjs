import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {readFile} from 'node:fs/promises';
const read=async name=>import('data:text/javascript;base64,'+(await readFile(new URL('../axiom0-casino/floor/'+name,import.meta.url))).toString('base64'));
const {causewayBridge,causewayPortal,causewayTilePixels,causewayRibbon,causewaySkyPixels}=await read('causeway-architecture.js');
const {SPANS,DOORS}=await read('universe.js');
const bend=s=>Math.sin(s/46)*13+Math.sin(s/21)*3.4,tilt=s=>Math.atan(Math.cos(s/46)*13/46+Math.cos(s/21)*3.4/21);
let s=16,side=-1,last=-1;const doors=DOORS.map(d=>{if(d.span!==last){if(last>=0)s+=8+(side>0?6.5:0);side=-1;last=d.span;}const a={...d,s,side};if(side>0)s+=6.5*1.35;side*=-1;return a;});
const end=16+Math.ceil(DOORS.length/2)*6.5*2+SPANS.length*8+14;
const pt=(s,o,y)=>new T.Vector3(bend(s)+o*Math.cos(tilt(s)),y,-s+o*Math.sin(tilt(s)));
const cast=(origin,dir,meshes)=>new T.Raycaster(origin,dir).intersectObjects(meshes,false);
test('original deterministic slate channels: valid alpha, normal, roughness and distinct pavers',()=>{
 for(const size of [128,256]){
  const a=causewayTilePixels(size),b=causewayTilePixels(size);assert.deepEqual(a,b);assert.equal(a.color.length,size*size*4);
  for(let i=0;i<a.color.length;i+=4){assert.equal(a.color[i+3],255);assert.ok(a.normal[i+2]>210);assert.ok(a.rough[i]>150);}
  assert.ok(new Set(a.color).size>15);assert.ok(new Set(a.normal).size>8);assert.ok(new Set(a.rough).size>12);
 }
});
test('both bridge profiles preserve floor height, all 46 door landings and unobstructed openings',()=>{
 for(const compact of [true,false]){
  const g=causewayBridge(T,{bend,tilt,end,doors,compact});g.updateMatrixWorld(true);assert.ok(g.children.length>3);
  const floor=g.children.filter(m=>m.name==='slate pavers'),structure=g.children.filter(m=>m.name==='deck girder and steel posts'),rail=g.children.filter(m=>m.name==='brass edge and rail');
  for(let s=0;s<end;s+=3){
   for(const off of [-3.95,0,3.95]){
    const h=cast(pt(s,off,1),new T.Vector3(0,-1,0),floor);assert.ok(h.length,`floor at ${s}, ${off}`);assert.ok(Math.abs(h[0].point.y)<.000001);
   }
  }
  for(const d of doors)for(const ds of [-1,0,1]){
   // Both the door approach and the portal footprint remain supported.
   const q=d.s+ds, h=cast(pt(q,5.1*d.side,1),new T.Vector3(0,-1,0),floor);assert.ok(h.length,d.name);assert.ok(Math.abs(h[0].point.y)<.000001);
   const r=cast(pt(q,4.0*d.side,.8),new T.Vector3(d.side*Math.cos(tilt(q)),0,d.side*Math.sin(tilt(q))),[...structure,...rail]);
   assert.ok(!r.some(x=>x.distance<1.35),`rail obstructs ${d.name}`);
  }
  assert.equal(floor[0].material.type,compact?'MeshLambertMaterial':'MeshStandardMaterial');assert.equal(!!floor[0].material.normalMap,!compact);
  let tris=0;for(const m of g.children){const p=m.geometry.attributes.position,n=m.geometry.attributes.normal;assert.ok([...p.array,...n.array].every(Number.isFinite));tris+=m.geometry.index.count/3;}
  assert.ok(tris<18000,`structure triangles ${tris}`);
 }
});
test('shared original bronze frame retains central picking plane and unobstructed text face',()=>{
 for(const compact of [true,false]){
  const {geometry,material}=causewayPortal(T,compact),m=new T.Mesh(geometry,material);m.updateMatrixWorld(true);
  for(const x of [-1.1,0,1.1])for(const y of [.35,1.72,3.2])assert.equal(cast(new T.Vector3(x,y,2),new T.Vector3(0,0,-1),[m]).length,0);
  for(const x of [-1.5,0,1.5]){const hit=cast(new T.Vector3(x,4.35,2),new T.Vector3(0,0,-1),[m]);assert.ok(hit.length);assert.ok(hit[0].point.z<.05);}
  assert.ok(geometry.attributes.position.count/3<800);
 }
});

test('ribbon chunks retain the exact original triangle positions, normals, UVs and count',()=>{
 const pts=[];for(let s=0;s<=300;s+=3)pts.push(new T.Vector3(bend(s)+Math.cos(s/13)*9.5,.6+Math.sin(s/13)*7.2,-s));
 const c=new T.CatmullRomCurve3(pts),segments=pts.length*2,radius=.34,radial=8,m=new T.MeshStandardMaterial();
 const g=new T.TubeGeometry(c,segments,radius,radial),parts=causewayRibbon(T,c,segments,radius,radial,m);let offset=0;
 for(const x of parts.children){const a=x.geometry;for(let i=0;i<a.index.count;i++)for(const key of ['position','normal','uv']){
   const l=a.attributes[key],r=g.attributes[key],li=a.index.array[i]*l.itemSize,ri=g.index.array[offset+i]*r.itemSize;
   for(let j=0;j<l.itemSize;j++)assert.equal(l.array[li+j],r.array[ri+j]);
  }offset+=a.index.count;}
 assert.equal(offset,g.index.count);
});

test('compact sky bake is deterministic, varied, opaque and seamless at the angular wrap',()=>{
 const w=384,h=192,a=causewaySkyPixels(w,h);assert.deepEqual(a,causewaySkyPixels(w,h));assert.equal(a.length,w*h*4);let sum=0;
 for(let y=0;y<h;y++){for(let x=0;x<w;x++)assert.equal(a[(y*w+x)*4+3],255);for(let c=0;c<3;c++)sum+=Math.abs(a[y*w*4+c]-a[(y*w+w-1)*4+c]);}
 assert.ok(sum/(h*3)<6);assert.ok(new Set(a).size>120);
});

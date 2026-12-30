/** Native Three r170 checks for original decorative liner props, no board or map changes.
 * Usage: node deploy/test-fleet-cradles.mjs BEFORE_SOURCE AFTER_SOURCE
 */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';
const load=async p=>import('data:text/javascript;base64,'+(await readFile(p)).toString('base64'));
const [before,after]=await Promise.all(process.argv.slice(2).map(load));
const color=c=>new T.Color(c).toArray(), same=(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-6);
const supportColor=color(0x889493), boatColor=color(0xc56b37), roofColor=color(0xc8b9a7);
function tris(g) {
  const {position:p,color:c}=g.attributes,ind=g.index.array;
  return Array.from({length:ind.length/3},(_,i)=>Array.from(ind.slice(i*3,i*3+3),k=>[
    ...new T.Vector3().fromBufferAttribute(p,k).toArray(),
    ...new T.Color().fromBufferAttribute(c,k).toArray()
  ]));
}
const g0=before.createFleetLinerGeometry(T), g1=after.createFleetLinerGeometry(T);
const old=tris(g0), now=tris(g1), counts=new Map();
for(const t of now)counts.set(JSON.stringify(t),(counts.get(JSON.stringify(t))||0)+1);
for(const t of old){const k=JSON.stringify(t);assert.ok(counts.get(k)>0,'original triangle changed');counts.set(k,counts.get(k)-1);}
assert.equal(now.length-old.length,192);assert.equal(now.filter(t=>same(t[0].slice(3),supportColor)).length,192);
assert.deepEqual(g1.boundingBox.min.toArray(),g0.boundingBox.min.toArray());
assert.deepEqual(g1.boundingBox.max.toArray(),g0.boundingBox.max.toArray());
const rip=before.fleetRipplePixels();assert.deepEqual(after.fleetRipplePixels(),rip);
function sample(mod){
 const metrics={contacts:0,unsupported:0,base:0,top:0,originalRoofAndBoat:0,maxAirGap:0,minBaseOverlap:null,minTopOverlap:null,profiles:[]};
 for(const compact of [false,true]){
  const liners=mod.createFleetLiners(T,compact);
  metrics.profiles.push({compact,meshes:liners.length,triangles:liners[0].children[0].geometry.index.count/3,material:liners[0].children[0].material.type});
  assert.ok(liners.every(l=>l.children[0].geometry===liners[0].children[0].geometry&&l.children[0].material===liners[0].children[0].material));
  for(const liner of liners){
   const mesh=liner.children[0];mesh.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
   liner.updateMatrixWorld(true);
   function hits(x,z){
    const c=mesh.geometry.attributes.color;
    return new T.Raycaster(mesh.localToWorld(new T.Vector3(x,14,z)),new T.Vector3(0,-1,0)).intersectObject(mesh,false)
     .map(h=>({y:mesh.worldToLocal(h.point.clone()).y,ny:h.face.normal.y,c:new T.Color().fromBufferAttribute(c,h.face.a).toArray()}));
   }
   function find(h,cl,y,n){return h.find(v=>same(v.c,cl)&&Math.abs(v.y-y)<1e-5&&n*v.ny>.8);}
   for(const side of [-1,1])for(let i=0;i<4;i++)for(const centre of [-8+i*2.1+.50,-8+i*2.1+1.00])for(const dx of [-.04,0,.04])for(const k of [0.2,0.5,0.8]){
    const lo=hits(centre+dx,side*(1.935+.065*k)),hi=hits(centre+dx,side*(1.99+.19*k));
    const roof=find(lo,roofColor,4.37,1), boat=find(hi,boatColor,4.49,-1);
    assert.ok(roof&&boat,'missing original contact surfaces');
    const base=find(lo,supportColor,4.355,-1),top=find(hi,supportColor,4.505,1);
    metrics.contacts++;metrics.originalRoofAndBoat++;
    if(!base||!top){metrics.unsupported++;metrics.maxAirGap=Math.max(metrics.maxAirGap,boat.y-roof.y);continue;}
    metrics.base++;metrics.top++;
    const b=roof.y-base.y,t=top.y-boat.y;
    metrics.minBaseOverlap=Math.min(metrics.minBaseOverlap??Infinity,b);
    metrics.minTopOverlap=Math.min(metrics.minTopOverlap??Infinity,t);
    assert.ok(b>.01499&&t>.01499,'contact must seat both ends');
   }
  }
 }
 return metrics;
}
const b=sample(before),a=sample(after);
assert.equal(b.contacts,864);assert.equal(b.unsupported,864);assert.ok(Math.abs(b.maxAirGap-.12)<1e-5);
assert.equal(a.contacts,864);assert.equal(a.unsupported,0);assert.equal(a.base,864);assert.equal(a.top,864);
console.log(JSON.stringify({three:T.REVISION,originalTrianglesRetained:old.length,newTriangles:now.length-old.length,vertices:[g0.attributes.position.count,g1.attributes.position.count],rippleSha256:createHash('sha256').update(rip).digest('hex'),before:b,after:a},null,2));

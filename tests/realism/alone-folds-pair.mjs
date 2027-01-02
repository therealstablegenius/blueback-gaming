import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const load=async root=>(await import(pathToFileURL(resolve(root,'axiom0-casino/floor/alone-medical-bed.js')))).buildMedicalBed;
const before=await load(process.argv[2]); const after=await load(process.argv[3]||'.');
const three=async root=>import(pathToFileURL(resolve(root,'axiom0-casino/floor/three.module.js')));
const T1=await three(process.argv[2]), T2=await three(process.argv[3]||'.');
function digest(a){return createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');}
function material(m){
  return {color:m.color.toArray(),roughness:m.roughness,metalness:m.metalness,
    texture:m.map&&digest(m.map.image.data),normal:m.normalMap&&digest(m.normalMap.image.data)};
}
function fingerprint(m){
  return {name:m.name,pos:m.position.toArray(),rotation:m.rotation.toArray(),scale:m.scale.toArray(),
    matrix:m.isInstancedMesh&&digest(m.instanceMatrix.array),count:m.count,index:digest(m.geometry.index.array),
    attributes:Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,v])=>[k,digest(v.array)])),material:material(m.material)};
}
function gaps(T,g){
 g.updateMatrixWorld(true);const cover=g.getObjectByName('alone-bed-blanket'), mattress=g.getObjectByName('alone-bed-mattress');const result=[];
 for(const x of [-.1,.1,.34,.57,.78]) for(const z of [-.30,-.15,0,.15,.30]){
   const ray=(mesh,from,dy)=>new T.Raycaster(new T.Vector3(x,from,z),new T.Vector3(0,dy,0)).intersectObject(mesh,false)[0].point.y;
   result.push(ray(cover,.79,1)-ray(mattress,2,-1));
 }
 return result;
}
for(const tier of ['mobile','medium','high']){
 const a=before(tier),b=after(tier);assert.deepEqual(a.userData,b.userData);
 const preserved=a.children.filter(m=>!m.name.endsWith('-blanket')).map(fingerprint);
 assert.deepEqual(preserved,b.children.filter(m=>!m.name.endsWith('-blanket')).map(fingerprint));
 const x=a.getObjectByName('alone-bed-blanket'),y=b.getObjectByName('alone-bed-blanket');
 assert.deepEqual(material(x.material),material(y.material));
 assert.deepEqual(x.position.toArray(),y.position.toArray());
 const old=gaps(T1,a), next=gaps(T2,b);
 const maxDelta=Math.max(...old.map((v,i)=>Math.abs(v-next[i])));
 assert.ok(next.every((v,i)=>v>=-1e-5&&v<=old[i]+1e-5),'underside contact must not worsen');
 assert.ok(Math.max(...next)<Math.max(...old),'maximum gap should decrease');
 console.log(tier,'7/7 other mesh fingerprints and cover material, textures and placement exact',JSON.stringify({oldMaxGap:Math.max(...old),newMaxGap:Math.max(...next),maxDelta,contactSamples:old.length}));
}

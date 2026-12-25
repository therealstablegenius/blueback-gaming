// Actual paired View.open scene graph, Three.js + native Canvas2D; no renderer or live services.
// CANVAS_MODULE must identify the optional @napi-rs/canvas test dependency (not shipped).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {createCanvas}=require(process.env.CANVAS_MODULE || '@napi-rs/canvas');
const three=pathToFileURL(process.env.THREE_MODULE || resolve('candidate/node_modules/three/build/three.module.js')).href;
const THREE=await import(three);
globalThis.matchMedia=()=>({matches:false}); globalThis.innerWidth=960;
globalThis.location={search:'?quality=low'};
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return createCanvas(1,1)}};
const inline=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
const output={}; const ray=new THREE.Raycaster();
for(const version of ['parent','candidate']){
  const base=resolve(version,'axiom0-casino/floor');
  const read=file=>readFileSync(resolve(base,file),'utf8');
  const deep=file=>inline(read(file).replace(/'\.\/(keep-[\w-]+\.js)'/g,(_,name)=>"'"+deep(name)+"'"));
  const human=inline(read('truth-ave-humans.js').replace("'./three.module.js'","'"+three+"'"));
  const {View}=await import(inline(read('keep-view.js').replace("'./three.module.js'","'"+three+"'").replace("'./truth-ave-humans.js'","'"+human+"'").replace("'./keep-core.js'","'"+deep('keep-core.js')+"'")));
  const {Run,PX}=await import(deep('keep-core.js'));
  const v=Object.create(View.prototype); v.S=new THREE.Scene();v.set=new THREE.Group();v.S.add(v.set);
  const all=[];
  for(let n=1;n<=13;n++){
    const r=new Run(n), L=r.L;v.open(r); v.S.updateMatrixWorld(true);
    const meshes=v.set.children.filter(o=>o.isMesh && Math.abs(o.position.y+.15)<1e-7&&Math.abs(o.scale.y-.3)<1e-7&&Math.abs(o.scale.z-4.6)<1e-7);
    const describe=o=>{
      const a=Math.round((o.position.x-o.scale.x/2)*PX), b=Math.round((o.position.x+o.scale.x/2)*PX);
      const image=o.material.map.image, data=image.getContext('2d').getImageData(0,0,image.width,image.height).data;
      let h=2166136261;for(let i=0;i<data.length;i+=68){h=Math.imul(h^data[i],16777619)}
      return {a,b,kind:o.userData.keepFloor?.kind??L.rooms.find(q=>a<q.x1).floor,imageHash:(h>>>0).toString(16),size:[image.width,image.height],roughness:o.material.roughness,metalness:o.material.metalness,repeat:o.material.map.repeat.toArray(),offset:o.material.map.offset.toArray(),top:o.position.y+o.scale.y/2,depth:o.scale.z,tris:o.geometry.index.count/3};
    };
    const built=meshes.map(describe),probes=[];
    for(const rm of L.rooms)for(const [a,b]of L.floors){const lo=Math.max(a,rm.x0),hi=Math.min(b,rm.x1);if(lo>=hi)continue;ray.set(new THREE.Vector3((lo+hi)/2/PX,1,0),new THREE.Vector3(0,-1,0));const hit=ray.intersectObjects(meshes,false)[0];assert.ok(hit);assert.ok(Math.abs(hit.point.y)<1e-8);const desc=describe(hit.object);probes.push({lo,hi,expected:rm.floor,actual:desc.kind,imageHash:desc.imageHash,hitY:hit.point.y});}
    for(let i=0;i<L.floors.length-1;i++){const a=L.floors[i][1],b=L.floors[i+1][0];ray.set(new THREE.Vector3((a+b)/2/PX,1,0),new THREE.Vector3(0,-1,0));assert.equal(ray.intersectObjects(meshes,false).length,0);probes.push({lo:a,hi:b,gap:true});}
    const solid=built.reduce((sum,s)=>sum+s.b-s.a,0);assert.equal(solid,L.floors.reduce((sum,[a,b])=>sum+b-a,0));
    all.push({n,built,probes,solidPx:solid});
  }
  output[version]=all;
}
const summary={};
for(const version of ['parent','candidate']){
 let wrong=0,wrongPx=0,count=0,solid=0,meshes=0,tris=0;let maxMeshes=0;
 const fingerprints=new Map();
 for(const h of output[version]){solid+=h.solidPx;meshes+=h.built.length;maxMeshes=Math.max(maxMeshes,h.built.length);for(const d of h.built){tris+=d.tris;assert.equal(d.size[0],512);assert.equal(d.size[1],512);if(fingerprints.has(d.kind)) assert.equal(fingerprints.get(d.kind),d.imageHash); else fingerprints.set(d.kind,d.imageHash);}for(const p of h.probes)if(!p.gap){count++;if(p.actual!==p.expected){wrong++;wrongPx+=p.hi-p.lo}}}
 summary[version]={wrong,count,wrongPx,wrongMetres:wrongPx/40,solidMetres:solid/40,meshes,tris,maxMeshes,actualFinishFingerprints:Object.fromEntries(fingerprints)};
}
assert.ok(summary.parent.wrong>0);assert.equal(summary.candidate.wrong,0);assert.equal(summary.parent.solidMetres,summary.candidate.solidMetres);
for(const [kind,hash]of Object.entries(summary.parent.actualFinishFingerprints))assert.equal(summary.candidate.actualFinishFingerprints[kind],hash);
writeFileSync('scene-results.json',JSON.stringify({summary,houses:output},null,2));console.log(JSON.stringify(summary,null,2));

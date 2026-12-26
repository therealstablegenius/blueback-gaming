import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const roots=[process.env.BASE_DIR||'baseline',process.env.CANDIDATE_DIR||'candidate'];
const floor='axiom0-casino/floor';
const THREE=await import(pathToFileURL(path.resolve(process.env.THREE_MODULE||roots[0]+'/'+floor+'/three.module.js')));
const files=roots.map(r=>fs.readFileSync(path.join(r,floor,'diesel.js'),'utf8'));
const start=s=>s.indexOf('// the loop: 24 stops');
const road=s=>s.indexOf('// the road surface:');
const block=s=>s.indexOf(s.includes('// Roadside lighting:')?'// Roadside lighting:':'// light poles and guardrail posts');
const end=s=>s.indexOf('/* ---------------- the stops:');
function make(s,detail){
  let seed=0x17ab9;
  const rnd=(a,b)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296};
  const scene=new THREE.Scene();
  const code=s.slice(start(s),road(s)).replace('export function','function')+s.slice(block(s),end(s))+'\nreturn {scene,pointAt,LOOP}';
  return new Function('THREE','scene','rnd','detail','M','clamp','wrap',code)(THREE,scene,rnd,detail,(color,o)=>new THREE.MeshStandardMaterial({color,...o}),THREE.MathUtils.clamp,a=>Math.atan2(Math.sin(a),Math.cos(a)));
}
const tri=g=>(g.index?.count??g.attributes.position.count)/3;
function matrix(mesh,i){const m=new THREE.Matrix4();mesh.getMatrixAt(i,m);return m}
function localBounds(mesh,i,inv){mesh.geometry.computeBoundingBox();return mesh.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(matrix(mesh,i)))}
const metrics=[];
test('only roadside lighting block changed; route, rig, controls and saves byte-exact',()=>{
  assert.equal(files[0].slice(0,block(files[0])),files[1].slice(0,block(files[1])));
  assert.equal(files[0].slice(end(files[0])),files[1].slice(end(files[1])));
  for(const f of ['diesel-core.js','diesel.html','diesel.css','phone-hud.js','kc-sky.js','bb-campaign.js','run-record.js'])assert.deepEqual(...roots.map(r=>fs.readFileSync(path.join(r,floor,f))));
});
for (const detail of [true,false])test('actual Three instance geometry: '+(detail?'high':'default/mobile'),()=>{
 const before=make(files[0],detail),after=make(files[1],detail);
 const [p0,t0]=before.scene.children,[p1,metal,lens,t1]=after.scene.children;
 assert.equal(before.LOOP,after.LOOP);assert.equal(before.scene.children.length,2);assert.equal(after.scene.children.length,4);
 assert.deepEqual(p0.instanceMatrix.array,p1.instanceMatrix.array);assert.deepEqual(t0.instanceMatrix.array,t1.instanceMatrix.array);
 assert.equal(p1.count,Math.ceil(after.LOOP/80)*2);assert.equal(metal.count,p1.count*2);assert.equal(lens.count,p1.count);
 assert.equal(metal.material,p1.material);assert.equal(metal.material.metalness,.7);assert.equal(lens.material.emissive.getHex(),0);assert.equal(metal.castShadow,false);assert.equal(lens.castShadow,false);
 let minPostArm=Infinity,minArmHousing=Infinity,minHousingLens=Infinity,minLensRoad=Infinity,maxLensRoad=0,tests=0;
 for(let i=0;i<p1.count;i++){
   const p=after.pointAt(Math.floor(i/2)*80);const side=i%2?1:-1;
   const center=new THREE.Vector3().setFromMatrixPosition(matrix(p1,i));const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.hdg);
   const inv=new THREE.Matrix4().compose(center,q,new THREE.Vector3(1,1,1)).invert();
   const a=localBounds(metal,i*2,inv),h=localBounds(metal,i*2+1,inv),l=localBounds(lens,i,inv);
   const pole=localBounds(p1,i,inv);
   assert(a.min.y<11 && a.max.y<11 && a.min.y>10);
   // Actual arm crosses pole centre in all rows, inside 6-sided cylinder.
   assert(a.min.x<-.095&&a.max.x>.095&&a.min.z<-.079&&a.max.z>.079);
   assert(a.intersectsBox(pole));assert(a.intersectsBox(h));assert(h.intersectsBox(l));
   assert(l.min.z>=h.min.z-1e-3 && l.max.z<=h.max.z+1e-3);
   assert(l.min.x>=h.min.x-1e-3 && l.max.x<=h.max.x+1e-3);
   assert(l.min.y<h.min.y && l.max.y>h.min.y);
   const w=new THREE.Vector3().setFromMatrixPosition(matrix(lens,i));
   const lateral=(w.x-p.x)*Math.cos(p.hdg)-(w.z-p.z)*Math.sin(p.hdg);
   assert(Math.abs(lateral-side*15.6)<.001);assert(Math.abs(lateral)<16);
   minPostArm=Math.min(minPostArm,Math.min(a.max.x,-a.min.x));
   minArmHousing=Math.min(minArmHousing,Math.min(a.max.x,h.max.x)-Math.max(a.min.x,h.min.x));
   minHousingLens=Math.min(minHousingLens, l.max.y-h.min.y);
   minLensRoad=Math.min(minLensRoad,l.min.y-.3);maxLensRoad=Math.max(maxLensRoad,l.min.y-.3);tests++;
 }
 const added=metal.count*tri(metal.geometry)+lens.count*tri(lens.geometry);
 metrics.push({quality:detail?'high':'default/mobile',loopMeters:after.LOOP,poles:p1.count,bareBefore:p1.count,bareAfter:0,contactProbes:tests*3,minimumArmCentreOverlapMeters:minPostArm,minimumArmHousingOverlapMeters:minArmHousing,minimumLensHousingOverlapMeters:minHousingLens,lensBottomAbovePavementMeters:[minLensRoad,maxLensRoad],fixtureBatches:2,addedTriangles:added,addedInstanceMatrixBytes:metal.instanceMatrix.array.byteLength+lens.instanceMatrix.array.byteLength,addedLights:0,addedTextures:0,treeInstances:t1.count});
});
test('deterministic actual table and truck core parity', async()=>{
 const mods=await Promise.all(roots.map(r=>import(pathToFileURL(path.resolve(r,floor,'diesel-core.js')))));
 const sample=m=>{const settlements=[];for(let p=0;p<24;p++)for(let steps=1;steps<=12;steps++)for(const correct of [false,true])settlements.push(m.settle(p,steps,correct));let seed=711;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const table=new m.Table([{name:'A',ai:true,color:1},{name:'B',ai:true,color:2}],rng);let turns=0;while(table.phase!=='win'&&turns++<300){table.roll();table.move(table.aiChoose());if(table.phase==='quiz')table.answer(table.aiAnswer());}return {settlements,turns,drivers:table.drivers,winner:table.winner,log:table.log};};
 assert.deepEqual(sample(mods[0]),sample(mods[1]));assert.equal(sample(mods[0]).settlements.length,576);assert(sample(mods[0]).winner);
});
test.after(()=>fs.writeFileSync(process.env.METRICS||'evidence/metrics.json',JSON.stringify(metrics,null,2)+'\n'));

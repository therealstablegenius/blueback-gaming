import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=resolve(process.env.PRISON_CANDIDATE||'after');
const parent=resolve(process.env.PRISON_PARENT||'before');
const THREE=await import(pathToFileURL(resolve(root,'three.module.js')));
const after=readFileSync(resolve(root,'prison-sim.js'),'utf8');
const before=readFileSync(resolve(parent,'prison-sim.js'),'utf8');
const functionCode=after.slice(after.indexOf('function basinGeometry('),after.indexOf('const basinGeo='));
const basin=new Function('THREE',functionCode+'\nreturn basinGeometry;')(THREE);
const marble=new THREE.MeshBasicMaterial({side:THREE.FrontSide});
for(const [tier,segments,n] of [['high',5,192],['medium',3,128],['low',2,96]]){
 test(tier+' geometry is closed, consistently oriented and nondegenerate',()=>{
   const g=basin(segments), pos=g.attributes.position;
   assert.equal(pos.count/3,n);const edges=new Map();
   const k=v=>v.toArray().map(n=>Math.round(n*1e6)).join(',');
   for(let i=0;i<pos.count;i+=3){
     const vs=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(pos,i+j));
     const cross=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0]));
     assert.ok(cross.length()>1e-7);
     for(let j=0;j<3;j++){const a=k(vs[j]),b=k(vs[(j+1)%3]);const key=[a,b].sort().join('|');const ent=edges.get(key)||[0,0];ent[0]++;ent[1]+=a<b?1:-1;edges.set(key,ent);}
   }
   for(const [count,winding] of edges.values()){assert.equal(count,2);assert.equal(winding,0);}
   g.computeBoundingBox();const v=g.boundingBox.getSize(new THREE.Vector3());
   assert.ok(Math.abs(v.x-.68)<1e-6 && Math.abs(v.z-.78)<1e-6 && Math.abs(v.y-.23)<1e-6);
   const mesh=new THREE.Mesh(g,marble);mesh.updateMatrixWorld();
   const ray=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,2,z),new THREE.Vector3(0,-1,0)).intersectObject(mesh)[0]?.point.y;
   assert.ok(Math.abs(ray(0,0)-.785)<1e-6);
   assert.ok(Math.abs(ray(.28,0)-.945)<1e-6);
   assert.ok(Math.abs(ray(0,.33)-.945)<1e-6);
   assert.equal(ray(.35,0),undefined);
   g.dispose();
 });
}
test('base, stem, basin, rim and faucet meet with no vertical gap',()=>{
  assert.match(after,/box\(dark,wx,\.034,wz,\.48,\.066,\.52,zone\)/);
  assert.match(after,/box\(steel,wx,\.391,wz,\.42,\.648,\.48,zone\)/);
  assert.match(after,/tube\(trim,wx-sgn\*\.27,1\.0925,wz,\.025,\.295/);
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
  near(.034-.066/2,.001);near(.034+.066/2,.391-.648/2);
  near(.391+.648/2,.715);near(1.0925-.295/2,.945);
  near(.945-.785,.16);
});
test('visual-only source diff restores all original behavior byte-for-byte',()=>{
 const start=after.indexOf('// Original rounded, recessed stainless basin.');
 const end=after.indexOf('function buildPrisonCell',start);
 let restored=after.slice(0,start)+after.slice(end);
 const a=restored.indexOf('  // Ground-supported sanitary fixture');
 const b=restored.indexOf('  tube(trim,wx-sgn*.27',a);
 const oldA=before.indexOf('  // Small wall wash basin');
 const oldB=before.indexOf('  tube(trim,wx-sgn*.27',oldA);
 restored=restored.slice(0,a)+before.slice(oldA,oldB)+restored.slice(b);
 restored=restored.replace('1.0925,wz,.025,.295','1.11,wz,.025,.26').replace('basinGeo.dispose();\nflush();','flush();');
 assert.equal(restored,before);
});
test('existing footprint, three material batches, same six instanced locations; tier budget bounded',()=>{
 assert.match(after,/const wx=cellCenterX-sgn\*2\.05,wz=zCenter\+2\.15;/);
 assert.match(after,/const cells=\[\],cellRowsZ=\[-13,-4,5\]/);
 assert.match(after,/basinGeometry\(high\?5:low\?2:3\)/);
 assert.match(after,/batch\(basinGeo,steel,wx,0,wz,1,1,1,0,0,0,zone\)/);
 assert.match(after,/contact\(wx,wz,\.78,\.88\)/);
 assert.match(after,/basinGeo.dispose\(\);\nflush\(\);/);
 assert.ok(6*(192+2*12+64+2)<1800);
});

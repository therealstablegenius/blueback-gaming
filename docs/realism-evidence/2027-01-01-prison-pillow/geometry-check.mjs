import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from './base/three.module.js';
const base=fs.readFileSync('base/prison-sim.js','utf8');
const candidate=fs.readFileSync('candidate/prison-sim.js','utf8');
const start='// Original soft pillow:', end='// Static batching by material';
const block=candidate.slice(candidate.indexOf(start),candidate.indexOf(end));
const oldCall='box(fabric,bx,.80,bz-.91,1.02,.17,.46,zone);';
const newCall='batch(pillowGeo,fabric,bx,.80,bz-.91,1.02,.17,.46,0,0,0,zone);';
assert.equal(candidate.replace(block,'').replace(newCall,oldCall).replace('flush();pillowGeo.dispose();','flush();'),base,'all non-pillow bytes unchanged');
assert.equal((candidate.match(/batch\(pillowGeo,/g)||[]).length,1);
const negative=process.argv.includes('--negative');
const tests=[];
const eps=2e-6;
function near(a,b){assert(Math.abs(a-b)<eps,`${a} != ${b}`);}
for(const [tier,segments] of [['low',16],['medium',20],['high',24]]){
  const geo=negative?new THREE.BoxGeometry(1,1,1):vm.runInNewContext(block+'\npillowGeo;',{
    THREE, Math, high:tier==='high',low:tier==='low'
  });
  geo.computeBoundingBox();
  const pos=geo.attributes.position,norm=geo.attributes.normal,index=geo.index;
  const tri=index.count/3,edges=new Map(),v=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),normal=new THREE.Vector3(),cent=new THREE.Vector3();
  let minArea=Infinity,volume=0;
  for(let i=0;i<index.count;i+=3){
    const [a,b,c]=[index.getX(i),index.getX(i+1),index.getX(i+2)];
    v.fromBufferAttribute(pos,a);u.fromBufferAttribute(pos,b);w.fromBufferAttribute(pos,c);
    cent.copy(v).add(u).add(w).multiplyScalar(1/3);
    normal.copy(u).sub(v).cross(w.clone().sub(v));
    minArea=Math.min(minArea,normal.length()/2);
    assert(normal.dot(cent)>0,'outward faces');
    volume+=v.dot(u.clone().cross(w))/6;
    for(const [j,k] of [[a,b],[b,c],[c,a]]){const key=[Math.min(j,k),Math.max(j,k)].join(':');edges.set(key,(edges.get(key)||0)+1);}
  }
  assert([...edges.values()].every(n=>n===2),'closed indexed manifold');
  assert(minArea>1e-6 && volume>0 && volume<.9,'nondegenerate, softer than full cube');
  for(let i=0;i<norm.count;i++){normal.fromBufferAttribute(norm,i);near(normal.length(),1);}
  assert.equal(tri,10*segments);
  const corners=[];
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);if(Math.abs(v.x)>.49&&Math.abs(v.z)>.49)corners.push(v.clone());}
  assert.equal(corners.length,0,'no sharp plan corners');
  let support=0;
  for(const side of [-1,1])for(const zCenter of [-13,-4,5]){
    const bx=-side*12.6,bz=zCenter-1.6;
    const pillow=geo.boundingBox.clone().applyMatrix4(new THREE.Matrix4().makeScale(1.02,.17,.46)).translate(new THREE.Vector3(bx,.80,bz-.91));
    const old=new THREE.Box3(new THREE.Vector3(bx-.51,.715,bz-1.14),new THREE.Vector3(bx+.51,.885,bz-.68));
    assert(pillow.min.distanceTo(old.min)<eps&&pillow.max.distanceTo(old.max)<eps);
    const mattress=new THREE.Box3(new THREE.Vector3(bx-.65,.56,bz-1.23),new THREE.Vector3(bx+.65,.74,bz+1.23));
    assert(pillow.intersectsBox(mattress));
    near(mattress.max.y-pillow.min.y,.025);
    near(pillow.max.y,.885);
    const lower=new THREE.Vector3(bx,.715,bz-.91);
    assert(mattress.containsPoint(lower),'flat underside resting inside mattress');
    support++;
  }
  tests.push({tier,segments,oldTrianglesEach:12,newTrianglesEach:tri,pillows:support,addedTriangles:6*(tri-12),faceCount:tri,edgeCount:edges.size,vertices:pos.count,minNormalizedTriangleArea:minArea,normalizedVolume:volume,boxCornersRemoved:8,oldAndNewDimensionsM:[1.02,.17,.46],contactOverlapM:.025,newMaterials:0,newTextures:0});
}
console.log(JSON.stringify({pass:true,tests,isolation:'Exact source equality outside pillow model, existing prop call and post-batch disposal.',baselineBoxTriangles:12},null,2));

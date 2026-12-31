import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from './base/three.module.js';
const base=fs.readFileSync('base/prison-sim.js','utf8'), cand=fs.readFileSync('candidate/prison-sim.js','utf8');
const shelf='  box(steel,wx,1.42,zCenter+.95,.60,.09,1.25,zone);';
const end='  box(concreteMat,frontX,2.1,zCenter-1.7,.35,4.2,3.4,zone);';
function section(s){return s.slice(s.indexOf(shelf),s.indexOf(end,s.indexOf(shelf)))}
assert.equal(cand.replace(section(cand),section(base)),base);
const results=[];
for(const side of [-1,1])for(const zCenter of [-13,-4,5]){
  function parts(src){
    const shapes=[], wx=-side*13.05;
    const make=(x,y,z,w,h,d,rot=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateZ(rot);g.translate(x,y,z);g.computeBoundingBox();shapes.push({x,y,z,w,h,d,rot,bb:g.boundingBox});g.dispose()};
    vm.runInNewContext(section(src),{sgn:side,zCenter,wx,Math,steel:1,zone:'cell',boxGeo:1,box:(_m,...args)=>make(...args.slice(0,6)),batch:(_g,_m,...args)=>make(...args.slice(0,6),args[8])});
    return shapes;
  }
  const old=parts(base),newP=parts(cand),near=(a,b)=>Math.abs(a-b)<2e-6;
  assert.equal(old.length,1);assert.equal(newP.length,7);assert.deepEqual(newP[0],old[0]);
  const shelfBounds=old[0].bb, wall=-side*13.7,
   beforeGap=side===1?shelfBounds.min.x-wall:wall-shelfBounds.max.x;
  assert(near(beforeGap,.35));
  for(let i=1;i<7;i+=3){
    const [plate,rail,diagonal]=newP.slice(i,i+3);
    assert(plate.bb.min.x<wall && plate.bb.max.x>wall);
    assert(near(rail.bb.max.y,shelfBounds.min.y));
    assert(rail.bb.min.x<shelfBounds.max.x&&rail.bb.max.x>shelfBounds.min.x);
    assert(rail.bb.intersectsBox(plate.bb));assert(diagonal.bb.intersectsBox(plate.bb));assert(diagonal.bb.intersectsBox(rail.bb));
    assert(rail.bb.min.z>=shelfBounds.min.z&&rail.bb.max.z<=shelfBounds.max.z);
    assert(side===1?rail.bb.max.x<shelfBounds.max.x:rail.bb.min.x>shelfBounds.min.x);
    // Exact centerline endpoints of diagonal penetrate plate and rail.
    const p=new THREE.Vector3(diagonal.x,diagonal.y,diagonal.z), v=new THREE.Vector3(Math.cos(diagonal.rot),Math.sin(diagonal.rot),0).multiplyScalar(diagonal.w/2);
    let a=p.clone().sub(v),b=p.clone().add(v);
    // Lower point is wall-side, and upper is shelf-side.
    assert(plate.bb.containsPoint(a));assert(rail.bb.containsPoint(b));
  }
  results.push({side,zCenter,oldSolids:1,newSolids:7,oldWallGapM:beforeGap,newWallGapM:0,undersideGapM:Math.abs(newP[2].bb.max.y-shelfBounds.min.y),addedTriangles:72});
}
console.log(JSON.stringify({pass:true,checks:results,exactSourceDelta:'one decorative shelf block; all remaining bytes unchanged',totalAddedTriangles:432,newMaterials:0,newTextures:0},null,2));

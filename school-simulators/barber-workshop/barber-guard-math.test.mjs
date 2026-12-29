import test from 'node:test';
import assert from 'node:assert/strict';
import {clipPose,surface,angles} from './barber-chair-model.js';
import {TUFT_HEIGHTS,CUTTER_FACE_OFFSET} from './barber-chair-core.js';
// Deliberately small analytic adapter for this function only. This is not Three nor a renderer.
// Retain basis vectors rather than pretending to simulate the real quaternion implementation.
class V {
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}
 dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}
 addScaledVector(v,k){this.x+=v.x*k;this.y+=v.y*k;this.z+=v.z*k;return this;}
 normalize(){const k=Math.hypot(this.x,this.y,this.z);this.x/=k;this.y/=k;this.z/=k;return this;}
 crossVectors(a,b){[this.x,this.y,this.z]=[a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x];return this;}
}
class M{makeBasis(x,y,z){this.axes=[x,y,z];return this;}}
class Q{setFromRotationMatrix(m){this.axes=m.axes;return this;}}
const T={Vector3:V,Matrix4:M,Quaternion:Q};
const sub=(a,b)=>new V(a.x-b.x,a.y-b.y,a.z-b.z);
const norm=v=>Math.hypot(v.x,v.y,v.z);
test('actual authored pose: 720 grade/patch combinations and proper orthonormal basis',()=>{
 let n=0,maxError=0,maxBasis=0;
 for(let grade=1;grade<=3;grade++)for(let z=0;z<5;z++)for(let r=0;r<4;r++)for(let c=0;c<12;c++){
  const p=(c+.5)*100/12,[theta,phi]=angles(z,p/100,(r+.5)/4);
  const surf=surface(T,theta,phi),pose=clipPose(T,z,p,r,grade);
  const [x,y,w]=pose.quaternion.axes;
  const intended=surf.p.addScaledVector(surf.normal,TUFT_HEIGHTS[grade]);
  const residual=norm(sub(pose.position.addScaledVector(y,-CUTTER_FACE_OFFSET),intended));
  const orth=Math.max(Math.abs(norm(x)-1),Math.abs(norm(y)-1),Math.abs(norm(w)-1),Math.abs(x.dot(y)),Math.abs(y.dot(w)),Math.abs(w.dot(x)),Math.abs(new V().crossVectors(x,y).dot(w)-1));
  assert(residual<1e-12);assert(orth<1e-12);assert(norm(sub(y,surf.normal))<1e-12);
  maxError=Math.max(maxError,residual);maxBasis=Math.max(maxBasis,orth);n++;
 }
 assert.equal(n,720);console.log(JSON.stringify({cases:n,maxClearanceResidual:maxError,maxBasisResidual:maxBasis}));
});

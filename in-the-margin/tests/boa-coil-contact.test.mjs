// Geometry regression for the existing, fictional canopy boa asset.
// No terrain changes, live feeds, geographic additions or imported assets.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as T from '../game/js/three.module.js';
import {MandingoJungleSerpents} from '../game/js/range-serpents.js';

const field={sample:(x,z)=>12+Math.sin(x/120)*4+Math.cos(z/190)*3};
const player=()=>({pos:new T.Vector3(1200,50,1200),vel:new T.Vector3(),stamina:100});
const instantiate=(Cls)=>new Cls(new T.Scene(),field);
const matrix=(mesh,i)=>{const m=new T.Matrix4();mesh.getMatrixAt(i,m);return m};
const coil=(b,t,e)=>{const a=t*Math.PI*5.5+e*.65+b.phase;
  const r=b.coilRadius*(.45+.55*Math.sin(t*Math.PI));
  return new T.Vector3(b.x+Math.cos(a)*r,b.y-t*3.8+Math.sin(e*1.8+t*6)*.25,b.z+Math.sin(a)*r);
};
// Conservative containment: the 12-sided tapered cylinder's inscribed radius
// is smaller than its actual polygon. Local Z is the longitudinal axis.
function clearance(mesh,i,p){
  const q=p.clone().applyMatrix4(matrix(mesh,i).invert());
  const {height,radiusTop,radiusBottom,radialSegments}=mesh.geometry.parameters;
  const r=radiusBottom+(radiusTop-radiusBottom)*(q.z/height+.5);
  const axial=height/2-Math.abs(q.z),radial=r*Math.cos(Math.PI/radialSegments)-Math.hypot(q.x,q.y);
  return Math.min(axial,radial);
}
const times=[0,.13,.5,1.25,2.5,4.2,7.8,11.6,17,23,36,53];
function survey(Cls){
  const s=instantiate(Cls);let joints=0,missing=0,min=Infinity,maxSpan=0,minSpan=Infinity;
  const p=player();
  for(const elapsed of times){
    s.update(1/60,elapsed,p);
    for(const [bIdx,b] of s.canopyBoas.entries()){
      for(let j=0;j<s.boaSegs-1;j++){
        const w=coil(b,(j+.5)/s.boaSegs,elapsed),i=bIdx*s.boaSegs+j;
        const margin=Math.min(clearance(s.boaBodyInstanced,i,w),clearance(s.boaBodyInstanced,i+1,w));
        min=Math.min(min,margin);joints++;if(margin<0)missing++;
      }
      for(let j=0;j<s.boaSegs;j++){
        const a=matrix(s.boaBodyInstanced,bIdx*s.boaSegs+j),span=.65*Math.hypot(a.elements[8],a.elements[9],a.elements[10]);
        minSpan=Math.min(minSpan,span);maxSpan=Math.max(maxSpan,span);
      }
    }
  }
  const triangles=s.boaBodyInstanced.geometry.index.count/3*s.boaBodyInstanced.count+s.boaHeadInstanced.geometry.index.count/3*s.boaHeadInstanced.count;
  return {joints,missing,minConservativeLocalClearance:min,minSpan,maxSpan,triangles,
    bodyInstances:s.boaBodyInstanced.count,headInstances:s.boaHeadInstanced.count,
    draws:2};
}
const candidate=survey(MandingoJungleSerpents);
console.log('CANDIDATE',JSON.stringify(candidate));
test('all 3,240 shared coil knots are inside both actual adjacent cylinders',()=>{
  assert.equal(candidate.joints,3240);assert.equal(candidate.missing,0);
  assert.ok(candidate.minConservativeLocalClearance>0.005);
  assert.equal(candidate.bodyInstances,280);assert.equal(candidate.headInstances,10);
});
if(process.env.BOA_BASELINE_ROOT){
  const base=await import(pathToFileURL(resolve(process.env.BOA_BASELINE_ROOT,'in-the-margin/game/js/range-serpents.js')));
  const before=survey(base.MandingoJungleSerpents);
  console.log('BASELINE',JSON.stringify(before));
  test('exact baseline reproduces disconnected coils; instance and triangle budgets stay equal',()=>{
    assert.ok(before.missing>0);assert.equal(candidate.triangles,before.triangles);
    assert.equal(candidate.draws,before.draws);assert.equal(candidate.bodyInstances,before.bodyInstances);
    assert.equal(candidate.headInstances,before.headInstances);
  });
  test('same head poses, all python transforms, player state, animal counts and coil data',()=>{
    const a=instantiate(base.MandingoJungleSerpents),b=instantiate(MandingoJungleSerpents),p=player(),q=player();
    for(const elapsed of times){
      a.update(1/60,elapsed,p);b.update(1/60,elapsed,q);
      for(const key of ['boaHeadInstanced','pythonBodyInstanced','pythonHeadInstanced','pythonTongueInstanced']){
        assert.deepEqual(a[key].instanceMatrix.array,b[key].instanceMatrix.array,key+' '+elapsed);
      }
      assert.deepEqual(a.serpents,b.serpents);assert.deepEqual(a.canopyBoas,b.canopyBoas);
      assert.deepEqual(p,q);
    }
  });
}

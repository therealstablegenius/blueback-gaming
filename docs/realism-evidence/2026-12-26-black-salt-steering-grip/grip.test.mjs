import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const roots = ['baseline','candidate'];
const prefix = '../'; 
globalThis.location = {search:'?quality=low'};
globalThis.matchMedia = () => ({matches:false});
const path = (root,file) => new URL(prefix+root+'/axiom0-casino/floor/'+file, import.meta.url);
const source = roots.map(r=>readFileSync(path(r,'black-salt.js'),'utf8'));
const THREE = await import(path('baseline','three.module.js'));
const N = await import(path('baseline','noir-models.js'));
const {initSteeringGrips,steerHands} = new Function('THREE','V',source[1].slice(source[1].indexOf('const gripInverse'),source[1].indexOf('let gaze = null;'))+'\nreturn {initSteeringGrips,steerHands};')(THREE,THREE.Vector3);
const oldUpdate = new Function('u',source[0].match(/u\.hands\.forEach\(\(h, i\) => \{ h\.position\.y = [^;]+; \}\);/)[0]);
const V=THREE.Vector3;
const round = n=>Math.round(n*1e6)/1e6;
const metrics = {baseline:{},candidate:{}};
function run(mode) {
  const room=N.cab(),u=room.userData;
  const rim=u.wheel.children.find(o=>o.geometry.type==='TorusGeometry'), R=rim.geometry.parameters.radius, r=rim.geometry.parameters.tube;
  if(mode==='candidate') initSteeringGrips(u);
  let failures=0, min=Infinity,max=-Infinity, gripDrift=0,maxSleeveError=0,maxWristError=0,maxElbowShift=0, maxAngleError=0, poses=0;
  const originalLengths = u.hands.map(h=>h.children.at(-1).geometry.parameters.height);
  room.position.set(12,0,-90);room.rotation.y=.41;
  const first = [];
  for(let i=0;i<=140;i++){
    const a=-.7+i*.01;u.wheel.rotation.z=a;
    mode==='candidate'?steerHands(u):oldUpdate(u);room.updateMatrixWorld(true);
    u.hands.forEach((hand,j)=>{
      const palm=hand.children[0], sleeve=hand.children.at(-1), q=palm.geometry.attributes.position;
      const center = u.wheel.worldToLocal(palm.getWorldPosition(new V()));
      if(i===0) first[j]=center.clone();
      gripDrift=Math.max(gripDrift,center.distanceTo(first[j]));
      const expected=new V((j?1:-1)*R,0,r+.039);
      maxAngleError=Math.max(maxAngleError,Math.abs(Math.atan2(center.y,center.x)-Math.atan2(expected.y,expected.x))>Math.PI?2*Math.PI-Math.abs(Math.atan2(center.y,center.x)-Math.atan2(expected.y,expected.x)):Math.abs(Math.atan2(center.y,center.x)-Math.atan2(expected.y,expected.x)));
      // Signed distance of the actual ellipsoid mesh vertices to the analytic torus tube.
      let signed=Infinity;
      for(let k=0;k<q.count;k++){
        const p=u.wheel.worldToLocal(palm.localToWorld(new V().fromBufferAttribute(q,k)));
        signed=Math.min(signed,Math.hypot(Math.hypot(p.x,p.y)-R,p.z)-r);
      }
      if(signed>0.001)failures++;
      min=Math.min(min,signed);max=Math.max(max,signed);poses++;
      const l=originalLengths[j];
      const wrist = sleeve.localToWorld(new V(0,-l/2,0)), elbow=sleeve.localToWorld(new V(0,l/2,0));
      maxSleeveError=Math.max(maxSleeveError,Math.abs(wrist.distanceTo(elbow)-l));
      maxWristError=Math.max(maxWristError,wrist.distanceTo(hand.localToWorld(new V(0,-.03,.02))));
      if(mode==='candidate') maxElbowShift=Math.max(maxElbowShift,elbow.distanceTo(room.localToWorld(u.steeringGrips[j].elbow.clone())));
    });
  }
  let meshes=0,tris=0;room.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
  u.hands[0].visible=false; if(mode==='candidate')steerHands(u);assert.equal(u.hands[0].visible,false);
  return {poses,failures,minSignedVertexM:round(min),maxSignedVertexM:round(max),maxRimLocalDriftM:round(gripDrift),maxAngleErrorRad:round(maxAngleError),maxSleeveLengthErrorM:round(maxSleeveError),maxWristGapM:round(maxWristError),maxElbowReferenceOffsetM:round(maxElbowShift),meshCount:meshes,triangles:tris,originalLengths:originalLengths.map(round),rimRadiusM:R,rimTubeM:r};
}
test('Black Salt actual cab: palm contact and fixed sleeves through all 141 wheel angles',()=>{
  metrics.baseline=run('baseline');metrics.candidate=run('candidate');
  console.log(JSON.stringify(metrics));
  assert.ok(metrics.baseline.failures>0);
  assert.equal(metrics.candidate.failures,0);
  assert.ok(metrics.candidate.maxRimLocalDriftM < 1e-5);
  assert.ok(metrics.candidate.maxWristGapM < 1e-5);
  assert.ok(metrics.candidate.maxSleeveLengthErrorM<1e-5);
  assert.equal(metrics.candidate.meshCount,metrics.baseline.meshCount);
  assert.equal(metrics.candidate.triangles,metrics.baseline.triangles);
});
test('only Black Salt steering visualization changes; all authored stages and story rules intact',()=>{
  const c=source[1].slice(0,source[1].indexOf('// Black Salt only:'))+source[1].slice(source[1].indexOf('let gaze = null;'));
  assert.equal(c.replace('steerHands(u);','u.hands.forEach((h, i) => { h.position.y = 1.71 + (i ? 1 : -1) * u.wheel.rotation.z * 0.13; });').replace('const r = N.cab(o); initSteeringGrips(r.userData); const l =','const r = N.cab(o), l ='),source[0]);
  for(const f of ['salt-core.js','noir-models.js','black-salt.html','black-salt.css','story-kit.js','walk-kit.js'])assert.deepEqual(readFileSync(path('baseline',f)),readFileSync(path('candidate',f)));
  assert.match(source[1],/for \(const h of u\.hands\) h\.visible = false/);
  assert.match(source[1],/const CH = \[A, B, D\]\[PART - 1\]/);
});

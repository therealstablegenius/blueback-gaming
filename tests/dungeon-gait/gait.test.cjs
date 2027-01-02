const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(process.env.DUNGEON_CANDIDATE||'candidate/dungeon-chamber.js','utf8');
const baseline=fs.readFileSync(process.env.DUNGEON_BASELINE||'baseline/dungeon-chamber.js','utf8');
const begin='// Original, presentation-only sagittal two-link IK.';
const end='const lantern = new THREE.PointLight';
const a=source.indexOf(begin),b=source.indexOf(end),ba=baseline.indexOf('let gait=0;function pose(distance)'),bb=baseline.indexOf(end);
assert(a>=0&&b>a&&ba>=0&&bb>ba);
function createModel(s,reduced=false){
 const body={position:{y:.91}},limbs=[-1,1].map(side=>({side,...Object.fromEntries(['hip','knee','ankle','foot','shoulder','elbow'].map(k=>[k,{rotation:{x:0}}]))}));
 const box={body,limbs,reduced:{matches:reduced},Math};vm.createContext(box);
 const start=s.includes(begin)?s.indexOf(begin):s.indexOf('let gait=0;function pose(distance)');
 vm.runInContext(s.slice(start,s.indexOf(end))+';globalThis.go=pose;'+(s.includes(begin)?'globalThis.target=strideTarget;globalThis.angle=legAngles;':''),box);
 const state=()=>limbs.map(l=>{const h=l.hip.rotation.x,k=l.knee.rotation.x,f=s.includes(begin)?l.ankle.rotation.x:l.foot.rotation.x;
  return {sole:body.position.y-.42*Math.cos(h)-.4*Math.cos(h+k)-.08-(s.includes(begin)?0:.065*Math.sin(h+k)),z:-.42*Math.sin(h)-.4*Math.sin(h+k)+(s.includes(begin)?.065:.065*Math.cos(h+k)),footAngle:h+k+f,knee:k};});
 return {box,state,body,limbs};
}
test('only the pose block and one new ankle pivot differ; movement and quest source unchanged',()=>{
 const adapted=source.slice(0,a).replace('const ankle=pivot(knee,0,-.40,0);const foot=part(ankle,sphere,leather,0,0,.065,.082,.08,.155);','const foot=part(knee,sphere,leather,0,-.40,.065,.082,.08,.155);').replace('hip,knee,ankle,foot','hip,knee,foot');
 assert.equal(adapted,baseline.slice(0,ba));
 assert.equal(source.slice(b),baseline.slice(bb));
});
test('native planar reconstruction: one grounded foot, no penetration, fixed level soles over both gait cycles',()=>{
 for(const reduced of [false,true]){
  const candidate=createModel(source,reduced), original=createModel(baseline,reduced);
  let maxBaselineLowest=0,maxSwing=0,maxCandidateLowest=0;
  for(let i=0;i<2100;i++){
   candidate.box.go(.001);original.box.go(.001);
   const c=candidate.state(),o=original.state();
   assert(c.every(f=>Number.isFinite(f.sole)&&f.sole>=-1e-10&&Math.abs(f.footAngle)<1e-10&&f.knee>=0));
   const lo=Math.min(...c.map(x=>x.sole));
   assert(Math.abs(lo)<1e-10);
   maxBaselineLowest=Math.max(maxBaselineLowest,Math.min(...o.map(x=>x.sole)));
   maxCandidateLowest=Math.max(maxCandidateLowest,lo);maxSwing=Math.max(maxSwing,...c.map(f=>f.sole));
  }
  assert(maxBaselineLowest>.02);assert(maxSwing>.119);
  candidate.box.go(0);assert(candidate.state().every(f=>Math.abs(f.sole)<1e-10));
  console.log({reduced,maxBaselineLowest,maxCandidateLowest,maxSwing,idle:candidate.state()[0].sole});
 }
});
test('stance target cancels equal straight-line root travel, swing ends converge without teleporting',()=>{
 const {box}=createModel(source);let maxDrift=0;
 for(let i=0;i<599;i++){
  const p=i/1000,t=box.target(p),u=box.target(p+.001);
  assert.equal(t.stance,true);assert.equal(u.stance,true);
  maxDrift=Math.max(maxDrift,Math.abs((u.z-t.z)+.00105));
 }
 assert(maxDrift<1e-12);
 const prev=box.target(.6-1e-8),swing=box.target(.6),last=box.target(1-1e-8),first=box.target(0);
 assert(Math.abs(prev.z-swing.z)<1e-7);assert(Math.abs(last.z-first.z)<1e-7);assert(Math.abs(last.y-first.y)<1e-10);
 console.log({maxStanceSlipPerStep:maxDrift});
});
test('real reconstruction responds to both irregular step increments and stationary reset',()=>{
 const m=createModel(source);for(let i=0;i<1000;i++){m.box.go([.002,.05,.1,.23,.41][i%5]);const f=m.state();
 assert(f.every(x=>Number.isFinite(x.sole)&&x.sole>=-1e-9));assert(Math.min(...f.map(x=>x.sole))<1e-9);}
 m.box.go(0);assert(m.state().every(x=>Math.abs(x.sole)<1e-10));
});

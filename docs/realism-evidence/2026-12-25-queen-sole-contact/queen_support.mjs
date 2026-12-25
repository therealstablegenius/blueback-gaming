import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
// Run node --test queen_support.mjs from a pair containing parent/ and candidate/,
// or PAIR_ROOT=/path/to/pair node --test queen_support.mjs.
const pair=resolve(process.env.PAIR_ROOT||'.');
globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
const modules={};
for(const name of ['parent','candidate']){
 const floor=resolve(pair,name,'axiom0-casino/floor');
 modules[name]={T:await import(pathToFileURL(resolve(floor,'three.module.js'))),QueenRig:(await import(pathToFileURL(resolve(floor,'queen-rig.js')))).QueenRig};
}
function rig(name,low){const {QueenRig}=modules[name],r=new QueenRig({low});r.root.position.set(2,3,4);r.root.rotation.y=.71;return r}
function support(name,r){const {T}=modules[name],v=new T.Vector3(),inv=new T.Matrix4();r.root.updateMatrixWorld(true);inv.copy(r.root.matrixWorld).invert();return [r.anL,r.anR].map(an=>{const sole=an.children.find(m=>m.material===r.m.sole);const p=sole.geometry.attributes.position;let min=Infinity;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(sole.matrixWorld).applyMatrix4(inv);min=Math.min(min,v.y)}return min})}
const speeds=[0,1.7,3.4,6.6,8],profiles=[false,true];
for(const low of profiles)test(`support contacts on ${low?'low':'default'} tier`,()=>{
 const stats={parent:{n:0,fail:0,maxAbs:0,min:Infinity,max:-Infinity},candidate:{n:0,fail:0,maxAbs:0,min:Infinity,max:-Infinity}};let worst={abs:0};
 for(const speed of speeds)for(const dt of [1/120,1/60,1/30]) {
  const rigs=Object.fromEntries(['parent','candidate'].map(n=>[n,rig(n,low)])),frames=Math.round(dt===1/120?600:5/dt),warm=Math.round(1/dt);
  for(let i=0;i<frames;i++){
   for(const name of ['parent','candidate']){
    const r=rigs[name];r.update(dt,{speed,state:'run',groundContact:true,aim:false});
    if(i<warm)continue;
    const gap=Math.min(...support(name,r)),s=stats[name];s.n++;s.fail+=Math.abs(gap)>.005?1:0;s.maxAbs=Math.max(s.maxAbs,Math.abs(gap));s.min=Math.min(s.min,gap);s.max=Math.max(s.max,gap);
    if(name==='parent'&&speed===6.6&&dt===1/120&&Math.abs(gap)>worst.abs)worst={abs:Math.abs(gap),gap,frames:i+1,speed,dt};
    assert.deepEqual(r.root.position.toArray(),[2,3,4]);assert.equal(r.root.rotation.y,.71);
   }
  }
 }
 console.log(JSON.stringify({low,stats,worst}));assert.ok(stats.parent.fail>0);assert.equal(stats.candidate.fail,0);assert.ok(stats.candidate.maxAbs<1e-9);
});
for(const low of profiles)test(`non-ground poses preserve original transform and geometry (${low?'low':'default'})`,()=>{
 const a=rig('parent',low),b=rig('candidate',low);
 const names=['hips','spine','chest','head','hipL','hipR','knL','knR','shL','shR','elL','elR','anL','anR'];
 const geometry=r=>{const counts=[];r.root.traverse(o=>{if(o.isMesh)counts.push([o.geometry.attributes.position.count,o.geometry.index?.count,o.count??1])});return counts};
 assert.deepEqual(geometry(a),geometry(b));
 const states=['run','air','fall','glide','hook','climb','ride','vault','slide','roll'];
 // Previous grounded correction must not leak into the nominal animation filter.
 for(let i=0;i<120;i++){const s={state:'run',speed:6.6,groundContact:true};a.update(1/60,s);b.update(1/60,s);}
 for(const state of states)for(let j=0;j<90;j++){
  const s={state,speed:6.6,groundContact:false,k:j/90,aim:j%2===0,pitch:.23};a.update(1/60,s);b.update(1/60,s);
  for(const key of names){assert.deepEqual(a[key].position.toArray(),b[key].position.toArray(),key+' '+state);assert.deepEqual(a[key].rotation.toArray(),b[key].rotation.toArray(),key+' '+state);}
 }
 // Wall-running/lane idle never opt into the constraint; malformed flag true
 // cannot seat a discrete non-run state.
 for(const state of states.filter(x=>x!=='run')){const s={state,speed:4,groundContact:true,k:.5};a.update(1/60,s);b.update(1/60,s);assert.equal(a.hips.position.y,b.hips.position.y);}
 // Grounding changes the visual pelvis only; maximum correction <= 12 cm.
 for(let j=0;j<120;j++){const s={state:'run',speed:5,groundContact:true};a.update(1/60,s);b.update(1/60,s);assert.ok(Math.abs(a.hips.position.y-b.hips.position.y)<=.1200000001);}
});
test('caller scope: exact two grounded call-site changes, no rules or gear change',()=>{
 const path='axiom0-casino/floor/queen.js',a=readFileSync(resolve(pair,'parent',path),'utf8'),b=readFileSync(resolve(pair,'candidate',path),'utf8');
 assert.equal(b.replace("groundContact: state === 'run' && !!p.ground && !(p.wall > 0), ",'').replace('groundContact: true, ',''),a);
 for(const file of ['queen-core.js','queen-gear.js'])assert.equal(readFileSync(resolve(pair,'parent','axiom0-casino/floor',file),'utf8'),readFileSync(resolve(pair,'candidate','axiom0-casino/floor',file),'utf8'));
});

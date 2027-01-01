/** Howard Mall: exact parent and candidate instance geometry, not a reimplemented renderer. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from '../../node_modules/three/build/three.module.js';
import * as M from '../../axiom0-casino/floor/howard-mall-core.js';
import { HowardShift, inView } from '../../axiom0-casino/floor/howard-shift.js';
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
const { boxes } = await import('../../axiom0-casino/floor/walk-kit.js');
const parentPath=process.argv[2], candidatePath=process.argv[3]||'axiom0-casino/floor/howard-mall.js';
const original=fs.readFileSync(parentPath,'utf8'), candidate=fs.readFileSync(candidatePath,'utf8');
const hash=s=>execFileSync('git',['hash-object','--stdin'],{input:s,encoding:'utf8'}).trim();
assert.equal(hash(original),'f310e6af529270fa3325665eafc2baf6518825e1');
const tol=0.00003, eq=(a,b)=>Math.abs(a-b)<tol;
const dimensions=(r,a)=>a.every((v,i)=>eq(r.s[i],v));
const expected={old:[.4,.3,.42],base:[.31,.04,.36],stem:[.1,.106,.15],housing:[.12,.15,.27],screen:[.011,.12,.218],top:[.85,.06,3.3]};
const terminalKinds=['old','base','stem','housing','screen'];
const overlap=(a,b,i)=>Math.min(a.max[i],b.max[i])-Math.max(a.min[i],b.min[i]);
function build(source,low){
  const start=source.indexOf('const fine = item'),end=source.indexOf('for (const z of [5, -len - 5])');
  assert.ok(start>=0&&end>start);
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xeee,26,120);
  const std=(color,roughness=.85,more={})=>new THREE.MeshStandardMaterial({color,roughness,...more});
  const eye={x:0,y:1.7,z:-4,pitch:0,dx:0,dz:-1};
  const raw=new Function('THREE','M','LOW','scene','std','boxes','eye',
    source.slice(start,end)+'\nreturn { A,B,C,L,G,S1,P,stoneBase,plaster,fascia,fixture,cells,stock,cullCells,dark };')
    (THREE,M,low,scene,std,boxes,eye);
  const data=[],m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
  for(const mesh of raw.cells){
    assert.equal(mesh.geometry.index.count,36);
    for(let i=0;i<mesh.instanceMatrix.count;i++){
      mesh.getMatrixAt(i,m);m.decompose(p,q,s);
      assert.ok([...p.toArray(),...s.toArray()].every(Number.isFinite));
      const center=p.toArray(),size=s.toArray();
      data.push({p:center,s:size,min:center.map((v,j)=>v-size[j]/2),max:center.map((v,j)=>v+size[j]/2),
        color:mesh.material.color.getHex(),base:i<(mesh.userData.mallDetail?.base??mesh.instanceMatrix.count),
        roughness:mesh.material.roughness,metalness:mesh.material.metalness});
    }
  }
  const parts=Object.fromEntries(Object.entries(expected).map(([name,dim])=>[name,data.filter(r=>dimensions(r,dim))]));
  const matches=(name,side,z)=>parts[name].filter(r=>Math.sign(r.p[0])===side&&eq(r.p[2],z));
  const desk=parts.top;
  assert.equal(desk.length,100);
  let grounded=0,supported=0,faces=0;const contacts=[];
  for(const d of desk){
    const side=Math.sign(d.p[0]),z=d.p[2]+1;
    const all=Object.fromEntries(terminalKinds.map(k=>[k,matches(k,side,z)]));
    if(all.old.length){
      assert.equal(all.old.length,1);assert.ok(terminalKinds.slice(1).every(k=>!all[k].length));continue;
    }
    assert.ok(terminalKinds.slice(1).every(k=>all[k].length===1));
    const [b,t,h,f]=terminalKinds.slice(1).map(k=>all[k][0]);
    for(const r of [b,t,h,f]){
      assert.ok(r.base); // no disappearing core geometry when distant
      assert.ok(r.min[0]>=side*(M.COUNTER+.05)-.2-tol && r.max[0]<=side*(M.COUNTER+.05)+.2+tol);
      assert.ok(r.min[2]>=z-.21-tol&&r.max[2]<=z+.21+tol);
      assert.ok(r.min[1]>=1.12-tol&&r.max[1]<=1.42+tol);
    }
    assert.ok(b.min[0]>=d.min[0]&&b.max[0]<=d.max[0]&&b.min[2]>=d.min[2]&&b.max[2]<=d.max[2]);
    const gaps=[b.min[1]-d.max[1],t.min[1]-b.max[1],h.min[1]-t.max[1]];
    assert.ok(gaps.every(g=>g<=tol&&g>=-.004-tol));
    assert.ok(overlap(b,t,0)>0&&overlap(b,t,2)>0&&overlap(t,h,0)>0&&overlap(t,h,2)>0);
    assert.ok(eq(overlap(h,f,0),.002)&&overlap(h,f,1)>.119&&overlap(h,f,2)>.217);
    assert.ok(side*(f.p[0]-h.p[0])>0); // mirrored toward clerk, not customer
    assert.equal(b.color,0x403934);assert.equal(f.color,0xb7b6af);
    assert.equal(b.roughness,.65);assert.equal(f.roughness,.75);
    assert.equal(b.metalness,0);assert.equal(f.metalness,0);
    grounded++;supported++;faces++;contacts.push(...gaps, -overlap(h,f,0));
  }
  const terminalSet=new Set(terminalKinds.flatMap(k=>parts[k]));
  const remaining=data.filter(r=>!terminalSet.has(r)).map(r=>JSON.stringify(r)).sort();
  // Functional stock order preserved: every existing stock instance recolors as before.
  const prodMeshes=raw.cells.filter(m=>m.instanceColor);
  const expectedStock=raw.P.map((_,i)=>new THREE.Color().setHex(M.kindOf(Math.floor(i/36))?.color??0x15121c));
  for(let i=0;i<expectedStock.length;i++)raw.stock.setColorAt(i,expectedStock[i]);raw.stock.flush();
  const index=new Map(raw.P.map((r,i)=>[r.slice(0,3).map(v=>v.toFixed(3)).join('/'),i]));
  for(const mesh of prodMeshes)for(let i=0;i<mesh.instanceMatrix.count;i++){
    mesh.getMatrixAt(i,m);m.decompose(p,q,s);const rgb=new THREE.Color();mesh.getColorAt(i,rgb);
    assert.equal(rgb.getHex(),expectedStock[index.get(p.toArray().map(v=>v.toFixed(3)).join('/'))].getHex());
  }
  assert.equal(raw.P.length,3600);
  raw.cullCells();
  return {remaining,metrics:{tier:low?'low':'desktop',
    oldBlocks:parts.old.length,bases:parts.base.length,stems:parts.stem.length,housings:parts.housing.length,screens:parts.screen.length,
    groundedTerminals:grounded,connectedStands:supported,clerkFacingScreens:faces,
    contactMM:contacts.length?[Math.min(...contacts)*1000,Math.max(...contacts)*1000]:null,
    meshBatches:raw.cells.length,fullInstances:data.length,fullTriangles:data.length*12,stock:raw.P.length}};
}
const report={three:THREE.REVISION,baseBlob:hash(original),candidateBlob:hash(candidate),geometry:[]};
for(const low of [false,true]){
  const a=build(original,low),b=build(candidate,low);
  assert.deepEqual(a.remaining,b.remaining,'non-terminal instance matrices, materials and tier flags');
  assert.equal(a.metrics.oldBlocks,100);assert.equal(a.metrics.screens,0);
  assert.equal(b.metrics.oldBlocks,0);assert.equal(b.metrics.groundedTerminals,100);assert.equal(b.metrics.connectedStands,100);assert.equal(b.metrics.clerkFacingScreens,100);
  assert.equal(a.metrics.meshBatches,b.metrics.meshBatches);
  assert.equal(b.metrics.fullTriangles-a.metrics.fullTriangles,3600);
  report.geometry.push({before:a.metrics,after:b.metrics});
}
// Unchanged original rules, movement wall, all 400 stores, nine receipts, real shift.
assert.equal(M.UNITS,400);
for(let i=0;i<M.UNITS;i++){
  const u=M.unit(i);let x=0,z=u.z;
  for(let j=0;j<200;j++)({x,z}=M.step(x,z,x+u.side*.08,z));
  assert.equal(M.storeAt(x,z,u.level),i);assert.ok(Math.hypot(u.x-x,u.z-z)<1.6);
}
assert.deepEqual(M.step(7.5,-.2,9,-.2),{x:7.5,z:-.2});
let visit=new M.Visit(),i=0;while(visit.stage<9){visit.talk(i++);assert.ok(i<400)}
assert.equal(visit.sum,369);assert.ok(visit.finish('leave'));assert.equal(visit.finish('stay'),null);
const st=Array.from({length:20},(_,i)=>({x:i%2?9:-9,z:-4-Math.floor(i/2)*8})),shift=new HowardShift(st,{reach:10,far:13});
const met=new Set();let prev=-1,prevUp=0;
for(let j=0;j<6000;j++){
  const angle=Math.sin(j/190)*2.6,e={x:Math.sin(j/77)*3,z:-40+40*Math.cos(j/900),dx:-Math.sin(angle),dz:-Math.cos(angle)};
  const o=shift.update(1/60,e);assert.ok(o.up>=0&&o.up<=1);
  if(o.at!==prev&&prev>=0&&prevUp>.05)assert.ok(!inView(e,st[prev],.95,13));
  if(o.moved&&o.up>.05)assert.ok(!inView(e,st[o.at],.95,13));
  if(o.up===1)met.add(o.at);prev=o.at;prevUp=o.up;
}
assert.ok(met.size>6);
report.rules={reachableStores:400,receiptCount:visit.stage,receiptCents:visit.sum,shiftSteps:6000,distinctStations:met.size};
console.log(JSON.stringify(report,null,2));

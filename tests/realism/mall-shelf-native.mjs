/** Exact existing instantiated Three geometry; no renderer or physics substitute. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from '../../node_modules/three/build/three.module.js';
import * as M from '../../axiom0-casino/floor/howard-mall-core.js';
import { HowardShift, inView } from '../../axiom0-casino/floor/howard-shift.js';

globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });
const { boxes } = await import('../../axiom0-casino/floor/walk-kit.js');
const path = 'axiom0-casino/floor/howard-mall.js';
const base = process.argv[2] || 'e2b1ba45c622f6fef03598554f8a8dddf795ab4d';
const original = fs.existsSync(base)?fs.readFileSync(base,'utf8'):execFileSync('git', ['show', base+':'+path], {encoding:'utf8'});
const originalBlob = execFileSync('git',['hash-object','--stdin'],{input:original,encoding:'utf8'}).trim();
assert.equal(originalBlob,'b706756470587c0ddee18a34686273a5ff46adfd');
const candidate = fs.readFileSync(path,'utf8');
const near = (a,b,eps=.00002)=>Math.abs(a-b)<eps;
const k=(x,z)=>[x,z].map(v=>v.toFixed(3)).join('/');
const rect=(s,p)=>({min:p.clone().addScaledVector(s,-.5),max:p.clone().addScaledVector(s,.5),p,s});
function build(source,LOW) {
  const start=source.indexOf('const fine = item'),end=source.indexOf('for (const z of [5, -len - 5])');
  assert.ok(start>=0&&end>start);
  assert.match(source,/f\.position\.set\(s \* 12\.5, 0\.002, mid\)/);
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xeee,26,120);
  const std=(color,roughness=.85,more={})=>new THREE.MeshStandardMaterial({color,roughness,...more});
  const eye={x:0,y:1.7,z:-4,pitch:0,dx:0,dz:-1};
  const result=new Function('THREE','M','LOW','scene','std','boxes','eye',
    source.slice(start,end)+'\nreturn { A,B,C,L,G,S1,P,stoneBase,plaster,fascia,fixture,cells,stock,cullCells,dark };')
    (THREE,M,LOW,scene,std,boxes,eye);
  const bounds=(mesh,active=false)=>{
    const out=[],mat=new THREE.Matrix4(),s=new THREE.Vector3(),p=new THREE.Vector3(),q=new THREE.Quaternion();
    for(let i=0;i<(active?mesh.count:mesh.instanceMatrix.count);i++) {
      mesh.getMatrixAt(i,mat);mat.decompose(p,q,s);
      out.push(rect(s.clone(),p.clone()));
    }return out;
  };
  const backing=r=>near(r.s.x,3.68)&&near(r.s.z,.09);
  const meshes=result.cells, cm=meshes.filter(m=>m.material===result.dark);
  const backs=cm.flatMap(m=>bounds(m)).filter(backing);
  const baseBacks=cm.flatMap(m=>{
    const all=bounds(m);return all.slice(0,m.userData.mallDetail?.base??all.length);
  }).filter(backing);
  const shelfMeshes=meshes.filter(m=>m.material.color.getHex()===0x7c6852);
  const prodMeshes=meshes.filter(m=>m.instanceColor);
  const shelves=shelfMeshes.flatMap(m=>bounds(m));
  const products=prodMeshes.flatMap(m=>bounds(m));
  assert.equal(shelves.length,600);assert.equal(products.length,3600);
  const shelvesAt=new Map(),backsAt=new Map();
  for(const a of shelves){const key=k(a.p.x,a.p.z);if(!shelvesAt.has(key))shelvesAt.set(key,[]);shelvesAt.get(key).push(a)}
  for(const a of backs)backsAt.set(k(a.p.x,a.p.z),a);
  const seated=products.map(p=>{
    const peers=shelvesAt.get(k(Math.sign(p.p.x)*11,p.p.z));
    assert.equal(peers.length,3);
    const shelf=peers.find(s=>Math.abs(p.min.y-s.max.y)<.03);
    assert.ok(shelf,'correct shelf level');
    assert.ok(p.min.x>=shelf.min.x&&p.max.x<=shelf.max.x&&p.min.z>=shelf.min.z&&p.max.z<=shelf.max.z,'stock footprint');
    return p.min.y-shelf.max.y;
  });
  const overlap=shelves.map(a=>{
    const z=a.p.z;
    // Store center is an exact multiple of the pitch plus half a pitch.
    const unitZ=-Math.floor(-z/M.PITCH)*M.PITCH-M.PITCH/2;
    const b=backsAt.get(k(a.p.x,unitZ+Math.sign(z-unitZ)*3.93));
    return b?Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z):null;
  });
  const total=meshes.reduce((n,m)=>n+m.instanceMatrix.count,0);
  const perCell=cm.map(m=>({center:m.boundingSphere.center.z,full:m.instanceMatrix.count,base:m.userData.mallDetail?.base??m.instanceMatrix.count}));
  result.cullCells();
  const active=cm.filter(m=>m.visible).flatMap(m=>bounds(m,true)).filter(backing);
  // Actual stock recolor mapping is preserved across instance sorting, all 100 stores.
  const expected=result.P.map((_,i)=>new THREE.Color().setHex(M.kindOf(Math.floor(i/36))?.color??0x15121c));
  for(let i=0;i<expected.length;i++)result.stock.setColorAt(i,expected[i]);result.stock.flush();
  const observed=prodMeshes.flatMap(m=>{
    const p=bounds(m),rgb=new THREE.Color();
    return p.map((r,i)=>{m.getColorAt(i,rgb);return {xyz:[r.p.x,r.p.y,r.p.z],color:rgb.getHex()}})
  });
  const sourceIndex=new Map(result.P.map((r,i)=>[r.slice(0,3).map(v=>v.toFixed(3)).join('/'),i]));
  for(const o of observed)assert.equal(o.color,expected[sourceIndex.get(o.xyz.map(v=>v.toFixed(3)).join('/'))].getHex());
  return {
    raw:result,
    metrics:{tier:LOW?'low':'desktop',shelves:shelves.length,products:products.length,
      unsupportedShelves:overlap.filter(x=>x===null).length,fullBacks:backs.length,baseBacks:baseBacks.length,
      activeVisibleBacksAtInitialCamera:active.length,productsSeated:seated.filter(g=>Math.abs(g)<.00002).length,
      productGapMM:[Math.min(...seated)*1000,Math.max(...seated)*1000],
      supportOverlapMM:backs.length?Math.min(...overlap.filter(x=>x!==null))*1000:null,
      backingBottomMM:backs.length?[Math.min(...backs.map(r=>r.min.y))*1000,Math.max(...backs.map(r=>r.min.y))*1000]:null,
      meshBatches:meshes.length,fullInstances:total,fullTriangles:total*12,perCell}
  };
}
const report={three:THREE.REVISION,base:"e2b1ba45c622f6fef03598554f8a8dddf795ab4d",originalBlob,geometry:[]};
for (const low of [false,true]) {
  const a=build(original,low), b=build(candidate,low);
  let x=a.metrics,y=b.metrics; report.geometry.push({before:x,after:y});
  assert.equal(x.productsSeated,0);assert.equal(y.productsSeated,3600);
  assert.ok(x.productGapMM.every(v=>near(v,5,.01)));assert.ok(y.productGapMM.every(v=>near(v,0,.01)));
  assert.equal(y.unsupportedShelves,0);assert.equal(y.fullBacks,200);assert.equal(y.baseBacks,200);
  assert.ok(near(y.supportOverlapMM,25,.03));assert.ok(y.backingBottomMM.every(v=>near(v,2,.02)));
  assert.equal(x.baseBacks,0);assert.equal(x.unsupportedShelves,low?600:0);
  assert.equal(y.meshBatches,x.meshBatches);assert.equal(y.fullInstances-x.fullInstances,low?200:0);
  assert.equal(y.fullTriangles-x.fullTriangles,low?2400:0);
  const diff = y.perCell.map((c,i)=>c.base-x.perCell[i].base);
  assert.equal(diff.reduce((a,b)=>a+b,0),200);assert.ok(Math.max(...diff)<=16);
  report.geometry.at(-1).extraBaseTrianglesPerCellMax=Math.max(...diff)*12;
  for(const label of ['A','B','L','G','S1','stoneBase','plaster','fascia','fixture'])
    assert.deepEqual(a.raw[label],b.raw[label],label+' exact retained');
  for(let i=0;i<a.raw.P.length;i++){
    assert.deepEqual(a.raw.P[i].filter((_,j)=>j!==1),b.raw.P[i].filter((_,j)=>j!==1));
    assert.ok(near(a.raw.P[i][1]-b.raw.P[i][1],.005));
  }
  const onlyCabinetOrCounters = arr=>arr.filter(r=>!(near(r[3],3.68)&&near(r[5],.09)));
  assert.deepEqual(onlyCabinetOrCounters(a.raw.C),onlyCabinetOrCounters(b.raw.C));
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
for(const e of report.geometry){delete e.before.perCell;delete e.after.perCell}
console.log(JSON.stringify(report,null,2));

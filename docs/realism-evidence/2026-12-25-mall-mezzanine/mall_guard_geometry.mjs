// CPU diagnostic: actual Mall source + pinned Three.js, only the walker/rendering and
// DOM/Canvas drawing are stubbed. No geometry, transforms, batching or materials mocked.
// Run: node mall_guard_geometry.mjs /path/to/paired-copy-root
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import { tmpdir } from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'.');
const modes=['desktop','touch'];
const out=[];
const f=x=>Math.round(x*1e5)/1e5;
const ref=(a,b,eps=.00002)=>Math.abs(a-b)<eps;
const mockContext=new Proxy({}, {get(t,k){
 if(k==='measureText')return s=>({width:String(s).length*12});
 if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>({addColorStop(){}});
 return t[k]??(()=>{});
}});
const elem=()=>({width:0,height:0,style:{},dataset:{},getContext:()=>mockContext,addEventListener(){},setAttribute(){},append(){},replaceChildren(){},focus(){},querySelector(){return null;}});
for(const revision of ['parent','candidate'])for(const profile of modes){
 const temp=mkdtempSync(join(tmpdir(),'mall-guard-'));
 try {
  cpSync(join(root,revision,'axiom0-casino/floor'),temp,{recursive:true});
  writeFileSync(join(temp,'package.json'),'{"type":"module"}');
  let walk=readFileSync(join(temp,'walk-kit.js'),'utf8');
  assert.equal(walk.split('export function walker(').length,2);
  walk=walk.replace('export function walker(','function originalWalker(')+`
export function walker() {
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(68,1,.08,190);
 const eye={x:0,y:1.7,z:0,yaw:0,pitch:0,dx:0,dz:-1};
 return {scene,camera,eye,held:false,keys:new Set(),lock(){},run(frame){this.frame=frame}};
}
`;
  writeFileSync(join(temp,'walk-kit.js'),walk);
  globalThis.window={};
  globalThis.addEventListener=()=>{};
  const nodes=new Map();
  globalThis.document={createElement:elem,getElementById(id){if(!nodes.has(id))nodes.set(id,elem());return nodes.get(id);},querySelector:()=>null};
  globalThis.location={search:'?kit=off'};
  globalThis.matchMedia=q=>({matches:profile==='touch'&&q.includes('pointer: coarse')});
  globalThis.innerWidth=profile==='touch'?390:640;globalThis.innerHeight=profile==='touch'?600:480;
  globalThis.Image=class{set src(v){}};
  globalThis.fetch=async()=>({ok:true,json:async()=>({on:false})});
  await import(pathToFileURL(join(temp,'howard-mall.js')));
  const {W}=window.HowardMall, guards=[],slabs=[],unchanged=[],renderBoxes=[];
  for(const m of W.scene.children){
   if(!m.isInstancedMesh||m.geometry.type!=='BoxGeometry')continue;
   const a=m.instanceMatrix.array;
   for(let i=0;i<m.instanceMatrix.count;i++){
    const o=i*16,x=f(a[o+12]),y=f(a[o+13]),z=f(a[o+14]),w=f(a[o]),h=f(a[o+5]),d=f(a[o+10]);
    const r={x,y,z,w,h,d,color:m.material.color.getHex(),roughness:m.material.roughness,metalness:m.material.metalness};
    if(ref(Math.abs(x),7.05)&&ref(y,4.25)&&ref(w,2.4))slabs.push(r);
    else if(Math.abs(x)>5.7&&Math.abs(x)<6&&y>4.5&&y<5.6)guards.push(r);
    else unchanged.push(JSON.stringify([r, m.instanceColor?Array.from(m.instanceColor.array.slice(i*3,i*3+3),f):null]));
    // local diagnostic, actual architecture within 24m of entrance (no shoppers, textures or gameplay)
    if(z>=-24&&z<=0&&y>=3.5&&y<=9.1) renderBoxes.push(r);
   }
  }
  assert.equal(slabs.length,100,'unchanged slab count');
  for(const s of slabs){assert(ref(s.y+s.h/2,4.4));assert(ref(Math.abs(s.x)-s.w/2,5.85));}
  const caps=guards.filter(r=>r.h<0.1);
  const coverage=caps.map(r=>[Math.max(-400,r.z-r.d/2),Math.min(0,r.z+r.d/2),Math.sign(r.x)]).filter(([a,b])=>b>a);
  const gaps=[];
  for(const side of [-1,1]) {
    let edge=-400;
    const spans=coverage.filter(a=>a[2]===side).sort((a,b)=>a[0]-b[0]);
    for(const [a,b] of spans){if(a>edge+1e-5)gaps.push([side,edge,a]);edge=Math.max(edge,b);}
    if(edge<0)gaps.push([side,edge,0]);
  }
  const uncovered=gaps.reduce((s,[,a,b])=>s+b-a,0);
  const height=f(Math.max(...caps.map(r=>r.y+r.h/2))-4.4);
  const unsupported=guards.filter(r=>Math.abs(r.x)+r.w/2<5.85-1e-5).length;
  const panels=guards.filter(r=>r.h>.9);
  const maxPanelFloorGap=panels.length?Math.max(...panels.map(r=>Math.abs(r.y-r.h/2-4.4))):null;
  const maxPanelCapGap=panels.length?Math.max(...panels.map(r=>{const c=caps.find(q=>q.x===r.x&&q.z===r.z);assert(c);return Math.abs(c.y-c.h/2-(r.y+r.h/2));})):null;
  const unchangedHash=createHash('sha256').update(unchanged.sort().join('\n')).digest('hex');
  const row={revision,profile,slabs:slabs.length,guards:guards.length,caps:caps.length,panels:panels.length,height,uncovered,unsupported,maxPanelFloorGap,maxPanelCapGap,triangles:guards.length*12,unchangedCount:unchanged.length,unchangedHash,renderBoxes};
  out.push(row);
  console.log(JSON.stringify({...row,renderBoxes:undefined}));
 }finally{rmSync(temp,{recursive:true,force:true})}
}
for(const profile of modes){
 const a=out.find(r=>r.revision==='parent'&&r.profile===profile);
 const b=out.find(r=>r.revision==='candidate'&&r.profile===profile);
 assert.equal(a.guards,400);assert.equal(a.height,.605);assert.equal(a.uncovered,8);assert.equal(a.unsupported,400);
 assert.equal(b.guards,200);assert.equal(b.panels,100);assert.equal(b.height,1.1);assert.equal(b.uncovered,0);assert.equal(b.unsupported,0);
 assert(b.maxPanelFloorGap<1e-5&&b.maxPanelCapGap<1e-5);
 assert.equal(b.unchangedHash,a.unchangedHash);
 assert.equal(b.unchangedCount,a.unchangedCount);
}
writeFileSync(join(root,'evidence','geometry.json'),JSON.stringify(out,null,2));
console.log('2 paired geometry groups passed');

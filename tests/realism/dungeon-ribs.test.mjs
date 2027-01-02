import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const THREE=await import(pathToFileURL(path.resolve(process.env.THREE_MODULE||'node_modules/three/build/three.module.js')));
const parent=fs.readFileSync(process.env.DUNGEON_PARENT||'parent-dungeon.js','utf8');
const source=fs.readFileSync(process.env.DUNGEON_CANDIDATE||'axiom0-casino/floor/dungeon-chamber.js','utf8');
const start='// Original stone voussoirs follow';
const oldStart='for(const z of [-14,-6,2,10])for(let i=0;i<16;i++)';
const end='for(const x of [-3.15,3.15])';
function block(s){const a=s.indexOf(s.includes(start)?start:oldStart),b=s.indexOf(end,a);assert(a>=0&&b>a);return s.slice(a,b);}
function exercise(s,low){
 const records=[];
 const boxGeo=new THREE.BoxGeometry(1,1,1);
 const ctx=vm.createContext({THREE,low,boxGeo,stoneMat:'stone',trimMat:'mortar',
  batch:(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>records.push({p:g===boxGeo?null:Array.from(g.attributes.position.array),normals:g===boxGeo?null:Array.from(g.attributes.normal.array),box:g===boxGeo,m,x,y,z,w,h,d,rx,ry,rz})});
 vm.runInContext(block(s)+';globalThis.plan=typeof ribLayout==="function"?ribLayout():null;',ctx);
 return {records,plan:ctx.plan?JSON.parse(JSON.stringify(ctx.plan)):null};
}
const vsub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((r,x,i)=>r+x*b[i],0);
const centre=t=>[8.24*Math.cos(t),4.86+1.08*Math.sin(t)];
function centreCoverage(records){
 let blank=0,multiple=0,max=0;
 for(let i=0;i<4096;i++){
  const [x,y]=centre(Math.PI*(i+.5)/4096);
  const n=records.filter(r=>r.z===2&&r.box&&Math.abs((x-r.x)*Math.cos(r.rz)+(y-r.y)*Math.sin(r.rz))<=r.w/2&&Math.abs(-(x-r.x)*Math.sin(r.rz)+(y-r.y)*Math.cos(r.rz))<=r.h/2).length;
  blank+=n===0;multiple+=n>1;max=Math.max(max,n);
 }
 return {blank,multiple,max};
}
test('existing centreline overlap is removed by 16 stones and 15 full-width mortar joints per rib',()=>{
 const old=exercise(parent,false),now=exercise(source,false),stats=centreCoverage(old.records);
 assert(stats.multiple>0,JSON.stringify(stats));assert(now.plan,'missing tapered rib layout');
 assert.equal(now.plan.length,31);assert.equal(now.records.length,124);
 assert.equal(now.plan[0].from,0);assert(Math.abs(now.plan.at(-1).to-Math.PI)<1e-12);
 for(let i=0;i<now.plan.length;i++){
  const p=now.plan[i];assert(p.to>p.from);assert.equal(p.mortar,Boolean(i%2));
  if(i)assert(Math.abs(p.from-now.plan[i-1].to)<1e-12);
  if(p.mortar)assert(Math.abs(p.length-.012)<1e-12);
 }
 for(const z of [-14,-6,2,10]){const r=now.records.filter(x=>x.z===z);assert.equal(r.filter(x=>x.m==='stone').length,16);assert.equal(r.filter(x=>x.m==='mortar').length,15);}
 console.log({originalSamples:4096,original:stats,newContinuousIntervals:31,overlaps:0,gaps:0,stoneLengthRange:[Math.min(...now.plan.filter(x=>!x.mortar).map(x=>x.length)),Math.max(...now.plan.filter(x=>!x.mortar).map(x=>x.length))]});
});
test('actual generated meshes have finite nondegenerate outward winding and unchanged supports/clearance',()=>{
 for(const low of [false,true]){
  const {records,plan}=exercise(source,low);assert(plan);
  let count=0,minArea=Infinity,minY=Infinity,maxY=-Infinity,minX=Infinity,maxX=-Infinity;
  for(const r of records){
   assert(r.p&&r.p.length%9===0);assert(r.p.every(Number.isFinite));assert.equal(r.normals.length,r.p.length);assert(r.normals.every(Number.isFinite));assert.equal(r.x,0);assert.equal(r.y,0);
   let volume=0;
   for(let i=0;i<r.p.length;i+=9){
    const a=r.p.slice(i,i+3),b=r.p.slice(i+3,i+6),c=r.p.slice(i+6,i+9),area=Math.hypot(...cross(vsub(b,a),vsub(c,a)))/2;
    assert(area>1e-8,JSON.stringify({low,area,a,b,c}));minArea=Math.min(minArea,area);volume+=dot(a,cross(b,c))/6;count++;
    for(let j=0;j<9;j+=3){const normal=r.normals.slice(i+j,i+j+3);assert(Math.abs(Math.hypot(...normal)-1)<1e-6);assert(dot(normal,cross(vsub(b,a),vsub(c,a)))>0);}
    for(const [x,y,z] of [a,b,c]){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);assert(Math.abs(Math.abs(z)-.35)<1e-6);}
   }
   assert(volume>0,'inward/degenerate strip winding');
  }
  assert(Math.abs(minX+8.38)<1e-5&&Math.abs(maxX-8.38)<1e-5);
  assert(minY>=4.70&&minY<=4.86001&&maxY<=6.081&&maxY>=6.07);
  // Both springers meet column cap top (4.935) and column x footprint.
  for(const r of [records[0],records.at(-1)])assert(r.p.some((y,i)=>i%3===1&&y<=4.935&&Math.abs(r.p[i-1])>=7.785&&Math.abs(r.p[i-1])<=8.815));
  assert(count<5000);
  console.log({tier:low?'mobile':'desktop',triangles:count,oldTriangles:768,additionalTriangles:count-768,minArea,minX,maxX,minY,maxY,extraDraws:0});
 }
});
test('only the four-rib construction changes; all remaining source is byte-identical',()=>{
 assert(source.includes(start));assert.equal(source.replace(block(source),block(parent)),parent);
 assert(!block(source).includes('scene.add('));assert(!block(source).includes('new THREE.Material'));
});
export {exercise};
if(process.env.RIB_EVIDENCE){
 const out=process.env.RIB_EVIDENCE,scale=52,X=x=>500+x*scale,Y=y=>155-(y-4.6)*scale;
 const polygon=(pts,fill,stroke='#332f2a',opacity=1)=>'<polygon points="'+pts.map(([x,y])=>X(x).toFixed(3)+','+Y(y).toFixed(3)).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".65" opacity="'+opacity+'"/>';
 for(const [label,s] of [['before',parent],['after',source]])for(const low of [false,true]){
  const {records}=exercise(s,low);let content='';
  for(const x of [-8.3,8.3])content+=polygon([[x-.515,4.665],[x+.515,4.665],[x+.515,4.935],[x-.515,4.935]],'#b4a38b');
  for(const r of records.filter(x=>x.z===2)){
   if(r.box){
    const points=[[-r.w/2,-r.h/2],[r.w/2,-r.h/2],[r.w/2,r.h/2],[-r.w/2,r.h/2]].map(([x,y])=>[r.x+x*Math.cos(r.rz)-y*Math.sin(r.rz),r.y+x*Math.sin(r.rz)+y*Math.cos(r.rz)]);
    content+=polygon(points,'#9c907b','#514837',.8);
   }else{
    for(let i=0;i<r.p.length;i+=9){const a=r.p.slice(i,i+3),b=r.p.slice(i+3,i+6),c=r.p.slice(i+6,i+9);
     if([a,b,c].every(p=>p[2]>.349))content+=polygon([a,b,c],r.m==='stone'?'#a79b84':'#625b4e',r.m==='stone'?'#a79b84':'#625b4e');
    }
   }
  }
  fs.writeFileSync(out+'/'+label+'-'+(low?'mobile':'desktop')+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="220" viewBox="0 0 1000 220"><rect width="100%" height="100%" fill="#f2eee6"/><text x="24" y="24" font-family="sans-serif" font-size="15" fill="#29251f">'+label+' · '+(low?'mobile':'desktop')+' · fixed front orthographic CPU mesh projection</text>'+content+'<path d="M70 180H930" fill="none" stroke="#8e8170"/><text x="430" y="203" font-family="sans-serif" font-size="12" fill="#29251f">16.48 m centreline span</text></svg>');
 }
}

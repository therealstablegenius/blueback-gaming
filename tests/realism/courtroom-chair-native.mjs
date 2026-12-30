import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const path='axiom0-casino/floor/courtroom.js';
const before=readFileSync(process.argv[2],'utf8'),after=readFileSync(path,'utf8');
const fn=s=>s.match(/function chair\([^\n]+\n[\s\S]*?\n}/)?.[0];
assert(fn(before)&&fn(after));
assert.equal(before.replace(fn(before),'CHAIR'),after.replace(fn(after),'CHAIR'),'only the chair primitive constructor may change');
const calls=s=>s.split('\n').filter(l=>/^chair\(|^for\(let i=0;i<6;i\+\+\)chair\(/.test(l)).concat(s.split('\n').filter(l=>l.includes('chair(2.9,-9.3')) .map(l=>l.match(/chair\(2\.9,-9\.3[^;]+;/)[0])).join('\n');
assert.equal(calls(before),calls(after));
function build(s){
  const chairFn=fn(s);
  const rows=[];
  new Function('rows',`const leather='leather',edge='edge',walnut='walnut';
  let parts=[];
  const box=(w,h,d,m,x,y,z,ry)=>parts.push({w,h,d,m,x,y,z,ry});
  ${chairFn.replace('function chair(', 'function rawChair(')}
  const chair=(...args)=>{parts=[];rawChair(...args);rows.push({args,parts});};
  ${calls(s)}`)(rows);
  return rows;
}
const a=build(before),b=build(after);assert.equal(a.length,15);assert.equal(b.length,a.length);
const near=(a,b)=>Math.abs(a-b)<1e-8;
const overlap=(a,b)=>Math.min(a[1],b[1])-Math.max(a[0],b[0]);
const xyz=(part,params)=>{
  const [x,z,base,ry=0]=params,dx=part.x-x,dz=part.z-z,c=Math.cos(ry),s=Math.sin(ry);
  const lx=c*dx-s*dz,lz=s*dx+c*dz,ly=part.y-base;
  assert(near(part.ry,ry));return [[lx-part.w/2,lx+part.w/2],[ly-part.h/2,ly+part.h/2],[lz-part.d/2,lz+part.d/2]];
};
const bounds=pts=>[0,1,2].map(i=>[Math.min(...pts.map(p=>p[i][0])),Math.max(...pts.map(p=>p[i][1]))]);
const overlap3=(a,b)=>a.map((v,i)=>overlap(v,b[i]));
const report=[];
for(let i=0;i<a.length;i++){
  const old=a[i],now=b[i],pars=old.args;assert.deepEqual(now.args,pars);
  assert.equal(old.parts.length,8);assert.equal(now.parts.length,10);
  assert.deepEqual(now.parts.slice(0,8),old.parts);
  const ob=old.parts.map(p=>xyz(p,pars)),nb=now.parts.map(p=>xyz(p,pars));
  const [seat,rail,back]=ob;
  const gap=back[1][0]-seat[1][1];assert(gap>.03);
  const footprint=bounds(ob),revised=bounds(nb);
  footprint.flat().forEach((v,j)=>assert(near(v,revised.flat()[j]),'no overall size, seat height or footprint change'));
  const joints=nb.slice(8).map((stile,index)=>{
    const r=overlap3(stile,rail),p=overlap3(stile,back),leg=overlap3(stile,ob[index?6:4]);
    assert(r.every(v=>v>0.009),'stile anchored inside seat rail');
    assert(p.every(v=>v>0.05-1e-8),'stile anchored inside back panel');
    assert(leg.every(v=>v>0.009),'rear leg and stile meet');
    assert.equal(now.parts[index+8].m,'walnut');
    return {railOverlap:r,backOverlap:p,rearLegOverlap:leg};
  });
  report.push({chair:i===0?'judge':i<=12?'juror':i===13?'defendant':'reporter',params:pars,baselineUnsupportedGapM:gap,afterSupportPaths:joints.length,joints,boxPartsBefore:8,boxPartsAfter:10});
}
const result={chairs:report.length,originalPartsRetained:report.length*8,stilesAdded:report.length*2,trianglesBefore:report.length*8*12,trianglesAfter:report.length*10*12,unsupportedBefore:report.filter(r=>r.baselineUnsupportedGapM>0).length,unsupportedAfter:report.filter(r=>r.afterSupportPaths<2).length,report};
console.log(JSON.stringify(result,null,2));

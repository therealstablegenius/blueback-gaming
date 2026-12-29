// Execute only the actual station branch from the shipped scene source, recording its box primitives.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {MISSIONS,BOUNDS} from '../../public/night-shift-on-the-river/campaign.mjs';

const source=readFileSync(process.env.NS_EDITION || new URL('../../public/night-shift-on-the-river/edition.mjs',import.meta.url),'utf8');
const start=source.indexOf(" if(m.look==='station'){"), end=source.indexOf(" if(m.look==='river'){",start);
assert.ok(start>=0&&end>start,'exact station branch follows its own scene selector');
const rows=[];
runInNewContext(source.slice(start,end),{
 m:MISSIONS[7], M:Object.fromEntries(['brass','concrete','steel','dark','warm'].map(x=>[x,x])),
 box(x,y,z,w,h,d,mat){rows.push({x,y,z,w,h,d,mat,bottom:y-h/2,top:y+h/2});}
});
const close=(a,b)=>Math.abs(a-b)<1e-9;
const areaContact=(a,b)=>close(a.top,b.bottom)&&
 Math.min(a.x+a.w/2,b.x+b.w/2)>Math.max(a.x-a.w/2,b.x-b.w/2)&&
 Math.min(a.z+a.d/2,b.z+b.d/2)>Math.max(a.z-a.d/2,b.z-b.d/2);
const at=(z,mat)=>rows.filter(r=>r.z===z&&r.mat===mat);
const beam=z=>at(z,'steel').find(r=>r.w===20);
const centers=[0,8,16,24,32];
test('fictional station has continuous support at every authored column pair',()=>{
 for(const z of centers){
  const cols=at(z,'brass'),caps=at(z,'concrete'),b=beam(z);
  assert.equal(cols.length,2);assert.equal(caps.length,2);
  assert.ok(b,'missing crossbeam at row '+z);
  for(const x of [-9,9]){
   const col=cols.find(r=>r.x===x),cap=caps.find(r=>r.x===x);
   assert.ok(close(col.bottom,0),'column not at grade');
   assert.ok(areaContact(col,cap),'column/cap discontinuity');
   assert.ok(areaContact(cap,b),'floating crossbeam: '+(b.bottom-cap.top));
  }
 }
});
test('four attached luminaires have a nonemissive enclosure, stems, and downward face',()=>{
 for(const z of centers.slice(0,4)){
  const b=beam(z),stems=at(z,'steel').filter(r=>r.w!==20),housing=at(z,'dark')[0],lens=at(z,'warm')[0];
  assert.ok(b&&housing&&lens,'fixture enclosure absent at '+z);
  assert.equal(stems.length,2);
  assert.ok(areaContact(lens,housing),'lens floats or overlaps');
  for(const stem of stems){assert.ok(areaContact(housing,stem),'stem not attached to housing');assert.ok(areaContact(stem,b),'stem not attached to beam')}
  assert.ok(lens.w<housing.w&&lens.d<housing.d);
 }
 assert.equal(at(32,'warm').length,0,'unrequested additional fixture');
});
test('scene is fictional, no new ground obstruction or scene-wide material assignment',()=>{
 assert.equal(MISSIONS[7].anchor,null);assert.equal(MISSIONS[7].look,'station');
 assert.deepEqual(BOUNDS,{minX:-13,maxX:13,minZ:-9,maxZ:36});
 const low=rows.filter(r=>r.bottom<5.95-1e-9);
 assert.equal(low.length,10);
 for(const r of low){assert.equal(r.mat,'brass');assert.equal(Math.abs(r.x),9);assert.equal(r.w,.6);assert.equal(r.d,.65)}
 assert.ok(rows.every(r=>[r.x,r.y,r.z,r.w,r.h,r.d].every(Number.isFinite)&&r.w>0&&r.h>0&&r.d>0));
 assert.ok(rows.length<=41,'reserve desktop/mobile draw budget exceeded');
 console.log(JSON.stringify({boxes:rows.length,triangles:rows.length*12,beamRows:centers.filter(z=>beam(z)).length,
 columnCapBeamGap:centers.filter(z=>beam(z)).map(z=>+(beam(z).bottom-at(z,'concrete')[0].top).toFixed(3)),
 unsupportedFixtures:centers.slice(0,4).filter(z=>!at(z,'dark').length||at(z,'steel').filter(r=>r.w!==20).length!==2).length}));
});

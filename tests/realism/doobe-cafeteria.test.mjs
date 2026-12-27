import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cafeteriaPlan, TABLE, STATIONS } from '../../axiom0-casino/floor/doobe-cafeteria.js';
import { readFileSync } from 'node:fs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const min=(p,d)=>p[d]-p[{x:'w',y:'h',z:'d'}[d]]/2;
const max=(p,d)=>p[d]+p[{x:'w',y:'h',z:'d'}[d]]/2;
for(const low of [false,true]) test('metric fit and grounded support: '+(low?'mobile':'standard'),()=>{
 const plan=cafeteriaPlan(low);
 assert.equal(STATIONS.length,3);
 assert.deepEqual(plan,cafeteriaPlan(low));
 for(const [i,[cx,cz]] of STATIONS.entries()) {
   const parts=plan.filter(p=>p.station===i+1), get=id=>parts.filter(p=>p.id===id);
   const [edge]=get('table-edge'),[top]=get('tabletop');
   near(edge.w,TABLE.length);near(edge.d,TABLE.width);near(max(top,'y'),TABLE.height);near(max(edge,'y'),min(top,'y'));
   assert.equal(get('bench-seat').length,2);assert.equal(get('table-leg').length,4);assert.equal(get('bench-leg').length,8);
   for(const p of parts){
     assert.ok([p.x,p.y,p.z,p.w,p.h,p.d].every(Number.isFinite));assert.ok(p.w>0&&p.h>0&&p.d>0);
     assert.ok(min(p,'y')>=-1e-8&&max(p,'y')<=.74+1e-8);
     assert.ok(min(p,'x')>=cx-2.5&&max(p,'x')<=cx+2.5&&min(p,'z')>=cz-.60&&max(p,'z')<=cz+.60);
   }
   for(const p of parts.filter(p=>p.id.endsWith('-foot'))){
     near(min(p,'y'),0);
     const leg=parts.find(q=>q.x===p.x&&q.z===p.z&&q.id===p.id.replace('-foot','-leg'));
     assert.ok(leg);near(max(p,'y'),min(leg,'y'));
     const deck=leg.id==='table-leg'?edge:get('bench-seat').find(q=>Math.abs(q.z-leg.z)<.14);
     assert.ok(deck);near(max(leg,'y'),min(deck,'y'));
   }
   assert.equal(get('table-foot').length+get('bench-foot').length,12);
   for(const seat of get('bench-seat'))near(max(seat,'y'),TABLE.seatHeight);
 }
 assert.ok(plan.length*12+6<=1400);
});
test('quality tier removes only optional bench rails',()=>{
 const regular=cafeteriaPlan(), low=cafeteriaPlan(true);
 assert.deepEqual(regular.filter(p=>p.id!=='bench-rail'),low);
 assert.equal(regular.length-low.length,12);
});
test('actual game scoped wiring and packaging',()=>{
 const engine=readFileSync(new URL('../../axiom0-casino/floor/story-engine.js',import.meta.url),'utf8');
 const builder=readFileSync(new URL('../../deploy/build-casino.mjs',import.meta.url),'utf8');
 const book=readFileSync(new URL('../../axiom0-casino/floor/doobeflunkin-book.js',import.meta.url),'utf8');
 assert.match(engine,/P === 'cafeteria' && config.id === 'doobeflunkin'\) g0.add\(makeDoobeCafeteria\(\{ low: LOW \}\)\)/);
 assert.match(engine,/else if \(P === 'cafeteria'\) for \(let i = 0; i < 4; i\+\+\)/);
 assert.match(builder,/floorFiles\.push\('doobe-cafeteria\.js'\)/);
 assert.match(book,/Three tables each need four folded napkins/);
});

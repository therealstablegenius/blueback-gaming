import test from 'node:test';
import assert from 'node:assert/strict';
import { routeOptions, allRoutes, TOTAL_STREETS } from '../../public/genine/routes.js';
import { SERIES, CHAPTERS, getChapter } from '../../public/genine/catalog.js';
import { makeRun, start, pause, steer, step, choose, markComplete, sanitizeSave, nextId } from '../../public/genine/core.js';
test('9 series x 9 distinct chapters with 3 evidence items each',()=>{
 assert.equal(SERIES.length,9);assert.equal(CHAPTERS.length,81);assert.equal(new Set(CHAPTERS.map(x=>x.title)).size,81);
 for(const s of SERIES)assert.equal(s.chapters.length,9);
 for(const ch of CHAPTERS){assert.equal(ch.clues.length,3);assert.equal(getChapter(ch.id),ch);}
});
test('all 100 source routes are reachable, finite, mapped, clipped and playable; 81 unique main routes and 19 alternate roads',()=>{
 const cities=new Set(),streets=new Set(),primary=new Set();
 assert.equal(TOTAL_STREETS,100);assert.equal(allRoutes().length,100);assert.equal(allRoutes('kc').length,50);assert.equal(allRoutes('stl').length,50);
 for(const r of allRoutes()){const id=r.chapterId;
  const run=makeRun(id,r.routeNumber);cities.add(run.route.city);streets.add(run.route.key);if(r.routeNumber===1)primary.add(run.route.key);assert.equal(run.route.key,r.key);
  assert.ok(run.route.sourceId);assert.ok(run.length>=180);assert.ok(run.route.start+run.length<=run.route.sourceLength);
  const p0=run.route.sample(0),p1=run.route.sample(run.length);
  for(let s=0;s<=run.length;s+=5){let p=run.route.sample(s);assert.ok(Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Number.isFinite(p.angle));assert.ok(p.lat>38&&p.lat<40&&p.lon>-95&&p.lon<-90);}
  assert.ok(Math.hypot(p1.x-p0.x,p1.z-p0.z)>50);
  const evidence=run.objects.filter(o=>o.kind==='clue');assert.equal(evidence.length,3);
  start(run);let ticks=0;
  while(run.phase==='drive'&&ticks++<9000){
   const o=run.objects.find(o=>!o.done);
   if(o&&o.z-run.z<40){const target=o.kind==='clue'?o.lane:(o.lane+1)%3;if(run.lane!==target)steer(run,target-run.lane);}
   step(run,.05);
  }
  assert.equal(run.phase,'choice','chapter '+id);assert.equal(run.clues.length,3);assert.ok(choose(run,'remember'));assert.equal(run.phase,'complete');
 }
 assert.deepEqual([...cities].sort(),['kc','stl']);assert.equal(streets.size,100);assert.equal(primary.size,81);
 assert.equal(CHAPTERS.filter(ch=>routeOptions(ch).length===2).length,19);
});
test('route credits identify OSM and Census sources and WGS84 follows the rendered lane',()=>{
 const osmRoutes=allRoutes().filter(r=>r.sourceId.startsWith('osm:'));
 assert.deepEqual(osmRoutes.map(r=>r.sourceId).sort(),['osm:1324457808','osm:1350829602']);
 const census=allRoutes().find(r=>!r.sourceId.startsWith('osm:'));
 for(const choice of [...osmRoutes,census]){
  const road=makeRun(choice.chapterId,choice.routeNumber).route;
  const osm=choice.sourceId.startsWith('osm:');
  assert.equal(road.source,osm?'© OpenStreetMap contributors':'US Census TIGER/Line');
  assert.equal(new URL(road.sourceUrl).hostname,osm?'www.openstreetmap.org':'www.census.gov');
  for(const distance of [0,road.length/2,road.length]){
   const left=road.sample(distance,-3.2),center=road.sample(distance),right=road.sample(distance,3.2);
   const toMeters=(a,b)=>Math.hypot((a.lat-b.lat)*111195,(a.lon-b.lon)*111195*Math.cos(center.lat*Math.PI/180));
   assert.ok(Math.abs(toMeters(left,right)-6.4)<0.01);
   assert.ok(Math.abs(toMeters(left,center)-3.2)<0.01);
   assert.ok(Math.abs(toMeters(right,center)-3.2)<0.01);
   assert.ok(Math.abs(Math.hypot(left.x-right.x,left.z-right.z)-toMeters(left,right))<0.01);
  }
 }
});
test('pause prevents movement and brake slows the run',()=>{
 const r=makeRun(1);start(r);for(let i=0;i<50;i++)step(r,.05);const p=r.z,speed=r.speed;pause(r);step(r,10);assert.equal(r.z,p);start(r);for(let i=0;i<15;i++)step(r,.05,{brake:true});assert.ok(r.speed<speed);
});
test('save validation, replay and final completion',()=>{
 assert.deepEqual(sanitizeSave({done:[1,1,81,92,0,'3'],last:100}),{done:[1,81],routeDone:[],last:1,lastRoute:1,muted:false});
 const s=markComplete({done:[80],last:81},81);assert.deepEqual(s.done,[80,81]);assert.equal(nextId(81),null);assert.equal(s.last,81);assert.equal(s.routeDone.length,1);
});
test('missed evidence blocks success, no choice outside actual completion',()=>{
 const r=makeRun(5);assert.equal(choose(r,'remember'),false);start(r);let ticks=0;
 while(r.phase==='drive'&&ticks++<9000){const o=r.objects.find(o=>!o.done);if(o&&o.z-r.z<40){let l=(o.lane+1)%3;steer(r,l-r.lane);}step(r,.075);}
 assert.equal(r.phase,'failed');
});

test('old chapter saves survive; street completion and the selected alternate persist independently',()=>{
 const old=sanitizeSave({done:[1,3],last:1});assert.deepEqual(old.done,[1,3]);assert.deepEqual(old.routeDone,[]);
 const r1=makeRun(1),r2=makeRun(1,2);assert.notEqual(r1.route.street,r2.route.street);
 const a=markComplete(old,1,2);assert.deepEqual(a.done,[1,3]);assert.deepEqual(a.routeDone,[r2.route.key]);
 const b=markComplete(a,1,1);assert.equal(b.routeDone.length,2);
 assert.equal(sanitizeSave({last:1,lastRoute:2,routeDone:[r2.route.key,'unknown']}).lastRoute,2);
 assert.equal(sanitizeSave({last:81,lastRoute:999}).lastRoute,1);
});

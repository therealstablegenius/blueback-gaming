import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const root='axiom0-casino/floor/';
const source=read(root+'cdl-training-core.js');
const c=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const answers=()=>Object.fromEntries(c.PRETRIP.map(s=>[s.id,s.answer]));
const safe={exit:'4B',speed:2,rightLane:true,collisions:0,offroadSeconds:0,speedSeconds:0};
test('38 distinct narrated decision stations, full coverage of combination and cab areas',()=>{
 assert.equal(c.PRETRIP.length,38);assert.equal(new Set(c.PRETRIP.map(s=>s.id)).size,38);
 for(const s of c.PRETRIP){assert.ok(s.lesson.length>60);assert.ok(s.question);assert.equal(s.choices.length,2);assert.ok([0,1].includes(s.answer));}
 for(const z of ['cab','front','hood','steer','drive','side','couple','landing','trailer','trailer-axle','rear'])assert.ok(c.PRETRIP.some(s=>s.zone===z),z);
});
test('all correct required before highway; wrong and absent decisions fail',()=>{
 const a=answers();assert.equal(c.passed(a),true);assert.equal(c.score(a),38);delete a.overview;assert.equal(c.passed(a),false);a.overview=1;assert.equal(c.score(a),37);assert.equal(c.passed(a),false);assert.equal(c.passed({}),false);
});
test('tab storage round trip, invalid data and denial',()=>{
 const map=new Map(),s={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};assert.deepEqual(c.getSchoolProgress(s),{});
 assert.equal(c.writeSchoolProgress(s,{answers:answers(),route:'independence',highway:true,city:false}),true);
 const r=c.getSchoolProgress(s);assert.equal(c.passed(r.answers),true);assert.equal(r.route,'independence');assert.equal(r.highway,true);assert.equal(r.city,false);
 map.set(c.TRAINING_KEY,'not json');assert.deepEqual(c.getSchoolProgress(s),{});
 const blocked={getItem(){throw Error('denied')},setItem(){throw Error('denied')}};assert.deepEqual(c.getSchoolProgress(blocked),{});assert.equal(c.writeSchoolProgress(blocked,{}),false);
});
test('three distinct westbound route starts',()=>{
 assert.deepEqual(c.ROUTES.map(r=>r.mile),[8.08,12.6,20.39]);assert.equal(c.trainingRoute('unknown').id,'local');assert.equal(c.CDL_EXIT,'4B');
});
test('exit gate rejects unsafe speeds lanes impacts and route errors',()=>{
 assert.equal(c.allowExit(safe),true);
 for(const change of [{speed:2.25},{speed:NaN},{speed:-1},{rightLane:false},{collisions:1},{offroadSeconds:.5},{speedSeconds:.5},{exit:'4C'}])assert.equal(c.allowExit({...safe,...change}),false,JSON.stringify(change));
});
test('city rig longitudinal footprint and heavy handling configuration',()=>{
 const a=c.rigCenters({x:5,z:10,yaw:0},20);assert.equal(a.length,5);assert.deepEqual(a[2],{x:5,z:10});assert.ok(Math.abs(a[0].z-1.6)<1e-9);assert.ok(a[4].z>18);
 assert.ok(c.TRUCK_TRAINING.wheelbase>5);assert.equal(c.TRUCK_TRAINING.kind,'semi');
});
test('six scripted cab checks: initial, progression, and final fault readings',()=>{
 assert.equal(Object.keys(c.BRAKE_LABS).length,6);assert.equal(c.brakeState('unlisted'),null);
 for(const [id,lab] of Object.entries(c.BRAKE_LABS)){const a=c.brakeState(id),z=c.brakeState(id,lab.actions.length);assert.ok(!a.done);assert.ok(a.next);assert.ok(z.done);assert.equal(z.next,'');}
 assert.equal(c.brakeState('air-leak',5).primary,119);assert.equal(c.brakeState('air-warning',4).primary,40);assert.equal(c.brakeState('air-emergency',3).primary,12);
});
test('static entrypoints, assets, accessible controls, and conditional route gates present',()=>{
 const html=read(root+'cdl-school.html'),js=read(root+'cdl-school.js'),highway=read(root+'i70.js'),city=read(root+'kc-3d.js');
 for(const id of ['rig-view','station','speak','feedback','launch','brake-action','air-primary','air-secondary'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(js,/speechSynthesis\.speak/);assert.match(js,/brakeState/);assert.match(js,/passed\(rec.answers\)/);
 assert.match(highway,/params.get\('cdl'\)==='1'/);assert.match(highway,/allowExit\(/);assert.match(highway,/CITY_URL/);
 assert.match(city,/params.get\('cdl'\)==='1'/);assert.match(city,/cdlProgress.highway===true/);assert.match(city,/tour.buses.values/);
 assert.match(read(root+'institute.html'),/cdl-school.html/);assert.match(read(root+'universe.js'),/cdl-school.html/);
 assert.match(read('deploy/build-casino.mjs'),/floorFiles.push\('cdl-school.html','cdl-school.js','cdl-school.css','cdl-training-core.js'\)/);
 assert.match(read('src/site-assets.ts'),/\/truck-driving-school/);
});
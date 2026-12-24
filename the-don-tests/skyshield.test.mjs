import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDefense,startDefense,stepDefense,pauseDefense,dash,shield,pulse,recruitResident,SHELTER,SCENARIOS} from '../public/the-don/skyshield-core.js';
import {GROUP_SIZE,memberAt,rosterPage,dutyTotals,activeGroup} from '../public/the-don/action-group.js';
import {recordDefense,gardenStats,readGarden,recordCourse,recordRescue} from '../public/the-don/garden-profile.js';
test('20,000 unique stable fictional names and tags with rotating duties',()=>{
 const names=new Set(),tags=new Set();for(let i=0;i<GROUP_SIZE;i++){const m=memberAt(i);names.add(m.name);tags.add(m.tag)}
 assert.equal(names.size,GROUP_SIZE);assert.equal(tags.size,GROUP_SIZE);assert.equal(rosterPage(0,'BB-G-20000').total,1);
 assert.equal(Object.values(dutyTotals(0)).reduce((a,b)=>a+b,0),GROUP_SIZE);assert.notDeepEqual(activeGroup(0),activeGroup(48));
});
test('all three original operations and both roles support ground and remote pilot play',()=>{
 for(const sc of SCENARIOS)for(const role of ['ally','don'])for(const mode of ['ground','pilot']){
  const s=startDefense(createDefense(sc.id,role,mode));assert.equal(s.agents.length,10);
  for(let i=0;i<1500&&s.status==='playing';i++)stepDefense(s,.06,{x:Math.sin(i*.03),z:Math.cos(i*.03),fire:true,dash:i%60===0,shield:true});
  assert.ok(s.time>0);assert.ok(s.disabled+s.squadDisabled>0);assert.ok(s.evaded>0);assert.ok(s.clinic>=0&&s.clinic<=100);assert.ok(s.player.hp>=0&&s.player.hp<=100);assert.notEqual(s.status,'playing');
 }
});
test('rescue, abstract pulse, cooldown, pause and pilot bounds',()=>{
 const s=startDefense(createDefense('harbor','don','pilot'));s.player.x=s.residents[0].x;s.player.z=s.residents[0].z;assert.ok(recruitResident(s));
 s.residents[0].x=SHELTER.x;s.residents[0].z=SHELTER.z;s.player.x=SHELTER.x;s.player.z=SHELTER.z;stepDefense(s,.05);assert.equal(s.safe,1);
 s.drones.push({id:77,x:0,z:25,hp:1,kind:'kite',cue:3,phase:0,state:'hover'});assert.ok(pulse(s));assert.equal(s.disabled,1);assert.equal(pulse(s),false);
 assert.ok(dash(s));assert.equal(dash(s),false);assert.ok(shield(s));pauseDefense(s);const time=s.time;stepDefense(s,.06,{x:1});assert.equal(s.time,time);
});
test('Garden local records persist and never double count repeated missions',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};recordDefense(storage,'harbor',4);recordDefense(storage,'harbor',2);recordCourse(storage,'zephyr',5);recordRescue(storage,1,3);recordRescue(storage,1,1);
 assert.deepEqual(gardenStats(readGarden(storage)),{visits:0,showcase:1,courseGates:5,rescued:3,protected:4,commendations:0});
});

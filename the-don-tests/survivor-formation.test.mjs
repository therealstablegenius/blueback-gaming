import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,step,interact,distance,isBlocked,EXIT} from '../public/the-don/game-core.js';

function quiet(ep,mode='ally'){
 const s=createRun(ep,mode);s.drones=[];s.spawnCd=1e9;
 if(s.boss)s.boss.cool=1e9;
 return s;
}
function cluster(ep,heading,mode){
 const s=quiet(ep,mode);
 Object.assign(s.player,{x:0,z:8,heading});
 for(const o of s.objects)Object.assign(o,{x:0,z:9.5});
 for(const o of s.objects)assert.ok(interact(s));
 return s;
}
function minSpacing(s){
 const following=s.objects.filter(o=>o.state==='following');
 return Math.min(...following.flatMap((o,i)=>following.slice(i+1).map(p=>distance(o,p))));
}
test('multi-rescue survivors settle into distinct stable trailing slots across headings, roles and timesteps',()=>{
 let min=Infinity,maxRadius=0,cases=0;
 for(const ep of EPISODES.filter(e=>e.mode==='rescue'))for(const heading of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const mode of ['ally','don'])for(const dt of [1/60,.04,.08]){
  const s=cluster(ep,heading,mode);
  for(let i=0;i<Math.ceil(2/dt);i++)step(s,dt);
  min=Math.min(min,minSpacing(s));assert.ok(minSpacing(s)>1.9,`ep=${ep.id} gap=${minSpacing(s)}`);
  for(const o of s.objects){
   maxRadius=Math.max(maxRadius,distance(o,s.player));
   assert.ok(distance(o,s.player)>=2.42&&distance(o,s.player)<=2.48);
   assert.ok(Math.sin(heading)*(o.x-s.player.x)+Math.cos(heading)*(o.z-s.player.z)<0,'trailing');
  }
  const settled=s.objects.map(({x,z})=>({x,z}));
  for(let i=0;i<30;i++)step(s,dt);
  assert.deepEqual(s.objects.map(({x,z})=>({x,z})),settled,'stationary formation must not jitter');
  assert.equal(s.progress,0);assert.equal(s.score,0);cases++;
 }
 console.log(JSON.stringify({cases,minSpacing:min,maxRadius}));
});
test('rescue stride never exceeds prior 8-unit/s cap; existing solid collision, movement and extraction remain valid',()=>{
 let states=0,completions=0;
 for(const ep of EPISODES.filter(e=>e.mode==='rescue'))for(const dt of [1/60,.04,.08])for(const mode of ['ally','don']){
  const s=cluster(ep,Math.PI,mode);
  // Block one trailing slot only; the existing direct follow fallback must not penetrate the solid.
  s.obstacles=[{x:2.3,z:8.8,w:.8,d:.8}];
  for(let i=0;i<Math.ceil(2/dt);i++){
   const old=s.objects.map(o=>({...o}));step(s,dt);
   s.objects.forEach((o,j)=>{assert.ok(distance(o,old[j])<=8*dt+1e-8);assert.equal(isBlocked(s,o.x,o.z,.45),false)});
   states++;
  }
  s.obstacles=[];
  // Exercise actual travel from the existing cluster to the existing evacuation zone.
  for(let i=0;i<Math.ceil(4.2/dt);i++)step(s,dt,{z:-1});
  assert.ok(distance(s.player,EXIT)<1,'player travel unchanged');
  for(let i=0;i<Math.ceil(4/dt)&&s.status==='playing';i++)step(s,dt);
  assert.equal(s.status,'complete');assert.equal(s.progress,ep.count);
  assert.equal(s.score,ep.count*250+500);
  assert.equal(s.events.filter(e=>e==='Survivor safe.').length,ep.count);completions++;
 }
 console.log(JSON.stringify({states,completions}));
});
test('single escort keeps original stop radius; waiting and secured rescue participants do not drift',()=>{
 const ep=EPISODES.find(e=>e.mode==='escort'),s=quiet(ep);
 Object.assign(s.player,{x:0,z:8});Object.assign(s.objects[0],{x:0,z:14});
 assert.equal(interact(s),false);Object.assign(s.player,{x:0,z:11});assert.ok(interact(s));
 for(let j=0;j<150;j++)step(s,.04);
 assert.ok(distance(s.player,s.objects[0])<=2.1&&distance(s.player,s.objects[0])>=1.78);
 const r=quiet(EPISODES[0]),before=r.objects.map(o=>({...o}));
 step(r,.08);assert.deepEqual(r.objects,before);
 r.objects[0].state='secured';const secured={...r.objects[0]};step(r,.08);
 assert.deepEqual(r.objects[0],secured);
});

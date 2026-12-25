import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from 'three';
import {sh9Release,actWindow} from './src/sh9-release.ts';
import {siteRedirect} from './src/site-assets.ts';
import {episodes} from './public/slaughterhouse9/radio.js';
import {newRun,stepRun} from './public/slaughterhouse9/run.js';
import {KcmoEnuTransform} from './public/slaughterhouse9/geo.js';
import {corridor} from './public/slaughterhouse9/corridor.js';
import {hydratePeople} from './public/slaughterhouse9/people.js';
import {bluebackRoster} from './public/slaughterhouse9/blueback.js';
const root=new URL('./public/slaughterhouse9/',import.meta.url);
const read=file=>JSON.parse(readFileSync(new URL(file,root)));
const numbers=Array.from({length:9},(_,i)=>i+1);
test('KC release gate protects each playable module, radio bank and resident list until 7 pm',()=>{
  const site='/slaughterhouse9/';
  assert.equal(siteRedirect('/slaughterhouse9','?act=1'),site+'index.html?act=1');
  const first=Date.parse('2026-12-23T09:00:00-06:00');
  assert.equal(actWindow(first).open,1);
  for(const n of numbers.slice(1)){
    const t=Date.parse('2026-12-'+(22+n)+'T19:00:00-06:00');
    assert.equal(actWindow(t-1).open,n-1);assert.equal(actWindow(t-1).next,t);
    assert.equal(actWindow(t).open,n);
    assert.equal(JSON.parse(sh9Release(site+'release.json',t).body).open,n);
    for(const file of ['act-'+n+'.js','questions-'+n+'.json','blueback-'+n+'.json',...(n===9?['estate.js','estate.css','hangar-flight.js']:[])]){
      assert.equal(sh9Release(site+file,t-1).status,404);
      assert.equal(sh9Release(site+file,t),null);
    }
  }
  assert.equal(sh9Release(site+'act-10.js',first).status,404);
  assert.equal(sh9Release('/kc-3d',first),null);
  const end=Date.parse('2027-01-01T04:00:00Z');
  assert.equal(actWindow(end).next,null);
  for(const name of readdirSync(root))assert.equal(sh9Release(site+name,end),null,name);
});
test('500 unique calls with distinct choices, an answer and an explanation',()=>{
 const seen=new Set();
 for(const n of numbers){
  const all=[...episodes[n].questions,...read('questions-'+n+'.json').map(([q,right,a,b,why])=>({q,choices:[right,a,b],answer:0,why}))];
  assert.equal(all.length,n<=5?56:55);
  for(const {q,choices,answer,why} of all){
   const key=q.toLowerCase().replace(/[^a-z0-9]/g,'');
   assert.ok(!seen.has(key),q);seen.add(key);
   assert.ok(why&&choices[answer],q);
   assert.equal(new Set(choices.map(s=>s.toLowerCase().trim())).size,3,q);
  }
 }
 assert.equal(seen.size,500);
});
test('Act I can be cleared without assistance and fails when unattended',()=>{
 for(const fps of [24,30,60,120])for(const active of [false,true]){
  const s=newRun();
  for(let i=0;i<fps*85&&!['won','lost'].includes(s.phase);i++){
    const next=s.items.find(o=>!o.taken);
    const obstacles=s.items.filter(o=>o.at===next.at);
    const lane=next.kind==='radio'?next.x/3:[s.lane,0,-1,1].find(n=>!obstacles.some(o=>o.x===3*n));
    stepRun(s,1/fps,active?{pressLeft:lane<s.lane,pressRight:lane>s.lane}:{});
  }
  assert.equal(s.phase,active?'won':'lost');
  if(active){assert.equal(s.radios,11);assert.equal(s.lives,3)}
 }
});
test('The KC pins round-trip. Street and hangar use sampled terrain',()=>{
 const geo=new KcmoEnuTransform(),route=corridor(read('kc-data.json'));
 for(const act of numbers){
  const p=route.point(act,{progress:.5});
  assert.ok(p.elevation>0);
  const r=geo.localToGps(...geo.gpsToLocal(p.lat,p.lon,p.elevation));
  assert.ok(Math.abs(r.lonDeg-p.lon)+Math.abs(r.latDeg-p.lat)<1e-8);
  assert.ok(Math.abs(r.altM-p.elevation)<1e-4);
 }
 assert.ok(route.crossings.length>=6);
 assert.ok(route.point(1).lon>route.point(1,{progress:1}).lon);
});
test('Two character packs are distinct. Wildlife uses the single current edition',()=>{
 const blue=bluebackRoster(numbers.map(n=>read('blueback-'+n+'.json')));
 const sh=hydratePeople(read('people.json'),blue);
 assert.equal(blue.actors.filter(a=>a.type==='zombie').length,1500);
 assert.equal(sh.entities.filter(a=>a.category==='zombie').length,1500);
 assert.equal(new Set([...sh.entities,...blue.actors].map(a=>a.id)).size,6000);
 for(const i of numbers){
  assert.ok(sh.line(i));
  assert.ok(sh.pick(i,'Walker').pace()>0);
  assert.ok(sh.pick(i,'Tiger').pace()>0);
 }
 const wild=read('wildlife.json');
 assert.equal(wild.rows.length,3000);
 assert.equal(new Set(wild.types.map(t=>t.archetype_id)).size,12);
 for(const row of wild.rows)assert.ok(wild.types[row[0]]&&row.every(Number.isFinite));
});

// The browser serves the pinned Three module at this absolute URL. Node
// resolves the same r170 development dependency for real mesh/pose tests.
async function caveModules(){
 const hook=registerHooks({resolve(specifier,context,next){return next(specifier==='/casino-floor/three.module.js'?'three':specifier,context)}});
 try{return {kit:await import('./public/slaughterhouse9/cave-kit.js'),act:(await import('./public/slaughterhouse9/act-2.js')).default}}finally{hook.deregister()}
}
const point=new T.Vector3();
function soleBottom(host){
 let min=Infinity;
 host.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const vertices=mesh.geometry.getAttribute('position');
  for(let i=0;i<vertices.count;i++){
   point.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrixWorld);min=Math.min(min,point.y);
  }
 });
 return min;
}
test('Ram Gate: 4 articulated legs support the scaled ram, and planted soles stay in world space',async()=>{
 const {kit}=await caveModules(),k=kit.cavern(2),ram=kit.animal(k);
 const scale=1.3,duty=.56,period=.94;
 ram.root.scale.setScalar(scale);
 try{
  const legs=ram.root.children.filter(o=>o.name.startsWith('ram-leg-'));
  assert.equal(legs.length,4);
  const feet=legs.map(leg=>leg.getObjectByName('ram-hoof'));
  assert.ok(feet.every(f=>f&&f.parent!==ram.root));
  let drawMeshes=0;legs.forEach(leg=>leg.traverse(o=>{if(o.isMesh)drawMeshes++}));
  assert.equal(drawMeshes,12); // 3 batched meshes per leg; no per-toe draws.
  let samples=0,contacts=0,compared=0,maxDrift=0,maxLift=0;
  for(let turn=0;turn<10;turn++){
   const prior=Array(4).fill(null);
   for(let i=0;i<=120;i++){
    const d=7.43*i/120;
    ram.root.position.set((turn%3-1)*3,0,-7.5+d);ram.poseCharge(d);k.scene.updateMatrixWorld(true);
    let grounded=0;
    for(let n=0;n<feet.length;n++){
     const foot=feet[n],leg=legs[n],sole=soleBottom(foot);
     const phase=(d/scale/period+(leg.position.x*leg.position.z>0?0:.5))%1;
     const contact=phase<=duty;
     assert.ok(sole>=-1e-6,'hoof above floor');maxLift=Math.max(maxLift,sole);
     if(contact){
      assert.ok(Math.abs(sole)<1e-6,'planted sole meets floor');grounded++;contacts++;
      const now=foot.getWorldPosition(new T.Vector3());
      if(prior[n]&&phase>=prior[n].phase){
       const drift=now.distanceTo(prior[n].now);maxDrift=Math.max(maxDrift,drift);compared++;
       assert.ok(drift<1e-6,'no foot sliding during continuous stance');
      }
      prior[n]={phase,now};
     }else prior[n]=null;
     assert.ok(soleBottom(leg)>=-1e-6,'no shin or leg penetrates the floor');
    }
    assert.ok(grounded>=2,'diagonal support throughout charge');samples++;
   }
  }
  assert.equal(samples,1210);assert.ok(contacts>2400&&compared>1900);
  assert.ok(maxLift>.20&&maxLift<.24,'visible swing clearance');
  console.log(`Ram metric: ${samples} poses, ${contacts} planted hooves, ${compared} stance intervals, max slip ${maxDrift.toExponential(2)} m`);
 }finally{k.dispose()}
});
test('Ram Gate: actual scene completes eight braces or loses after three breaches; tiger pose path remains available',async()=>{
 const {kit,act}=await caveModules();
 const k=kit.cavern(3),tiger=kit.animal(k,true);
 try{
  const legs=tiger.root.children.filter(g=>g.isGroup&&Math.abs(g.position.x)>.2);
  assert.equal(legs.length,4);tiger.pose(.8);
  legs.forEach((leg,i)=>assert.equal(leg.rotation.x,Math.sin(.8+(i===0||i===3?0:Math.PI))*.59));
 }finally{k.dispose()}
 for(const succeed of [true,false]){
  let draws=0;
  const renderer={render(scene,camera){draws++;const leg=scene.getObjectByName('ram-leg--1--1');assert.ok(leg&&camera.isPerspectiveCamera);}};
  const game=act.create(renderer),targets=[1,0,2,2,1,2,0,1];
  try{
   for(let i=0;i<5000&&!game.status().result;i++){
    const state=game.status(),target=targets[Math.min(7,Math.round(state.progress*8))];
    game.step(1/120,succeed?{pressLeft:target<state.lane,pressRight:target>state.lane,action:true}:{});
    if(i%24===0)game.draw(i%48===0?16/9:9/16,0);
   }
   assert.equal(game.status().result,succeed?'won':'lost');
   assert.equal(game.status().metric,succeed?'8 / 8':'0 / 8');assert.ok(draws>20);
  }finally{game.dispose()}
 }
});

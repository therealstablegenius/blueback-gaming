import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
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
    for(const file of ['act-'+n+'.js','questions-'+n+'.json','blueback-'+n+'.json',...(n===9?['estate.js','estate.css','hangar-flight.js','estate-ledger.js','manor.js','manor-world.js','manor-tv.js','manor-lineup.js','manor-program.mp4','manor-roads.js','manor.css']:[])]){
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

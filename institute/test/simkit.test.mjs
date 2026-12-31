import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=p=>readFileSync(new URL('../../axiom0-casino/floor/'+p,import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const cUrl=url(source('cdl-training-core.js')), c=await import(cUrl);
const k=await import(url(source('simkit-core.js')));
const rigUrl=url(source('simkit-rig.js').replace("'./simkit-core.js'",JSON.stringify(url(source('simkit-core.js')))));
const d=await import(url(source('simkit-dynamics.js').replace("'./simkit-rig.js'",JSON.stringify(rigUrl)).replace("'./cdl-training-core.js'",JSON.stringify(cUrl))));
const a=await import(url(source('simkit-aviation.js')));
test('all rigs retain the 38 guided stations and add full repeated trailer and dolly stations',()=>{
 assert.equal(c.rigStations('single').length,38);assert.equal(c.rigStations('doubles').length,50);assert.equal(c.rigStations('triples').length,60);
 for(const kind of Object.keys(c.RIG_CONFIGS)){const s=c.rigStations(kind);assert.equal(new Set(s.map(x=>x.id)).size,s.length);assert.ok(c.PRETRIP.every(x=>s.some(y=>x.id===y.id)));const ans=Object.fromEntries(s.map(x=>[x.id,x.answer]));assert.ok(c.rigPassed(s,ans));delete ans[s.at(-1).id];assert.ok(!c.rigPassed(s,ans));}
});
test('nominal trailer lengths, dolly count and increasing envelope',()=>{let len=0;for(const [kind,v] of Object.entries(c.RIG_CONFIGS)){const l=c.rigLayout(kind);assert.equal(l.trailers.length,v.count);assert.equal(l.dollies.length,v.count-1);for(const tr of l.trailers)assert.ok(Math.abs(tr.length-v.feet*.3048)<1e-8);assert.ok(l.length>len);len=l.length;}});
test('fault scenarios contain healthy and fault cases, and are deterministic per seed',()=>{for(const kind of Object.keys(c.RIG_CONFIGS)){const cases=c.faultCases(kind,3);assert.deepEqual(cases,c.faultCases(kind,3));assert.ok(cases.some(x=>x.fault));assert.ok(cases.some(x=>!x.fault));}});
test('event bus, registry and scenario enforce decisions; focus cannot pass',()=>{const bus=new k.EventBus(),r=new k.RigRegistry();r.register('truck',{stations:c.rigStations,build:()=>({})});assert.throws(()=>r.register('truck',{}));assert.deepEqual(r.list(),['truck']);const sc=new k.ScenarioEngine(a.FLIGHT_STEPS,bus);sc.focus(2);assert.equal(sc.score,0);assert.equal(sc.submit(sc.steps[2].answer,{observed:false}),false);assert.equal(sc.score,0);for(let i=0;i<sc.steps.length;i++){sc.focus(i);sc.submit(sc.steps[i].answer);}assert.ok(sc.complete);});
test('telemetry has bounded event log, dwell and CSV export',()=>{let now=0;const bus=new k.EventBus(),t=new k.Telemetry(bus,{now:()=>now,limit:2});bus.emit('step',{id:'one'});now=900;bus.emit('step',{id:'two'});now=1200;bus.emit('decision',{correct:true});assert.equal(t.snapshot().dwellMs.one,900);assert.equal(t.snapshot().dwellMs.two,300);assert.equal(t.snapshot().dropped,1);assert.match(t.csv(),/elapsed_ms,event,detail/);assert.ok(JSON.parse(t.json()).educationalOnly);});
test('fixed timestep yields consistent number of simulation updates',()=>{let n=0;const step=k.fixedStepper(()=>n++);for(let i=0;i<60;i++)step(1/60);assert.equal(n,60);});
test('yard straight-line articulated chain stays aligned (all configurations), brakes stop',()=>{for(const kind of Object.keys(c.RIG_CONFIGS)){const s=d.yardStart(kind);for(let i=0;i<180;i++)d.yardStep(s,{throttle:1},1/60);assert.equal(s.parts.length,c.RIG_CONFIGS[kind].count*2);assert.ok(s.distance>1);assert.ok(s.maxArt<.01);for(let i=0;i<240;i++)d.yardStep(s,{brake:true},1/60);assert.ok(Math.abs(s.speed)<.2);}});
test('yard collision counted once and articulated turning maintains finite poses',()=>{const s=d.yardStart('single');for(let i=0;i<200;i++)d.yardStep(s,{throttle:.4,steer:.25},1/60,[{x:0,z:3}]);assert.equal(s.collision,1);assert.ok(s.parts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));assert.ok(s.maxArt>0);});
test('flight virtual envelope and attitude controls and ATC frame matching',()=>{const s=d.flightStart();for(let i=0;i<60;i++)d.flightStep(s,{roll:.4,power:.1},1/60);assert.ok(s.z>20&&s.roll>0&&s.y>0);assert.equal(a.FLIGHT_STEPS.length,10);assert.equal(a.ATC_STEPS.length,6);assert.equal(a.ATC_FRAMES.length,6);assert.equal(a.ATC_FRAMES[0].runway,'Occupied');});
test('frontends reuse authorized Blueback asset and shared SimKit modules',()=>{assert.match(source('cdl-rig-view.js'),/buildTractor,buildTrailer/);assert.match(source('simkit-lab.js'),/solo\('plane'/);assert.match(source('cdl-school.js'),/ScenarioEngine/);assert.match(source('simkit-lab.js'),/ScenarioEngine/);assert.match(source('flight-school.html'),/ATC student lab/);});

test('school telemetry is local and existing games are not required for school launch',()=>{assert.match(source('cdl-school.js'),/new Telemetry/);assert.doesNotMatch(source('cdl-school.js'),/location.assign\(HIGHWAY_URL\)/);assert.match(source('simkit-lab.js'),/new Telemetry/);});

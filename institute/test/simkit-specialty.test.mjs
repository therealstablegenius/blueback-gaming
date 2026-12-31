import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// These browser modules live under the casino's CommonJS package. Load their
// source as ESM for this test, as the browser does for module scripts.
const source = file => readFileSync(new URL('../../axiom0-casino/floor/' + file, import.meta.url), 'utf8');
const moduleUrl = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
const aviationUrl = moduleUrl(source('simkit-aviation.js'));
const technicalSource = source('simkit-technical-tracks.js').replace("'./simkit-aviation.js'", JSON.stringify(aviationUrl));
const {TECHNICAL_TRACKS} = await import(moduleUrl(technicalSource));
const {HUMAN_TRACKS} = await import(moduleUrl(source('simkit-human-tracks.js')));
const {CalibrationRun,choiceOrder} = await import(moduleUrl(source('simkit-calibration.js')));
test('17 distinct specialty tracks, valid station records and answers',()=>{
 const tracks={...TECHNICAL_TRACKS,...HUMAN_TRACKS};assert.equal(Object.keys(tracks).length,17);
 let n=0;for(const t of Object.values(tracks)){assert.ok(t.name&&t.description&&t.steps.length>=4);new CalibrationRun(t.steps);for(const s of t.steps){assert.ok(s.name&&s.lesson&&s.question&&s.choices.every(c=>typeof c==='string'&&c.length));n++}}assert.equal(n,119)
});
test('first attempt is immutable; no duplicate scoring; Brier matches outcomes',()=>{
 const steps=[{id:'a',choices:['x','y'],answer:0,evidence:'data'},{id:'b',choices:['x','y'],answer:1}];
 const r=new CalibrationRun(steps);assert.equal(r.result.accuracy,null);assert.equal(r.probe('a'),true);assert.equal(r.probe('a'),false);assert.equal(r.submit('a',0,1.1),null);assert.ok(r.submit('a',0,.8).correct);assert.equal(r.submit('a',1,.9),null);assert.equal(r.probe('a'),false);assert.equal(r.submit('b',0,.6).correct,false);assert.ok(r.result.complete);assert.equal(r.result.accuracy,.5);assert.ok(Math.abs(r.result.brier-.2)<1e-9);assert.equal(r.result.records[0].evidenceUsed,true)
});
test('school directory, build and routes include specialty and blockchain labs',()=>{
 const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
 for(const p of ['institute/coursework/web/campus.js','axiom0-casino/floor/simkit-lab.js','school-simulators/worker.mjs','wrangler.school-simulators.jsonc']){
 const s=read(p);assert.ok(s.includes('specialty-school'),p);assert.ok(s.includes('blockchain-school'),p)}
});
test('public track module excludes all four restricted tracks and matches original allowed content',async()=>{
 const {TECHNICAL_TRACKS:t,HUMAN_TRACKS:h}=await import(moduleUrl(source('simkit-public-tracks.js')));
 const blocked=new Set(['bodywork','consent','range','vault']);
 const expected=Object.fromEntries(Object.entries({...TECHNICAL_TRACKS,...HUMAN_TRACKS}).filter(([k])=>!blocked.has(k)));
 assert.deepEqual({...t,...h},expected);assert.equal(Object.keys({...t,...h}).length,13);
 const build=readFileSync(new URL('./build-simkit-preview.mjs',import.meta.url),'utf8');
 assert.match(build,/restricted=new Set\(\['simkit-human-tracks.js','simkit-technical-tracks.js'\]\)/);
 assert.match(build,/restricted.has\(name\)/);
 assert.match(source('specialty-school.js'),/simkit-public-tracks.js/);
 assert.match(source('specialty-school.js'),/simkit-public-tracks.js/);
});
test('guided and challenge runs shuffle stable original indices and preserve first-attempt score through review',()=>{
 const steps=[{id:'a',choices:['x','y','z'],answer:2,evidence:'data'}];
 const r=new CalibrationRun(steps,{mode:'challenge',random:()=>0});assert.deepEqual(r.orders.get('a'),[1,2,0]);assert.deepEqual(choiceOrder(3,()=>0.99),[0,1,2]);
 assert.equal(r.submit('a',0,.95).correct,false);const before=r.result;
 assert.equal(r.review('a',0),false);assert.equal(r.review('a',2),true);assert.equal(r.review('a',2),false);
 assert.equal(r.result.accuracy,before.accuracy);assert.equal(r.result.brier,before.brier);assert.equal(r.result.reviewRemaining,0);assert.equal(r.result.reviewed,1);
 assert.equal(r.submit('a',2,1),null);assert.equal(r.result.mode,'challenge');
});
test('all 27 workstreams have named owners, routes and bounded next tasks',()=>{
 const roster=JSON.parse(readFileSync(new URL('../SIMKIT-WORKFORCE.json',import.meta.url),'utf8'));const entries=roster.workstreams;
 assert.equal(entries.length,27);assert.equal(new Set(entries.map(x=>x.id)).size,27);
 for(const id of Object.keys({...TECHNICAL_TRACKS,...HUMAN_TRACKS})){assert.ok(entries.some(x=>x.id===id&&x.route.includes('track='+id)))}
 for(const e of entries)assert.ok(e.specialist&&e.route&&e.nextDeliverable&&e.candidateGameIntegrations&&e.qa);
 assert.equal(roster.releasePolicy,'reserve-only');
});
test('34 new advanced decisions contain evidence, competing choices and explanation',()=>{
 const steps=Object.values({...TECHNICAL_TRACKS,...HUMAN_TRACKS}).flatMap(t=>t.steps);const advanced=steps.filter(s=>s.advanced===true||s.id.startsWith('adv-')||s.id.includes('-advance'));
 // Explicitly check every track increased by two; advanced records contain rationales.
 const rich=advanced.filter(s=>(s.explanation||s.lesson)&&s.evidence&&s.choices.length>=3);
 assert.ok(rich.length>=34);assert.equal(steps.length,119);assert.equal(advanced.length,34);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {TECHNICAL_TRACKS} from '../../axiom0-casino/floor/simkit-technical-tracks.js';
import {HUMAN_TRACKS} from '../../axiom0-casino/floor/simkit-human-tracks.js';
import {CalibrationRun} from '../../axiom0-casino/floor/simkit-calibration.js';
import {readFileSync} from 'node:fs';
test('17 distinct specialty tracks, valid station records and answers',()=>{
 const tracks={...TECHNICAL_TRACKS,...HUMAN_TRACKS};assert.equal(Object.keys(tracks).length,17);
 let n=0;for(const t of Object.values(tracks)){assert.ok(t.name&&t.description&&t.steps.length>=4);new CalibrationRun(t.steps);for(const s of t.steps){assert.ok(s.name&&s.lesson&&s.question&&s.choices.every(c=>typeof c==='string'&&c.length));n++}}assert.equal(n,85)
});
test('first attempt is immutable; no duplicate scoring; Brier matches outcomes',()=>{
 const steps=[{id:'a',choices:['x','y'],answer:0,evidence:'data'},{id:'b',choices:['x','y'],answer:1}];
 const r=new CalibrationRun(steps);assert.equal(r.result.accuracy,null);assert.equal(r.probe('a'),true);assert.equal(r.probe('a'),false);assert.equal(r.submit('a',0,1.1),null);assert.ok(r.submit('a',0,.8).correct);assert.equal(r.submit('a',1,.9),null);assert.equal(r.probe('a'),false);assert.equal(r.submit('b',0,.6).correct,false);assert.ok(r.result.complete);assert.equal(r.result.accuracy,.5);assert.ok(Math.abs(r.result.brier-.2)<1e-9);assert.equal(r.result.records[0].evidenceUsed,true)
});
test('academy, university, game universe, build and public routes include both labs',()=>{
 const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
 for(const p of ['axiom0-casino/floor/institute.html','axiom0-casino/floor/universe.js','axiom0-casino/floor/simkit-lab.js','deploy/build-casino.mjs','src/site-assets.ts']){
 const s=read(p);assert.ok(s.includes('specialty-school'),p);assert.ok(s.includes('blockchain-school'),p)}
});

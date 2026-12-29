import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// These browser modules are self-contained. Read the exact source as ESM
// despite the enclosing casino package's CommonJS configuration.
function loadBrowserModule(name) {
 const path = new URL('../../axiom0-casino/floor/' + name, import.meta.url);
 const source = readFileSync(path).toString('base64');
 return import('data:text/javascript;base64,' + source);
}
const { LABS } = await loadBrowserModule('practice3d-specs.js');
const { createRun, moveObject, moveTo, completeGoal, validateSpec } = await loadBrowserModule('practice3d-core.js');

function exercise(LABS, createRun, moveObject, moveTo, completeGoal, validateSpec, assert) {
 const spec=LABS.atc;
 const target=id=>spec.objects.find(o=>o.id===id);
 const select=(run,id)=>{run.selected=id;};
 const move=(run,id,zone)=>{const t=target(zone);return moveTo(run,id,t.x,t.z,spec);};
 for(const lab of Object.values(LABS)) assert(validateSpec(lab));
 const run=createRun(spec);
 select(run,'a');
 assert(move(run,'a','hold').ok);
 select(run,'b');
 assert(move(run,'b','hold').ok);
 const occupied=completeGoal(run,spec);
 if(occupied.ok) return {occupiedPlacementBlocked:false};
 assert(run.step===0&&run.actions.length===0&&!run.objects.b.placed,'a blocked action must not advance');
 assert(moveTo(run,'a',-9,7,spec).ok);
 assert(completeGoal(run,spec).ok);
 select(run,'a');
 const before=JSON.stringify(run.objects.a);
 const distance=run.distance;
 assert(!move(run,'a','hold').ok);
 assert(!move(run,'a','hold').ok);
 assert(run.collisions===1&&run.distance===distance&&JSON.stringify(run.objects.a)===before);
 assert(moveTo(run,'a',-8,-2,spec).ok);
 assert(!moveTo(run,'a',-8,-8,spec).ok,'drag sweep protects the placed token');
 assert(!moveObject(run,'a','north',3,spec).ok,'direction controls protect the same zone');
 assert(run.collisions===2&&run.objects.a.z===-2);
 assert(moveTo(run,'a',-5,-2,spec).ok);
 assert(moveTo(run,'a',0,-5,spec).ok);
 assert(completeGoal(run,spec).ok);
 select(run,'c');
 assert(move(run,'c','stand').ok);
 assert(completeGoal(run,spec).ok&&run.completed);
 const replay=createRun(spec);
 select(replay,'b');assert(move(replay,'b','hold').ok&&completeGoal(replay,spec).ok);
 select(replay,'a');assert(move(replay,'a','taxi').ok&&completeGoal(replay,spec).ok);
 select(replay,'c');assert(move(replay,'c','stand').ok&&completeGoal(replay,spec).ok);
 assert(replay.completed&&replay.collisions===0);
 assert(run.actions.filter(e=>e.type==='place').length===3);
 assert(run.actions.filter(e=>e.type==='contact').length===2);
 assert(!Object.values(LABS).filter(lab=>lab!==spec).some(lab=>lab.occupiedZoneRadius));
 const other=LABS.law,caseRun=createRun(other);
 assert(moveTo(caseRun,'case',-7,-3,other).ok);
 caseRun.selected='case';assert(completeGoal(caseRun,other).ok&&caseRun.step===1);
 return {occupiedPlacementBlocked:true,contactEpisodes:run.collisions,completed:run.completed,clearRunContacts:replay.collisions,validatedSpecs:Object.keys(LABS).length,exportedEvents:JSON.parse(JSON.stringify(run)).actions.length};
}
const report=exercise(LABS,createRun,moveObject,moveTo,completeGoal,validateSpec,assert);
assert(report.occupiedPlacementBlocked, 'another aircraft already occupies the target');
console.log(JSON.stringify(report));

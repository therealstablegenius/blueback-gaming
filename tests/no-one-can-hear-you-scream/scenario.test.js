import test from 'node:test';import assert from 'node:assert/strict';import {SCENARIOS,createScenario,stepScenario,hazardZones} from '../src/systems/Scenario.js';
test('nine unique scenarios',()=>assert.equal(new Set(SCENARIOS.map(s=>s.effect)).size,9));
test('cistern water drains stamina but walkway does not',()=>{assert.equal(stepScenario(createScenario(2),1,{x:7,z:0,y:0},100).stamina,90);assert.equal(stepScenario(createScenario(2),1,{x:0,z:0,y:0},100).stamina,100)});
test('rail hazard telegraphs then activates and airborne player avoids damage',()=>{assert.ok(hazardZones(3,2.5)[0].warning);assert.ok(hazardZones(3,4)[0].active);assert.ok(stepScenario(createScenario(3),4,{x:0,z:0,y:0},100).damage>0);assert.equal(stepScenario(createScenario(3),4,{x:0,z:0,y:1},100).damage,0)});
test('chapel darkness cycles',()=>{assert.equal(stepScenario(createScenario(6),7,{x:0,z:0,y:0},100).dark,true);assert.equal(stepScenario(createScenario(6),2,{x:0,z:0,y:0},100).dark,false)});

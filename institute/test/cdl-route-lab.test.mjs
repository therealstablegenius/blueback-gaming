// Pure regression checks for the self-study map/height lab. Run: node --test institute/test/cdl-route-lab.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const js=fs.readFileSync(new URL('../../axiom0-casino/floor/institute.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../../axiom0-casino/floor/institute.html',import.meta.url),'utf8');
const start=js.indexOf('const CDL_CASES ='),end=js.indexOf('function setupCDLLab');
assert(start>=0&&end>start);
const ctx=vm.createContext({});
vm.runInContext(js.slice(start,end),ctx);
const calc=s=>vm.runInContext(s,ctx);
test('height arithmetic blocks equal or higher, unknown never clears',()=>{
 assert.equal(calc('cdlHeight(13,6)'),162);
 assert.equal(calc('cdlRisk(cdlHeight(13,6))'),'blocked');
 assert.equal(calc('cdlRisk(cdlHeight(12,0))'),'blocked');
 assert.equal(calc('cdlRisk(cdlHeight(11,11))'),'verify');
 for(const input of ['cdlHeight("",0)','cdlHeight(13,12)','cdlHeight(13,1.5)'])assert.equal(calc('cdlRisk('+input+')'),'unknown');
 assert.equal(calc('cdlRisk(150,null)'),'unknown');
});
test('bounded tile selection and corridor identifier',()=>{
 assert.equal(calc('cdlTilePlans(39.105,-94.579).length'),9);
 assert.equal(calc('cdlTilePlans(0,0).length'),0);
 assert.equal(calc('CDL_CASES.i70.pattern.test("I-70")'),true);
 assert.equal(calc('CDL_CASES.i70.pattern.test("I-700")'),false);
});
test('five-question mastery and missing answers',()=>{
 assert.equal(calc('cdlQuizScore([1,2,0,1,2])'),5);
 assert.equal(calc('cdlQuizScore([null,null,null,null,null])'),0);
});
test('school map controls, accessibility status and navigation exist',()=>{
 for(const id of ['cdl-map','cdl-canvas','cdl-feet','cdl-inches','cdl-quiz','cdl-check','cdl-retry','cdl-score','cdl-area','cdl-map-load','cdl-map-status','cdl-decision'])assert(html.includes('id="'+id+'"'),id);
 assert(js.includes('#membership-plans,#cdl-map'));
 assert(html.includes('href="#cdl-map"'));
 assert(html.includes('role="status"'));
});

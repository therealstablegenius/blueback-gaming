import test from 'node:test';
import assert from 'node:assert/strict';
import {ARSENAL,browseEquipment,catalogMatches,CATALOG_DOMAINS,CATALOG_READINESS_LABELS} from '../public/the-don/arsenal.js';
import {MODEL_IDS} from '../public/the-don/arsenal-models.js';
import {EPISODES} from '../public/the-don/campaign.js';

const readinessKeys=Object.keys(CATALOG_READINESS_LABELS);
const domainKeys=['all',...CATALOG_DOMAINS];
// Retain the independent public match predicate as a reference: count each
// facet with a separate full scan, rather than reproducing the indexed loop.
function reference({readiness,query,domain,modelIds,chapter}){
 const ids=(mode,category)=>ARSENAL.filter(item=>catalogMatches(item,mode,query,category,modelIds,chapter)).map(item=>item.id);
 return {
  ids:ids(readiness,domain),
  readinessCounts:Object.fromEntries(readinessKeys.map(key=>[key,ids(key,domain).length])),
  domainCounts:Object.fromEntries(domainKeys.map(key=>[key,ids(readiness,key).length]))
 };
}
test('indexed catalog matches independent predicates across dynamic model and chapter availability',()=>{
 const profiles=[[],MODEL_IDS,MODEL_IDS.filter((_,i)=>i%2===0)];
 const cases=[
  ['all','all',''],
  ['inspectable','all','  fictional '],
  ['prototype','Protection','  Veil '],
  ['unmodeled','Engineering',''],
  ['chapter-utility','Rescue',' float  rescue '],
  ['chapter-utility','all',''],
  ['utility','Medical','  POD '],
  ['vehicle','Sea','survey'],
  ['invalid','all',''],['all','invalid',''],
  ['all','all','missing asset'],
  ['all','all',null]
 ];
 for(const chapter of [...EPISODES,null])for(const modelIds of profiles)for(const [readiness,domain,query] of cases){
  const input={readiness,domain,query,modelIds,chapter};
  assert.deepEqual(browseEquipment(input),reference(input),JSON.stringify({readiness,domain,query,episode:chapter?.id,modelCount:modelIds.length}));
 }
});
test('reusing and mutating a caller model list never leaves stale facet counts or returned state',()=>{
 const modelIds=[];
 const input={readiness:'prototype',modelIds,chapter:EPISODES[0],query:'',domain:'all'};
 const initial=browseEquipment(input);
 assert.equal(initial.ids.length,0);
 modelIds.push(...MODEL_IDS);
 const next=browseEquipment(input);
 assert.equal(next.ids.length,3);
 assert.deepEqual(next,reference(input));
 next.ids.push('invalid');next.readinessCounts.all=-1;next.domainCounts.all=-1;
 assert.deepEqual(browseEquipment(input),reference(input));
 modelIds.length=0;
 assert.deepEqual(browseEquipment(input),initial);
});

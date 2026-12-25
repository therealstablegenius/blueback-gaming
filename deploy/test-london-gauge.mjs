import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// The floor package is CommonJS in Node, but browsers load this standalone file as an ES module.
const source = await readFile(new URL('../axiom0-casino/floor/live-feeds.js', import.meta.url));
const {anchorageLevel, tideText, kingstonStage, stageText, renderLive, regionForMile, LIVE} = await import('data:text/javascript;base64,'+source.toString('base64'));
const measure = 'http://environment.data.gov.uk/flood-monitoring/id/measures/3400TH-level-stage-i-15_min-mASD';
const row = {measure,dateTime:'2026-12-25T17:45:00Z',value:4.552};
const t = Date.parse(row.dateTime);
const parse = (r,now=t)=>kingstonStage({items:[r]},now);
test('only Kingston stage in metres relative to local datum',()=>{
  assert.deepEqual(parse(row),{metres:4.552,at:t});
  for(const value of [null,'4.552',Infinity,NaN,{},-999,50]) assert.equal(parse({...row,value}),null);
  for(const id of [measure.replace('3400TH','3401TH'),measure.replace('mASD','mAOD'),measure+'xx'])
    assert.equal(parse({...row,measure:id}),null);
  for(const dateTime of ['2026-02-31T17:45:00Z','bad',null,row.dateTime.slice(0,-1)])
    assert.equal(parse({...row,dateTime},Date.parse('2026-03-03T17:46:00Z')),null);
  assert.equal(kingstonStage({},t),null);
  assert.equal(parse(row,t-1),null);
  const earlier={...row,dateTime:'2026-12-25T17:30:00Z'};
  assert.equal(kingstonStage({items:[null,earlier,row,earlier]},t).at,t);
});
test('local ageing at one and six hours',()=>{
  const sample=parse(row);
  assert.match(stageText(sample,t,false),/^Observed .* UTC · 4.552 m above local gauge datum/);
  assert.match(stageText(sample,t+3600000,true),/^Cached · Delayed observation/);
  assert.match(stageText(sample,t+21600000,true),/unavailable/);
  assert.equal(parse(row,t+21600000),null);
});
test('unsupported regions never fall back to Missouri, I-70 mappings intact',()=>{
  for(const id of ['dxb','tyo','cpt','toString','__proto__','unknown']){
    const el={textContent:'old'}; renderLive(el,id); assert.equal(el.textContent,'');
  }
  assert.deepEqual([34,35,205,206].map(regionForMile),['kc','mid','mid','stl']);
  assert.equal(LIVE.como,LIVE.mid); assert.equal(LIVE.jc,LIVE.mid);
  assert.deepEqual(['kc','mid','stl'].map(id=>LIVE[id].length),[7,3,6]);
});

const tide = { t:'2026-12-25 18:48', v:'8.095', f:'0,0,0,0', q:'p' };
const obs = Date.parse('2026-12-25T18:48:00Z');
const level = (row, now=obs, id='9455920') => anchorageLevel({metadata:{id},data:[row]},now);
test('Anchorage only accepts unflagged preliminary observations, never forecasts',()=>{
  assert.equal(level(tide).metres,8.095);
  assert.equal(level({...tide,v:'-0.130'}).metres,-0.13);
  for (const v of ['','-99.900', 'nan', '23.400', null, true, 0, {}, '2e0']) assert.equal(level({...tide,v}),null);
  for (const f of [null,'1,0,0,0','0,1,0,0','0,0,1,0','0,0,0,1']) assert.equal(level({...tide,f}),null);
  assert.equal(level(tide,obs,'9455921'),null);
  assert.equal(level({...tide,q:'unknown'}),null);
  assert.equal(anchorageLevel({metadata:{id:'9455920'},predictions:[tide]},obs),null);
  assert.equal(level({...tide,t:'2026-02-31 18:48'},Date.parse('2026-03-03T18:49Z')),null);
  assert.equal(level(tide,obs-1),null);
});
test('Anchorage labels preliminary, cached and delayed readings and expires them',()=>{
  const sample=level(tide);
  assert.match(tideText(sample,obs,false),/^Observed 2026-12-25 18:48 UTC .*8.095 m relative to mean lower low water .*preliminary/);
  assert.match(tideText(sample,obs+1800000,true),/^Cached · Delayed observation/);
  assert.match(tideText(sample,obs+7200000,true),/unavailable/);
  assert.match(tideText({at:obs,metres:2},obs,true),/unavailable/);
});

test('variable decimal precision and newest eligible reading in unordered hour',()=>{
  const next = {...tide,t:'2026-12-25 18:54',v:'7.93'};
  const data = [next,null,tide,{...tide,t:'2026-12-25 19:00',f:'1,0,0,0'}];
  assert.equal(anchorageLevel({metadata:{id:'9455920'},data},obs+720000).metres,7.93);
  for (const v of ['0','1.2','-1.23']) assert.equal(level({...tide,v}).metres,Number(v));
});

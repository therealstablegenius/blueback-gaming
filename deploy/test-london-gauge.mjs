import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// The floor package is CommonJS in Node, but browsers load this standalone file as an ES module.
const source = await readFile(new URL('../axiom0-casino/floor/live-feeds.js', import.meta.url));
const {planetaryKp, planetaryKpText, comoStage, comoStageText, jcStage, jcStageText, stlStage, stlStageText, anchorageLevel, tideText, kingstonStage, stageText, renderLive, regionForMile, LIVE} = await import('data:text/javascript;base64,'+source.toString('base64'));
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
  assert.deepEqual(['kc','mid','stl'].map(id=>LIVE[id].length),[11,3,6]);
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

const stlProps={monitoring_location_id:'USGS-07010000',parameter_code:'00065',statistic_id:'00011',unit_of_measure:'ft',time:'2026-12-25T19:30:00+00:00',value:'2.37',approval_status:'Provisional',qualifier:null};
const stlNow=Date.parse(stlProps.time);
const stlFeature=properties=>({type:'Feature',properties});
const stlCollection=(...properties)=>({type:'FeatureCollection',features:properties.map(stlFeature)});
test('St Louis accepts only timestamped fixed-station gage height in feet',()=>{
 const parse=(changes={},now=stlNow)=>stlStage(stlCollection({...stlProps,...changes}),now);
 const sample=parse(); assert.deepEqual(sample,{station:'USGS-07010000',at:stlNow,feet:2.37,quality:'Provisional'});
 assert.match(stlStageText(sample,stlNow,false),/^Observed 2026-12-25 19:30 UTC · 2\.37 ft .*provisional/);
 assert.match(stlStageText(sample,stlNow+3600000,true),/^Cached · Delayed observation/);
 assert.match(stlStageText(sample,stlNow+21600000,true),/unavailable/);
 assert.equal(parse({},stlNow-1),null);assert.equal(parse({},stlNow+21600000),null);
 for(const changes of [{monitoring_location_id:'USGS-07010001'},{parameter_code:'00060'},{statistic_id:'00003'},{unit_of_measure:'m'},{qualifier:'estimated'},{approval_status:'Unknown'},{time:'2026-02-31T19:30:00+00:00'},{time:'2026-12-25T19:30:00-06:00'},{value:'NaN'},{value:''},{value:2.37},{value:'-99'},{value:'2e2'}])
   assert.equal(parse(changes,stlNow),null);
 assert.equal(parse({value:'-1.2',approval_status:'Approved'}).feet,-1.2);
 assert.equal(stlStage({predictions:[stlProps]},stlNow),null);
 const earlier={...stlProps,time:'2026-12-25T19:15:00Z',value:'2.3'};
 assert.equal(stlStage(stlCollection(earlier,stlProps),stlNow).feet,2.37);
 assert.equal(stlStage(stlCollection(earlier,stlProps,earlier),stlNow),null);
});

test('Jefferson City rejects St Louis readings and cache entries in both directions',()=>{
  const jc = {...stlProps,monitoring_location_id:'USGS-06910450',value:'7.43'};
  const local = jcStage(stlCollection(jc),stlNow);
  assert.equal(local.feet,7.43);
  assert.equal(jcStage(stlCollection(stlProps),stlNow),null);
  assert.equal(stlStage(stlCollection(jc),stlNow),null);
  assert.match(stlStageText(local,stlNow,true),/unavailable/);
  assert.match(jcStageText(stlStage(stlCollection(stlProps),stlNow),stlNow,true),/unavailable/);
  assert.match(jcStageText(local,stlNow+3600000,true),/^Cached · Delayed observation.*7\.43 ft/);
  assert.match(jcStageText(local,stlNow+21600000,true),/unavailable/);
  for(const bad of [{unit_of_measure:'m'},{qualifier:'estimated'},{parameter_code:'00060'},{value:'-999'},{approval_status:null}])
    assert.equal(jcStage(stlCollection({...jc,...bad}),stlNow),null);
  assert.equal(jcStage(stlCollection(jc),stlNow-1),null);
});

test('Columbia uses Hinkson Creek only; rejects cross-station data, stale and future samples',()=>{
 const props={...stlProps,monitoring_location_id:'USGS-06910230',time:'2026-12-25T22:00:00Z',value:'4.02'};
 const now=Date.parse('2026-12-25T23:04:24Z'), sample=comoStage(stlCollection(props),now);
 assert.equal(sample.feet,4.02); assert.match(comoStageText(sample,now,false),/^Delayed observation.*4\.02 ft.*provisional/);
 assert.equal(comoStage(stlCollection(stlProps),now),null);
 assert.equal(jcStage(stlCollection(props),now),null); assert.equal(stlStage(stlCollection(props),now),null);
 assert.match(comoStageText(jcStage(stlCollection({...stlProps,monitoring_location_id:'USGS-06910450'}),now),now,true),/unavailable/);
 assert.match(comoStageText(sample,now,true),/^Cached · Delayed observation/);
 assert.match(comoStageText(sample,sample.at+21600000,true),/unavailable/);
 assert.equal(comoStage(stlCollection({...props,time:'2026-12-25T23:05:00Z'}),now),null);
 for(const bad of [{qualifier:'estimated'},{approval_status:'Unknown'},{unit_of_measure:'m'},{parameter_code:'00060'},{value:'NaN'}]) assert.equal(comoStage(stlCollection({...props,...bad}),now),null);
});

test('Riders Hub is an external KC action only, with no game coordinates or tracking parameters', () => {
  const hub = 'https://lets.ridekc.org/';
  const links = id => LIVE[id].filter(([,url]) => new URL(url).hostname === 'lets.ridekc.org');
  for (const region of Object.keys(LIVE)) assert.equal(links(region).length, region==='kc'?1:0);
  const [[label,href]] = links(regionForMile(2));
  assert.match(label, /RideKC.*predictions.*new tab/);
  assert.equal(href, hub);
  assert.deepEqual(links(regionForMile(35)), []);
  assert.deepEqual(links(regionForMile(249)), []);
});

test('Enter on the Riders Hub link stays local without cancelling native navigation', () => {
  const previous=globalThis.document;
  try {
    const actions=[];
    globalThis.document={createElement:tag=>({tag,addEventListener(type,fn){this[type]=fn;}})};
    renderLive({append(node){actions.push(node);}},'kc');
    const anchor=actions.find(n=>n.href==='https://lets.ridekc.org/');
    assert.equal(anchor.target,'_blank');
    assert.equal(anchor.rel,'noopener noreferrer');
    let stopped=0;
    for(const key of ['Escape','Tab','Enter']) {
      const e={key,stopPropagation(){stopped++;},preventDefault(){assert.fail('native link action cancelled');}};
      anchor.keydown(e);
      assert.equal(stopped,key==='Enter'?1:0);
    }
  } finally { if(previous===undefined) delete globalThis.document; else globalThis.document=previous; }
});

for (const [title, board, label] of [
  ['KDOT road map', 'https://www.kandrive.gov/', /KDOT.*Kansas road conditions and work zones.*new tab/],
  ['MCI board', 'https://flykc.com/flight-information', /MCI.*arrivals and departures.*new tab/],
  ['KC Streetcar boards', 'https://kcstreetcar.org/how-to-ride/arrival-times/', /KC Streetcar.*arrival predictions.*new tab/],
]) test(title + ' is a KC-only native external link', () => {
  for (const region of Object.keys(LIVE)) assert.equal(LIVE[region].filter(([,url])=>url===board).length,region==='kc'?1:0);
  assert.match(LIVE[regionForMile(2)].find(([,url])=>url===board)[0], label);
  for(const mile of [35,205,206,249])assert.ok(!LIVE[regionForMile(mile)].some(([,url])=>url===board));
  const previous=globalThis.document;
  try {
    const actions=[];
    globalThis.document={createElement:tag=>({tag,addEventListener(type,fn){this[type]=fn;}})};
    renderLive({append(node){actions.push(node);}},'kc');
    const anchor=actions.find(n=>n.href===board);
    assert.equal(anchor.target,'_blank');assert.equal(anchor.rel,'noopener noreferrer');
    let stopped=0;
    for(const key of ['Escape','Tab','Enter']) {
      anchor.keydown({key,stopPropagation(){stopped++;},preventDefault(){assert.fail('native navigation cancelled');}});
      assert.equal(stopped,key==='Enter'?1:0);
    }
  } finally {if(previous===undefined) delete globalThis.document;else globalThis.document=previous;}
});

test('NOAA global Kp parses latest valid estimate only; strict age and provenance',()=>{
  const t=Date.parse('2026-12-26T02:59:00Z');
  const row={time_tag:'2026-12-26T02:59:00',kp_index:1,estimated_kp:1.33,kp:'1P'};
  const parse=(r,now=t)=>planetaryKp([r],now);
  const sample=parse(row);
  const quiet=parse({...row,kp_index:0,estimated_kp:0,kp:'0Z'});
  assert.match(planetaryKpText(quiet,t,false),/Global Kp 0\.00 \/ 9/);
  assert.deepEqual(sample,{kind:'noaa-estimated-kp',at:t,kp:1.33});
  assert.match(planetaryKpText(sample,t,false),/^Estimate .* UTC · Global Kp 1\.33 \/ 9 \(estimated\)/);
  assert.match(planetaryKpText(sample,t+900000,true),/^Cached · Delayed estimate/);
  assert.match(planetaryKpText(sample,t+3600000,true),/unavailable/);
  for(const estimated_kp of [null,undefined,'1.33',NaN,Infinity,-0.01,9.01])assert.equal(parse({...row,estimated_kp}),null);
  for(const time_tag of [null,'2026-02-31T02:59:00','2026-12-26T02:59:00Z','2026-12-26T03:00:00','2026-12-26T02:59:55'])
    assert.equal(parse({...row,time_tag}),null);
  assert.equal(parse(row,t-1),null);
  assert.equal(parse(row,t+3600000),null);
  assert.equal(planetaryKp({predictions:[row]},t),null);
  assert.equal(planetaryKp(Array(501).fill(row),t),null);
  assert.equal(planetaryKp([row,{...row,time_tag:'2026-12-26T02:58:00',estimated_kp:0}],t).kp,1.33);
  assert.match(planetaryKpText({at:t,kp:1.33},t,true),/unavailable/);
  assert.match(planetaryKpText({kind:'noaa-estimated-kp',at:t,metres:2},t,true),/unavailable/);
});


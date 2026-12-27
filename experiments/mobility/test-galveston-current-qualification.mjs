import test from 'node:test';
import assert from 'node:assert/strict';
import {fixedCurrentRequest as request,qualifyGalvestonCurrent as check} from './galveston-current-qualification.mjs';
const end=Date.parse('2026-12-27T06:03:00Z');
const now=Date.parse('2026-12-27T06:04:28Z');
// Minimal transcribed fields from public fixed station observation and metadata.
// Other cases are synthetic mutations, no vessel or player data.
const frame={metadata:{id:'g09010'},data:[
 {t:'2026-12-27 05:45',s:'11.3',d:'285',b:'30'},
 {t:'2026-12-27 05:51',s:'14.0',d:'290',b:'30'}]};
const bins={self:'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations/g09010/bins.json',
 units:'meters',real_time_bin:30,nbr_of_bins:1,bins:[{num:30,depth:null,distance:121.01,qc_flag:1,is_pics:true}]};
const args=()=>({request:request(end),frame:structuredClone(frame),bins:structuredClone(bins),now});
const bad=mutate=>{const a=args();mutate(a);const r=check(a);assert.equal(r.status,'UNAVAILABLE');assert.equal(r.eligibleForPublicDisplay,false);assert(!Object.hasOwn(r,'speedMps'));};
test('request contains fixed station, observation product, bounded UTC range and metric units',()=>{
 const a=request(end);const u=new URL(a.url);assert.equal(a.endMs-a.beginMs,3600000);assert.equal(u.searchParams.get('product'),'currents');assert.equal(u.searchParams.get('time_zone'),'gmt');assert.equal(u.searchParams.get('units'),'metric');assert.equal(u.searchParams.get('station'),'g09010');
 assert.equal(request(end+1),null);assert.equal(request(NaN),null);
});
test('original public reference fields qualify for review only, cm/s to m/s',()=>{
 const r=check(args());assert.equal(r.status,'FRESH_REVIEW');assert.equal(r.speedMps,.14);
 assert.equal(r.at,Date.parse('2026-12-27T05:51:00Z'));assert.equal(r.ageMs,808000);
 assert.equal(r.binDistanceM,121.01);assert.equal(r.binGeometry,'SIDE_LOOKING_DISTANCE_NOT_DEPTH');
 assert.equal(r.eligibleForPublicDisplay,false);assert(!Object.hasOwn(r,'direction'));
});
test('HTTP 200 error and empty results fail closed; predictions rejected',()=>{
 bad(a=>a.frame={error:{message:'No data was found.'}});bad(a=>a.frame.data=[]);
 bad(a=>{a.frame.predictions=[];});bad(a=>{a.request.url=a.request.url.replace('product=currents','product=currents_predictions')});
});
test('timestamp boundary follows observation age, not receipt clock',()=>{
 const a=args(),at=Date.parse('2026-12-27T05:51:00Z');
 a.now=at+20*60000-1;assert.equal(check(a).status,'FRESH_REVIEW');
 a.now=at+20*60000;assert.equal(check(a).status,'DELAYED_REVIEW');
 a.now=at+60*60000-1;assert.equal(check(a).status,'DELAYED_REVIEW');
 a.now=at+60*60000;assert.equal(check(a).status,'UNAVAILABLE');
});
test('wrong station/bin, unknown quality field, malformed units and depth cannot be silently relabelled',()=>{
 bad(a=>a.frame.metadata.id='g06010');bad(a=>a.frame.data[1].b='29');bad(a=>a.frame.data[0].q='p');
 bad(a=>a.bins.units='feet');bad(a=>a.bins.real_time_bin=31);bad(a=>a.bins.bins[0].depth=5);
 bad(a=>a.bins.bins[0].qc_flag=null);bad(a=>a.bins.bins.push({...a.bins.bins[0]}));
});
test('strict UTC timestamps, duplicate time, missing direction and nonfinite speed fail closed',()=>{
 bad(a=>a.frame.data[0].t='2026-02-30 05:45');bad(a=>a.frame.data[0].t='2026-12-27 06:04');
 bad(a=>a.frame.data[0].t=a.frame.data[1].t);bad(a=>delete a.frame.data[0].d);
 bad(a=>a.frame.data[0].s='NaN');bad(a=>a.frame.data[0].s='-2');bad(a=>a.frame.data[0].s='0x10');
 bad(a=>a.frame.data[0].d='361');
});
test('unordered rows select most recent; no assumptions of current or surface-depth flow',()=>{
 const a=args();a.frame.data.reverse();assert.equal(check(a).speedMps,.14);
 const r=check(a);assert.equal(r.quality,'PRELIMINARY_QC_MEANING_UNVERIFIED');assert.equal(r.eligibleForPublicDisplay,false);
});
test('request tampering, future local clock, and oversized envelope fail closed',()=>{
 bad(a=>a.request.metadataURL='https://example.invalid');bad(a=>a.request.beginMs=end-12);
 bad(a=>a.now=end-1);bad(a=>a.frame.data=Array(13).fill(a.frame.data[0]));
});

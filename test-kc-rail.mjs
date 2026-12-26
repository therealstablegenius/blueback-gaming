import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeRail,kcRail} from './src/kc-rail.mjs';
const now=1800000000000;
const p={source:'LIVE',kind:'streetcar',public_eligible:true,id:'public-car',lat:39.0999,lon:-94.5835,heading_deg:90,ts_ms:now};
test('observed coordinates preserved; schedule never substituted',()=>{
 const a=normalizeRail({source:'LIVE',at:now,tracks:[p,{...p,id:'sim',source:'GTFS_SIM'}]},now,'source','LIVE');
 assert.equal(a.tracks.length,1);assert.equal(a.tracks[0].lat,p.lat);assert.equal(a.tracks[0].lon,p.lon);
 assert.equal(normalizeRail({source:'GTFS_SIM',at:now,tracks:[]},now,'x','LIVE').state,'STALE');
});
test('invalid, outside region, or old tracks rejected',()=>assert.equal(normalizeRail({source:'LIVE',at:now,tracks:[{...p,ts_ms:now-31000},{...p,lat:40},{...p,public_eligible:false}]},now,'x','LIVE').tracks.length,0));
test('unconfigured does not issue requests',async()=>{const r=await kcRail(new Request('https://example.com/api/kc-rail'),{}, {now,fetch:()=>{throw Error('unexpected');}});assert.equal((await r.json()).state,'NOT_CONFIGURED');});

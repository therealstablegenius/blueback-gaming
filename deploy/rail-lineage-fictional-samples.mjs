// Entirely synthetic data for offline diagnostic. Location values below are
// invented examples only to exercise the existing rail adapter's scope check.
import {FIXTURE_KIND} from './rail-lineage-fixture-gate.mjs';
export const NOW=Date.UTC(2026,11,27,23,58,0);
const seconds=v=>v/1000;
const entity=(key,ageMs)=>({key,route:'fixture-streetcar-route',kind:'vehicle-position',positionTimestampSec:seconds(NOW-ageMs)});
const track=(id,ageMs)=>({id,source:'LIVE',kind:'streetcar',public_eligible:true,lat:39.06,lon:-94.58,heading_deg:15,speed_mps:4,ts_ms:NOW-ageMs});
export const fixture=()=>({
  receipt:{evidenceKind:FIXTURE_KIND,header:{version:'2.0',incrementality:'FULL_DATASET',timestampSec:seconds(NOW-5000)},entities:[entity('fixture_a',10000),entity('fixture_b',90000)]},
  bridge:{source:'LIVE',at:NOW-5000,tracks:[track('fixture_a',10000)]}
});
export const deliveredFromBridge=bridge=>({state:'AVAILABLE',source:'LIVE',at:bridge.at,tracks:bridge.tracks.map(({id,source,kind,ts_ms})=>({id,source,kind,ts_ms}))});
export const restampedOld=()=>{const v=fixture();v.bridge.tracks.push(track('fixture_b',1000));return v;};

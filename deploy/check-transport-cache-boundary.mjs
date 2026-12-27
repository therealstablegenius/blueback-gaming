// Offline acceptance gate for existing public normalized transport adapters.
// Uses only synthetic fixtures, no credentials, network, real IDs or raw data.
// Intentionally exits nonzero on a stale output, so do not consider this a
// passing release gate until both independent adapter owners resolve the defect.
import {kmkcAir,forgetAir} from '../src/kmkc-air.mjs';
import {kcRail} from '../src/kc-rail.mjs';
const now=1_800_000_000_000;
const air={public_id:'anon_fixture_test_0001',public_eligible:true,civil:true,lat:39.123,lon:-94.5928,alt_msl_m:400,heading_deg:45,speed_mps:60,ts_ms:now-44_000,on_ground:false,kind:'prop'};
const rail={id:'fixture-car',public_eligible:true,kind:'streetcar',source:'LIVE',lat:39.0999,lon:-94.5835,heading_deg:90,ts_ms:now-29_000,speed_mps:8};
const cases=[
 ['air',kmkcAir,{KMKC_FEED_ENABLED:'true',KMKC_FEED_URL:'https://air.example.invalid/normalized',KMKC_FEED_TOKEN:'fixture',KMKC_FEED_ATTRIBUTION:'fixture'},{at:air.ts_ms,tracks:[air]},45000],
 ['rail',kcRail,{KC_RAIL_MODE:'LIVE',KC_RAIL_URL:'https://rail.example.invalid/normalized',KC_RAIL_ATTRIBUTION:'fixture'},{at:rail.ts_ms,source:'LIVE',tracks:[rail]},30000]
];
for(const [name,handler,env,frame,limit] of cases){
 forgetAir();let calls=0;const f=async()=>{calls++;return new Response(JSON.stringify(frame))};
 const req=new Request('https://example.invalid');
 const first=await(await handler(req,env,{now,fetch:f})).json();
 const later=await(await handler(req,env,{now:now+5000,fetch:f})).json();
 const expired=later.tracks.some(t=>now+5000-t.ts_ms>limit);
 const pass=first.state==='AVAILABLE'&&first.tracks.length===1&&
    first.tracks.every(t=>t.ts_ms===frame.at)&&calls===1&&!expired&&
    later.state==='STALE'&&later.tracks.length===0;
 console.log(JSON.stringify({name,calls,firstState:first.state,firstCount:first.tracks.length,
    firstAgeMs:now-first.tracks[0]?.ts_ms,secondState:later.state,secondCount:later.tracks.length,
    secondAgeMs:later.tracks.length?now+5000-later.tracks[0].ts_ms:null,maxAllowedMs:limit,expiredTrackServed:expired,pass}));
 if(!pass)process.exitCode=1;
}

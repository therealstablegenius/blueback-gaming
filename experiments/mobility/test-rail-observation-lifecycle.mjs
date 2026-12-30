// Disposable fictional QA only, no live provider/coordinates or map writes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=resolve(process.env.BB_TEST_ROOT||'.','axiom0-casino/floor');
const moduleAt=name=>import(pathToFileURL(resolve(dir,name)).href);
const THREE=await moduleAt('three.module.js');
const {KCRailView}=await moduleAt('kc-rail-view.js');
const t=1_800_000_000_000;
const mark=(ts=t,id='fictional',source='LIVE',extra={})=>({id,source,kind:'streetcar',ts_ms:ts,lat:1,lon:2,heading_deg:45,speed_mps:2,...extra});
const frame=(tracks,source='LIVE',state='AVAILABLE')=>({state,source,attribution:'QA fixture only',tracks});
function harness(){
 let next, requests=0;const status=[], scene=new THREE.Scene();
 const view=new KCRailView(scene,{toMeters:(x,z)=>({x,z})},()=>0,{fetcher:async(url)=>{assert.equal(url,'/api/kc-rail');requests++;return {ok:true,json:async()=>next};},onStatus:x=>status.push(x)});
 view.setEnabled(true);
 async function ingest(f){next=f;await view.poll();view.next=Infinity;}
 return {view,scene,status,ingest,requests:()=>requests};
}
test('rail clock rollback removes actual mesh and discarded observation cannot resurrect', async()=>{
 const {view,ingest,status,requests}=harness();await ingest(frame([mark()]));view.update(t);
 assert.equal(view.group.children.length,1);
 const m=view.models.get('fictional');let geoDisposals=0,matDisposals=0;
 m.object.traverse(o=>{o.geometry?.addEventListener('dispose',()=>geoDisposals++);o.material?.addEventListener('dispose',()=>matDisposals++)});
 view.update(t-2000);assert.equal(view.models.size,1);
 view.update(t-2001);assert.equal(view.models.size,0);assert.equal(geoDisposals,7);assert.equal(matDisposals,7);
 view.update(t);assert.equal(view.models.size,0,'a discarded sample must not reappear without a new response');
 assert.equal(view.tracks.length,0);assert.equal(view.state,'STALE');assert.match(status.at(-1),/^Rail feed stale/);
 assert.equal(requests(),1);assert.equal(geoDisposals,7);assert.equal(matDisposals,7);
 await ingest(frame([mark(t+1)]));view.update(t+1);assert.equal(view.models.size,1);assert.match(status.at(-1),/^Observed rail GPS/);
 view.setEnabled(false);assert.equal(view.group.visible,false);assert.equal(view.group.children.length,0);
});
test('age 30 seconds is inclusive; previously nonempty expiry is stale, not fresh empty',async()=>{
 const {view,ingest,status}=harness();await ingest(frame([mark()]));view.update(t+30000);assert.equal(view.models.size,1);
 view.update(t+30001);assert.equal(view.models.size,0);assert.equal(view.state,'STALE');assert.match(status.at(-1),/^Rail feed stale/);
 view.update(t+29000);assert.equal(view.models.size,0,'expired observation cannot revive after clock adjustment');
 await ingest(frame([]));view.update(t+30001);assert.equal(view.state,'AVAILABLE');assert.match(status.at(-1),/^Observed rail GPS · 0 shown/);
});
test('mixed samples retain only current source and original valid position',async()=>{
 const {view,ingest,status}=harness();
 await ingest(frame([mark(t-30001,'old'),mark(t+2001,'future'),mark(NaN,'bad timestamp'),mark(t,'valid'),mark(t,'mixed','GTFS_SIM')]));
 view.update(t);assert.deepEqual([...view.models.keys()],['valid']);assert.deepEqual(view.tracks.map(x=>x.id),['valid']);
 assert.equal(view.models.get('valid').object.position.x,1);assert.equal(view.models.get('valid').object.position.z,2);
 view.update(t+2001);assert.deepEqual([...view.models.keys()],['valid']);assert.equal(view.state,'AVAILABLE');assert.match(status.at(-1),/^Observed rail GPS/);
});
test('fictional schedule mode separately labeled, does not revive rejected sample',async()=>{
 const {view,ingest,status}=harness();await ingest(frame([mark(t,'sim','GTFS_SIM'),mark(t,'live','LIVE')],'GTFS_SIM'));view.update(t);
 assert.deepEqual([...view.models.keys()],['sim']);assert.match(status.at(-1),/^Schedule estimates/);
 view.update(t-2001);assert.equal(view.models.size,0);view.update(t);assert.equal(view.models.size,0);assert.equal(view.state,'STALE');
 await ingest(frame([], 'GTFS_SIM'));view.update(t);assert.match(status.at(-1),/^Schedule estimates · 0 shown/);
});
test('unconfigured and unavailable remain distinct; no request by disabled view',async()=>{
 const {view,ingest,status,requests}=harness();
 await ingest(frame([], 'NONE','NOT_CONFIGURED'));view.update(t);assert.equal(view.state,'NOT_CONFIGURED');assert.match(status.at(-1),/^Rail feed not configured/);
 await ingest(frame([], 'LIVE','UNAVAILABLE'));view.update(t);assert.equal(view.state,'UNAVAILABLE');assert.match(status.at(-1),/^Rail unavailable/);
 view.setEnabled(false);view.update(t);assert.equal(requests(),2);assert.equal(view.group.children.length,0);
});
test('late response after toggle cannot restore a marker, no extra fetch',async()=>{
 let release;const scene=new THREE.Scene();
 const view=new KCRailView(scene,{toMeters:(x,z)=>({x,z})},()=>0,{fetcher:()=>new Promise(r=>release=r)});
 view.setEnabled(true);const pending=view.poll();view.setEnabled(false);
 release({ok:true,json:async()=>frame([mark()])});await pending;view.update(t);
 assert.equal(view.models.size,0);assert.equal(view.tracks.length,0);assert.equal(view.state,'NOT_CONFIGURED');
});
test('fresh observation with temporarily unavailable terrain is not prematurely discarded',async()=>{
 const {view,ingest}=harness();let ground=NaN;view.ground=()=>ground;
 await ingest(frame([mark()]));view.update(t);assert.equal(view.models.size,0);assert.equal(view.tracks.length,1);assert.equal(view.state,'AVAILABLE');
 ground=0;view.update(t);assert.equal(view.models.size,1);
});

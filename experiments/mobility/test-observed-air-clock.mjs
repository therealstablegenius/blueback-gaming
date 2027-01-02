// Existing render-buffer lifecycle QA, local fictional fixtures only. No network or geographic data.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const floor=resolve(process.env.BB_TEST_ROOT||'.','axiom0-casino/floor');
const imp=name=>import(pathToFileURL(resolve(floor,name)).href);
const {ObservedAirBuffer,STALE_MS}=await imp('kmkc-air-core.js');
const {ObservedAirView}=await imp('kmkc-air-view.js');
const {KCRailView}=await imp('kc-rail-view.js');
const THREE=await imp('three.module.js');
const t=1_800_000_000_000;
// Completely fictional marker in a synthetic coordinate frame. Neither a real flight nor a real location.
const marker=(ts=t,id='fictional-marker',extra={})=>({id,source:'OBSERVED',ts_ms:ts,lat:1,lon:2,alt_msl_m:400,heading_deg:90,speed_mps:50,kind:'prop',...extra});
const frame=(tracks,state='AVAILABLE',at=t)=>({source:'OBSERVED',state,at,attribution:'Fictional QA only',tracks});
function airView(fetcher=()=>{throw Error('Unexpected network');}){
 const statuses=[],scene=new THREE.Scene();
 const view=new ObservedAirView(scene,{toMeters:(a,b)=>({x:a,z:b})},0,{fetcher,onStatus:s=>statuses.push(s)});
 view.setEnabled(true);view.next=Infinity;
 return {view,statuses,scene};
}
test('clock moves backward: current buffer rejects positions beyond original +2s tolerance',()=>{
 const b=new ObservedAirBuffer();b.ingest(frame([marker()]),t);
 assert.equal(b.positions(t-2000).length,1,'inclusive skew boundary');
 assert.equal(b.positions(t-2001).length,0,'future position must not remain visible');
 assert.equal(b.tracks.size,0);assert.equal(b.state,'STALE');
});
test('forward expiry: last known track becomes STALE; fresh empty snapshot is AVAILABLE',()=>{
 const b=new ObservedAirBuffer();b.ingest(frame([marker()]),t);
 assert.equal(b.positions(t+STALE_MS).length,1);
 assert.equal(b.positions(t+STALE_MS+1).length,0);
 assert.equal(b.state,'STALE');
 b.ingest(frame([], 'AVAILABLE',t+STALE_MS+1),t+STALE_MS+1);
 assert.equal(b.positions(t+STALE_MS+1).length,0);assert.equal(b.state,'AVAILABLE');
});
test('mixed-age original tracks retain current eligible marker and state',()=>{
 const b=new ObservedAirBuffer();b.ingest(frame([marker(t,'old'),marker(t+10000,'new')],'AVAILABLE',t+10000),t+10000);
 assert.deepEqual(b.positions(t+STALE_MS+1).map(x=>x.id),['new']);
 assert.equal(b.state,'AVAILABLE');
});
test('existing actual Three view removes future model, releases geometry and reports stale',()=>{
 const {view,statuses,scene}=airView();
 view.buffer.ingest(frame([marker()]),t);view.update(true,t);
 assert.equal(scene.children.length,1);assert.equal(view.group.children.length,1);
 const m=view.models.get('fictional-marker');let disposals=0;
 m.object.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposals++));
 assert.equal(view.group.visible,true);
 view.update(true,t-10000);
 assert.equal(view.models.size,0,'future marker must not survive rollback');
 assert.equal(view.group.children.length,0);
 assert.equal(disposals,4,'all original geometries disposed once');
 assert.match(statuses.at(-1),/^Observed feed stale/);
 view.update(true,t);assert.equal(view.models.size,0,'no resurrection without fresh ingest');
 view.buffer.ingest(frame([marker()]),t);view.update(true,t);
 assert.equal(view.models.size,1);assert.match(statuses.at(-1),/^Observed aircraft/);
 view.setEnabled(false);assert.equal(view.models.size,0);assert.equal(view.group.visible,false);
});
test('existing actual Three view ordinary expiry, empty and subsequent valid frame remain distinct',()=>{
 const {view,statuses}=airView();
 view.buffer.ingest(frame([marker()]),t);view.update(true,t);
 view.update(true,t+STALE_MS+1);assert.equal(view.models.size,0);assert.match(statuses.at(-1),/^Observed feed stale/);
 view.buffer.ingest(frame([],'AVAILABLE',t+STALE_MS+1),t+STALE_MS+1);view.update(true,t+STALE_MS+1);
 assert.match(statuses.at(-1),/^Observed aircraft · 0 shown/);
 view.buffer.ingest(frame([marker(t+STALE_MS+2)],'AVAILABLE',t+STALE_MS+2),t+STALE_MS+2);view.update(true,t+STALE_MS+2);
 assert.equal(view.models.size,1);view.setEnabled(false);
});
test('unchanged source mismatch, not configured, disable and late fetch response fail closed',async()=>{
 let release;const {view,statuses}=airView(()=>new Promise(r=>{release=r;}));
 view.buffer.ingest(frame([marker()]),t);view.update(true,t);
 view.buffer.ingest({...frame([marker()]),source:'SIM'},t);view.update(true,t);
 assert.equal(view.models.size,0);assert.match(statuses.at(-1),/^Observed feed unavailable/);
 view.buffer.ingest(frame([],'NOT_CONFIGURED'),t);view.update(true,t);
 assert.match(statuses.at(-1),/^Feed not configured/);
 const pending=view.poll();view.setEnabled(false);
 release({ok:true,json:async()=>frame([marker()])});await pending;view.update(true,t);
 assert.equal(view.models.size,0);assert.equal(view.group.visible,false);assert.equal(view.buffer.state,'NOT_CONFIGURED');
});
test('unchanged rail view already rejects a future marker during clock rollback (control)',()=>{
 const scene=new THREE.Scene(),rail=new KCRailView(scene,{toMeters:(a,b)=>({x:a,z:b})},()=>0,{fetcher:()=>{throw Error('Unexpected network');}});
 rail.setEnabled(true);rail.next=Infinity;rail.state='AVAILABLE';rail.source='LIVE';
 rail.tracks=[{...marker(),source:'LIVE',kind:'streetcar'}];rail.update(t);assert.equal(rail.models.size,1);
 rail.update(t-2001);assert.equal(rail.models.size,0);rail.setEnabled(false);
});

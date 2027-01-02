import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.env.MAP_PAIR||'map4/pair'),mods={};
for(const v of ['before','after']){const dir=root+'/'+v;mods[v]={...await import(pathToFileURL(dir+'/geo-tiles.js')),...await import(pathToFileURL(dir+'/estates-data.js')),T:await import(pathToFileURL(dir+'/three.module.js'))};}
function receipt(v){
 const {ImageryGround,T,geo,tileCrop}=mods[v],scene=new T.Scene(),fallback=new T.Texture(),requests=[];let fallbackDisposals=0;
 fallback.addEventListener('dispose',()=>fallbackDisposals++);
 const g=new ImageryGround(scene,{fallback,url:'http://fixture/{z}/{y}/{x}'});
 g.loader={load(url,ok,_,err){requests.push({url,ok,err});}};
 const lv={z:15,r:2,y:-.1,below:1500},make=(x,y)=>{const t=g.make(x,y,15,lv);g.tiles.set(g.key(x,y,15),t);return t;};
 const a=make(7800,12000),b=make(7801,12000),owned=make(7802,12000),survivor=make(7803,12000);survivor.used=8;
 const track=()=>{let n=0;const t=new T.Texture();t.addEventListener('dispose',()=>n++);return {t,get n(){return n}};};
 const own=track(),late=track(),good=track();
 requests[2].ok(own.t);
 const activeBefore={loaded:g.loaded,keys:[...g.tiles.keys()],geometry:Array.from(survivor.mesh.geometry.attributes.position.array),indices:survivor.mesh.geometry.index.count,uv:Array.from(survivor.mesh.geometry.attributes.uv.array)};
 g.frame=7;const center=geo(-94.58,39.1);
 g.update(.6,center.x,center.z,100000);
 assert.ok(!g.tiles.has(g.key(7800,12000,15))&&!g.tiles.has(g.key(7801,12000,15))&&!g.tiles.has(g.key(7802,12000,15)));
 assert.ok(g.tiles.has(g.key(7803,12000,15)));assert.equal(survivor.mesh.material.map,fallback);
 const requestsBefore=requests.length,loadedBefore=g.loaded,failBefore=g.failures;
 requests[0].ok(late.t);requests[1].err(new Error('late'));
 const stale={fallbackDisposals,ownDisposals:own.n,lateDisposals:late.n,loadedDelta:g.loaded-loadedBefore,failuresDelta:g.failures-failBefore,requestDelta:requests.length-requestsBefore,orphanMap:a.mesh.material.map===late.t};
 requests[3].err(new Error('active fallback'));
 const fallbackReq=requests.at(-1);assert.ok(fallbackReq.url.includes('/14/'));fallbackReq.ok(good.t);
 const crop=tileCrop(7803,12000,15,14),active={repeat:good.t.repeat.toArray(),offset:good.t.offset.toArray(),visible:survivor.mesh.visible,live:suv(survivor),indices:activeBefore.indices,geometry:activeBefore.geometry,uv:activeBefore.uv,keys:[...g.tiles.keys()].sort()};
 assert.deepEqual(active.repeat,[crop.repeat,crop.repeat]);assert.deepEqual(active.offset,[crop.u,crop.v]);assert.equal(active.visible,true);assert.equal(survivor.mesh.material.map,good.t);
 return {stale,active};
 function suv(t){return t.mesh.parent===scene;}
}
const a=receipt('before'),b=receipt('after');
test('known parent reproduces shared fallback disposal, orphan photo and retry after eviction',()=>{
 assert.equal(a.stale.fallbackDisposals,2);assert.equal(a.stale.ownDisposals,1);assert.equal(a.stale.lateDisposals,0);assert.equal(a.stale.loadedDelta,1);assert.equal(a.stale.failuresDelta,1);assert.equal(a.stale.requestDelta,1);assert.equal(a.stale.orphanMap,true);
});
test('candidate retires pending callbacks, keeps shared fallback, disposes tile-owned texture once',()=>{
 const row=process.env.EXPECT_VARIANT==='before'?a:b; assert.deepEqual(row.stale,{fallbackDisposals:0,ownDisposals:1,lateDisposals:1,loadedDelta:0,failuresDelta:0,requestDelta:0,orphanMap:false});
});
test('same active tile geometry/keys/UV parent crop and visibility',()=>{assert.deepEqual(a.active,b.active);console.log(JSON.stringify({baseline:a.stale,candidate:b.stale,geometryVertices:b.active.geometry.length/3,triangles:b.active.indices/3,activeTileCount:b.active.keys.length,repeat:b.active.repeat,offset:b.active.offset}));});

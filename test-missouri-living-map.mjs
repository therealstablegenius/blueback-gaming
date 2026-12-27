import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,copyFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as S from './src/kc-tiles.ts';
import {fakeSources} from './deploy/kc-fixture.mjs';
const dir=mkdtempSync(join(tmpdir(),'bb-missouri-'));
test.after(()=>rmSync(dir,{recursive:true,force:true}));
writeFileSync(join(dir,'package.json'),'{"type":"module"}');
for(const n of ['kc-grid','kc-souls','kc-living-core','kc-mind','kc-society','kc-home','kc-municipal-justice','i70-route','truth-ave-core','public-safety-manager','kc-court','kc3d-citizen-link','kc3d-standing','simkit-core','kc-community-core'])copyFileSync(new URL('./axiom0-casino/floor/'+n+'.js',import.meta.url),join(dir,n+'.js'));
const F=n=>import(pathToFileURL(join(dir,n+'.js')).href);
const G=await F('kc-grid'),K=await F('kc-souls'),L=await F('kc-living-core'),M=await F('kc-mind');
const {I70_ROUTE}=await F('i70-route'),{makeGeodesic}=await F('truth-ave-core');
const {PublicSafetyCallManager}=await F('public-safety-manager'),{MunicipalDocket}=await F('kc-municipal-justice'),{fileCase}=await F('kc-court');
const {CitizenLink}=await F('kc3d-citizen-link'),{CitizenStanding}=await F('kc3d-standing'),{buildDirectory,STATIONS,TEAMS}=await F('kc-community-core');
test('one unchanged KC grid and corridor contains every source I-70 reference sample',()=>{
 assert.deepEqual(G.GRID,S.GRID);
 for(const [,lon,lat] of I70_ROUTE){const t=G.tileAt(lat,lon);assert.ok(G.onGrid(t.c,t.r),JSON.stringify(t));assert.ok(S.onGrid(t.c,t.r));}
 for(const d of G.ALL_DISTRICTS){const t=G.tileAt(d.lat,d.lon);assert.ok(G.onGrid(t.c,t.r));assert.ok(S.onGrid(t.c,t.r));}
 assert.equal(G.onGrid(88,1),false);assert.equal(S.onGrid(88,1),false);
 const geo=makeGeodesic();for(const d of G.ALL_DISTRICTS){const p=geo.toMeters(d.lat,d.lon),q=geo.toLatLon(p.x,p.z);assert.ok(Math.abs(d.lat-q.lat)<1e-10&&Math.abs(d.lon-q.lon)<1e-10);}
});
test('same tile API loads east-side signed row and remains cached',async()=>{
 const t=G.tileAt(38.645,-90.25), saved=new Map(), cache={match:async k=>saved.get(k)?.clone(),put:async(k,v)=>saved.set(k,v.clone())};
 assert.ok(t.r<0);
 const path='https://test.invalid/api/kc/tile/'+t.c+'/'+t.r;
 const opt={fetch:fakeSources(),cache};
 const res=await S.kcMap(new Request(path),opt);assert.equal(res.status,200);const data=await res.json();assert.equal(data.c,t.c);assert.equal(data.r,t.r);assert.equal(data.v,1);
 const again=await S.kcMap(new Request(path),{cache,fetch:()=>{throw Error('cache miss')}});assert.equal(again.status,200);
 assert.equal((await S.kcMap(new Request('https://test.invalid/api/kc/tile/951/-30'),opt)).status,404);
});
test('125000 distinct stable resident IDs with no overlap and correct homes',()=>{
 assert.equal(K.POP,125000);assert.equal(K.KC_TILES.length,313);assert.equal(K.STL_TILES.length,469);assert.equal(new Set(K.TILES).size,782);
 let covered=0;for(const k of K.TILES){const [c,r]=k.split(',').map(Number),[a,b]=K.blockOf(c,r);assert.ok(G.onGrid(c,r));for(let id=a;id<b;id++){assert.equal(K.birthTileFor(id),k);assert.equal(K.soul(id).id,id);assert.ok(L.occupation(id).job);covered++;}}
 assert.equal(covered,125000);assert.equal(K.soul(125000),null);
 for(const id of [0,49999,50000,50159,123456,124999]){for(const t of K.ties(id)){assert.equal(L.residentCity(t.id),L.residentCity(id));assert.ok(K.soul(t.id));}}
});
test('existing saved KC record retains its home, balance and memory; STL can use same citizen world',()=>{
 const previous={v:1,minute:480,cash:{42:1234},events:{42:[{kind:'test',text:'old KC memory'}]}};
 const w=new M.CitizenWorld(()=>previous);assert.equal(w.balance(42),1234);assert.equal(w.eventsOf(42)[0].text,'old KC memory');
 assert.equal(M.focalIds().length,250);assert.ok(w.residents(K.birthTileFor(49999)).includes(49999));assert.ok(w.residents(K.birthTileFor(50000)).includes(50000));
 for(const id of [50000,75000,124999])assert.ok(K.STL_TILES.includes(M.workTile(K.soul(id))));
 const book=new K.MemoryBook();book.add(124999,'hello');assert.equal(book.of(124999)[0].text,'hello');
});
test('same public safety shift coverage, local crews and same court rules',()=>{
 assert.equal([...L.staff.keys()].filter(id=>id<50000).length,408);assert.equal([...L.staff.keys()].filter(id=>id>=50000).length,612);
 for(let minute=0;minute<1440*8;minute+=120)for(const city of ['KC','STL'])for(const service of ['EMS','POLICE','FIRE'])assert.ok(L.eligibleUnit(service,minute,new Set(),city));
 const q=new PublicSafetyCallManager(()=>480,()=> 'STL');const c=q.add('POLICE');assert.ok(c.crew.every(id=>id>=50000));q.advance();const done=q.advance();
 let saved;const docket=new MunicipalDocket({load:()=>saved,save:s=>saved=s});const filed=docket.filePoliceReferral(done,480);assert.ok(filed.ok);assert.ok(filed.case.npcId>=50000);assert.ok(filed.case.evidence.every(x=>x.witnessId>=50000));
 assert.ok(docket.begin(filed.case.id).ok);const heard=docket.adjudicate(filed.case.id,{minute:480});assert.ok(heard.ok);assert.ok(heard.case.panel.every(id=>id>=50000));
 const civil=fileCase({day:1,cases:[]},14,'STL');assert.ok(civil);assert.ok([civil.plaintiff,civil.defendant,civil.witness,...civil.jury].every(id=>id>=50000));assert.ok(civil.id.startsWith('STL-'));
 const standing=new CitizenStanding(),link=new CitizenLink({standing});const p=link.profile(50000);assert.ok(p.district.startsWith('stl-'));standing.apply({district:p.district,delta:10,source:'test',reason:'test'});assert.equal(standing.of(p.district),10);
 const panel=link.drawPanel(23,{district:p.district});assert.ok([panel.defendant,...panel.witnesses,...panel.jurors].every(id=>id>=50000));
});
test('local institutions and shared league include east-side residents',()=>{
 const dir=buildDirectory(480);assert.equal(dir.residents.length,125000);assert.equal(STATIONS.length,16);assert.ok(TEAMS.filter(t=>t.id>='team-6'&&t.id<='team-9').every(t=>t.roster.every(id=>id>=50000)));
 assert.ok(dir.residents.slice(50000).every(r=>r.employerId.startsWith('stl-')));
 const a=L.congregation(6*1440+630,()=>100,'KC'),b=L.congregation(6*1440+630,()=>100,'STL');assert.equal(a.length,399);assert.equal(b.length,399);assert.ok(a.every(id=>id<50000));assert.ok(b.every(id=>id>=50000));
});

test('all original 50000 KC profiles, workplaces and birth tiles match the pinned main baseline byte for byte',()=>{
 const hash=createHash('sha256');for(let id=0;id<50000;id++){hash.update(JSON.stringify(K.soul(id)));hash.update(JSON.stringify(K.birthTileFor(id)));hash.update(JSON.stringify(L.occupation(id)));}
 assert.equal(hash.digest('hex'),'aae3864f7ae682c6f072176fdbd460e15c6090eb16ac9ed6dbc8ab8b2dcae023');
});

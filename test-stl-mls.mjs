import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {homesFeed} from './src/homes.ts';
import {onGrid,GRID} from './src/kc-tiles.ts';
const dir=mkdtempSync(join(tmpdir(),'blueback-stl-mls-'));
test.after(()=>rmSync(dir,{recursive:true,force:true}));
writeFileSync(join(dir,'core.mjs'),readFileSync('axiom0-casino/floor/homes-core.js'));
const H=await import(pathToFileURL(join(dir,'core.mjs')).href);
const at=n=>join(dir,n), req=(url,method='GET')=>new Request('https://test.invalid'+url,{method});
const py=code=>execFileSync('python3',['-B','-c',`import sys;sys.path.insert(0,'tools/homes');import make_sample as m, ingest_bundle as g\n${code}`],{encoding:'utf8'});
const ingest=(zip,db,feed,market='stl',extra=[])=>spawnSync('python3',['-B','tools/homes/ingest_bundle.py',at(zip),at(db),at(db+'.geojson'),'--feed',at(feed),'--market',market,...extra],{encoding:'utf8'});
// Entirely fictional, clearly marked sample listings/photos in a local temporary fixture.
// The false sample flag below is used solely in an in-memory API/worker test after the importer
// explicitly proves sample rejection; no test content is sent to any real service.
py(`
import copy,json,zipfile,hashlib,csv,io
from pathlib import Path
base=Path(${JSON.stringify(dir)})
rows=copy.deepcopy(m.R[:4])
for i,r in enumerate(rows):
    r[7]="SAMPLE STL property "+str(i)
    r[8]="63108";r[9]="";r[10]=38.644+i*.001;r[11]=-90.261
rows[1][2]="Sold"
rows[2][10]=39.0769;rows[2][11]=-94.5511 # KC out of market
rows[3][2]="Active"
m.build(base/'raw.zip',rows=rows,photos=True)
with zipfile.ZipFile(base/'raw.zip') as inp:
    files={n:inp.read(n) for n in inp.namelist()}
man=json.loads(files["manifest.json"])
man["market"]="stl";man["display"]["game_map_permitted"]=True
# seller opt-out from fictional fourth row, and keep checksums correct
raw=list(csv.reader(io.StringIO(files["listings.csv"].decode())))
raw[0].append("InternetEntireListingDisplayYN")
for i,r in enumerate(raw[1:],1):r.extend([""]*(len(raw[0])-1-len(r)));r.append("No" if i==4 else "Yes")
o=io.StringIO();csv.writer(o).writerows(raw);files["listings.csv"]=o.getvalue().encode()
man["checksums"]["listings.csv"]=hashlib.sha256(files["listings.csv"]).hexdigest()
for name,allowed,photos,sample in [("ok.zip",True,True,True),("denied.zip",False,True,True),("facts.zip",True,False,True),("memory-worker.zip",True,True,False)]:
    x=copy.deepcopy(man);x["display"]["game_map_permitted"]=allowed;x["display"]["photos_permitted"]=photos;x["display"]["sample"]=sample
    with zipfile.ZipFile(base/name,"w") as out:
        for k,v in files.items():out.writestr(k,json.dumps(x) if k=="manifest.json" else v)
m.build(base/'kc.zip')
`);
const good=ingest('ok.zip','stl.db','stl.json');assert.equal(good.status,0,good.stderr);
const sample=JSON.parse(readFileSync(at('stl.json'))),photos=JSON.parse(readFileSync(at('stl-photos-001.json')));
const kcRun=ingest('kc.zip','kc.db','kc.json','kc');assert.equal(kcRun.status,0,kcRun.stderr);
const kc=JSON.parse(readFileSync(at('kc.json')));
const fixture={...sample,sample:false}; // memory only; no credentials or network
const store=new Map([['feed',JSON.stringify(kc)],['feed:stl',JSON.stringify(fixture)],...photos.map(p=>[p.key,Buffer.from(p.value,'base64')])]),kv={get:async(k)=>store.get(k)||null};
test('authorized STL importer keeps active local properties only and preserves every photo and public detail',()=>{
 assert.equal(sample.market,'stl');assert.equal(sample.homes.length,1);assert.equal(sample.sample,true);
 const h=H.readFeed(sample).homes[0];assert.equal(h.id,'S-1');assert.equal(h.price,185000);assert.equal(h.beds,3);assert.equal(h.sqft,1420);assert.ok(h.details.description);assert.ok(h.photos.length>0);assert.ok(h.rooms.length>0);assert.match(h.address,/SAMPLE STL/);
 assert.ok(photos.every(p=>/^photo:stl:[a-f0-9]{24}$/.test(p.key)));
 assert.ok(!JSON.stringify(sample).includes('LOCKBOX-1234'));assert.ok(!JSON.stringify(sample).includes('OWNER-NAME'));assert.ok(!JSON.stringify(sample).includes('PRIVATE-NOTE'));
 for(const r of sample.homes){const lat=r[sample.c.indexOf('lat')],lon=r[sample.c.indexOf('lon')];assert.ok(onGrid(Math.floor((lon-GRID.lon0)/GRID.dLon+1e-9),Math.floor((lat-GRID.lat0)/GRID.dLat+1e-9)));}
});
test('permission, separate markets, photo opt-out and full snapshots enforced',()=>{
 assert.notEqual(ingest('denied.zip','denied.db','denied.json').status,0);
 assert.notEqual(ingest('ok.zip','kc.db','wrong.json').status,0);
 assert.notEqual(ingest('ok.zip','partial.db','partial.json','stl',['--partial']).status,0);
 const no=ingest('facts.zip','facts.db','facts.json');assert.equal(no.status,0,no.stderr);const data=JSON.parse(readFileSync(at('facts.json')));assert.equal(data.photos_permitted,false);assert.ok(H.readFeed(data).homes.every(h=>!h.photos.length));
});
test('separate endpoints/cache and permission failure do not change legacy KC response',async()=>{
 const calls=[], saved=new Map(), c={match:async k=>saved.get(k)?.clone(),put:async(k,v)=>saved.set(k,v.clone())}, s={get:async k=>{calls.push(k);return store.get(k)||null;}};
 assert.equal((await (await homesFeed(req('/api/homes'),s,{cache:c})).json()).homes.length,4);
 assert.equal((await (await homesFeed(req('/api/homes?market=stl'),s,{cache:c})).json()).homes.length,1);
 await homesFeed(req('/api/homes?market=stl'),s,{cache:c});await homesFeed(req('/api/homes'),s,{cache:c});assert.deepEqual(calls,['feed','feed:stl']);
 assert.equal((await homesFeed(req('/api/homes?market=bogus'),s)).status,400);
 assert.equal((await (await homesFeed(req('/api/homes?market=stl'))).json()).status,'not_configured');
 const bad={get:async()=>JSON.stringify(sample)};assert.equal((await (await homesFeed(req('/api/homes?market=stl'),bad)).json()).homes.length,0,'sample must not publish');
 const hidden={get:async()=>JSON.stringify({...fixture,game_map_permitted:false})};assert.equal((await (await homesFeed(req('/api/homes?market=stl'),hidden)).json()).homes.length,0);
 const facts=JSON.parse(readFileSync(at('facts.json')));assert.equal((await (await homesFeed(req('/api/homes?market=stl'),{get:async()=>JSON.stringify({...facts,sample:false})})).json()).homes.length,1,'facts alone can be licensed');
});
test('combined browser feed keeps duplicate source IDs distinct, search by market, broker credit, photos and tours',async()=>{
 const feed=await H.loadMarkets(u=>homesFeed(req(u),kv));
 assert.equal(feed.homes.length,5);const a=feed.homes.find(h=>h.id==='S-1'),b=feed.homes.find(h=>h.id==='stl:S-1');
 assert.ok(a&&b);assert.equal(b.market,'stl');assert.ok(b.source.credit);assert.ok(b.source.broker);assert.equal(b.price,185000);assert.ok(b.photos.every(p=>p.startsWith('stl/')));assert.ok(b.rooms.every(p=>b.photos.includes(p.id)));
 assert.equal(H.list(feed.homes,{market:'stl'}).length,1);assert.equal(H.list(feed.homes,{market:'kc'}).length,4);assert.equal(H.list(feed.homes,{q:'St. Louis'}).length,1);
 const partial=await H.loadMarkets(u=>u.includes('market=stl')?Promise.resolve(new Response('',{status:503})):homesFeed(req(u),kv));assert.equal(partial.homes.length,4);assert.equal(partial.markets.stl.status,'unavailable');
 const eastOnly=await H.loadMarkets(u=>u.includes('market=stl')?homesFeed(req(u),kv):Promise.reject(Error('offline')));assert.equal(eastOnly.homes.length,1);assert.equal(eastOnly.markets.kc.status,'unavailable');
});
test('STL pictures are actually decodable WebP and revoked photos cannot be retrieved',async()=>{
 const h=H.readFeed(sample).homes[0], path='/api/homes/photo/stl/'+h.photos[0]+'.webp',r=await homesFeed(req(path),kv);assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'image/webp');const b=Buffer.from(await r.arrayBuffer());assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(!b.includes('SECRET-CAMERA'));
 assert.equal((await homesFeed(req('/api/homes/photo/'+h.photos[0]+'.webp'),kv)).status,404,'no access to STL bytes through old KC key');
 const revoked={get:async k=>k==='feed:stl'?JSON.stringify({...fixture,homes:[]}):store.get(k)||null};assert.equal((await homesFeed(req(path),revoked)).status,404);
 assert.equal((await homesFeed(req('/api/homes/photo/stl/'+'0'.repeat(24)+'.webp'),kv)).status,404);
});
test('worker keeps protected Kansas City feed and independently uploads STL picture bytes before its snapshot',()=>{
 const out=py(`
import worker, test_worker, shutil, datetime, json, hashlib
from pathlib import Path
base=Path(${JSON.stringify(dir)})
s=test_worker.Fake();s.kv["feed"]="KC stays put";s.kv["private:state"]='{"kc":true}'
n=datetime.datetime(2026,12,27,12,tzinfo=datetime.timezone.utc)
def ask(k):return [[k,"STL SAMPLE place "+str(i),38.64+i*.001,-90.26] for i in range(6)]
def fetch(name):
    def run(u,t,p):
        shutil.copy(base/name,p);return hashlib.sha256(p.read_bytes()).hexdigest()
    return run
try:worker.run(s,"https://example.invalid",now=n,fetch=fetch("ok.zip"),ask=ask,say=lambda m:None,market="stl")
except worker.Problem:pass
else:raise AssertionError("sample upload not refused")
assert "feed:stl" not in s.kv
s.order.clear()
assert worker.run(s,"https://example.invalid",now=n,fetch=fetch("memory-worker.zip"),ask=ask,say=lambda m:None,market="stl")=="updated"
assert s.kv["feed"]=="KC stays put" and s.kv["private:state"]=='{"kc":true}'
assert s.ttl["feed:stl"]==259200
assert max(i for i,k in enumerate(s.order) if k.startswith("photo:stl:")) < s.order.index("feed:stl")
print(json.dumps({"homes":len(json.loads(s.kv["feed:stl"])["homes"]),"photos":len([k for k in s.kv if k.startswith("photo:stl:")])}))
`);const data=JSON.parse(out.trim().split('\n').at(-1));assert.equal(data.homes,1);assert.ok(data.photos>0);
});

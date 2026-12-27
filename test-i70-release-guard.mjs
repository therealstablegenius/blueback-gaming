import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {CORRIDOR_FILES,I70_CRITICAL_FILES,copyI70Corridor,writeI70Manifest,verifyI70Live} from './deploy/i70-release-guard.mjs';

test('publishes complete runtime corridor, preserves every existing file, refuses missing or changed bytes', async t=>{
  const root=mkdtempSync(join(tmpdir(),'i70-release-')); t.after(()=>rmSync(root,{recursive:true,force:true}));
  const src=join(root,'floor'),out=join(root,'dist'),target=join(out,'casino-floor');
  const put=(base,p,b)=>{const f=join(base,p); mkdirSync(dirname(f),{recursive:true});writeFileSync(f,b);};
  for(const p of CORRIDOR_FILES) put(src,p,'source '+p);
  for(const p of I70_CRITICAL_FILES.filter(p=>!CORRIDOR_FILES.includes(p))) put(target,p,'existing '+p);
  put(target,'unrelated-existing.js','untouched');
  put(out,'build.json',JSON.stringify({id:'1'.repeat(12),commit:'1'.repeat(40)}));
  copyI70Corridor(src,target);
  assert.equal(readFileSync(join(target,'unrelated-existing.js'),'utf8'),'untouched');
  const m=writeI70Manifest(src,out);
  assert.equal(Object.keys(m.sha256).length,I70_CRITICAL_FILES.length);
  const mock=async url=>{const path=new URL(url).pathname;try{return new Response(readFileSync(join(out,path.slice(1))),{status:200})}catch{return new Response('missing',{status:404})}};
  assert.equal(await verifyI70Live(m,'https://example.test',mock), I70_CRITICAL_FILES.length);
  put(target,'i70-corridor/corridor-data.js','wrong bytes');
  assert.throws(()=>writeI70Manifest(src,out),/changed source bytes/);
  await assert.rejects(verifyI70Live(m,'https://example.test',mock),/Live bytes differ/);
  rmSync(join(target,'i70-corridor/corridor-data.js'));
  await assert.rejects(verifyI70Live(m,'https://example.test',mock),/HTTP 404/);
  put(out,'build.json',JSON.stringify({id:'0'.repeat(12),commit:'0'.repeat(40)}));
  await assert.rejects(verifyI70Live(m,'https://example.test',mock),/revision does not match/);
  rmSync(join(src,'i70-corridor/corridor-data.js'));
  assert.throws(()=>copyI70Corridor(src,target),/ENOENT/);
});
test('existing route geometry is continuous from KC to STL and back, including both exits',async t=>{
  // Browser ESM source is under a CommonJS package; copy unchanged modules to ESM temp for the test.
  const root=mkdtempSync(join(tmpdir(),'i70-route-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
  writeFileSync(join(root,'package.json'),'{"type":"module"}');
  const floor='axiom0-casino/floor';
  for(const p of ['i70-exits.js','i70-route.js']) copyFileSync(join(floor,p),join(root,p));
  const {I70_ROUTE,gamePointAtMile,gameTangentAtMile,routeAtMile}=await import(pathToFileURL(join(root,'i70-route.js')).href);
  const {EXITS,STOPS,I70_LENGTH_MI}=await import(pathToFileURL(join(root,'i70-exits.js')).href);
  assert.equal(I70_LENGTH_MI,250.06);
  assert.equal(I70_ROUTE[0][0],0);
  assert.equal(I70_ROUTE.at(-1)[0],250.06);
  for(let i=1;i<I70_ROUTE.length;i++) assert.ok(I70_ROUTE[i][0]>I70_ROUTE[i-1][0] && I70_ROUTE[i][0]-I70_ROUTE[i-1][0]<=0.251);
  const points=[2, ...I70_ROUTE.map(p=>p[0]).filter(v=>v>2 && v<249.34),249.34, ...I70_ROUTE.map(p=>p[0]).filter(v=>v>2.94 && v<249.34).reverse(),2.94];
  let previous;
  for(const mile of points){
    const p=gamePointAtMile(mile),g=routeAtMile(mile),d=gameTangentAtMile(mile);
    assert.ok([p.x,p.z,g.lat,g.lon,d.x,d.z].every(Number.isFinite), 'nonfinite mile '+mile);
    assert.ok(Math.abs(Math.hypot(d.x,d.z)-1)<1e-9);
    if(previous) assert.ok(Math.hypot(p.x-previous.x,p.z-previous.z)<32,'geometry jump at '+mile);
    previous=p;
  }
  assert.equal(EXITS.find(e=>e[1]==='249B')[0],249.34);
  assert.equal(EXITS.find(e=>e[1]==='3A')[0],2.94);
  assert.ok(STOPS.some(s=>s.exit==='249B')&&STOPS.some(s=>s.exit==='3A'));
  console.log('Verified '+points.length+' outbound/return geometry checkpoints; not a continuous playthrough.');
});

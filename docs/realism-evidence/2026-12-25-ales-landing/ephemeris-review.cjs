/* Review-only smoke: external pinned Astronomy Engine file, not imported by Blueback. */
const assert=require('node:assert/strict');
const fs=require('node:fs'), crypto=require('node:crypto'), path=require('node:path');
const p=path.resolve(process.argv[2]);
const sha=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(sha,'729c0ce37cc1a8096034a689039a5f04585ee8184177c638e8c74dec4fa3185a');
const A=require(p), obs=new A.Observer(39,-94.5,250);
const t=Date.UTC(2026,11,21,18);
let maxMoon=0,minMoon=1,maxSun=0,minSun=2;
const samples=1000; let start=performance.now();
for(let i=0;i<samples;i++){
 const date=new Date(t+i*3600000);
 for(const body of [A.Body.Sun,A.Body.Moon]){
  let v=A.GeoVector(body,date,true), n=Math.hypot(v.x,v.y,v.z);
  let e=A.Equator(body,date,obs,true,true), h=A.Horizon(date,obs,e.ra,e.dec,'normal');
  assert.ok(Number.isFinite(h.azimuth)&&h.azimuth>=0&&h.azimuth<360);
  assert.ok(Number.isFinite(h.altitude)&&Math.abs(h.altitude)<=90);
  if(body===A.Body.Sun){assert.ok(n>.98&&n<1.02);minSun=Math.min(minSun,n);maxSun=Math.max(maxSun,n);}
  else {assert.ok(n>.0022&&n<.0029);minMoon=Math.min(minMoon,n);maxMoon=Math.max(maxMoon,n);}
 }
}
console.log(JSON.stringify({sampleCount:samples*2,sunAU:[minSun,maxSun],moonAU:[minMoon,maxMoon],elapsedMs:performance.now()-start,version:'2.1.19',sha256:sha,node:process.version},null,2));

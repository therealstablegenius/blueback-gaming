// Standalone source evaluation, not part of the Blueback runtime or a dependency.
// Download source/js/astronomy.js from commit 61dc07020aaa6885d2c7f688a4d82beaf6edb9ef under its MIT terms.
// Usage: node --test evaluate-astronomy.cjs (ASTRONOMY_SOURCE points to that exact source).
const {test}=require('node:test'),assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{resolve}=require('node:path'),{createHash}=require('node:crypto'),{performance}=require('node:perf_hooks');
const file=resolve(process.env.ASTRONOMY_SOURCE);
assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),'729c0ce37cc1a8096034a689039a5f04585ee8184177c638e8c74dec4fa3185a');
const a=require(file),d=new Date('2024-04-08T18:00:00Z');
test('total solar eclipse classification and NASA 2024 timing cross-check',()=>{
 const e=a.SearchGlobalSolarEclipse(new Date('2024-04-01T00:00:00Z'));
 const delta=(e.peak.date-Date.parse('2024-04-08T18:17:18.300Z'))/1000;
 console.log('peak',e.peak.date.toISOString(),'difference seconds vs published UT',delta);
 assert.equal(e.kind,'total');assert.ok(Math.abs(delta)<10);
});
test('Earth/Sun range and Earth-Moon units plausible in AU',()=>{
 const e=a.HelioVector(a.Body.Earth,d).Length(),sun=a.GeoVector(a.Body.Sun,d,true).Length(),moon=a.GeoVector(a.Body.Moon,d,true).Length();
 console.log({e,sun,moon});assert.ok(e>.98&&e<1.02&&sun>.98&&sun<1.02&&moon>.0023&&moon<.0028);
});
test('forward/inverse equatorial frame round trip',()=>{
 const rot=a.Rotation_EQJ_EQD(d),inv=a.InverseRotation(rot),sun=a.GeoVector(a.Body.Sun,d,true);
 const v=a.RotateVector(inv,a.RotateVector(rot,sun)),delta=Math.hypot(v.x-sun.x,v.y-sun.y,v.z-sun.z);
 console.log('round-trip AU error',delta);assert.ok(delta<1e-12);
});
test('bounded local horizon outputs and CPU probe',()=>{
 const obs=new a.Observer(39.10,-94.58,260);let sum=0;
 const t=performance.now();
 for(let i=0;i<500;i++){const when=new Date(+d+i*60000),e=a.Equator(a.Body.Sun,when,obs,true,true),h=a.Horizon(when,obs,e.ra,e.dec);
  assert.ok(h.altitude>=-90&&h.altitude<=90&&h.azimuth>=0&&h.azimuth<360);sum+=h.altitude;}
 console.log('500 ephemeris+horizon samples ms',performance.now()-t,'checksum',sum);
 assert.ok(Number.isFinite(sum));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync,mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { sitePagePolicy } from './src/site-assets.ts';
const dir=mkdtempSync(join(tmpdir(),'kc-civic-'));
writeFileSync(join(dir,'package.json'),'{"type":"module"}');
for(const f of ['nasa-regional','kc-grid','kc-district','kc-third-tour','kc-civic-data'])writeFileSync(join(dir,f+'.js'),readFileSync('axiom0-casino/floor/'+f+'.js'));
const floor=f=>import(pathToFileURL(join(dir,f+'.js')));
const {KC_TILE,nasaPath,radarURL,markerAt,cropRect}=await floor('nasa-regional');
const {inThird}=await floor('kc-district'),{onGrid,tileAt}=await floor('kc-grid'),{THIRD_TOUR}=await floor('kc-third-tour'),{RESOURCES}=await floor('kc-civic-data');
test('NASA raster, north-up GPS marker and map-ground crop use unchanged WGS84/Web Mercator coordinates',()=>{
 const d=JSON.parse(readFileSync('public/nasa-maps/manifest.json')),a=d.assets.find(a=>a.asset==='relief-8-60-97.jpg');
 assert.deepEqual(KC_TILE,{x:a.x,y:a.y,z:a.z});assert.equal(nasaPath('relief'),'/nasa-maps/tiles/'+a.asset);
 const [w,s,e,n]=a.wgs84Bounds, near=markerAt(n-1e-6,w+1e-6),far=markerAt(s+1e-6,e-1e-6);
 assert.ok(near.x<.01&&near.y<.01&&far.x>255.99&&far.y>255.99);assert.equal(markerAt(51.51,-.1),null);
 const kc=markerAt(39.091232,-94.563359),east=markerAt(39.091232,-94.55),north=markerAt(39.1,-94.563359);
 assert.ok(east.x>kc.x&&north.y<kc.y);const crop=cropRect(39.088,-94.564,39.092,-94.559);assert.ok(crop[2]>0&&crop[3]>0);assert.equal(cropRect(38,-94,38.1,-93.9),null);
});
test('NOAA radar uses only the fixed public bounding box and an exact KC-only CSP host',()=>{
 const url=new URL(radarURL()),b=url.searchParams.get('bbox').split(',').map(Number);
 assert.equal(url.hostname,'mapservices.weather.noaa.gov');assert.equal(url.searchParams.get('bboxSR'),'3857');assert.equal(url.searchParams.get('imageSR'),'3857');assert.ok(Math.abs((b[2]-b[0])-(b[3]-b[1]))<1e-6);
 assert.equal(url.searchParams.get('size'),'256,256');assert.ok(sitePagePolicy('/casino-floor/kc-3d.html').includes('https://mapservices.weather.noaa.gov'));assert.ok(!sitePagePolicy('/casino-floor/truth-ave.html').includes('https://mapservices.weather.noaa.gov'));
});
test('public service catalog includes city, state and federal sources with unique static HTTPS URLs',()=>{
 assert.equal(RESOURCES.length,45);assert.equal(new Set(RESOURCES.map(r=>r.url)).size,RESOURCES.length);
 assert.deepEqual([...new Set(RESOURCES.map(r=>r.group))],['City / regional','Missouri','Federal']);
 for(const href of ['https://clerk.kcmo.gov/Calendar.aspx','https://www.kcmo.gov/city-hall/housing','https://www.kcmo.gov/city-hall/departments/clinical-services','https://marc.org/data-and-maps','https://kclibrary.org/locations/bluford','https://ridekc.org/open-data/','https://dmh.mo.gov/housing','https://oembed-dss.mo.gov/dss-map','https://blackarchives.org/plan-a-visit/'])assert.ok(RESOURCES.some(r=>r.url===href));
 for(const r of RESOURCES){assert.equal(new URL(r.url).protocol,'https:');assert.ok(r.description&&r.name);}
});
test('district tour contains fourteen distinct map waypoints inside playable grid and district',()=>{
 assert.equal(THIRD_TOUR.length,14);assert.equal(new Set(THIRD_TOUR.map(s=>s.id)).size,14);
 for(const id of ['parade-park','blue-valley-park','bluford-library','black-archives']){const s=THIRD_TOUR.find(q=>q.id===id);assert.ok(s.tigerLineId&&s.benchmark==='Public_AR_Current'&&s.source);}
 for(const s of THIRD_TOUR){assert.ok(inThird(s.lat,s.lon),s.name);const {c,r}=tileAt(s.lat,s.lon);assert.ok(onGrid(c,r),s.name);}
});

test('new public facility map stops match retained Census reference IDs and coordinates',()=>{
 for(const [id,file] of [['bluford-library','bluford-library-census-2026-12-23.json'],['black-archives','black-archives-census-2026-12-24.json']]){
  const s=THIRD_TOUR.find(q=>q.id===id),d=JSON.parse(readFileSync('docs/civic-map/sources/'+file)),m=d.result.addressMatches;
  assert.equal(m.length,1);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);assert.equal(s.lat,m[0].coordinates.y);assert.equal(s.lon,m[0].coordinates.x);assert.match(s.name,/approximate map stop/);
 }
});

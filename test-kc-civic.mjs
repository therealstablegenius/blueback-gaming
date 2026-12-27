import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync,mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { sitePagePolicy } from './src/site-assets.ts';
const dir=mkdtempSync(join(tmpdir(),'kc-civic-'));
writeFileSync(join(dir,'package.json'),'{"type":"module"}');
for(const f of ['nasa-regional','kc-grid','kc-district','kc-third-tour','kc-civic-data','mo-work-zones','i70-route','truth-ave-core'])writeFileSync(join(dir,f+'.js'),readFileSync('axiom0-casino/floor/'+f+'.js'));
const floor=f=>import(pathToFileURL(join(dir,f+'.js')));
const {KC_TILE,nasaPath,radarURL,markerAt,cropRect}=await floor('nasa-regional');
const {inThird}=await floor('kc-district'),{onGrid,tileAt}=await floor('kc-grid'),{THIRD_TOUR}=await floor('kc-third-tour'),{RESOURCES}=await floor('kc-civic-data');
// The stored observations retain the raw TIGER label. The display may use
// its valid ordinal counterpart only when both complete source lines coincide.
function assertCivicStreet(near, raw, streets){
 const display={'E 11 St':'E 11th St','E 29 St':'E 29th St','E 7 St':'E 7th St'}[raw] || raw;
 assert.equal(near.street.name,display);
 if(display!==raw){
  assert.equal(near.street.sourceName,raw);
  assert.ok(streets.some(q=>q!==near.street && q.name===display && !q.sourceName &&
    q.cls===near.street.cls && q.width===near.street.width &&
    (JSON.stringify(q.pts)===JSON.stringify(near.street.pts)||JSON.stringify(q.pts.slice().reverse())===JSON.stringify(near.street.pts))));
 }
}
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
 assert.equal(RESOURCES.length,412);assert.equal(new Set(RESOURCES.map(r=>r.url)).size,RESOURCES.length);
 assert.deepEqual([...new Set(RESOURCES.map(r=>r.group))],['City / regional','Missouri','Federal']);
 for(const href of ['https://clerk.kcmo.gov/Calendar.aspx','https://www.kcmo.gov/city-hall/housing','https://www.kcmo.gov/city-hall/departments/clinical-services','https://marc.org/data-and-maps','https://kclibrary.org/locations/bluford','https://ridekc.org/open-data/','https://dmh.mo.gov/housing','https://oembed-dss.mo.gov/dss-map','https://blackarchives.org/plan-a-visit/'])assert.ok(RESOURCES.some(r=>r.url===href));
 for(const r of RESOURCES){assert.equal(new URL(r.url).protocol,'https:');assert.ok(r.description&&r.name);}
});
test('district tour contains fifty-eight distinct map waypoints inside playable grid and district',()=>{
 assert.equal(THIRD_TOUR.length,58);assert.equal(new Set(THIRD_TOUR.map(s=>s.id)).size,58);
 for(const id of ['parade-park','blue-valley-park','bluford-library','black-archives']){const s=THIRD_TOUR.find(q=>q.id===id);assert.ok(s.tigerLineId&&s.benchmark==='Public_AR_Current'&&s.source);}
 for(const s of THIRD_TOUR){assert.ok(inThird(s.lat,s.lon),s.name);const {c,r}=tileAt(s.lat,s.lon);assert.ok(onGrid(c,r),s.name);}
});

test('new public facility map stops match retained Census reference IDs and coordinates',()=>{
 for(const [id,file] of [['bluford-library','bluford-library-census-2026-12-23.json'],['black-archives','black-archives-census-2026-12-24.json'],['blue-valley-rec-football','blue-valley-rec-census-2026-12-25.json']]){
  const s=THIRD_TOUR.find(q=>q.id===id),d=JSON.parse(readFileSync('docs/civic-map/sources/'+file)),m=d.result.addressMatches;
  assert.equal(m.length,1);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);assert.equal(s.lat,m[0].coordinates.y);assert.equal(s.lon,m[0].coordinates.x);assert.match(s.name,/approximate map stop/);
 }
});

test('nine public links and Gregg/Klice point match dated retained evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v6.json'));
 assert.equal(d.references.length,9);
 for(const r of d.references){assert.match(r.response,/^200\t/); assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));}
 const w=d.waypoints[0],s=THIRD_TOUR.find(q=>q.id===w.id);
 assert.equal(s.lat,w.gameReference.lat);assert.equal(s.lon,w.gameReference.lon);
 assert.deepEqual(s.osmWayIds,w.ways.map(q=>q.id).reverse());assert.equal(s.attribution,w.osmAttributionURL);
 assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate nearby map stop/);
 const {makeGeodesic}=await floor('truth-ave-core');
 const {decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic(),tile=decodeTile(w.tileRoads,geo.toMeters);
 const p=geo.toMeters(w.osmReference.lat,w.osmReference.lon),near=nearestOnStreets(tile.streets,p.x,p.z);
 assert.equal(near.street.name,w.gameStreet);assert.ok(Math.abs(near.d-w.offsetMeters)<0.01&&near.d<3);
 const q=geo.toLatLon(near.x,near.z);assert.ok(Math.abs(q.lat-s.lat)<1e-9&&Math.abs(q.lon-s.lon)<1e-9);
});

test('v7 civic resources are verified static links; park stop matches Census and current road-only reference',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v7.json'));
 assert.equal(d.references.length,8);
 for(const r of d.references){assert.match(r.response,/^200\t/);assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));assert.ok(r.coverage&&r.terms&&r.publisher);}
 const w=d.waypoints[0],s=THIRD_TOUR.find(q=>q.id===w.id);
 const c=JSON.parse(readFileSync('docs/civic-map/sources/prospect-plaza-park-census-2026-12-24.json')).result.addressMatches;
 assert.equal(c.length,1);assert.equal(s.tigerLineId,c[0].tigerLine.tigerLineId);assert.equal(s.lat,c[0].coordinates.y);assert.equal(s.lon,c[0].coordinates.x);
 assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate map stop/);
 const {makeGeodesic}=await floor('truth-ave-core'), {decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic(),p=geo.toMeters(s.lat,s.lon),tile=decodeTile(w.tileRoads,geo.toMeters),n=nearestOnStreets(tile.streets,p.x,p.z);
 assertCivicStreet(n,w.nearestGameStreet,tile.streets);assert.ok(Math.abs(n.d-w.offsetMeters)<.01&&n.d<10);
 assert.ok(!THIRD_TOUR.some(q=>/Seven Oaks Park|North-East Branch/.test(q.name)));
});

test('v9 civic links, Spring Valley Park and Truth Ave access use retained evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v9.json'));
 assert.equal(d.references.length,10);
 for(const r of d.references){assert.match(r.response,/^200\t/);assert.ok(r.title&&r.coverage&&r.terms&&r.publisher);assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));}
 const w=d.waypoints[0],s=THIRD_TOUR.find(q=>q.id===w.id);
 const matches=JSON.parse(readFileSync('docs/civic-map/sources/spring-valley-park-census-2026-12-24.json')).result.addressMatches;
 assert.equal(matches.length,2);assert.equal(new Set(matches.map(m=>JSON.stringify([m.tigerLine.tigerLineId,m.coordinates.x,m.coordinates.y]))).size,1);
 assert.equal(s.tigerLineId,matches[0].tigerLine.tigerLineId);assert.equal(s.lat,matches[0].coordinates.y);assert.equal(s.lon,matches[0].coordinates.x);
 assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate map stop/);
 const {makeGeodesic}=await floor('truth-ave-core'), {decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic(),p=geo.toMeters(s.lat,s.lon),tile=decodeTile(w.tileRoads,geo.toMeters),n=nearestOnStreets(tile.streets,p.x,p.z);
 assertCivicStreet(n,w.nearestGameStreet,tile.streets);assert.ok(Math.abs(n.d-w.offsetMeters)<.01&&n.d<10);
 assert.match(readFileSync('axiom0-casino/floor/truth-ave.js','utf8'),/href="\/kc-3d\?tab=civic" target="_blank" rel="noopener noreferrer"/);
});

test('v8 public directory and both approximate park stops match dated source evidence and actual tile decoder',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v8.json'));
 assert.equal(d.references.length,6);assert.equal(d.waypoints.length,2);assert.equal(d.held.length,2);
 for(const r of d.references){assert.match(r.response,/^200\t/);assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));assert.ok(r.publisher&&r.coverage&&r.terms);}
 for(const r of d.held){assert.ok(!RESOURCES.some(q=>q.url===r.url));}
 const {makeGeodesic}=await floor('truth-ave-core'), {decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic();
 for(const w of d.waypoints){
  const s=THIRD_TOUR.find(q=>q.id===w.id),matches=JSON.parse(readFileSync('docs/civic-map/sources/'+w.id+'-census-2026-12-24.json')).result.addressMatches;
  assert.ok(s&&matches.length&&matches.every(m=>m.tigerLine.tigerLineId===s.tigerLineId&&m.coordinates.y===s.lat&&m.coordinates.x===s.lon));
  assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate map stop/);
  const p=geo.toMeters(s.lat,s.lon),tile=decodeTile(w.tileRoads,geo.toMeters),n=nearestOnStreets(tile.streets,p.x,p.z);
  assertCivicStreet(n,w.nearestGameStreet,tile.streets);assert.ok(Math.abs(n.d-w.offsetMeters)<.01&&n.d<10);
 }
});

test('v10 verified official civic resources are static, unique and searchable, without importing personal data',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v10.json'));
 assert.equal(d.references.length,8);
 for(const r of d.references){assert.match(r.response,/^200\t/);assert.ok(r.title&&r.coverage&&r.terms&&r.publisher);assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name).length,1);}
 for(const r of d.held){assert.ok(!RESOURCES.some(q=>q.url===r.url));}
});
test('v10 two park waypoints match public address range, district and actual game road references',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v10.json'));
 const {makeGeodesic}=await floor('truth-ave-core'), {decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic();assert.equal(d.waypoints.length,2);
 for(const w of d.waypoints){
  const s=THIRD_TOUR.find(q=>q.id===w.id),matches=JSON.parse(readFileSync('docs/civic-map/sources/'+w.id+'-census-2026-12-24.json')).result.addressMatches;
  assert.ok(s&&matches.length===1&&matches[0].coordinates.y===s.lat&&matches[0].coordinates.x===s.lon&&matches[0].tigerLine.tigerLineId===s.tigerLineId);
  assert.ok(inThird(s.lat,s.lon)&&w.independentCheck.polygonOffsetMeters<3);assert.match(s.name,/approximate map stop/);
  const p=geo.toMeters(s.lat,s.lon),n=nearestOnStreets(decodeTile(w.tileRoads,geo.toMeters).streets,p.x,p.z);
  assert.equal(n.street.name,w.nearestGameStreet);assert.ok(Math.abs(n.d-w.offsetMeters)<.01&&n.d<10);
 }
 for(const r of d.heldWaypoints){
  const stop=THIRD_TOUR.find(q=>q.name.startsWith(r.name));
  if(r.name==='Vineyard Park')assert.equal(stop?.id,'vineyard-park');
  else if(r.name==='Troost Park')assert.equal(stop?.id,'troost-park');
  else assert.equal(stop,undefined);
 }
});

test('v11 public park and resource references match official links, Census and current road tiles',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v11.json'));
 assert.equal(d.references.length,12);assert.equal(d.waypoints.length,4);
 for(const r of d.references){assert.match(r.response,/^200\t/);assert.ok(r.title&&r.publisher&&r.coverage&&r.terms);assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));}
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid'),geo=makeGeodesic();
 for(const w of d.waypoints){
  const s=THIRD_TOUR.find(q=>q.id===w.id),m=JSON.parse(readFileSync('docs/civic-map/sources/'+w.id+'-census-2026-12-24.json')).result.addressMatches;
  assert.equal(m.length,1);assert.equal(s.lat,m[0].coordinates.y);assert.equal(s.lon,m[0].coordinates.x);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);
  assert.ok(inThird(s.lat,s.lon)&&w.independentCheck.polygonOffsetMeters<6);assert.match(s.name,/approximate map stop/);
  const p=geo.toMeters(s.lat,s.lon),n=nearestOnStreets(decodeTile(w.tileRoads,geo.toMeters).streets,p.x,p.z);
  assert.equal(n.street.name,w.nearestGameStreet);assert.ok(Math.abs(n.d-w.offsetMeters)<.01&&n.d<10);
 }
 for(const r of d.heldWaypoints){
  if(r.name==='The Grove Park'){const resolved=THIRD_TOUR.find(q=>q.id==='grove-park');assert.match(r.reason,/No Census address match/);assert.ok(resolved&&!resolved.tigerLineId);assert.match(resolved.name,/approximate nearby map stop/);}
  else if(r.name==='Fairview Park'){const resolved=THIRD_TOUR.find(q=>q.id==='fairview-park-reference');assert.match(r.reason,/35.82 m/);assert.equal(resolved?.boundaryObjectId,'384');assert.equal(resolved.tigerLineId,undefined);}
  else assert.ok(!THIRD_TOUR.some(q=>q.name.startsWith(r.name)));
 }
});

test('v12 public park and resource references match official links, Census and current road tiles',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v12.json'));
 assert.equal(d.references.length,17);assert.equal(d.waypoints.length,1);
 for(const r of d.references){assert.match(r.response,/^200\t/);assert.ok(r.title&&r.publisher&&r.coverage&&r.terms);assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));}
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid'),geo=makeGeodesic();
 for(const w of d.waypoints){
  const s=THIRD_TOUR.find(q=>q.id===w.id),m=JSON.parse(readFileSync('docs/civic-map/sources/'+w.id+'-census-2026-12-24.json')).result.addressMatches;
  assert.equal(m.length,1);assert.equal(s.lat,m[0].coordinates.y);assert.equal(s.lon,m[0].coordinates.x);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);
  assert.ok(inThird(s.lat,s.lon)&&w.independentCheck.polygonOffsetMeters<6);assert.match(s.name,/approximate map stop/);
  const p=geo.toMeters(s.lat,s.lon),n=nearestOnStreets(decodeTile(w.tileRoads,geo.toMeters).streets,p.x,p.z);
  assert.equal(n.street.name,w.nearestGameStreet);assert.ok(Math.abs(n.d-w.offsetMeters)<.01&&n.d<10);
 }
 for(const r of d.heldWaypoints){
  const stop=THIRD_TOUR.find(q=>q.name.startsWith(r.name));
  if(r.name==='Vineyard Park')assert.equal(stop?.id,'vineyard-park');
  else if(r.name==='Troost Park')assert.equal(stop?.id,'troost-park');
  else if(r.name==='Cypress Park'){assert.match(r.reason,/no match/);assert.equal(stop?.boundaryObjectId,'481');assert.equal(stop.tigerLineId,undefined);}
  else if(r.name==='West Rock Creek Park'||r.name==='Freeway Park'){assert.match(r.reason,/intersection/);assert.equal(stop?.boundaryObjectId,r.name==='West Rock Creek Park'?'272':'551');assert.equal(stop.tigerLineId,undefined);}
  else assert.equal(stop,undefined);
 }
});

test('v13 public park and resource references match official links, Census and current road tiles',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v13.json'));
 assert.equal(d.references.length,8);assert.equal(d.waypoints.length,2);
 for(const r of d.references){assert.match(r.response,/^200\t/);assert.ok(r.title&&r.publisher&&r.coverage&&r.terms);assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));}
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid'),geo=makeGeodesic();
 for(const w of d.waypoints){
  const s=THIRD_TOUR.find(q=>q.id===w.id),m=JSON.parse(readFileSync('docs/civic-map/sources/'+w.id+'-census-2026-12-24.json')).result.addressMatches;
  assert.equal(m.length,1);assert.equal(s.lat,m[0].coordinates.y);assert.equal(s.lon,m[0].coordinates.x);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);
  assert.ok(inThird(s.lat,s.lon)&&w.independentCheck.polygonOffsetMeters<6);
  const poly=JSON.parse(readFileSync("docs/civic-map/sources/"+w.id+"-park-geometry-2026-12-24.json"));assert.equal(String(poly.objectid),w.independentCheck.objectId);assert.equal(String(poly.council),"3");assert.equal(poly.the_geom.type,"MultiPolygon");
  let edge=Infinity;const kx=111320*Math.cos(s.lat*Math.PI/180),ky=111132;
  for(const polygon of poly.the_geom.coordinates)for(const ring of polygon)for(let i=1;i<ring.length;i++){
    const [a,b]=[ring[i-1],ring[i]],x=(a[0]-s.lon)*kx,y=(a[1]-s.lat)*ky,dx=(b[0]-a[0])*kx,dy=(b[1]-a[1])*ky;
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));edge=Math.min(edge,Math.hypot(x+t*dx,y+t*dy));
  }
  assert.ok(Math.abs(edge-w.independentCheck.polygonOffsetMeters)<.01&&edge<6);
assert.match(s.name,/approximate map stop/);
  const p=geo.toMeters(s.lat,s.lon),n=nearestOnStreets(decodeTile(w.tileRoads,geo.toMeters).streets,p.x,p.z);
  assert.equal(n.street.name,w.nearestGameStreet);assert.ok(Math.abs(n.d-w.offsetMeters)<.01&&n.d<10);
 }
 for(const r of d.heldWaypoints){
  if(r.name==='Van Brunt Park')continue; // independently resolved by the v16 junction test
  assert.ok(!THIRD_TOUR.some(q=>q.name.startsWith(r.name)));
 }
});


test('v14 five additional official destinations match retained HTTP evidence',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v14.json'));
 assert.equal(d.references.length,5); assert.equal(d.held.length,3);
 for(const r of d.references){assert.match(r.response,/^200\t/);assert.ok(r.coverage&&r.terms&&r.publisher);assert.ok(RESOURCES.some(q=>q.name===r.name&&q.url===r.url));}
 for(const r of d.held)assert.ok(!RESOURCES.some(q=>q.url===r.url));
});


test('Grove Park nearby map stop lies on current Truman Road source geometry near historical public park edge',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v14.json')),w=d.waypoints[0],s=THIRD_TOUR.find(q=>q.id===w.id);
 assert.equal(s.lat,w.lat);assert.equal(s.lon,w.lon);assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate nearby map stop/);
 const poly=JSON.parse(readFileSync('docs/civic-map/sources/grove-park-park-geometry-2026-12-24.json'));assert.equal(poly.objectid,w.boundaryObjectId);assert.equal(poly.council,'3');
 const kx=111320*Math.cos(s.lat*Math.PI/180),ky=111132;let edge=Infinity;
 for(const polygon of poly.the_geom.coordinates)for(const ring of polygon)for(let i=1;i<ring.length;i++){const [a,b]=[ring[i-1],ring[i]],x=(a[0]-s.lon)*kx,y=(a[1]-s.lat)*ky,dx=(b[0]-a[0])*kx,dy=(b[1]-a[1])*ky,t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));edge=Math.min(edge,Math.hypot(x+t*dx,y+t*dy));}
 assert.ok(Math.abs(edge-w.polygonOffsetMeters)<.01&&edge<6);
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid'),geo=makeGeodesic(),p=geo.toMeters(s.lat,s.lon),n=nearestOnStreets(decodeTile(w.tileRoads,geo.toMeters).streets,p.x,p.z);
 assert.equal(n.street.name,w.nearestGameStreet);assert.ok(n.d<.1);
});

test('v15 three publisher-rendered public references are unique, static and retained with coverage and terms',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v15.json'));
 assert.equal(d.references.length,3);assert.equal(d.waypoints.length,0);
 for(const r of d.references){
  assert.equal(RESOURCES.filter(q=>q.url===r.url).length,1);
  const q=RESOURCES.find(q=>q.url===r.url);
  assert.equal(q.name,r.name);assert.equal(q.group,r.group);assert.equal(q.description,r.description);
  assert.ok(r.coverage&&r.terms&&r.observation);assert.equal(r.datasetId,null);
 }
 // v35 independently verified the previously held LPHA directory with a 200 response and dated policy evidence.
 const rechecked=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v35.json')).references.find(r=>r.url==='https://health.mo.gov/local/find-your-local-public-health-agency');
 assert.equal(rechecked.response,200);assert.equal(rechecked.termsResponse,200);
 for(const r of d.held){
  if(r.url===rechecked.url){assert.equal(RESOURCES.filter(q=>q.url===r.url).length,1);}
  else assert.ok(!RESOURCES.some(q=>q.url===r.url));
 }
});

test('v16 directory additions and Van Brunt Park map stop match retained public evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v16.json'));
 assert.equal(d.references.length,2);
 for(const r of d.references){
  assert.equal(r.response,200);assert.ok(r.publisher&&r.checked&&r.coverage&&r.terms);
  assert.ok(RESOURCES.some(q=>q.name===r.name&&q.url===r.url));
 }
 const w=d.waypoints[0],stop=THIRD_TOUR.find(q=>q.id===w.id);
 assert.equal(stop.lat,w.lat);assert.equal(stop.lon,w.lon);assert.equal(stop.source,w.source);
 assert.match(stop.name,/approximate nearby map stop/);
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/van-brunt-park-road-reference-2026-12-24.json'));
 assert.deepEqual(tileAt(stop.lat,stop.lon),{c:tile.c,r:tile.r});
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile}=await floor('kc-grid');
 const geo=makeGeodesic(),point=geo.toMeters(stop.lat,stop.lon);
 const names=decodeTile({...tile,b:[],a:[]},geo.toMeters).streets.filter(street=>street.pts.some(p=>Math.hypot(point.x-p.x,point.z-p.z)<.01)).map(street=>street.name);
 assert.deepEqual([...new Set(names)].sort(),['E 16th St','Van Brunt Blvd']);
});

test('v17 regional planning link and athletic fields stop match retained road evidence',async()=>{
 const evidence=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v17.json'));
 const r=evidence.references[0],w=evidence.waypoints[0],stop=THIRD_TOUR.find(q=>q.id===w.id);
 assert.equal(r.response,200);assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));
 assert.equal(stop.lat,w.lat);assert.equal(stop.lon,w.lon);assert.match(stop.name,/approximate nearby map stop/);
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/van-brunt-athletic-road-reference-2026-12-24.json'));
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile}=await floor('kc-grid');
 const geo=makeGeodesic(),p=geo.toMeters(stop.lat,stop.lon),j=geo.toMeters(w.junction.lat,w.junction.lon);
 const streets=decodeTile({...tile,b:[],a:[]},geo.toMeters).streets;
 const at=(q)=>streets.filter(s=>s.pts.some(v=>Math.hypot(v.x-q.x,v.z-q.z)<.01));
 assert.ok(!inThird(w.junction.lat,w.junction.lon)&&inThird(stop.lat,stop.lon));
 assert.ok(at(p).some(s=>s.name==='Van Brunt Blvd')&&Math.hypot(p.x-j.x,p.z-j.z)<37);
 assert.ok(at(j).some(s=>s.name==='Van Brunt Blvd')&&at(j).some(s=>/E 9(?:th)? St\b/.test(s.name)));
});


test('MoDOT corridor link and Williams-Neal map stop match the verified public references',async()=>{
 const evidence=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v18.json'));
 const r=evidence.references[0],w=evidence.waypoints[0],stop=THIRD_TOUR.find(s=>s.id===w.id);
 assert.equal(r.response,200);
 assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));
 assert.equal(stop.lat,w.lat);assert.equal(stop.lon,w.lon);assert.equal(stop.source,w.source);
 assert.match(stop.name,/approximate nearby map stop/);assert.ok(inThird(stop.lat,stop.lon));
 assert.deepEqual(stop.osmWayIds,[172959462]);assert.equal(stop.attribution,w.osmTerms);
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/williams-neal-road-reference-2026-12-25.json'));
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile}=await floor('kc-grid');
 const geo=makeGeodesic(),p=geo.toMeters(stop.lat,stop.lon), [lon,lat]=w.osmPublicFootprintBoundsCenter;
 const c=geo.toMeters(lat,lon),streets=decodeTile({...tile,b:[],a:[]},geo.toMeters).streets;
 assert.ok(streets.some(s=>s.name==='Cleveland Ave'&&s.pts.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<.01)));
 assert.ok(Math.abs(Math.hypot(p.x-c.x,p.z-c.z)-w.stopOffsetFromFootprintBoundsCenterM)<1);
});

test('regional MARC links and the Blue Valley Recreation Center map stop retain publisher evidence',async()=>{
 const evidence=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v19.json'));
 const [w]=evidence.waypoints, stop=THIRD_TOUR.find(s=>s.id===w.id);
 for(const r of evidence.references){
  assert.equal(r.response,200);
  assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));
 }
 assert.deepEqual([stop.lat,stop.lon,stop.source,stop.tileURL],[w.lat,w.lon,w.source,w.tileURL]);
 assert.match(stop.name,/approximate map stop/);
 assert.ok(inThird(stop.lat,stop.lon));
 const fixture=JSON.parse(readFileSync('docs/civic-map/sources/blue-valley-rec-road-reference-2026-12-25.json'));
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic(), p=geo.toMeters(stop.lat,stop.lon);
 const nearest=nearestOnStreets(decodeTile(fixture,geo.toMeters).streets,p.x,p.z);
 assert.equal(nearest.street.name,w.roadName);
 assert.ok(Math.abs(nearest.d-w.offsetFromRoadM)<.2);
});

test('Maple Park public map stop is in District 3 and corroborated by a road and park boundary',async()=>{
 const {references:[r],waypoints:[w]}=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v20.json'));
 assert.equal(r.response,200);
 assert.ok(RESOURCES.some(e=>e.url===r.url&&e.name===r.name));
 const stop=THIRD_TOUR.find(s=>s.id===w.id);
 assert.deepEqual([stop.lat,stop.lon,stop.source,stop.tigerLineId],[w.lat,w.lon,w.source,w.tigerLineId]);
 assert.match(stop.name,/approximate nearby map stop/);
 assert.ok(inThird(stop.lat,stop.lon));
 const raw=JSON.parse(readFileSync('docs/civic-map/sources/maple-park-census-2026-12-25.json'));
 assert.deepEqual(raw.result.addressMatches[0].coordinates,{x:stop.lon,y:stop.lat});
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/maple-park-road-reference-2026-12-25.json'));
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic(),p=geo.toMeters(stop.lat,stop.lon);
 const nearest=nearestOnStreets(decodeTile(tile,geo.toMeters).streets,p.x,p.z);
 assert.equal(nearest.street.name,w.sourceRoad);
 assert.ok(Math.abs(nearest.d-w.nearestRoadOffsetM)<.2);
 const edge=w.osmFootprint.map(([lon,lat])=>geo.toMeters(lat,lon));
 const boundary=nearestOnStreets([{name:'Park footprint',pts:edge}],p.x,p.z);
 assert.ok(Math.abs(boundary.d-w.nearestFootprintEdgeM)<.2);
});

test('Concourse Park map stop matches its Census reference, district and Benton Boulevard',async()=>{
 const {references:[r],waypoints:[w]}=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v21.json'));
 assert.equal(r.response,200);
 assert.ok(RESOURCES.some(e=>e.url===r.url&&e.name===r.name));
 const stop=THIRD_TOUR.find(s=>s.id===w.id);
 assert.deepEqual([stop.lat,stop.lon,stop.source,stop.tigerLineId],[w.lat,w.lon,w.source,w.tigerLineId]);
 assert.match(stop.name,/approximate nearby map stop/);
 assert.ok(inThird(stop.lat,stop.lon));
 const raw=JSON.parse(readFileSync('docs/civic-map/sources/concourse-park-census-2026-12-25.json'));
 assert.deepEqual(raw.result.addressMatches[0].coordinates,{x:stop.lon,y:stop.lat});
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/concourse-park-road-reference-2026-12-25.json'));
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic(),p=geo.toMeters(stop.lat,stop.lon);
 const nearest=nearestOnStreets(decodeTile(tile,geo.toMeters).streets,p.x,p.z);
 assert.equal(nearest.street.name,w.sourceRoad);
 assert.ok(Math.abs(nearest.d-w.nearestRoadOffsetM)<.2);
});

test('Vineyard Park map stop uses the two published road lines at the official intersection',async()=>{
 const {references:[r],waypoints:[w]}=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v22.json'));
 assert.equal(r.response,200);
 assert.ok(RESOURCES.some(e=>e.url===r.url&&e.name===r.name));
 const stop=THIRD_TOUR.find(s=>s.id===w.id);
 assert.deepEqual([stop.lat,stop.lon,stop.source,stop.tileURL],[w.lat,w.lon,w.source,w.tileURL]);
 assert.match(stop.name,/approximate nearby map stop/);
 assert.ok(inThird(stop.lat,stop.lon));
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/vineyard-park-road-reference-2026-12-25.json'));
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,tileAt}=await floor('kc-grid');
 const geo=makeGeodesic(),point=geo.toMeters(stop.lat,stop.lon);
 const where=tileAt(stop.lat,stop.lon);
 assert.deepEqual([where.c,where.r],[tile.c,tile.r]);
 const streets=decodeTile(tile,geo.toMeters).streets;
 assert.deepEqual(streets.map(s=>s.name).sort(),w.sourceRoads.slice().sort());
 for(const street of streets)assert.ok(street.pts.some(p=>Math.hypot(p.x-point.x,p.z-point.z)<.01),street.name);
});

test('RecycleSpot and the Troost Park stop match publisher and road-tile evidence',async()=>{
 const {references:[r],waypoints:[w]}=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v23.json'));
 assert.equal(r.response,200);
 assert.ok(RESOURCES.some(q=>q.name===r.name&&q.url===r.url));
 const stop=THIRD_TOUR.find(q=>q.id===w.id);
 assert.deepEqual([stop.lat,stop.lon,stop.source,stop.tileURL],[w.lat,w.lon,w.source,w.tileURL]);
 assert.match(stop.name,/approximate nearby map stop/);
 assert.ok(inThird(stop.lat,stop.lon));
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/troost-park-road-reference-2026-12-25.json'));
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile}=await floor('kc-grid');
 const geo=makeGeodesic(),point=geo.toMeters(stop.lat,stop.lon),location=tileAt(stop.lat,stop.lon);
 assert.deepEqual([location.c,location.r],[tile.c,tile.r]);
 const streets=decodeTile(tile,geo.toMeters).streets;
 assert.deepEqual(streets.map(s=>s.sourceName||s.name).sort(),w.sourceRoads.slice().sort());
 for(const street of streets)assert.ok(street.pts.some(p=>Math.hypot(p.x-point.x,p.z-point.z)<.01),street.name);
});

test('KC Water service pages are distinct civic references with dated provenance', () => {
 const batch=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v24.json'));
 assert.equal(batch.references.length,2);
 assert.deepEqual(batch.waypoints,[]);
 for(const record of batch.references){
  assert.equal(record.response,200);
  assert.equal(record.termsResponse,200);
  assert.equal(record.integration,'static-link');
  assert.equal(record.importedRecords,0);
  assert.equal(record.datasetId,null);
  assert.equal(RESOURCES.filter(resource=>resource.url===record.url&&resource.name===record.name).length,1);
 }
});

test('v25 regional resources and Seven Oaks tennis address-reference stop match dated source and road evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v25.json'));
 assert.equal(d.references.length,3);
 for(const r of d.references){
  assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.integration,'static-link');assert.equal(r.importedRecords,0);assert.equal(r.datasetId,null);
  assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url).length,1);
 }
 const [w]=d.waypoints,s=THIRD_TOUR.find(q=>q.id===w.id);
 const m=JSON.parse(readFileSync('docs/civic-map/sources/seven-oaks-tennis-census-2026-12-25.json')).result.addressMatches;
 assert.equal(m.length,1);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);assert.deepEqual([s.lat,s.lon],[m[0].coordinates.y,m[0].coordinates.x]);
 assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate Jackson Avenue map stop/);
 assert.ok(!THIRD_TOUR.some(q=>q.name.startsWith('Seven Oaks Park')));
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic(),p=geo.toMeters(s.lat,s.lon),tile=JSON.parse(readFileSync('docs/civic-map/sources/seven-oaks-tennis-road-reference-2026-12-25.json'));
 assert.deepEqual(tileAt(s.lat,s.lon),{c:tile.c,r:tile.r});assert.deepEqual(tile.a,[]);assert.deepEqual(tile.b,[]);
 const near=nearestOnStreets(decodeTile(tile,geo.toMeters).streets,p.x,p.z);
 assert.equal(near.street.name,w.nearestGameStreet);assert.ok(Math.abs(near.d-w.offsetMeters)<.01&&near.d<10);
 assert.ok(w.historicalFootprint.offsetMeters>100);
 assert.equal(d.nationalCoverage.newRuntimeMaps,0);
});

test('v26 regional links and Blues Park shared address-reference stop match dated source and road evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v26.json'));
 assert.equal(d.references.length,3);
 for(const r of d.references){
  assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.integration,'static-link');assert.equal(r.importedRecords,0);assert.equal(r.datasetId,null);
  assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url).length,1);
 }
 const [w]=d.waypoints,s=THIRD_TOUR.find(q=>q.id===w.id);
 const m=JSON.parse(readFileSync('docs/civic-map/sources/blues-park-census-2026-12-25.json')).result.addressMatches;
 assert.equal(m.length,1);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);assert.deepEqual([s.lat,s.lon],[m[0].coordinates.y,m[0].coordinates.x]);
 assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate E 20th Street map stop/);
 assert.equal(THIRD_TOUR.filter(q=>q.name.startsWith('Blues Park')).length,1);
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid');
 const geo=makeGeodesic(),p=geo.toMeters(s.lat,s.lon),tile=JSON.parse(readFileSync('docs/civic-map/sources/blues-park-road-reference-2026-12-25.json'));
 assert.deepEqual(tileAt(s.lat,s.lon),{c:tile.c,r:tile.r});assert.deepEqual(tile.a,[]);assert.deepEqual(tile.b,[]);assert.deepEqual(tile.n,[]);
 const near=nearestOnStreets(decodeTile(tile,geo.toMeters).streets,p.x,p.z);
 assert.equal(near.street.name,w.nearestGameStreet);assert.ok(Math.abs(near.d-w.offsetMeters)<.01&&near.d<10);
 assert.equal(d.nationalCoverage.newRuntimeMaps,0);
});

test('v27 seven public links and three District 3 map stops match source and geometry evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v27.json'));
 assert.equal(d.references.length,7);assert.equal(d.waypoints.length,3);
 for(const r of d.references){
  assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.integration,'static-link');assert.equal(r.importedRecords,0);assert.equal(r.datasetId,null);
  assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url).length,1);
  if(r.group==='Federal'){assert.equal(new Set(r.statesAndDC).size,51);assert.ok(r.statesAndDC.includes('DC'));}
 }
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid'),geo=makeGeodesic();
 for(const w of d.waypoints){
  const s=THIRD_TOUR.find(q=>q.id===w.id), m=JSON.parse(readFileSync('docs/civic-map/sources/'+w.censusEvidence)).result.addressMatches;
  assert.equal(m.length,1);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);
  assert.deepEqual([s.lat,s.lon],[m[0].coordinates.y,m[0].coordinates.x]);assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate .* map stop/);
  const tile=JSON.parse(readFileSync('docs/civic-map/sources/'+w.roadEvidence)),p=geo.toMeters(s.lat,s.lon);
  assert.deepEqual(tileAt(s.lat,s.lon),{c:tile.c,r:tile.r});assert.deepEqual([tile.a,tile.b,tile.n],[[],[],[]]);
  const near=nearestOnStreets(decodeTile(tile,geo.toMeters).streets,p.x,p.z);
  assert.equal(near.street.name,w.nearestGameStreet);assert.ok(Math.abs(near.d-w.offsetMeters)<.01&&near.d<10);
  assert.ok(Math.abs(w.independentRoad.offsetMeters-near.d)<.1);
 }
 assert.equal(d.nationalCoverage.newCrossStateDirectoryLinks,3);assert.equal(d.nationalCoverage.newRuntimeMaps,0);
});

test('v28 nine verified civic references, four nationwide directories and Eastwood public map stop retain dated evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v28.json'));
 assert.equal(d.references.length,9);assert.equal(d.waypoints.length,1);
 for(const r of d.references){
  assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.integration,'static-link');assert.equal(r.importedRecords,0);
  assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url).length,1);
  if(r.group==='Federal'){assert.equal(new Set(r.statesAndDC).size,51);assert.ok(r.statesAndDC.includes('DC'));}
 }
 const [w]=d.waypoints,s=THIRD_TOUR.find(q=>q.id===w.id),m=JSON.parse(readFileSync('docs/civic-map/sources/'+w.censusEvidence)).result.addressMatches;
 assert.equal(m.length,1);assert.equal(s.tigerLineId,m[0].tigerLine.tigerLineId);assert.deepEqual([s.lat,s.lon],[m[0].coordinates.y,m[0].coordinates.x]);assert.ok(inThird(s.lat,s.lon));assert.match(s.name,/approximate .* map stop/);
 const park=JSON.parse(readFileSync('docs/civic-map/sources/'+w.parkEvidence));assert.equal(park.objectid,'516');assert.equal(park.council,'5');assert.equal(w.currentDistrict.fullGeometryContainsPoint,true);assert.equal(w.currentDistrict.datasetId,'5qar-bf4m');
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile,nearestOnStreets}=await floor('kc-grid'),geo=makeGeodesic(),tile=JSON.parse(readFileSync('docs/civic-map/sources/'+w.roadEvidence)),p=geo.toMeters(s.lat,s.lon);
 assert.deepEqual(tileAt(s.lat,s.lon),{c:tile.c,r:tile.r});assert.deepEqual([tile.a,tile.b,tile.n],[[],[],[]]);const near=nearestOnStreets(decodeTile(tile,geo.toMeters).streets,p.x,p.z);
 assert.equal(near.street.name,w.nearestGameStreet);assert.ok(Math.abs(near.d-w.offsetMeters)<.01&&near.d<10);
 assert.ok(Math.abs(w.independentRoad.offsetMeters-near.d)<.1);assert.ok(w.parkGeometry.offsetMeters<10);
 assert.equal(d.nationalCoverage.newCrossStateDirectoryLinks,4);assert.equal(d.nationalCoverage.newRuntimeMaps,0);
});

test('v29 ten verified civic resources and Santa Fe Trail Park map stop preserve source evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v29.json'));
 assert.equal(d.references.length,10);assert.equal(d.waypoints.length,1);
 for(const r of d.references){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');assert.equal(RESOURCES.filter(x=>x.name===r.name&&x.url===r.url).length,1);}
 for(const key of ['state-gov','state-attorney'])assert.equal(new Set(d.references.find(x=>x.key===key).statesAndDC).size,51);
 const local=d.references.find(x=>x.key==='local-gov');assert.equal(new Set(local.statesAndDC).size,50);assert.deepEqual(local.missingJurisdictions,['NM']);
 const [w]=d.waypoints,stop=THIRD_TOUR.find(x=>x.id===w.id);
 assert.deepEqual([stop.lat,stop.lon,stop.source,stop.tileURL],[w.lat,w.lon,w.source,w.tileURL]);assert.ok(inThird(stop.lat,stop.lon));assert.match(stop.name,/approximate nearby map stop/);
 const p=JSON.parse(readFileSync('docs/civic-map/sources/'+w.parkEvidence));assert.equal(p.objectid,'181');assert.equal(p.parkname,'Santa Fe Trail Park');assert.ok(w.parkGeometry.offsetMeters<12);
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile}=await floor('kc-grid'),geo=makeGeodesic(),pt=geo.toMeters(stop.lat,stop.lon);
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/'+w.roadEvidence));assert.deepEqual([tile.a,tile.b,tile.n],[[],[],[]]);assert.deepEqual(tileAt(stop.lat,stop.lon),{c:tile.c,r:tile.r});
 const lines=decodeTile(tile,geo.toMeters).streets;assert.deepEqual(lines.map(s=>s.name).sort(),w.sourceRoads.slice().sort());
 for(const line of lines)assert.ok(line.pts.some(p=>Math.hypot(p.x-pt.x,p.z-pt.z)<.01),line.name);
 assert.deepEqual(w.independentRoadSource.intersection,[stop.lon,stop.lat]);assert.equal(d.nationalCoverage.newRuntimeMaps,0);
});

test('v30 nine new civic links and Bales Lake reference use verified evidence',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v30.json'));
 assert.equal(d.references.length,9);assert.equal(d.waypoints.length,1);
 for(const r of d.references){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');assert.equal(RESOURCES.filter(x=>x.name===r.name&&x.url===r.url).length,1);}
 assert.equal(new Set(d.references.find(r=>r.key==='labor').statesAndDC).size,51);
 const [w]=d.waypoints,stop=THIRD_TOUR.find(x=>x.id===w.id);
 assert.deepEqual([stop.lat,stop.lon,stop.source,stop.tileURL],[w.lat,w.lon,w.source,w.tileURL]);assert.ok(inThird(stop.lat,stop.lon));assert.match(stop.name,/approximate nearby map stop/);
 const p=JSON.parse(readFileSync('docs/civic-map/sources/'+w.parkEvidence));assert.equal(p.objectid,'54');assert.equal(p.parkname,'Blue Valley Park');assert.ok(w.parkGeometry.offsetMeters<8);
 const district=JSON.parse(readFileSync('docs/civic-map/sources/'+w.districtEvidence));assert.equal(district.dist_id,'3');
 const {makeGeodesic}=await floor('truth-ave-core'),{decodeTile}=await floor('kc-grid'),geo=makeGeodesic(),pt=geo.toMeters(stop.lat,stop.lon);
 const tile=JSON.parse(readFileSync('docs/civic-map/sources/'+w.roadEvidence));assert.deepEqual([tile.a,tile.b,tile.n],[[],[],[]]);assert.deepEqual(tileAt(stop.lat,stop.lon),{c:tile.c,r:tile.r});
 const lines=decodeTile(tile,geo.toMeters).streets;assert.deepEqual(lines.map(s=>s.name).sort(),w.sourceRoads.slice().sort());
 for(const line of lines)assert.ok(line.pts.some(p=>Math.hypot(p.x-pt.x,p.z-pt.z)<.01),line.name);
 for(const vertices of Object.values(w.independentRoadSource.roadVertices))assert.ok(vertices.some(p=>p[0]===stop.lon&&p[1]===stop.lat));
 assert.deepEqual(w.independentRoadSource.intersection,[stop.lon,stop.lat]);assert.equal(d.nationalCoverage.newRuntimeMaps,0);
});

 test('v31 public library sources remain static links with source evidence and no routing claims',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v31.json'));
 assert.equal(d.references.length,15);assert.equal(d.candidateTotals.staticLinks,198);assert.equal(d.candidateTotals.tourStops,44);
 for(const r of d.references){assert.ok(RESOURCES.some(q=>q.url===r.url&&q.name===r.name));assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link-candidate-only');if(r.sourceId)assert.equal(r.sourcePoint.type,'Point');}
 assert.equal(d.referencePack.runtimeIntegrated,0);assert.equal(d.blufordMapStopReview.insideOfficialDistrict3,true);assert.ok(d.blufordMapStopReview.approxOffsetM>50&&d.blufordMapStopReview.approxOffsetM<65);
 const b=THIRD_TOUR.find(q=>q.id==='bluford-library');assert.deepEqual([b.lon,b.lat],d.blufordMapStopReview.existingMapStop);
 });

test('civic v33 source-reviewed public links are integrated with no imported records or service claims',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v33.json'));
 assert.equal(d.references.length,4);assert.equal(d.candidateTotals.staticLinks,202);assert.equal(d.candidateTotals.tourStops,44);
 for(const r of d.references){
  assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);
  assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');
  assert.ok(RESOURCES.some(q=>q.name===r.name&&q.url===r.url&&q.description===r.description));
 }
});

test('civic v34 retains three reviewed static nationwide links with no data imports',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v34.json'));
 assert.equal(d.references.length,3);assert.equal(d.candidateTotals.staticLinks,205);assert.equal(d.candidateTotals.tourStops,44);
 for(const r of d.references){
  assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);
  assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');
  assert.ok(RESOURCES.some(q=>q.name===r.name&&q.url===r.url&&q.description===r.description));
 }
});

test('civic v35 retains five verified official static links and does not import records',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v35.json'));
 assert.equal(d.references.length,5);assert.equal(d.candidateTotals.staticLinks,210);assert.equal(d.candidateTotals.tourStops,44);
 for(const r of d.references){
  assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);assert.match(r.termsSHA256,/^[a-f0-9]{64}$/);
  assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');
  assert.ok(RESOURCES.some(q=>q.name===r.name&&q.url===r.url&&q.description===r.description));
 }
});


test('civic v36 five official link-only resources are accessible without inferred data or new waypoints',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v36.json'));
 assert.equal(d.references.length,5);assert.equal(d.candidateTotals.staticLinks,215);assert.equal(d.candidateTotals.tourStops,44);
 assert.equal(d.nationalCoverage.newRuntimeMaps,0);assert.equal(d.nationalCoverage.importedRecords,0);
 for(const r of d.references){
  assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);assert.match(r.termsSHA256,/^[a-f0-9]{64}$/);
  assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');assert.ok(r.datasetId&&r.sourceDate&&r.coverage&&r.crs);
  assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url&&q.description===r.description).length,1);
 }
});

 test('civic v37 includes 3 official link-only sources and keeps the national thematic boundaries offline',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v37.json'));
 assert.equal(d.references.length,3);assert.equal(d.candidateTotals.staticLinks,218);assert.equal(d.candidateTotals.tourStops,44);
 for(const r of d.references){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);assert.match(r.termsSHA256,/^[a-f0-9]{64}$/);assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');assert.ok(r.datasetId&&r.sourceDate&&r.coverage&&r.crs);assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url&&q.description===r.description).length,1);}
 const p=JSON.parse(readFileSync('docs/civic-map/sources/civic-places-v1-manifest.json'));
 assert.equal(p.observed,32629);assert.equal(p.geometryReady,p.observed);assert.equal(p.regions.length,56);assert.equal(p.kcSourcePlaceGEOID,'2938000');assert.equal(p.runtimeMapped,0);assert.equal(p.gameplayVerified,0);assert.equal(p.newCivicResources,0);assert.equal(p.newPlayableStreetIdentities,0);assert.equal(p.regions.reduce((n,r)=>n+r.geometryReady,0),p.observed);
 });

test('civic v38 retains verified public education, regional resilience and Census resource links without new stops',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v38.json'));
 assert.equal(d.references.length,4);assert.equal(d.candidateTotals.staticLinks,222);assert.equal(d.candidateTotals.tourStops,44);
 assert.equal(d.nationalCoverage.newRuntimeMaps,0);assert.equal(d.nationalCoverage.importedRecords,0);
 for(const r of d.references){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);assert.match(r.termsSHA256,/^[a-f0-9]{64}$/);assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');assert.ok(r.datasetId&&r.sourceDate&&r.coverage&&r.crs);assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url&&q.description===r.description).length,1);}
});

test('2026 national Gazetteer cache is source reference only and keeps the wrong-vintage lower chamber file held',()=>{
 const p=JSON.parse(readFileSync('docs/civic-map/sources/civic-gazetteer-v1-manifest.json'));
 assert.equal(p.archives,16);assert.equal(p.referenceRecords,212110);assert.equal(p.uniqueFullyQualifiedGeographicIDs,p.referenceRecords);
 assert.equal(p.schoolDistrictRecords,13351);assert.equal(p.unifiedSchoolDistrictPostalJurisdictions,52);
 assert.equal(p.kcPlaceReference.GEOID,'2938000');
 assert.equal(p.files.reduce((n,f)=>n+f.rows,0),p.referenceRecords);
 for(const f of p.files){assert.equal(f.rows,f.uniqueGEOIDFQ);assert.equal(f.referenceOnly,true);assert.match(f.sha256,/^[a-f0-9]{64}$/);assert.match(f.sourceURL,/2026_Gazetteer/);}
 assert.match(p.sourceDiscrepancy.actualLinkedFile,/2025_Gazetteer/);assert.match(p.sourceDiscrepancy.status,/held/);
 assert.equal(p.runtimeMapped,0);assert.equal(p.gameplayVerified,0);assert.equal(p.newCivicResources,0);assert.equal(p.newPlayableStreetIdentities,0);
});

test('civic v40 preserves existing tour and adds four confirmed official directory links only',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v40.json'));
 assert.equal(d.references.length,4);assert.equal(d.candidateTotals.staticLinks,226);assert.equal(d.candidateTotals.tourStops,44);
 assert.equal(d.nationalCoverage.newRuntimeMaps,0);assert.equal(d.nationalCoverage.importedRecords,0);
 for(const r of d.references){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);assert.match(r.termsSHA256,/^[a-f0-9]{64}$/);assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');assert.ok(r.datasetId&&r.sourceDate&&r.coverage&&r.crs);assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url&&q.description===r.description).length,1);}
});
test('national legislative boundaries are 2025 generalized reference only; no runtime or playable count credit',()=>{
 const p=JSON.parse(readFileSync('docs/civic-map/sources/civic-legislative-boundaries-v1-manifest.json'));
 const v=JSON.parse(readFileSync('docs/civic-map/sources/civic-legislative-boundaries-v1-validation.json'));
 assert.equal(p.source_vintage,'2025');assert.equal(p.observed,7277);assert.equal(p.geometry_ready,7277);assert.equal(p.regions.length,56);assert.equal(p.quarantine.length,0);
 assert.equal(p.regions.reduce((n,r)=>n+r.geometry_ready,0),p.geometry_ready);assert.equal(p.regions.find(r=>r.stateFIPS==='29').geometry_ready,205);
 assert.equal(p.runtime_mapped,0);assert.equal(p.gameplay_verified,0);assert.equal(p.new_civic_resources,0);assert.equal(p.new_playable_streets,0);
 assert.equal(v.passed,true);assert.equal(v.unique_geometry_ids,p.geometry_ready);assert.deepEqual(v.by_type,{'congress-119':441,'state-upper':1961,'state-lower':4875});
});

test('civic v41 integrates exactly two additional verified publisher links and no new stops',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v41.json'));
 assert.equal(d.references.length,2);assert.equal(d.candidateTotals.staticLinks,228);assert.equal(d.candidateTotals.tourStops,44);
 for(const r of d.references){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);assert.match(r.termsSHA256,/^[a-f0-9]{64}$/);assert.equal(r.importedRecords,0);assert.equal(r.integration,'static-link');assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url&&q.description===r.description).length,1);}
 const v=JSON.parse(readFileSync('docs/civic-map/sources/civic-statistical-areas-v1-validation.json'));
 assert.equal(v.passed,true);assert.deepEqual(v.counts,{cbsa:935,csa:184,metdiv:37});assert.equal(v.unique_layer_feature_ids,1156);assert.equal(v.states_50_and_dc,true);assert.equal(v.runtime_integrated,0);assert.equal(v.gameplay_verified,0);
});

test('civic v42 and v43 links match retained source checks; two polygon-derived map stops stay inside district and grid',()=>{
 const prior=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v42.json')),d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v43.json'));
 assert.equal(prior.references.length,3);assert.equal(d.references.length,4);
 for(const r of [...prior.references,...d.references]){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.importedRecords,0);assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name&&q.description===r.description).length,1);}
 assert.equal(d.candidateTotals.staticLinks,235);assert.equal(d.candidateTotals.tourStops,46);
 for(const p of d.newStops){const s=THIRD_TOUR.find(x=>x.id===p.id);assert.equal(s.lat,p.lat);assert.equal(s.lon,p.lon);assert.equal(s.boundaryObjectId,p.boundaryObjectId);assert.match(s.name,/approximate park map stop/);assert.ok(inThird(s.lat,s.lon)&&p.pointInsideFullDistrict&&p.pointWithinHistoricalPark);assert.equal(p.pointIntersectedMappedBuildingCount,0);assert.ok(p.tileRoadFeatures>0);const {c,r}=tileAt(s.lat,s.lon);assert.ok(onGrid(c,r));assert.equal(s.tileURL,`https://bluebackgaming.com/api/kc/tile/${c}/${r}`);}
 assert.equal(d.nationalCoverage.newRuntimeMaps,0);assert.equal(d.nationalCoverage.importedRecords,0);
 const m=JSON.parse(readFileSync('docs/civic-map/sources/civic-urban-areas-v1-manifest.json')),v=JSON.parse(readFileSync('docs/civic-map/sources/civic-urban-areas-v1-validation.json'));assert.equal(m.feature_count,2644);assert.equal(v.unique_geometry_ids,2644);assert.equal(v.passed,true);assert.equal(v.states_50_and_dc,true);assert.equal(v.missouri,81);assert.equal(v.kansas_city,'43912');assert.equal(v.runtime_integrated,0);assert.equal(v.gameplay_verified,0);
});

test('civic v44 adds five verified source links and three approximate park map stops; closed and unverified sites remain held',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v44.json'));
 assert.equal(d.references.length,5);assert.equal(d.newStops.length,3);assert.equal(d.candidateTotals.staticLinks,240);assert.equal(d.candidateTotals.tourStops,49);
 for(const r of d.references){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.equal(r.integration,'static-link');assert.equal(r.importedRecords,0);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);assert.match(r.termsSHA256,/^[a-f0-9]{64}$/);assert.equal(RESOURCES.filter(x=>x.url===r.url&&x.name===r.name&&x.description===r.description).length,1);}
 for(const p of d.newStops){const s=THIRD_TOUR.find(x=>x.id===p.id);assert.equal(s.lat,p.lat);assert.equal(s.lon,p.lon);assert.equal(s.boundaryObjectId,p.boundaryObjectId);assert.match(s.name,/approximate park map stop/);assert.ok(inThird(s.lat,s.lon)&&p.pointInsideFullDistrict&&p.pointWithinHistoricalPark);assert.equal(p.pointIntersectedMappedBuildingCount,0);assert.ok(p.tileRoadFeatures>0);const {c,r}=tileAt(s.lat,s.lon);assert.ok(onGrid(c,r));assert.equal(s.tileURL,`https://bluebackgaming.com/api/kc/tile/${c}/${r}`);}
 assert.ok(!THIRD_TOUR.some(s=>/Belvidere|Corrington/i.test(s.name)));assert.equal(d.nationalCoverage.importedRecords,0);assert.equal(d.nationalCoverage.newRuntimeMaps,0);
 const m=JSON.parse(readFileSync('docs/civic-map/sources/civic-tract-reference-v1-manifest.json')),v=JSON.parse(readFileSync('docs/civic-map/sources/civic-tract-reference-v1-validation.json'));
 assert.equal(m.features,85184);assert.equal(v.validated_features,85184);assert.equal(v.passed,true);assert.equal(v.jurisdictions,56);assert.equal(v.district3_overlaps,61);assert.equal(v.held,0);assert.equal(v.runtime_integrated,0);assert.equal(v.gameplay_verified,0);
});

test('civic v45 retains source-backed park points and verified new direct links without activating national geometry',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v45.json'));
 assert.equal(d.references.length,7);assert.equal(d.newStops.length,6);
 assert.equal(d.candidateTotals.staticLinks,247);assert.equal(d.candidateTotals.tourStops,55);
 for(const r of d.references){assert.equal(r.response,200);assert.equal(r.termsResponse,200);assert.match(r.sha256AtReview,/^[a-f0-9]{64}$/);assert.match(r.termsSHA256,/^[a-f0-9]{64}$/);assert.equal(r.integration,'static-link');assert.equal(r.importedRecords,0);assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url&&q.description===r.description).length,1);}
 for(const p of d.newStops){const s=THIRD_TOUR.find(x=>x.id===p.id);assert.equal(s.lat,p.lat);assert.equal(s.lon,p.lon);assert.equal(s.boundaryObjectId,p.boundaryObjectId);assert.equal(s.source,p.source);assert.match(s.name,/approximate park map stop/);assert.equal(p.publisherEvidence.status,200);assert.equal(p.publisherCouncilDistrict,3);assert.ok(p.pointInsideFullDistrict&&p.pointWithinHistoricalPark&&inThird(s.lat,s.lon));assert.ok(p.districtAreaOverlapFraction>0.999999);assert.ok(p.tileRoadFeatures>0);assert.equal(p.pointIntersectedMappedBuildingCount,0);assert.deepEqual(p.tileMissing,[]);const {c,r}=tileAt(s.lat,s.lon);assert.ok(onGrid(c,r));assert.equal(s.tileURL,`https://bluebackgaming.com/api/kc/tile/${c}/${r}`);}
 for(const r of d.held)assert.ok(!RESOURCES.some(q=>q.url===r.url));
 const m=JSON.parse(readFileSync('docs/civic-map/sources/civic-admin-reference-v1-manifest.json')),v=JSON.parse(readFileSync('docs/civic-map/sources/civic-admin-reference-v1-validation.json'));
 assert.equal(m.total_geometry_ready,3304);assert.equal(v.status,'pass');assert.equal(v.unique_reference_ids,3304);assert.equal(v.layers.county.geometry_ready,3235);assert.equal(v.layers.state.geometry_ready,56);assert.equal(v.layers.division.geometry_ready,9);assert.equal(v.layers.region.geometry_ready,4);assert.equal(v.runtime_integrated,0);assert.equal(v.gameplay_verified,0);assert.equal(d.nationalCoverage.integratedResources,0);
});

 test('civic v46 two verified public park map stops and links, no road-route or access claim',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v46.json'));
 assert.equal(d.newStops.length,2);assert.equal(d.references.length,2);assert.equal(d.candidateTotals.staticLinks,249);assert.ok(RESOURCES.length>=d.candidateTotals.staticLinks);assert.ok(THIRD_TOUR.length>=d.candidateTotals.tourStops);assert.equal(d.integratedAdditions,0);
 for(const p of d.newStops){const s=THIRD_TOUR.find(x=>x.id===p.id);assert.equal(s.lat,p.lat);assert.equal(s.lon,p.lon);assert.equal(s.boundaryObjectId,p.boundaryObjectId);assert.equal(s.source,p.source);assert.match(s.name,/approximate park map stop/);assert.equal(p.publisherHTTP,200);assert.equal(p.publisherCouncilDistrict,3);assert.ok(p.pointInsideFullDistrict&&p.pointWithinHistoricalPark&&inThird(s.lat,s.lon));assert.ok(p.districtAreaOverlapFraction>0.999999);assert.ok(p.tileRoadFeatures>0);assert.equal(p.pointIntersectedMappedBuildingCount,0);assert.deepEqual(p.tileMissing,[]);const {c,r}=tileAt(s.lat,s.lon);assert.ok(onGrid(c,r));assert.equal(s.tileURL,`https://bluebackgaming.com/api/kc/tile/${c}/${r}`);assert.equal(RESOURCES.filter(q=>q.url===p.source&&q.name===p.name.split(' · ')[0]).length,1);}
 const held=d.candidates.find(p=>!p.proposed);assert.equal(held.tileRoadFeatures,0);assert.ok(!THIRD_TOUR.some(x=>x.id===held.id));assert.equal(RESOURCES.filter(q=>q.url===held.source).length,1);
 });


test('v47 regional public resource links have current publisher and policy evidence; no new map imports',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v47.json'));
 assert.equal(d.references.length,3);assert.ok(d.terms.verified);assert.equal(d.newStops.length,0);assert.equal(d.integratedAdditions,0);
 for(const r of d.references){assert.ok(r.verified&&r.coverage.includes('Jackson')&&r.reviewed==='2026-12-26');assert.match(r.response,/^200\t/);assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name).length,1);assert.match(r.kind,/no imported coordinates/);}
 const held=JSON.parse(readFileSync('docs/civic-map/sources/civic-v47-kcmo-held-2026-12-26.json'));
 assert.ok(held.references.every(r=>!r.verified&&!RESOURCES.some(q=>q.url===r.url)));
 assert.ok(THIRD_TOUR.length>=57);
});

test('v48 official Linwood Green map stop and Belvidere closure link without visit waypoint',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v48.json'));
 assert.equal(d.references.length,2);assert.equal(d.newStops.length,1);assert.equal(d.integratedAdditions,0);
 for(const r of d.references){assert.ok(r.verified&&r.publisherCouncilDistrict===3);assert.match(r.response,/^200	/);assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url).length,1);}
 const w=d.newStops[0],s=THIRD_TOUR.find(q=>q.id===w.id);assert.ok(s);assert.equal(s.lat,w.lat);assert.equal(s.lon,w.lon);assert.equal(s.boundaryObjectId,'434');assert.match(s.name,/approximate park map stop/);assert.ok(inThird(s.lat,s.lon)&&w.pointInsideFullDistrict&&w.pointWithinHistoricalPark&&w.districtAreaOverlapFraction>.999999);
 assert.equal(w.pointIntersectedMappedBuildingCount,0);assert.ok(w.tileRoadFeatures>0);assert.deepEqual(w.tileMissing,[]);assert.equal(s.tileURL,'https://bluebackgaming.com/api/kc/tile/51/61');
 const closure=RESOURCES.find(q=>q.name==='Belvidere Park closure notice');assert.match(closure.description,/closed and no trespassing/);assert.ok(!THIRD_TOUR.some(q=>/Belvidere/i.test(q.name)));
});

test('v50 Central Park amenities use one existing District 3 address reference',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v50.json'));
 const park=THIRD_TOUR.find(s=>s.id==='central-park');
 assert.equal(park.tigerLineId,'91450288');
 assert.equal(park.source,d.parent.url);
 assert.match(park.name,/approximate map stop/);
 assert.equal(d.references.length,5);
 for(const r of d.references){
  assert.equal(r.status,'200 '+r.url);
  assert.ok(RESOURCES.some(q=>q.name===r.name&&q.url===r.url));
  assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));
 }
});

test('v50 MoDOT archive filters by KC grid and I-70 route offset and direction',async()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v50.json'));
 const {kcStarts,i70Starts}=await floor('mo-work-zones');
 const {routeAtMile}=await floor('i70-route');
 assert.equal(d.feed.license,'https://creativecommons.org/publicdomain/zero/1.0/');
 assert.equal(new Set([...d.kc,...d.i70].map(x=>x.id)).size,26);
 assert.deepEqual(kcStarts,d.kc.map(r=>[r.id,r.lon,r.lat]));
 assert.deepEqual(i70Starts,d.i70.map(r=>[r.id,r.mile,r.direction]));
 for(const r of d.kc){
  const t=tileAt(r.lat,r.lon);assert.ok(onGrid(t.c,t.r));
  assert.doesNotMatch(r.road,/PVT/);
 }
 for(const r of d.i70){
  const g=routeAtMile(r.mile);
  assert.ok(Math.hypot((r.lon-g.lon)*86400,(r.lat-g.lat)*111200)<75);
  assert.equal(r.road,'IS 70');assert.match(r.direction,/^(east|west)bound$/);
 }
});

test('v51 District 3 amenity links retain publisher provenance and exclude unresolved district entries',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v51.json'));
 assert.equal(d.references.length,9);assert.equal(d.held.length,2);
 assert.equal(THIRD_TOUR.length,58);
 for(const r of d.references){
  assert.equal(r.status,'200 '+r.url);assert.equal(r.parent_district,'3');assert.equal(r.publisher_amenity_district,'3');
  assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name).length,1);
  assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));
 }
 for(const r of d.held)assert.ok(!RESOURCES.some(q=>q.url===r.url));
});

test('v52 verified park and KCPS links are unique and no unresolved location or attendance boundary is promoted',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v52.json'));
 assert.equal(d.references.length,5);assert.equal(d.held.length,5);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 for(const r of d.references){
  assert.equal(r.status,'200 '+r.url);assert.equal(r.integrated,true);
  if(r.kind==='park'){assert.equal(r.parent_district,'3');assert.equal(r.amenity_district,'3');}
  else {assert.match(r.title,/Kansas City Public Schools/);assert.match(r.coverage,/not a Council District/);}
  assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.label).length,1);
  assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));
 }
 for(const r of d.held)assert.ok(!RESOURCES.some(q=>q.url===r.url));
});

test('v53 District 3 amenities have two agreeing district observations, verified page title, unique public URL and no invented coordinates',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v53.json'));
 assert.equal(d.references.length,7);assert.equal(d.held.length,5);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 for(const r of d.references){assert.equal(r.district,'3');assert.equal(r.parent_district,'3');assert.ok(r.status.startsWith('200 '));assert.ok(r.title.includes(r.label));assert.ok(r.sha256&&r.parent_sha256);assert.equal(r.CRS,null);assert.equal(r.datasetID,null);assert.equal(RESOURCES.filter(q=>q.url===r.url).length,1);}
 for(const r of d.held){assert.equal(r.integrated,false);assert.ok(!RESOURCES.some(q=>q.url===r.url));}
});

test('v54 District 3 amenities are publisher verified and unique; held entries stay out',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v54.json'));
 assert.equal(d.references.length,5);assert.equal(d.held.length,9);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 for(const r of d.references){assert.equal(r.district,'3');assert.equal(r.parent_district,'3');assert.ok(r.status.startsWith('200 '));assert.ok(r.title.includes(r.label));assert.ok(r.sha256&&r.parent_sha256);assert.equal(r.CRS,null);assert.equal(r.datasetID,null);assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.label).length,1);}
 for(const r of d.held){assert.equal(r.integrated,false);assert.ok(!RESOURCES.some(q=>q.url===r.url));}
});

test('v55 public library links are official, policy-reviewed, unique and non-geospatial',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v55.json'));
 assert.equal(d.references.length,11);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.policies.status,'200 '+d.policies.url);
 for(const r of d.references){assert.equal(r.status,'200 '+r.url);assert.match(r.title,/Kansas City Public Library/);assert.ok(r.page_sha256&&r.terms_page_sha256);assert.equal(r.geometry_imported,false);assert.equal(r.coordinates,null);assert.equal(r.datasetID,null);assert.equal(r.CRS,null);assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.label).length,1);assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));}
 for(const r of d.held)assert.ok(!RESOURCES.some(q=>q.url===r.url));
});

test('v56 verifies eight canonical KC Water public pages, policy review and no data import',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v56.json'));
 assert.equal(d.references.length,8);assert.equal(d.held.length,1);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.ok(d.terms.every(p=>p.ok&&p.http===200&&p.sha256.length===64));
 for(const r of d.references){
  assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.match(r.title,/KC Water/);
  assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);
  assert.ok(r.terms_sha256&&r.sha256);assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name).length,1);assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));
 }
 assert.ok(RESOURCES.some(r=>r.url===d.held[0].final_url),'existing canonical water quality page retained');
 assert.ok(!RESOURCES.some(r=>r.url===d.held[0].url),'redirect alias not added');
});

test('v57 official metropolitan transit and District 3 corridor links are standalone and policy-reviewed',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v57.json'));
 assert.equal(d.references.length,12);assert.equal(d.held.length,7);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.terms[0].http,200);assert.equal(d.terms[0].url,d.terms[0].final_url);assert.ok(d.terms[0].sha256);
 for(const r of d.references){
  assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.match(r.title,/RideKC/);assert.equal(r.terms_sha256,d.terms[0].sha256);
  assert.ok(r.source_id&&r.sha256);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);
  assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name).length,1);assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));
 }
 for(const r of d.held){assert.equal(r.integrated,false);assert.equal(RESOURCES.some(q=>q.url===r.url),r.already_in_menu===true);}
});

test('v58 housing authority navigation has eleven distinct verified publisher links without imported records or geometry',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v58.json'));
 assert.equal(d.references.length,11);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.terms[0].http,200);assert.equal(d.terms[0].url,d.terms[0].final_url);
 for(const r of d.references){
  assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.equal(new URL(r.url).hostname,'www.hakc.org');
  assert.match(r.title,/Housing Authority of Kansas City/);assert.equal(r.terms_sha256,d.terms[0].sha256);
  assert.ok(r.source_id&&r.sha256);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);
  assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);
  assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name).length,1);
  assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));
 }
});

test('v59 Jackson County official navigation, canonical local URLs, and no imported records',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v59.json'));
 assert.equal(d.references.length,7);assert.equal(d.held.length,5);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 for(const t of d.terms){assert.equal(t.http,200);assert.equal(t.url,t.final_url);assert.ok(t.sha256);}
 for(const r of d.references){
  assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.equal(new URL(r.url).hostname,'www.jacksongov.org');
  assert.match(r.title,/Jackson County MO/);assert.equal(r.terms_sha256,d.terms[0].sha256);
  assert.ok(r.source_id&&r.sha256);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);
  assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);
  assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name).length,1);assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));
 }
 for(const r of d.held){assert.equal(r.integrated,false);if(r.hold_reason!=='Already in menu')assert.ok(!RESOURCES.some(q=>q.name===r.name));}
});

test('v60 Missouri DNR official water/geology navigation links and privacy-safe static integration',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v60.json'));
 assert.equal(d.references.length,7);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 for(const t of d.terms){assert.equal(t.http,200);assert.equal(t.url,t.final_url);assert.ok(t.sha256);}
 for(const r of d.references){
  assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.equal(new URL(r.url).hostname,'dnr.mo.gov');
  assert.match(r.title,/Missouri Department of Natural Resources/);assert.equal(r.terms_sha256,d.terms[0].sha256);
  assert.ok(r.source_id&&r.sha256);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);
  assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);
  assert.equal(RESOURCES.filter(q=>q.url===r.url&&q.name===r.name).length,1);assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));
 }
});


test('v61 two parent-verified District 3 playground links, no guessed map stops',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v61.json'));
 assert.equal(d.references.length,2);assert.equal(d.held.length,6);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 for(const r of d.references){assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.equal(new URL(r.url).hostname,'kcparks.org');assert.equal(r.district,3);assert.equal(r.parent_district,3);assert.ok(r.sha256&&r.parent_sha256&&r.source_id);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url).length,1);assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));}
 for(const r of d.held){assert.equal(r.integrated,false);assert.ok(!RESOURCES.some(q=>q.url===r.url));}
});

test('v62 five District 3 parent-and-amenity verified resources, closure labeled, no guessed stops',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v62.json'));
 assert.equal(d.references.length,5);assert.equal(d.held.length,12);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 for(const r of d.references){assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.equal(new URL(r.url).hostname,'kcparks.org');assert.equal(r.district,3);assert.equal(r.parent_district,3);assert.ok(r.sha256&&r.parent_sha256&&r.source_id);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);assert.equal(RESOURCES.filter(q=>q.name===r.name&&q.url===r.url).length,1);assert.ok(!THIRD_TOUR.some(q=>q.source===r.url));}
 for(const r of d.held){assert.equal(r.integrated,false);assert.ok(!RESOURCES.some(q=>q.url===r.url));}
 const closed=d.references.find(r=>r.name.includes('CLOSED'));assert.ok(closed);assert.match(closed.description,/CLOSED/);assert.match(closed.description,/verification date/);
});


test('v63 eight official library service navigation links, local search and no private records/guessed coordinates',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v63.json'));
 assert.equal(d.references.length,8);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.terms.length,3);assert.ok(d.terms.every(t=>t.http===200&&t.sha256));assert.equal(d.branch_context.length,2);
 for(const r of d.references){assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.equal(new URL(r.url).hostname,'kclibrary.org');assert.match(r.title,/Kansas City Public Library/);assert.ok(r.source_id&&r.sha256);assert.equal(r.terms_sha256,d.terms[1].sha256);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);assert.equal(RESOURCES.filter(x=>x.name===r.name&&x.url===r.url).length,1);assert.ok(!THIRD_TOUR.some(x=>x.source===r.url));}
 for(const r of d.held){assert.equal(r.integrated,false);assert.ok(!RESOURCES.some(x=>x.url===r.url));}
});

test('v64 verified emergency preparedness public navigation; regional and Missouri sources, no personal records or invented stops',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v64.json'));
 assert.equal(d.references.length,11);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.terms.length,2);assert.ok(d.terms.every(t=>t.http===200&&t.sha256));
 for(const r of d.references){assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.ok(r.source_id&&r.sha256&&r.coverage);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);assert.ok(d.terms.some(t=>t.sha256===r.terms_sha256));assert.equal(RESOURCES.filter(x=>x.name===r.name&&x.url===r.url).length,1);assert.ok(!THIRD_TOUR.some(x=>x.source===r.url));}
 for(const r of d.held){assert.equal(r.integrated,false);assert.ok(!RESOURCES.some(x=>x.url===r.url));}
});

test('v65 MARC public environment and economic resources: verified navigation, unchanged map stops',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v65.json'));
 assert.equal(d.references.length,11);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.terms.length,1);assert.ok(d.terms[0].http===200&&d.terms[0].sha256);
 for(const r of d.references){assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.ok(r.source_id&&r.sha256&&r.coverage);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);assert.equal(d.terms[0].sha256,r.terms_sha256);assert.equal(RESOURCES.filter(x=>x.name===r.name&&x.url===r.url).length,1);assert.ok(!THIRD_TOUR.some(x=>x.source===r.url));}
});

test('v66 regional transportation public participation and accessibility resources; navigation only',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v66.json'));
 assert.equal(d.references.length,12);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.terms.length,1);assert.equal(d.existing_rechecked.length,2);assert.ok(d.terms[0].http===200&&d.terms[0].sha256);
 for(const r of d.references){assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.ok(r.source_id&&r.sha256&&r.coverage);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);assert.equal(d.terms[0].sha256,r.terms_sha256);assert.equal(RESOURCES.filter(x=>x.name===r.name&&x.url===r.url).length,1);assert.ok(!THIRD_TOUR.some(x=>x.source===r.url));}
});

test('v67 Jackson County information resources support District 3 navigation only',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v67.json'));
 assert.equal(d.references.length,12);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.terms.length,1);assert.equal(d.redirects_held.length,5);
 for(const r of d.references){assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.ok(r.source_id&&r.sha256&&r.coverage);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);assert.equal(d.terms[0].sha256,r.terms_sha256);assert.equal(RESOURCES.filter(x=>x.name===r.name&&x.url===r.url).length,1);assert.ok(!THIRD_TOUR.some(x=>x.source===r.url));}
});

test('v68 Kansas City Parks public program links remain link-only and deduplicated',()=>{
 const d=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v68.json'));
 assert.equal(d.references.length,10);assert.equal(RESOURCES.length,412);assert.equal(THIRD_TOUR.length,58);
 assert.equal(d.terms.length,1);assert.equal(d.held.length,2);
 for(const r of d.references){assert.equal(r.http,200);assert.equal(r.url,r.final_url);assert.ok(r.source_id&&r.sha256&&r.coverage);assert.equal(r.dataset_id,null);assert.equal(r.crs,null);assert.equal(r.source_geometry_imported,false);assert.equal(r.private_records_imported,false);assert.equal(d.terms[0].sha256,r.terms_sha256);assert.equal(RESOURCES.filter(x=>x.name===r.name&&x.url===r.url).length,1);assert.ok(!THIRD_TOUR.some(x=>x.source===r.url));}
});

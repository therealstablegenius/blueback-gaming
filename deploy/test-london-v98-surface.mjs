// Source-backed London Tower Bridge approach name and Frazier Street seam continuity: exact source edges, no new identity.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const floor=f=>pathToFileURL(resolve('axiom0-casino/floor',f)).href;
const three=pathToFileURL(resolve('node_modules/three/build/three.module.js')).href;
registerHooks({resolve(s,c,n){const r=n(s==='./three.module.js'?three:s,c);return r.url.startsWith(floor(''))&&r.url.endsWith('.js')?{...r,format:'module'}:r;},load(u,c,n){if(process.env.ATLAS_BEFORE&&u===floor('truth-ave-atlas.js'))return {format:'module',source:readFileSync(process.env.ATLAS_BEFORE,'utf8'),shortCircuit:true};return n(u,c);}});
globalThis.location=new URL('https://example.invalid/?city=ldn');
const {CITY}=await import(floor('truth-ave-city.js'));
const {makeGeodesic}=await import(floor('truth-ave-core.js'));
const {KCMOStreetAtlasEngine}=await import(floor('truth-ave-atlas.js'));
assert.equal(CITY.id,'ldn');
const atlas=Object.create(KCMOStreetAtlasEngine.prototype);
const sink={add(g,m){assert(m.elements.every(Number.isFinite));g.dispose();}};
Object.assign(atlas,{geo:makeGeodesic(CITY.anchor),roadSegments:[],weatherState:{surfaceFriction:11.5},_roadB:{road:sink,center:sink,dash:sink,walk:sink}});
atlas._buildLondonStreets();
const rows=JSON.parse(readFileSync('docs/street-atlas/sources/london-v98-selected-source.json','utf8')).ways;
assert.equal(rows.length,4);
let count=0;
for(const r of rows){
 assert(["St. Katharine's Way","Frazier Street"].includes(r.tags.name)); assert(['ldn-st_katharines_way','ldn-frazier_st'].includes(r.identity_keys[0]));
 const ss=atlas.roadSegments.filter(s=>s.sourceWayId===r.source_id);
 assert.equal(ss.length,r.coordinates.length-1,'missing/duplicated source edges: '+r.source_id);
 for(let j=0;j<2;j++){
  const [lon,lat]=r.coordinates[j? r.coordinates.length-1:0],p=atlas.latLonToMeters(lat,lon);
  const sharedSelected=rows.filter(w=>w.source_id!==r.source_id&&w.nodes.includes(r.joins[j].node)).map(w=>w.source_id);
  const expected=[...r.joins[j].bundled_surface_neighbors.map(n=>n.id),...sharedSelected];
  assert(expected.length>0,'unjoined selected chain endpoint '+r.source_id);
  for(const id of expected){
   const neighbors=atlas.roadSegments.filter(s=>s.sourceWayId===id);
   assert(neighbors.some(s=>Math.min(Math.hypot(p.x-s.x1,p.z-s.z1),Math.hypot(p.x-s.x2,p.z-s.z2))<1e-6),'mapped endpoint join absent '+id);
  }
 }
 for(let i=1;i<r.coordinates.length;i++){
  const [a,b]=[r.coordinates[i-1],r.coordinates[i]], p=atlas.latLonToMeters(a[1],a[0]),q=atlas.latLonToMeters(b[1],b[0]);
  const eq=(a,b)=>Math.abs(a-b)<1e-8;
  assert.equal(ss.filter(s=>eq(s.x1,p.x)&&eq(s.z1,p.z)&&eq(s.x2,q.x)&&eq(s.z2,q.z)&&s.localOSM&&s.streetName===r.tags.name.toUpperCase()).length,1);
  const loc=atlas.getPlayerLocationTelemetry((p.x+q.x)/2,(p.z+q.z)/2);
  assert.equal(loc.street,r.tags.name.toUpperCase());
  assert(Math.abs(+loc.lat-(a[1]+b[1])/2)<.000001&&Math.abs(+loc.lon-(a[0]+b[0])/2)<.000001);count++;
 }
}
assert.equal(count,6);console.log(JSON.stringify({sourceWays:4,sourceEdges:count,correctHUD:count,endpointJoinsChecked:true,surfaceOnly:true}));

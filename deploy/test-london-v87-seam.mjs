// Source backed sub-metre road-name transition: actual atlas mesh emitter + GPS,
// no browser/production calls, no mocked length cutoff.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const root=resolve(process.cwd());
const floor=f=>pathToFileURL(resolve(root,'axiom0-casino/floor',f)).href;
const three=pathToFileURL(resolve(root,'node_modules/three/build/three.module.js')).href;
registerHooks({resolve(specifier,context,next){
 const r=next(specifier==='./three.module.js'?three:specifier,context);
 if(r.url.startsWith(floor(''))&&r.url.endsWith('.js'))return {...r,format:'module'};
 return r;
}});
globalThis.location=new URL('https://example.invalid/?city=ldn');
const {CITY}=await import(floor('truth-ave-city.js'));
const {makeGeodesic}=await import(floor('truth-ave-core.js'));
const {KCMOStreetAtlasEngine}=await import(floor('truth-ave-atlas.js'));
assert.equal(CITY.id,'ldn');
const atlas=Object.create(KCMOStreetAtlasEngine.prototype);
const meshes=[];
const sink={add(geo,matrix){meshes.push({vertices:geo.attributes.position.count,matrix:matrix.elements.slice()});geo.dispose();}};
Object.assign(atlas,{geo:makeGeodesic(CITY.anchor),roadSegments:[],weatherState:{surfaceFriction:11.5},_roadB:{road:sink,center:sink,dash:sink,walk:sink}});
atlas._buildLondonStreets();
// OSM way 4255743 version 18, source nodes 6880053757 and 9129270815.
// Way 588020745 joins at 6880053757; no invented extension.
const a=[-.1031199,51.4991963],b=[-.1031284,51.4992028],c=[-.1027117,51.4993225];
const p=atlas.latLonToMeters(a[1],a[0]),q=atlas.latLonToMeters(b[1],b[0]),len=Math.hypot(q.x-p.x,q.z-p.z);
assert(len>.01&&len<1);
const probe=(a,b,t)=>{const lon=a[0]+(b[0]-a[0])*t,lat=a[1]+(b[1]-a[1])*t;
 const {x,z}=atlas.latLonToMeters(lat,lon),loc=atlas.getPlayerLocationTelemetry(x,z);
 assert(Math.abs(+loc.lat-lat)<.000001&&Math.abs(+loc.lon-lon)<.000001);
 return loc.street;};
const before=probe(a,b,.5);
assert.equal(before,'MILCOTE STREET','exact midpoint of positive-length source edge');
assert.equal(probe(a,c,.25),'KING JAMES STREET','name change after the actual source node');
const found=atlas.roadSegments.filter(r=>r.sourceWayId===4255743&&Math.abs(Math.hypot(r.x2-r.x1,r.z2-r.z1)-len)<1e-7);
assert.equal(found.length,1);
assert(found[0].localOSM);
assert(meshes.length>=atlas.roadSegments.length&&meshes.every(x=>x.matrix.every(Number.isFinite)));
const count=atlas.roadSegments.length;
atlas.addStreetSegment('APPROX',p.x,p.z,q.x,q.z,9,false);
assert.equal(atlas.roadSegments.length,count,'ordinary short approximate segment still skipped');
atlas.addStreetSegment('DEGENERATE',p.x,p.z,p.x,p.z,9,false,true);
assert.equal(atlas.roadSegments.length,count,'zero length source geometry still skipped');
console.log(JSON.stringify({passed:true,street:before,lengthM:len,segments:count,sourceWay:4255743,neighborWay:588020745}));

import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const root = resolve(process.argv[2]);
const floor = f => pathToFileURL(resolve(root, 'axiom0-casino/floor', f)).href;
const three = pathToFileURL(resolve(root, 'node_modules/three/build/three.module.js')).href;
registerHooks({resolve(specifier, context, next) {
  const result = next(specifier === './three.module.js' ? three : specifier, context);
  if (result.url.startsWith(floor('')) && result.url.endsWith('.js')) return {...result,format:'module'};
  return result;
}});
globalThis.location = new URL('https://example.invalid/?city=ldn');
const {CITY} = await import(floor('truth-ave-city.js'));
const {makeGeodesic} = await import(floor('truth-ave-core.js'));
const {KCMOStreetAtlasEngine} = await import(floor('truth-ave-atlas.js'));
if (CITY.id !== 'ldn') throw Error('London profile required');

const atlas = Object.create(KCMOStreetAtlasEngine.prototype);
Object.assign(atlas, {
  geo: makeGeodesic(CITY.anchor),
  weatherState: {surfaceFriction: 11.5},
  roadSegments: [],
  addStreetSegment(streetName,x1,z1,x2,z2,width,arterial) {
    if (Math.hypot(x2 - x1, z2 - z1) >= 1) {
      this.roadSegments.push({streetName,x1,z1,x2,z2,width,arterial});
    }
  },
});
atlas._buildLondonStreets();
for (const road of CITY.arterials) {
  if (road.sourceReplaced) continue;
  const from = atlas.latLonToMeters(road.lat1, road.lon1);
  const to = atlas.latLonToMeters(road.lat2, road.lon2);
  atlas.addStreetSegment(road.name, from.x, from.z, to.x, to.z, road.width, true);
}

const readRows = path => readFileSync(path,'utf8').trim().split('\n').map(JSON.parse);
const approaches=readRows(process.argv[3]);
const fullWays=readRows(process.argv[4]).filter(r=>[4256735,4796301,1264496223].includes(r.source_id));
const norm=n=>String(n||'').normalize('NFKC').toUpperCase().replace(/\s+/g,' ').trim();
function sample(lon,lat,expected,way) {
 const {x,z}=atlas.latLonToMeters(lat,lon);
 const telemetry=atlas.getPlayerLocationTelemetry(x,z);
 const segments=atlas.roadSegments.filter(r=>r.sourceWayId===way);
 let offset=null;
 for(const r of segments){const dx=r.x2-r.x1,dz=r.z2-r.z1; const t=Math.min(1,Math.max(0,((x-r.x1)*dx+(z-r.z1)*dz)/(dx*dx+dz*dz))); const d=Math.hypot(x-r.x1-t*dx,z-r.z1-t*dz);offset=offset===null?d:Math.min(offset,d);}
 return {way,lon,lat,expected,street:telemetry.street,cross:telemetry.cross,match:norm(expected)===norm(telemetry.street),sourceSegments:segments.length,offset,coordinateErrorM:Math.hypot((+telemetry.lat-lat)*111320,(+telemetry.lon-lon)*111320*Math.cos(lat*Math.PI/180))};
}
const runs=approaches.map(r=>sample(...r.sample_midpoint,r.expected_name,r.way_id));
const candidates=fullWays.flatMap(r=>r.coordinates.slice(1).map((p,i)=>sample((p[0]+r.coordinates[i][0])/2,(p[1]+r.coordinates[i][1])/2,r.tags.name,r.source_id)));
console.log(JSON.stringify({segments:atlas.roadSegments.length,junctions:atlas.localJunctions.length,runs,candidates},null,2));
// Candidate regression invariants; run with root, recorded approach edges,
// full source-way reference file and optional baseline replay JSON.
if (process.argv[5]) {
 const before=JSON.parse(readFileSync(process.argv[5],'utf8'));
 if (before.runs.length!==runs.length || runs.length!==642 || candidates.length!==10) throw Error('Fixture count changed');
 if (runs.some((r,i)=>before.runs[i].match&&!r.match)) throw Error('Previously correct approach label lost');
 if (atlas.roadSegments.length-before.segments!==10) throw Error('Unexpected geometry delta');
 if (!candidates.every(r=>r.match&&r.offset!==null&&r.offset<1e-6&&r.coordinateErrorM<.1)) throw Error('Source midpoint or GPS regression');
}

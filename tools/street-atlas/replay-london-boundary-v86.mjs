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
const rows=readRows(process.argv[3]);
const norm=n=>String(n||'').normalize('NFKC').toUpperCase().replace(/\s+/g,' ').trim();
const dist=(x,z,r)=>{const dx=r.x2-r.x1,dz=r.z2-r.z1; const t=Math.min(1,Math.max(0,((x-r.x1)*dx+(z-r.z1)*dz)/(dx*dx+dz*dz))); return Math.hypot(x-r.x1-t*dx,z-r.z1-t*dz);};
function sample(r) {
 const [a,b]=r.inside_coordinates;
 const lon=(a[0]+b[0])/2,lat=(a[1]+b[1])/2;
 const {x,z}=atlas.latLonToMeters(lat,lon);
 const loc=atlas.getPlayerLocationTelemetry(x,z),ss=atlas.roadSegments.filter(s=>s.sourceWayId===r.way_id);
 const offset=ss.length?Math.min(...ss.map(s=>dist(x,z,s))):null;
 return {way:r.way_id,edge:r.edge_index,lat,lon,expected:r.tags.name,reported:loc.street,match:norm(r.tags.name)===norm(loc.street),sourceSegments:ss.length,offsetM:offset,coordinateErrorM:Math.hypot((+loc.lat-lat)*111320,(+loc.lon-lon)*111320*Math.cos(lat*Math.PI/180)),identityKeys:r.identity_keys,sourceIDInBundle:r.present_in_bundled_source_id_list,structure:r.tags.bridge||r.tags.tunnel||null};
}
const runs=rows.map(sample);
const mapped=runs.filter(r=>r.sourceSegments>0&&r.identityKeys.length);
const report={samples:runs.length,exactCanonicalSamples:runs.filter(r=>r.identityKeys.length).length,exactSourceMappedSamples:mapped.length,sourceMappedNameMatches:mapped.filter(r=>r.match).length,maxSourceMappedMidpointOffsetM:mapped.length?Math.max(...mapped.map(r=>r.offsetM)):null,maxGPSRoundingErrorM:Math.max(...runs.map(r=>r.coordinateErrorM)),nonmatchingMapped:mapped.filter(r=>!r.match||r.offsetM>1),runs};
console.log(JSON.stringify(report,null,2));

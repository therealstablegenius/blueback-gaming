import assert from 'node:assert/strict';
import fs from 'node:fs';
const load=async name=>import('data:text/javascript;base64,'+fs.readFileSync(new URL('../../axiom0-casino/floor/'+name+'.js',import.meta.url)).toString('base64'));
const {makeGeodesic}=await load('truth-ave-core');
const {decodeTile,nearestOnStreets,onGrid,tileAt,buildGeometry}=await load('kc-grid');
const file=new URL('../../docs/street-atlas/kc-metro-v53/tile-samples.json',import.meta.url);
const tiles=JSON.parse(fs.readFileSync(file));const geo=makeGeodesic(); const keys=new Set();
let max=0,held=0,meshes=0;
for(const t of tiles){
 const [c,r]=t.tile; assert(onGrid(c,r)); assert(!t.error&&!t.sourceMissing.includes('streets'));
 const tile=decodeTile({v:1,c,r,s:t.roads,b:[],a:[],n:[],missing:t.sourceMissing},geo.toMeters);
 const geometry=buildGeometry(tile,{detail:false,height:()=>0}); assert(geometry.layers.road?.pos.length>0);meshes++;
 for(const s of t.matches){
  if(!s.passed){held++;continue;}
  const [lon,lat]=s.point;assert.deepEqual(tileAt(lat,lon),{c,r});
  const p=geo.toMeters(lat,lon),closest=nearestOnStreets(tile.streets,p.x,p.z);
  assert([closest.street.name,closest.street.sourceName].some(n=>n?.toLowerCase()===s.street.toLowerCase()));assert(closest.d<2);
  if(process.argv.includes('--write')){s.decoderOffsetM=closest.d;s.decoderName=closest.street.name;s.decoderSourceName=closest.street.sourceName;}
  assert.equal(s.decoderName,closest.street.name);assert.equal(s.decoderSourceName,closest.street.sourceName);assert(Math.abs(s.decoderOffsetM-closest.d)<1e-8);
  const q=geo.toLatLon(p.x,p.z);assert(Math.abs(q.lat-lat)<1e-9&&Math.abs(q.lon-lon)<1e-9);
  assert(!keys.has(s.key));keys.add(s.key); max=Math.max(max,closest.d);
 }
}
if(process.argv.includes('--write'))fs.writeFileSync(file,JSON.stringify(tiles)+'\n');
assert.equal(keys.size,55);assert.equal(held,1);assert.equal(meshes,26);
console.log(JSON.stringify({passed:keys.size,held,meshes,maxOffsetM:max}));

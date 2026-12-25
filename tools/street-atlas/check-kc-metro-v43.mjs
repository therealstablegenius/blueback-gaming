import assert from 'node:assert/strict';
import fs from 'node:fs';
const load=async name=>import('data:text/javascript;base64,'+fs.readFileSync(new URL('../../axiom0-casino/floor/'+name+'.js',import.meta.url)).toString('base64'));
const {makeGeodesic}=await load('truth-ave-core');
const {decodeTile,nearestOnStreets,onGrid,tileAt,buildGeometry}=await load('kc-grid');
const batch=process.argv.includes('--v45')?'v45':process.argv.includes('--v44')?'v44':'v43';
const base=new URL(`../../docs/street-atlas/kc-metro-${batch}/`,import.meta.url);
const m=JSON.parse(fs.readFileSync(new URL('manifest.json',base)));
const tiles=JSON.parse(fs.readFileSync(new URL('tile-samples.json',base)));
const geo=makeGeodesic(); let n=0,max=0;
for(const t of tiles){
 const [c,r]=t.tile; assert(onGrid(c,r)); if(t.error)continue;
 const tile=decodeTile({v:1,c,r,s:t.roads,b:[],a:[],n:[],missing:t.sourceMissing},geo.toMeters);
 const geometry=buildGeometry(tile,{detail:false,height:()=>0}); assert(geometry.layers.road?.pos.length>0);
 for(const s of t.matches.filter(s=>s.passed)){
  const [lon,lat]=s.point; assert.deepEqual(tileAt(lat,lon),{c,r});
  const p=geo.toMeters(lat,lon),closest=nearestOnStreets(tile.streets,p.x,p.z);
  assert.equal(closest.street.name.toLowerCase(),s.street.toLowerCase()); assert(closest.d<2,s.street+' '+closest.d);
  assert(Math.abs(s.decoderOffsetM-closest.d)<1e-8);
  const q=geo.toLatLon(p.x,p.z); assert(Math.abs(q.lat-lat)<1e-9 && Math.abs(q.lon-lon)<1e-9);
  max=Math.max(max,closest.d); n++;
 }
}
assert.equal(n,m.tile_samples_passed);
console.log(n+' decoded road-only tile reference checks, '+tiles.filter(t=>!t.error).length+' road meshes, max projector error '+max.toFixed(4)+' m; no continuous gameplay or elevation claim.');

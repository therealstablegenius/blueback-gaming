import assert from 'node:assert/strict';
import fs from 'node:fs';
const load=async name=>import('data:text/javascript;base64,'+fs.readFileSync(new URL('../../axiom0-casino/floor/'+name+'.js',import.meta.url)).toString('base64'));
const {makeGeodesic}=await load('truth-ave-core');
const {decodeTile,nearestOnStreets,onGrid,tileAt,buildGeometry}=await load('kc-grid');
const base=new URL('../../docs/street-atlas/kc-metro-v35/',import.meta.url);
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
  if(s.decoderName){
   assert.equal(closest.street.name,s.decoderName);assert.equal(closest.street.sourceName,s.decoderSourceName);
   assert([s.decoderName.toLowerCase(),s.decoderSourceName.toLowerCase()].includes(s.street.toLowerCase()));
   assert([s.decoderName.toLowerCase(),s.decoderSourceName.toLowerCase()].includes(s.nearest.toLowerCase()));
   assert(tile.streets.some(q=>q!==closest.street&&q.cls===closest.street.cls&&q.width===closest.street.width&&q.name===closest.street.name&&!q.sourceName&&(JSON.stringify(q.pts)===JSON.stringify(closest.street.pts)||JSON.stringify(q.pts.slice().reverse())===JSON.stringify(closest.street.pts))));
  }else assert.equal(closest.street.name.toLowerCase(),s.street.toLowerCase()); assert(closest.d<2,s.street+' '+closest.d);
  const q=geo.toLatLon(p.x,p.z); assert(Math.abs(q.lat-lat)<1e-9 && Math.abs(q.lon-lon)<1e-9);
  max=Math.max(max,closest.d); n++;
 }
}
assert.equal(n,m.tile_samples_passed);
console.log(n+' decoded road-only tile reference checks, '+tiles.length+' road meshes, max projector error '+max.toFixed(4)+' m; no continuous gameplay or elevation claim.');

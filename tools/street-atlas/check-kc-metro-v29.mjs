import assert from 'node:assert/strict';
import fs from 'node:fs';
const load=async name=>import('data:text/javascript;base64,'+fs.readFileSync(new URL('../../axiom0-casino/floor/'+name+'.js',import.meta.url)).toString('base64'));
const {makeGeodesic}=await load('truth-ave-core');
const {decodeTile,nearestOnStreets,onGrid,tileAt}=await load('kc-grid');
const base=new URL('../../docs/street-atlas/kc-metro-v29/',import.meta.url);
const m=JSON.parse(fs.readFileSync(new URL('manifest.json',base)));
const rows=JSON.parse(fs.readFileSync(new URL('tile-samples.json',base)));
const geo=makeGeodesic();
let n=0;
for(const s of rows){
 const [c,r]=s.tile; let [lon,lat]=s.point;
 assert.deepEqual(tileAt(lat,lon),{c,r}); assert(onGrid(c,r));
 const t=decodeTile({v:1,c,r,s:s.roads,b:[],a:[],n:[],missing:s.sourceMissing},geo.toMeters);
 const p=geo.toMeters(lat,lon);
 const closest=nearestOnStreets(t.streets,p.x,p.z);
 assert.equal(closest.street.name,s.street);
 assert(closest.d<0.2, s.street+' '+closest.d);
 const q=geo.toLatLon(p.x,p.z);
 assert(Math.abs(q.lat-lat)<1e-9 && Math.abs(q.lon-lon)<1e-9);
 n++;
}
assert.equal(n,m.tile_samples_total);
console.log(n+' decoded road-only public tile references: pass; full gameplay not tested.');

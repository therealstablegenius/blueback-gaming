import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const dir=fs.mkdtempSync(join(tmpdir(),'atlas-v60-'));
async function floor(name){
 const src=fs.readFileSync(join('axiom0-casino/floor',name),'utf8').replaceAll("'./three.module.js'","'"+pathToFileURL(resolve('node_modules/three/build/three.module.js')).href+"'").replace(/from '\.\/([\w-]+)\.js'/g,(m,n)=>"from './"+n+".mjs'");
 fs.writeFileSync(join(dir,name.replace(/\.js$/,'.mjs')),src);
 return import(pathToFileURL(join(dir,name.replace(/\.js$/,'.mjs'))).href);
}
const {makeGeodesic}=await floor('truth-ave-core.js');
for(const name of ['gnc-apn-guidance.js','bb-music.js','bb-store.js','werewolf-tour.js'])await floor(name);
const {CITIES}=await floor('truth-ave-city.js');
const {I70_ROUTE,routeAtMile,gamePointAtMile,gameTangentAtMile}=await floor('i70-route.js');
const checks={};
const parse=line=>Array.from(line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g),m=>(m[1]??m[2]).replaceAll('""','"'));
const canonical=process.argv[2]?fs.readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/).map(parse):null;
const byCity=canonical?Object.groupBy(canonical.slice(1),r=>r[canonical[0].indexOf('atlas_city')]):null;
if(canonical)assert.equal(canonical.length-1,9581);
for(const city of ['ldn','kc','stl','como','jc','anc','cpt','dxb','tyo']){
 const p=CITIES[city]; assert(p?.anchor,city);
 const geo=makeGeodesic(p.anchor); let count=0,max=0;
 for(const row of byCity?byCity[city]:fs.readFileSync('docs/street-atlas/'+city+'.csv','utf8').trim().split(/\r?\n/).slice(1).map(parse)){
  // CSV parse quoted fields, not splitting on raw commas.
  const fields=row;
  const lat=Number(fields[9]),lon=Number(fields[10]);if(!fields[9]||!fields[10]||!Number.isFinite(lat)||!Number.isFinite(lon))continue;
  const xy=geo.toMeters(lat,lon),r=geo.toLatLon(xy.x,xy.z);const d=Math.hypot(r.lat-lat,r.lon-lon);assert(d<1e-9);
  const moved=geo.toLatLon(xy.x+10,xy.z-10);assert(moved.lon>r.lon&&moved.lat>r.lat);
  max=Math.max(max,d);count++;
 }
 assert(count>0,city);checks[city]={coordinateSamples:count,maxRoundtripDegrees:max};
}
let count=0;for(const [mile,lon,lat] of I70_ROUTE){
 const p=routeAtMile(mile),g=gamePointAtMile(mile),t=gameTangentAtMile(mile);
 assert(Math.abs(p.lon-lon)<1e-9&&Math.abs(p.lat-lat)<1e-9);
 assert(Number.isFinite(g.x)&&Number.isFinite(g.z)&&Math.abs(Math.hypot(t.x,t.z)-1)<1e-12);count++;
}
checks.i70={routeCheckpoints:count};
console.log(JSON.stringify(checks,null,2));

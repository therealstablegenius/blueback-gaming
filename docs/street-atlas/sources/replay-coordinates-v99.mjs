import {readFileSync} from 'node:fs';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';import assert from 'node:assert/strict';
const floor=f=>pathToFileURL(resolve('repo/axiom0-casino/floor',f)).href;
registerHooks({resolve(s,c,n){const r=n(s,c);return r.url.startsWith(floor(''))&&r.url.endsWith('.js')?{...r,format:'module'}:r;}});
const {CITIES}=await import(floor('truth-ave-city.js'));const {makeGeodesic}=await import(floor('truth-ave-core.js'));const d=JSON.parse(readFileSync('v99/evidence/coordinate-inputs.json'));const output={};
for(const [city,rows] of Object.entries(d)){const g=makeGeodesic(city==='i70'?CITIES.kc.anchor:CITIES[city].anchor);let max=0;for(const [lat,lon] of rows){const {x,z}=g.toMeters(lat,lon),q=g.toLatLon(x,z);assert(Number.isFinite(x)&&Number.isFinite(z));max=Math.max(max,Math.abs(q.lat-lat),Math.abs(q.lon-lon));}assert(max<1e-9);output[city]={coordinateSamples:rows.length,maxRoundtripDegrees:max,scope:city==='i70'?'numerical KC frame only; not I-70 runtime geometry':'numerical city-frame round trip; not field or gameplay accuracy'};}
console.log(JSON.stringify(output,null,2));

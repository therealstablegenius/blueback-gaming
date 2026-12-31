import assert from 'node:assert/strict';
import fs from 'node:fs';
const {routeAtMile,gamePointAtMile,gameTangentAtMile}=await import('data:text/javascript;base64,'+fs.readFileSync(new URL('../../axiom0-casino/floor/i70-route.js',import.meta.url)).toString('base64'));
const rows=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(rows.length,505);assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
let minStep=Infinity,maxStep=0,maxGps=0;
for(const row of rows){
 const m=row.mile;assert(m>=1&&m<=249&&row.screened_reference_candidate&&row.genine_runtime_mapped===false&&row.gameplay_verified===false);
 const gps=routeAtMile(m),p=gamePointAtMile(m),a=gamePointAtMile(m-.01),b=gamePointAtMile(m+.01),t=gameTangentAtMile(m);
 const d=Math.hypot(gps.lat-row.lat,gps.lon-row.lon);maxGps=Math.max(d,maxGps);assert(d<1e-10);
 assert([p.x,p.z,a.x,a.z,b.x,b.z,t.x,t.z].every(Number.isFinite));assert(Math.abs(Math.hypot(t.x,t.z)-1)<1e-12);
 const step=Math.hypot(b.x-a.x,b.z-a.z);assert(step>0);minStep=Math.min(minStep,step);maxStep=Math.max(maxStep,step);
 // These are simulated route coordinates and interpolation, not a collision or lane probe.
}
console.log(JSON.stringify({passed:true,distinctReferenceCandidates:rows.length,maxRouteGPSRoundtripDegrees:maxGps,minSimulatedStepM:minStep,maxSimulatedStepM:maxStep,runtimeMapped:0,gameplayVerified:0,limitations:'route function arithmetic only, not activation, lane collisions, actual movement or safe spawn'},null,2));

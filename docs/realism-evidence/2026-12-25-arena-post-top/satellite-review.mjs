// Review-only evaluation against an externally prepared local MIT-licensed satellite.js 7.2.0 transform bundle.
// No package import in gameplay or third-party code included in this game branch.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import test, {after} from 'node:test';
const t = await import(pathToFileURL(resolve(process.argv[2])).href);
let maxPosKm=0,maxHeightKm=0,maxLatRad=0,maxLonRad=0,maxVel=0;
const angleDiff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
const close=(actual,expected,tolerance)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} vs ${expected}`);
test('WGS84 equator and pole reference dimensions (km)',()=>{
 let p=t.geodeticToEcf({longitude:0,latitude:0,height:0});
 close(p.x,6378.137,1e-9);close(p.y,0,1e-9);close(p.z,0,1e-9);
 p=t.geodeticToEcf({longitude:0,latitude:Math.PI/2,height:0});close(p.z,6356.7523142,1e-9);
});
test('coordinate roundtrip at 0, 400, and 35786 km geometric altitude',()=>{
 for(let lat of [-89.99,-45,0,45,89.99])for(let lon of [-179.99,-90,0,90,179.99])for(let height of [0,400,35786])for(let theta of [0,.8,3,6]){
 let loc={longitude:lon*Math.PI/180,latitude:lat*Math.PI/180,height};
 let fixed=t.geodeticToEcf(loc),rot=t.ecfToEci(fixed,theta),back=t.eciToEcf(rot,theta);
 const err=Math.hypot(back.x-fixed.x,back.y-fixed.y,back.z-fixed.z);maxPosKm=Math.max(maxPosKm,err);assert.ok(err<1e-9);
 const geo=t.eciToGeodetic(rot,theta);maxHeightKm=Math.max(maxHeightKm,Math.abs(geo.height-height));maxLatRad=Math.max(maxLatRad,Math.abs(geo.latitude-loc.latitude));maxLonRad=Math.max(maxLonRad,angleDiff(geo.longitude,loc.longitude));
 assert.ok(Math.abs(geo.height-height)<1e-6);assert.ok(Math.abs(geo.latitude-loc.latitude)<1e-9);assert.ok(angleDiff(geo.longitude,loc.longitude)<1e-9);
 }
});
test('terrestrial fixed point has zero Earth-fixed velocity, frame velocity reverses',()=>{
 for(let theta of [0,.5,2,4,6])for(let loc of [{x:6378.137,y:0,z:0},{x:0,y:6378.137,z:0},{x:-5000,y:2000,z:1700}]){
 const p=t.ecfToEci(loc,theta),v=t.ecfToEciVelocity(loc,{x:0,y:0,z:0},theta),back=t.eciToEcfVelocity(p,v,theta);
 maxVel=Math.max(maxVel,Math.hypot(back.x,back.y,back.z));assert.ok(Math.hypot(back.x,back.y,back.z)<1e-12);
 }
});
test('latitude and longitude boundary validation',()=>{
 assert.throws(()=>t.radiansLat(91),RangeError);assert.throws(()=>t.radiansLong(181),RangeError);
 close(t.radiansLat(90),Math.PI/2,1e-12);
});
after(()=>console.log(JSON.stringify({cases:300,stationaryCases:15,maxPosKm,maxHeightKm,maxLatRad,maxLonRad,maxVelKmPerS:maxVel})));

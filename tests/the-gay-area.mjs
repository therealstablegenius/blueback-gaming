// Run from the repository root with node --test tests/the-gay-area.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BOOK} from '../axiom0-casino/floor/the-gay-area-book.js';
import {registerHooks} from 'node:module';
// Production copies the installed Three module beside the game during build.
const hooks=registerHooks({resolve(id,context,next){
 return next(id==='./three.module.js'?'three':id,context);
}});
const {localTile}=await import('../axiom0-casino/floor/the-gay-area-city.js');
import {makeGeodesic} from '../axiom0-casino/floor/truth-ave-core.js';
import {decodeTile,nearestOnStreets,tileAt} from '../axiom0-casino/floor/kc-grid.js';
const {GARAGE,stepCar}=await import('../axiom0-casino/floor/kc-drive.js');
hooks.deregister();
test('original chapters and packaged assets',()=>{
 assert.equal(BOOK.chapters.length,9);
 const build=readFileSync('deploy/build-casino.mjs','utf8');
 for(const suffix of ['.html','.js','-city.js','-book.js']){
  const name='the-gay-area'+suffix;
  assert.ok(build.includes("'"+name+"'"));
  assert.ok(readFileSync('axiom0-casino/floor/'+name).length);
 }
});
test('compact map starts on Prospect and respects tile edges',()=>{
 const geo=makeGeodesic();
 const {c,r}=tileAt(39.0904,-94.551838);
 const tile=decodeTile(localTile(c,r),(lat,lon)=>geo.toMeters(lat,lon));
 const {x,z}=geo.toMeters(39.0904,-94.551838);
 const n=nearestOnStreets(tile.streets,x,z);
 assert.equal(n.street.name,'Prospect Ave');
 assert.ok(n.d<5);
 for(let i=c-2;i<=c+1;i++)for(let j=r-1;j<=r+2;j++)
  for(const [,,coords] of localTile(i,j).s){
   assert.ok(coords.length>=4);
   coords.forEach((v,k)=>assert.ok(v>=-1e-6&&v<=(k%2?4000:5000)+1e-6));
  }
});
test('shared garage can accelerate, turn right and brake',()=>{
 for(const spec of GARAGE){
  let car={x:0,z:0,yaw:Math.PI,v:0};
  for(let i=0;i<30;i++)car=stepCar(car,spec,1/60,{ahead:1,turn:-1});
  assert.ok(car.x>0&&car.z<0);
  assert.ok(stepCar(car,spec,1/60,{brake:true}).v<car.v);
 }
});

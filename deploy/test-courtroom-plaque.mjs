import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
const source=readFileSync(new URL('../axiom0-casino/floor/courtroom.js',import.meta.url),'utf8');
const base=readFileSync(process.env.COURT_BASELINE_FILE,'utf8');
const original="[0,6.2,-2,0xffecd1,100]", changed="[0,7.6,-2,0xffecd1,100]";
const oldSign="sign('COURT OF THE CONCOURSE',7.6,.75,0,6.32,-15.46);";
const plaque=source.match(/\/\/ Fixed bronze-mounted walnut plaque:[\s\S]*?sign\('COURT OF THE CONCOURSE'[^\n]+/)[0];
test('only original artwork and middle light height change',()=>{
 assert.equal(source.replace(changed,original).replace(plaque,oldSign),base);
 assert.match(plaque,/box\(7\.86,\.92,\.28,bronze,0,6\.32,-15\.58\)/);
 assert.match(plaque,/box\(7\.66,\.76,\.07,dark,0,6\.32,-15\.40\)/);
 assert.match(plaque,/sign\('COURT OF THE CONCOURSE',7\.5,\.68,0,6\.32,-15\.36\)/);
 assert.ok(Math.abs((-15.36)-(-15.40+.07/2)-.005)<1e-9);
});
test('wide camera clears plaque and seal at landscape and portrait aspects',()=>{
 const field=s=>JSON.parse(s.match(/const lightField=(\[.*\]);/)[1].replace(/0x[0-9a-f]+/gi,m=>String(Number(m))));
 const lamps=field(source),old=field(base);
 assert.ok(Math.abs(lamps[2][1]-old[2][1]-1.4)<1e-9);
 assert.deepEqual(lamps.map((l,i)=>i===2?[l[0],l[2],l[3],l[4]]:l),old.map((l,i)=>i===2?[l[0],l[2],l[3],l[4]]:l));
 assert.ok(9-lamps[2][1]-.3>0);
 const wide=source.match(/wide: \{ pos: V\(([^)]+)\), target: V\(([^)]+)\)/);
 const coords=s=>s.split(',').map(Number);
 for(const aspect of [.46,.55,.75,1,1.5,1.84,2.15]){
  const fov=THREE.MathUtils.clamp(2*THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(25))*1.15/aspect)),50,86);
  const c=new THREE.PerspectiveCamera(fov,aspect,.1,100);c.position.set(...coords(wide[1]));c.lookAt(...coords(wide[2]));c.updateMatrixWorld(true);
  const y=(x,y,z)=>new THREE.Vector3(x,y,z).project(c).y;
  const top=Math.max(...[-3.93,3.93].map(x=>y(x,6.78,-15.36)),y(0,5.85,-15.23));
  const bottom=h=>Math.min(...[-.45,.45].flatMap(x=>[-2.45,-1.55].map(z=>y(x,h-.3,z))));
  assert.ok(bottom(old[2][1])<top,'baseline obstruction at aspect '+aspect);
  assert.ok(bottom(lamps[2][1])>top,'new clearance at aspect '+aspect);
  console.log(JSON.stringify({aspect,beforeGap:bottom(old[2][1])-top,afterGap:bottom(lamps[2][1])-top}));
 }
});

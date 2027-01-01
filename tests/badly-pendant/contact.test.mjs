import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

// Evaluate the actual chapter's original room creation, not copied replacement geometry.
const file = process.env.BADLY_SOURCE || 'axiom0-casino/floor/badly-broken.js';
const chapter = readFileSync(file, 'utf8').match(/CH\[4\] = async \(\) => \{[\s\S]+?(?=CH\[5\])/)[0];
const roomSource = chapter.match(/const wood = [\s\S]+?(?=const stacks =)/)[0];
const N = {
  box: (...args) => new THREE.BoxGeometry(...args),
  ball: r => new THREE.SphereGeometry(r, 14, 10),
  put: (group, geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); group.add(m); return m;
  }
};
const {room,l} = new Function('THREE','N',roomSource+'; return {room,l};')(THREE,N);
const bounds = o => new THREE.Box3().setFromObject(o);
const names = ['beam','canopy','stem','socket'];
const mount = names.map(n=>room.getObjectByName('ledger-lamp-'+n));
const wall = room.children.filter(o=>o.geometry?.parameters?.height===3.4 && o.geometry.parameters.width===.1);
const bulb = room.children.find(o=>o.geometry?.parameters?.radius===.09);
const b = mount.every(Boolean) ? mount.map(bounds) : [];
const tol = 1e-6;
const delta = (x,y)=>Math.abs(x-y);
const sameAxis = (a,b)=>delta(a.position.x,b.position.x)<tol && delta(a.position.z,b.position.z)<tol;
const tri = mount.filter(Boolean).reduce((s,m)=>s+m.geometry.index.count/3,0);
const wallTop = bounds(wall[0]).max.y;
const metrics={
  parts: mount.filter(Boolean).length,
  unsupportedBulbToWallTop: wallTop-bounds(bulb).max.y,
  beamWallGap: b.length?b[0].min.y-wallTop:null,
  beamCanopyGap: b.length?b[0].min.y-b[1].max.y:null,
  canopyStemGap: b.length?b[1].min.y-b[2].max.y:null,
  stemSocketGap: b.length?b[2].min.y-b[3].max.y:null,
  socketBulbGap: b.length?b[3].min.y-bounds(bulb).max.y:null,
  mountTriangles:tri
};
console.log('pendant metrics',JSON.stringify(metrics));
test('original room lamp mount connects both existing walls to the bulb',()=>{
  assert.equal(wall.length,2);
  assert.equal(metrics.parts,4);
  for(const w of wall) {
    const wb=bounds(w);
    assert.ok(Math.min(wb.max.x,b[0].max.x)-Math.max(wb.min.x,b[0].min.x)>.09);
    assert.ok(delta(b[0].min.y,wb.max.y)<tol);
  }
  assert.ok(delta(metrics.beamCanopyGap,0)<tol);
  for(const k of ['canopyStemGap','stemSocketGap','socketBulbGap']) assert.ok(metrics[k]<=tol && metrics[k]>=-.011,k+': '+metrics[k]);
  assert.ok(mount.every(m=>sameAxis(m,bulb)));
  assert.equal(tri,156);
});
test('bulb, source lighting, table, material and draw budget stay consistent',()=>{
  assert.deepEqual(bulb.position.toArray(),[0,2.4,-.5]);
  assert.deepEqual(l.position.toArray(),[0,2.3,-.5]);
  assert.equal(l.color.getHex(),0xffcf8a); assert.equal(l.intensity,16); assert.equal(l.distance,11); assert.equal(l.decay,1.4);
  assert.ok(room.children.some(m=>m.geometry?.parameters?.width===2.4 && m.position.y===.78));
  assert.equal(mount.filter(Boolean).length,4);
  assert.equal(new Set(mount.map(m=>m.material.uuid)).size,1);
  assert.equal(mount[0].material.roughness,.66); assert.equal(mount[0].material.metalness,.45);
  for(const m of mount) assert.ok(Array.from(m.geometry.attributes.position.array).every(Number.isFinite));
});

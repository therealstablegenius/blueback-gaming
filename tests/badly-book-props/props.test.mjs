import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';

const file = process.env.BADLY_SOURCE || 'axiom0-casino/floor/badly-broken.js';
const src = readFileSync(resolve(file), 'utf8');
const chapter = src.match(/CH\[4\] = async \(\) => \{[\s\S]+?(?=CH\[5\])/)[0];
const source = chapter.match(/const stacks = new THREE\.InstancedMesh[\s\S]+?\}; fill\(\);/)[0];
const table = chapter.match(/N\.box\(2\.4, 0\.07, 1\.2\), wood, 0, 0\.78, -0\.6/);
assert.ok(table, 'existing physical tabletop must remain unchanged');
const create = new Function('THREE', 'room', 'l', 'run', source + '; return {stacks, fill};');
const TOL = 1e-6;
const run = { cash: 20 };
const room = new THREE.Group();
const { stacks, fill } = create(THREE, room, new THREE.PointLight(), run);
const vertices = stacks.geometry.attributes.position;
const matrix = new THREE.Matrix4();
function measures() {
  const poses = [];
  for (let i = 0; i < stacks.count; ++i) {
    stacks.getMatrixAt(i, matrix);
    const c = new THREE.Vector3().setFromMatrixPosition(matrix);
    const x = new THREE.Vector3().setFromMatrixColumn(matrix, 0).normalize();
    const z = new THREE.Vector3().setFromMatrixColumn(matrix, 2).normalize();
    const bb = new THREE.Box3();
    for (let j = 0; j < vertices.count; j++) bb.expandByPoint(new THREE.Vector3().fromBufferAttribute(vertices, j).applyMatrix4(matrix));
    poses.push({ c, x, z, bb });
  }
  const overlap = (a,b) => [a.x,a.z,b.x,b.z].every(axis =>
    Math.abs(b.c.clone().sub(a.c).dot(axis)) <
    0.08*(Math.abs(a.x.dot(axis))+Math.abs(b.x.dot(axis))) +
    0.035*(Math.abs(a.z.dot(axis))+Math.abs(b.z.dot(axis))) - TOL
  );
  let intersect = 0, tableGap = 0, layerGap = 0, supportDrift = 0, offTable = 0, bookOverlap = 0;
  for (let i = 0; i < poses.length; ++i) {
    const a = poses[i];
    if (a.bb.min.x < -1.2-TOL || a.bb.max.x > 1.2+TOL || a.bb.min.z < -1.2-TOL || a.bb.max.z > TOL) offTable++;
    if (a.bb.min.x < .21-TOL && a.bb.max.x > -.21+TOL && a.bb.min.z < -.2-TOL && a.bb.max.z > -.5+TOL) bookOverlap++;
    if (i < 32) tableGap = Math.max(tableGap, Math.abs(a.bb.min.y - .815));
    else {
      const b = poses[i-32];
      layerGap = Math.max(layerGap, Math.abs(a.bb.min.y-b.bb.max.y));
      supportDrift = Math.max(supportDrift, Math.hypot(a.c.x-b.c.x,a.c.z-b.c.z), 1-a.x.dot(b.x));
    }
    for (let j = 0; j < i; ++j) {
      const b = poses[j];
      const y = Math.min(a.bb.max.y,b.bb.max.y)-Math.max(a.bb.min.y,b.bb.min.y);
      if (y > TOL && overlap(a,b)) intersect++;
    }
  }
  return { count: poses.length, intersect, tableGap, layerGap, supportDrift, offTable, bookOverlap,
    triangles: stacks.geometry.index.count/3 * stacks.count, instances: room.children.filter(x=>x.isInstancedMesh).length };
}
const m = measures();
console.log('metrics',JSON.stringify(m));
test('same layer blocks have no solid intersections; stay on tabletop and clear the open book', () => {
  assert.equal(m.intersect, 0);
  assert.equal(m.offTable, 0);
  assert.equal(m.bookOverlap, 0);
});
test('all base and upper blocks maintain physical contact plus aligned support', () => {
  assert.ok(m.tableGap <= TOL, String(m.tableGap));
  assert.ok(m.layerGap <= TOL, String(m.layerGap));
  assert.ok(m.supportDrift <= TOL, String(m.supportDrift));
});
test('same 160-instance budget, original PBR material and geometry, stable refill and shrink', () => {
  assert.equal(m.count,160); assert.equal(m.instances,1); assert.equal(m.triangles,1920);
  assert.equal(stacks.material.roughness,.9); assert.equal(stacks.material.metalness,0);
  assert.equal(stacks.material.color.getHex(),0x6d8a62);
  const ids = [stacks.uuid, stacks.geometry.uuid, stacks.material.uuid];
  for (const cash of [0, .1, 4, 9, 20, 2, 20]) {
    run.cash = cash; fill();
    assert.equal(stacks.count, Math.min(160,Math.round(cash*11)));
    assert.deepEqual([stacks.uuid,stacks.geometry.uuid,stacks.material.uuid],ids);
    assert.equal(stacks.frustumCulled,false);
    if(stacks.count === 160) assert.deepEqual(measures(),m);
  }
});

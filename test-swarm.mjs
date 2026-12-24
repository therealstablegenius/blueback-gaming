import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
// Floor modules are browser ES modules inside a CommonJS package: load a copy as .mjs.
const dir = mkdtempSync(join(tmpdir(), 'sw-'));
writeFileSync(join(dir, 'swarm.mjs'), readFileSync('axiom0-casino/floor/truth-ave-swarm.js', 'utf8'));
const {ApexSwarmCognition, SwarmWallCollider} = await import(pathToFileURL(join(dir, 'swarm.mjs')).href);

test('a lone chaser aims straight at the target', () => {
  const a = new ApexSwarmCognition().aims([{x: 10, z: 0}], {x: 0, z: 0});
  assert.equal(a[0].x, 0); assert.equal(a[0].z, 0);
});
test('a close pack spreads onto different slots around the target', () => {
  const pack = [{x: 8, z: 0}, {x: 8, z: 1}, {x: 8, z: -1}, {x: 7, z: 0.5}];
  const a = new ApexSwarmCognition().aims(pack, {x: 0, z: 0});
  const keys = new Set(a.map((p) => `${Math.round(p.x)},${Math.round(p.z)}`));
  assert.ok(keys.size >= 3, 'slots differ');
  assert.ok(a.every((p) => Number.isFinite(p.x) && Number.isFinite(p.z)));
});
test('a far pack just runs in', () => {
  const a = new ApexSwarmCognition().aims([{x: 200, z: 0}, {x: 200, z: 5}], {x: 0, z: 0});
  assert.ok(a.every((p) => !p.slot));
});
test('walls push a circle out and slide it', () => {
  const p = {x: 1.2, z: 5}, box = {minX: 0, maxX: 1, minZ: 0, maxZ: 10, maxY: 12};
  assert.ok(SwarmWallCollider.resolve(p, 0.45, [box]));
  assert.ok(p.x >= 1.45 - 1e-9 && p.z === 5);
});
test('a centre inside a wall leaves by the nearest face; low kerbs and trains are ignored', () => {
  const p = {x: 0.9, z: 5}, box = {minX: 0, maxX: 1, minZ: 0, maxZ: 10, maxY: 12};
  SwarmWallCollider.resolve(p, 0.45, [box]); assert.ok(p.x >= 1.45 - 1e-9);
  const q = {x: 0.5, z: 5}; assert.equal(SwarmWallCollider.resolve(q, 0.45, [{...box, maxY: 0.3}, {...box, transit: true}]), false);
});

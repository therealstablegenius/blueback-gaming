import test from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const floor = name => import(pathToFileURL(resolve('axiom0-casino/floor',name)));
test('Killa City Arena page: client layout matches the server arena blocks', async () => {
 const A = await import('./src/arena-hub.ts'), src = (await import('node:fs')).readFileSync('axiom0-casino/floor/killa-city.js', 'utf8');
 const layout = JSON.parse(/ARENA_LAYOUT = (\[[\s\S]*?\]);/.exec(src)[1].replace(/\s+/g, '').replace(/,\]/g, ']'));
 assert.deepEqual(layout, A.ARENA_BLOCKS);
 assert.match(src, /EXTRACT = \{ x: 0, z: -48, radius: 5\.5, hold: 15, unlockKills: 8, payout: 1500 \}/);
 assert.deepEqual(A.EXTRACT, { x: 0, z: -48, radius: 5.5, hold: 15, unlockKills: 8, payout: 1500 });
});

test('Killa City street light: walls on the collision boxes, light only from lit panes, left out on request', async () => {
 const A = await import('./src/arena-hub.ts'), fs = await import('node:fs'), L = await floor('killa-light.js'), B = A.ARENA_BLOCKS;
 const src = fs.readFileSync('axiom0-casino/floor/killa-light.js', 'utf8'), arena = fs.readFileSync('axiom0-casino/floor/killa-city.js', 'utf8');
 assert.match(fs.readFileSync('deploy/build-casino.mjs', 'utf8'), /'killa-light\.js'/);
 assert.doesNotMatch(src, /Math\.random\(|colliders\.|PointLight|SpotLight|Audio|fetch\(/); // scenery: no game randomness, collision, lights, sound or downloads
 assert.match(arena, /const wantStreet = !LOW && kitOn\('facades'\) && kitOn\('street'\);/); assert.match(arena, /catch \(e\) \{ console\.warn\('street light left out'/);
 const faces = L.streetPlan(B); assert.deepEqual(faces, L.streetPlan(B)); assert.equal(faces.length, B.filter((b) => b[4] >= 4).length * 4);
 for (const f of faces) {
  const [x, z, w, d, h] = B[f.block]; assert.ok(Math.abs((f.nx ? f.ox - x : f.oz - z) - (f.nx ? f.nx * w / 2 : f.nz * d / 2)) < 1e-9);
  for (const c of f.cells) { assert.ok(c.u0 > 0 && c.u1 < f.len && c.v0 > 0 && c.v1 < h - 0.3, 'openings stay inside the wall'); assert.equal(c.lit > 0, c.kind === 'shop' ? c.cell < 6 : c.cell < 5); }
 }
 for (const fine of [true, false]) {
  const { brick, trim } = L.buildBlocks(B, faces, fine);
  for (const q of [brick, trim]) for (let i = 0; i < q.i.length; i += 3) { // every triangle faces the way its normal says
   const [a, b, c] = [0, 1, 2].map((k) => q.p.slice(q.i[i + k] * 3, q.i[i + k] * 3 + 3)), n = q.n.slice(q.i[i] * 3, q.i[i] * 3 + 3), u = b.map((v, k) => v - a[k]), v = c.map((m, k) => m - a[k]);
   const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...x) > 1e-9) assert.ok(x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0);
  }
  for (let i = 0; i < brick.p.length; i += 3) { const [x, , z] = brick.p.slice(i, i + 3); assert.ok(B.some(([bx, bz, w, d]) => Math.abs(Math.max(Math.abs(x - bx) - w / 2, Math.abs(z - bz) - d / 2)) < 1e-6), 'brick stands on a collision face'); }
  for (let i = 0; i < trim.p.length; i += 3) if (trim.p[i + 1] < 2.2) { const [x, , z] = trim.p.slice(i, i + 3); assert.ok(B.some(([bx, bz, w, d]) => Math.max(Math.abs(x - bx) - w / 2, Math.abs(z - bz) - d / 2) < 1e-6), 'nothing sticks out at head height'); }
  assert.ok((brick.i.length + trim.i.length) / 3 < (fine ? 16000 : 9000));
 }
 const o = { N: 128, size: 128, lamps: [[14, 14]], half: 60, basin: { x: 40, z: 40, r: 3.4 } }, lit = L.bakeRoad(B, faces, o), dark = L.bakeRoad(B, faces.map((f) => ({ ...f, cells: f.cells.map((c) => ({ ...c, lit: 0 })) })), o);
 const rgb = (m) => m.reduce((s, v, i) => i % 4 === 3 ? s : s + v, 0); assert.ok(rgb(lit) > 0); assert.equal(rgb(dark), 0);
 const at = (x, z) => ((Math.floor(z + 64) * 128 + Math.floor(x + 64)) * 4 + 3); const f = faces.find((q) => q.nx === 1), [bx, bz, bw] = B[f.block];
 assert.ok(lit[at(bx + bw / 2 + 0.6, bz)] < 255, 'shade gathers at the foot of a wall');
});

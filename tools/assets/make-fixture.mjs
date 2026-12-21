// Regenerates tests/engine/fixture.glb: an original, procedurally generated textured torus
// (used to prove build:assets -> axiom-loader end to end). node tools/assets/make-fixture.mjs
import { Document, NodeIO } from '@gltf-transform/core';
import { PNG } from 'pngjs';
import { mkdirSync } from 'node:fs';
const U = 96, V = 48, pos = [], nor = [], uv = [], idx = [];
for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
  const a = i / U * Math.PI * 2, b = j / V * Math.PI * 2, r = 1 + 0.35 * Math.cos(b);
  pos.push(r * Math.cos(a), 0.35 * Math.sin(b), r * Math.sin(a));
  nor.push(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
  uv.push(i / U * 4, j / V);
}
for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
  const a = i * (V + 1) + j, b = a + V + 1;
  idx.push(a, a + 1, b, b, a + 1, b + 1);
}
const png = new PNG({ width: 64, height: 64 });
for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
  const on = ((x >> 3) + (y >> 3)) % 2;
  png.data.set(on ? [212, 175, 55, 255] : [20, 40, 90, 255], (y * 64 + x) * 4);
}
const doc = new Document(), buffer = doc.createBuffer();
const acc = (array, type) => doc.createAccessor().setArray(array).setType(type).setBuffer(buffer);
const texture = doc.createTexture('checker').setMimeType('image/png').setImage(PNG.sync.write(png));
const material = doc.createMaterial('checker').setBaseColorTexture(texture).setRoughnessFactor(0.6).setMetallicFactor(0.1);
const prim = doc.createPrimitive().setAttribute('POSITION', acc(new Float32Array(pos), 'VEC3'))
  .setAttribute('NORMAL', acc(new Float32Array(nor), 'VEC3')).setAttribute('TEXCOORD_0', acc(new Float32Array(uv), 'VEC2'))
  .setIndices(acc(new Uint16Array(idx), 'SCALAR')).setMaterial(material);
doc.createScene().addChild(doc.createNode('torus').setMesh(doc.createMesh('torus').addPrimitive(prim)));
mkdirSync('tests/engine', { recursive: true });
await new NodeIO().write('tests/engine/fixture.glb', doc);

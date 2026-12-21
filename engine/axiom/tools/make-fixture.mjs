/**
 * Regenerates live/fixture-ktx2.glb: an original, procedurally generated torus with a KTX2 checker and
 * meshopt geometry, small enough to commit. Run: npm run setup && npm run fixture
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRTextureBasisu } from '@gltf-transform/extensions';
import { MeshoptEncoder } from 'meshoptimizer';
import { PNG } from 'pngjs';

const root = fileURLToPath(new URL('..', import.meta.url));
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
for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) png.data.set(((x >> 3) + (y >> 3)) % 2 ? [212, 175, 55, 255] : [20, 40, 90, 255], (y * 64 + x) * 4);

const work = mkdtempSync(join(tmpdir(), 'axiom-fixture-'));
writeFileSync(join(work, 'in.png'), PNG.sync.write(png));
const ktx = spawnSync(join(root, '.tools/ktx/bin/ktx'), ['create', '--format', 'R8G8B8A8_SRGB', '--assign-oetf', 'srgb', '--encode', 'basis-lz', '--generate-mipmap', join(work, 'in.png'), join(work, 'out.ktx2')], { stdio: 'inherit' });
if (ktx.status !== 0) throw Error('ktx failed; run npm run setup');

const doc = new Document(), buffer = doc.createBuffer();
const acc = (array, type) => doc.createAccessor().setArray(array).setType(type).setBuffer(buffer);
doc.createExtension(KHRTextureBasisu).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true);
const texture = doc.createTexture('checker').setMimeType('image/ktx2').setImage(readFileSync(join(work, 'out.ktx2')));
const material = doc.createMaterial('checker').setBaseColorTexture(texture).setRoughnessFactor(0.6).setMetallicFactor(0.1);
const prim = doc.createPrimitive().setAttribute('POSITION', acc(new Float32Array(pos), 'VEC3'))
  .setAttribute('NORMAL', acc(new Float32Array(nor), 'VEC3')).setAttribute('TEXCOORD_0', acc(new Float32Array(uv), 'VEC2'))
  .setIndices(acc(new Uint16Array(idx), 'SCALAR')).setMaterial(material);
doc.createScene().addChild(doc.createNode('torus').setMesh(doc.createMesh('torus').addPrimitive(prim)));
await MeshoptEncoder.ready;
await new NodeIO().registerExtensions([KHRTextureBasisu, EXTMeshoptCompression])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).write(join(root, 'live/fixture-ktx2.glb'), doc);
rmSync(work, { recursive: true, force: true });

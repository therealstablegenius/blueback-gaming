import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { textureRole, fitSize } from '../tools/build-assets.mjs';

const dir = new URL('../dist/assets/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('manifest.json', dir)));
const gltf = (b) => JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));

test('texture roles keep data maps out of colour encoding', () => {
  assert.equal(textureRole(['baseColorTexture']), 'color'); assert.equal(textureRole(['normalTexture']), 'normal');
  assert.equal(textureRole(['occlusionTexture', 'metallicRoughnessTexture']), 'data');
  assert.deepEqual(fitSize(2048, 1252, 1024), [1024, 624]); assert.deepEqual(fitSize(3, 3, 512), [4, 4]);
});
test('every built asset is KTX2 + Meshopt, matches its checksum and shrinks by tier', () => {
  assert.ok(Object.keys(manifest.assets).length >= 6);
  for (const [id, a] of Object.entries(manifest.assets)) {
    for (const [tier, v] of Object.entries(a.variants)) {
      const b = readFileSync(new URL(v.file, dir)), j = gltf(b);
      assert.equal(createHash('sha256').update(b).digest('hex'), v.sha256, `${id} ${tier}`);
      assert.ok(j.extensionsRequired.includes('EXT_meshopt_compression'));
      for (const i of j.images || []) assert.equal(i.mimeType, 'image/ktx2');
      assert.ok(v.triangles > 0);
    }
    const { low, medium, high } = a.variants;
    assert.ok(low.bytes <= medium.bytes && medium.bytes <= high.bytes, id); assert.ok(low.triangles <= high.triangles);
    if (high.textures.length) assert.ok(high.textureGpuBytes < a.sourceTextureGpuBytes / 3, `${id} texture memory`);
  }
});
test('the calibration human keeps its skeleton and both clips through compression', () => {
  for (const v of Object.values(manifest.assets['calibration-human'].variants)) {
    const j = gltf(readFileSync(new URL(v.file, dir)));
    assert.equal(j.skins[0].joints.length, 21); assert.deepEqual(j.animations.map((x) => x.name).sort(), ['idle', 'walk']);
  }
});

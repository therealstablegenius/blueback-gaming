import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const floor = file=>import(new URL('../../../heist-'+process.env.HEIST_VARIANT+'/'+file,import.meta.url));
test('Blueback Heist original surface kit preserves geometry envelopes, deterministic maps and local quality tiers', async () => {
 const H = await floor('heist-surfaces.js'), core = await floor('heist-core.js');
 const originalRandom = Math.random;
 try {
  Math.random = () => .123; // Only Three.js object UUIDs may depend on this.
  for (const [kind, repeat] of [['floor',[8,20]],['deposit',[6,2]],['steel',[2,2]]]) {
   for (const size of [128,256]) {
    Math.random = () => .123; const a = H.heistSurfaceMaps(kind,size,repeat);
    Math.random = () => .789; const b = H.heistSurfaceMaps(kind,size,repeat);
    for (const k of ['roughnessMap','normalMap']) {
     assert.equal(a[k].image.width,size); assert.equal(a[k].image.height,size);
     assert.deepEqual(a[k].repeat.toArray(),repeat);
     assert.deepEqual(a[k].image.data,b[k].image.data);
     assert.ok(a[k].generateMipmaps); assert.equal(a[k].colorSpace,'');
     a[k].dispose(); b[k].dispose();
    }
   }
  }
  const d = H.heistDoorGeometry(core.VAULT.door.r); d.computeBoundingBox(); const b = d.boundingBox;
  assert.ok(Math.abs(b.max.x-core.VAULT.door.r)<1e-5&&Math.abs(b.min.x+core.VAULT.door.r)<1e-5);
  assert.ok(Math.abs(b.max.y-.45)<1e-5&&Math.abs(b.min.y+.45)<1e-5);d.dispose();
  const bar = H.heistIngotGeometry();bar.computeBoundingBox();
  const lo=bar.boundingBox.min,hi=bar.boundingBox.max;
  assert.ok(hi.x-lo.x<=.35&&hi.y-lo.y<=.13&&hi.z-lo.z<=.181);
  bar.dispose();
 } finally { Math.random = originalRandom; }
 const files = readFileSync('deploy/build-casino.mjs','utf8');assert.ok(files.includes("'heist-surfaces.js'"));
 const page = readFileSync('axiom0-casino/floor/heist.html','utf8');assert.match(page,/role="group" aria-label="Touch game controls"/);
 const css = readFileSync('axiom0-casino/floor/heist.css','utf8');assert.match(css,/prefers-reduced-motion:\s*reduce/);
});

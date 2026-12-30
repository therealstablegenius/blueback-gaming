import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEducationalOrbit, twoBodyReference, PRESETS, MAX_ELAPSED_SECONDS } from '../educational-orbit.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const norm = v => Math.hypot(v.x, v.y, v.z);
const diff = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const dot = (a,b) => a.x*b.x+a.y*b.y+a.z*b.z;
const subtract = (a,b) => ({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const scale = (a,k) => ({x:a.x*k,y:a.y*k,z:a.z*k});
for (const id of Object.keys(PRESETS)) {
  test(id + ' finite SI values and plausible bounds across 96 h', () => {
    const o=createEducationalOrbit(id);
    assert.equal(o.method, id === 'low' ? 'n' : 'd');
    for(let t=-MAX_ELAPSED_SECONDS;t<=MAX_ELAPSED_SECONDS;t+=900) {
      const s=o.sample(t), r=norm(s.positionM), v=norm(s.velocityMps);
      assert.equal(s.frame,'TEME'); assert.equal(s.elapsedSeconds,t);
      assert.ok(id==='low'?r>6.6e6&&r<7.4e6:r>37e6&&r<43e6, 'radius '+r);
      assert.ok(id==='low'?v>7400&&v<8000:v>2900&&v<3500,'speed '+v);
      assert.ok(Math.abs(dot(s.positionM,s.velocityMps)/(r*v))<.05);
    }
  });
  test(id + ' velocity agrees with central finite difference at 12 times', () => {
    const o=createEducationalOrbit(id);
    for (let j=-6;j<6;j++) {
      const t=j*o.periodSeconds/6, s=o.sample(t);
      const fd=scale(subtract(o.sample(t+.5).positionM,o.sample(t-.5).positionM),1);
      assert.ok(diff(fd,s.velocityMps) < 20, 'velocity error m/s '+diff(fd,s.velocityMps));
    }
  });
  test(id + ' repeat and out-of-order seeks deterministic', () => {
    const o=createEducationalOrbit(id), first=o.sample(123.5);
    o.sample(70000); o.sample(-12000); assert.deepEqual(o.sample(123.5),first);
    assert.deepEqual(createEducationalOrbit(id).sample(123.5),first);
    const caller = o.sample(123.5); caller.positionM.x = NaN; assert.deepEqual(o.sample(123.5),first);
  });
  test(id + ' one-orbit two-body sanity envelope (not accuracy certification)', () => {
    const o=createEducationalOrbit(id);
    for(let j=0;j<=48;j++) {
      const t=j*o.periodSeconds/48, actual=o.sample(t).positionM, approx=twoBodyReference(id,t);
      assert.ok(diff(actual,approx)/norm(approx) < (id==='low'?.025:.005));
    }
  });
}
test('closed preset catalog rejects invalid time and prototype names', () => {
  for(const id of ['toString','constructor','__proto__','real-satellite',null,7]) assert.throws(()=>createEducationalOrbit(id),RangeError);
  const o=createEducationalOrbit('low');
  for(const s of [Infinity,-Infinity,NaN,'1',null,MAX_ELAPSED_SECONDS+1,-MAX_ELAPSED_SECONDS-1]) assert.throws(()=>o.sample(s),RangeError);
  assert.doesNotThrow(()=>o.sample(MAX_ELAPSED_SECONDS));
  assert.doesNotThrow(()=>o.sample(-MAX_ELAPSED_SECONDS));
});
test('exact imported distribution bytes and local import closure', () => {
  const provenance=JSON.parse(readFileSync(new URL('../vendor/provenance.json',import.meta.url)));
  const paths=new Set(Object.keys(provenance.files));
  for (const [path,hash] of Object.entries(provenance.files)) {
    const data=readFileSync(new URL('../vendor/satellite-js/'+path,import.meta.url));
    assert.equal(createHash('sha256').update(data).digest('hex'),hash,path);
    if(!path.endsWith('.js'))continue;
    const src=data.toString();
    assert.doesNotMatch(src,/\b(?:fetch|XMLHttpRequest|WebSocket|eval|Function)\s*\(/);
    for(const match of src.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)) {
      assert.ok(match[1].startsWith('.'),match[1]);
      const resolved=new URL(match[1], 'https://local.invalid/'+path).pathname.slice(1);
      assert.ok(paths.has(resolved),resolved);
    }
  }
});

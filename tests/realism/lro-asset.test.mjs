import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const d=new URL('../../assets/photoreal/models/lro-science/',import.meta.url);
const read=f=>readFileSync(new URL(f,d));
const hash=b=>createHash('sha256').update(b).digest('hex');
const glb=b=>{assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))};
const man=JSON.parse(read('manifest.json')),p=JSON.parse(read('provenance.json')),tiers=man.assets['lro-science'].variants;
const primitiveCount=g=>g.meshes.flatMap(m=>m.primitives).length;
const tris=g=>g.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+g.accessors[p.indices??p.attributes.POSITION].count/3,0);
test('official source bytes, pin, and Draco-only compatibility defect',()=>{
 const b=read(p.sourceFile),g=glb(b);assert.equal(b.length,p.sourceBytes);assert.equal(hash(b),p.sourceSha256);
 assert.equal(p.sourceCommit,'11ebb4ee043715aefbba6aeec8a61746fad67fa7');assert.equal(tris(g),76349);
 assert.deepEqual(g.extensionsRequired,['KHR_draco_mesh_compression']);assert.equal(g.images,undefined);
});
for(const [tier,maxSize,maxTris]of [['high',900000,76349],['medium',450000,38000],['low',300000,22000]])test(tier+' tier digest, triangle cap, compatible compression and material schema',()=>{
 const v=tiers[tier],b=read(v.file),g=glb(b);
 assert.equal(v.bytes,b.length);assert.equal(hash(b),v.sha256);assert.ok(b.length<=maxSize);assert.equal(tris(g),v.triangles);assert.ok(v.triangles<=maxTris);
 assert.equal(v.drawPrimitives,primitiveCount(g));assert.ok(v.drawPrimitives<=55);
 assert.ok(g.extensionsRequired.includes('EXT_meshopt_compression'));assert.ok(!g.extensionsUsed.includes('KHR_draco_mesh_compression'));
 assert.equal(v.textureGpuBytes,0);assert.equal(g.images,undefined);assert.equal(g.animations,undefined);
 assert.ok(g.materials.length>=20);
 for(const m of g.materials){let x=m.pbrMetallicRoughness??{};for(const n of [x.metallicFactor??1,x.roughnessFactor??1,...(x.baseColorFactor??[1,1,1,1])])assert.ok(Number.isFinite(n)&&n>=0&&n<=1);}
});
test('monotonic tiers and educational-only/noncommercial hold',()=>{
 assert.ok(tiers.low.triangles<tiers.medium.triangles&&tiers.medium.triangles<tiers.high.triangles);
 assert.ok(tiers.low.bytes<tiers.medium.bytes&&tiers.medium.bytes<tiers.high.bytes);
 assert.equal(p.status,'RESERVE_EDUCATION_ONLY_NOT_ACTIVATED');
 assert.ok(p.rights.excluded.includes('casino or wagering'));assert.ok(p.rights.excluded.includes('commercial-facing integration before further review'));
 assert.ok(Math.abs(p.scale.sourcePanelSpanUnits*p.scale.factor-p.scale.referencePanelSpanM)<0.0001);
});

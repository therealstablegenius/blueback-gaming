/** Exact CPU projection of the model triangles; NOT a gameplay screenshot.
 * node docs/realism-evidence/2026-12-26-gulf-fleet-decks/render-pair.mjs /tmp/parent-fleet-ocean.js
 */
import * as T from 'three';
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
const load=async path=>import('data:text/javascript;base64,'+(await readFile(path)).toString('base64'));
const before=await load(process.argv[2]), after=await load(new URL('../../../axiom0-casino/floor/fleet-ocean.js',import.meta.url));
const mk=m=>m.createFleetLinerGeometry(T);
const [g0,g1]=[before,after].map(mk);
function triangles(g){
 const p=g.attributes.position,c=g.attributes.color, idx=g.index.array;
 return Array.from({length:idx.length/3},(_,i)=>{
   const vs=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,idx[i*3+j]));
   const col=new T.Color().fromBufferAttribute(c,idx[i*3]);
   const key=JSON.stringify([vs.map(v=>v.toArray()),col.toArray()]);
   return {vs,col,key};
 });
}
const t0=triangles(g0),t1=triangles(g1);
const keySet=a=>new Set(a.map(t=>t.key));
const s0=keySet(t0), s1=keySet(t1),removed=t0.filter(t=>!s1.has(t.key)),added=t1.filter(t=>!s0.has(t.key));
const oldBases=[3.36,4.46,5.52,6.54,7.47];
assert.equal(removed.length,30);assert.equal(added.length,110);
assert.ok(removed.every(t=>oldBases.some(y=>t.vs.every(v=>Math.abs(v.y-y)<1e-5))));
assert.deepEqual(g0.boundingBox.min.toArray(),g1.boundingBox.min.toArray());
assert.deepEqual(g0.boundingBox.max.toArray(),g1.boundingBox.max.toArray());
assert.deepEqual(before.fleetRipplePixels(),after.fleetRipplePixels());
const metrics={removed:removed.length,added:added.length,net:added.length-removed.length,unchangedTriangles:t0.length-removed.length,bounds:g1.boundingBox.min.toArray().concat(g1.boundingBox.max.toArray()),rippleSha256:createHash('sha256').update(after.fleetRipplePixels()).digest('hex')};
console.log(JSON.stringify(metrics,null,2));

// Orthographic software raster, fixed +Z side camera. Per-pixel depth prevents
// approximation artifacts from sorting triangles by their centroids.
const W=960,H=360,scale=29.5;
const pos=v=>[(v.x+13.1)*scale+75,338-(v.y+.86)*scale,v.z];
const crc32=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
function chunk(name,data){const n=Buffer.from(name), l=Buffer.alloc(4), c=Buffer.alloc(4);l.writeUInt32BE(data.length);c.writeUInt32BE(crc32(Buffer.concat([n,data])));return Buffer.concat([l,n,data,c]);}
function project(ts){
 const pix=Buffer.alloc(H*(1+3*W));const depth=new Float64Array(W*H).fill(-Infinity);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*(1+W*3)+1+x*3;pix[i]=24;pix[i+1]=42;pix[i+2]=54;}
 const light=new T.Vector3(.3,.6,.75).normalize();
 for(const t of ts){
   const [a,b,c]=t.vs;const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
   if(n.z<=1e-7)continue;
   const [A,B,C]=t.vs.map(pos);
   const den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);
   if(Math.abs(den)<1e-8)continue;
   const color=t.col.clone().multiplyScalar(.68+.32*Math.max(0,n.dot(light))).convertLinearToSRGB();
   const rgb=[color.r,color.g,color.b].map(v=>Math.round(255*Math.min(1,Math.max(0,v))));
   for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1])));y<=Math.min(H-1,Math.ceil(Math.max(A[1],B[1],C[1])));y++){
     for(let x=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0])));x<=Math.min(W-1,Math.ceil(Math.max(A[0],B[0],C[0])));x++){
       const u=((B[1]-C[1])*(x+.5-C[0])+(C[0]-B[0])*(y+.5-C[1]))/den;
       const v=((C[1]-A[1])*(x+.5-C[0])+(A[0]-C[0])*(y+.5-C[1]))/den,w=1-u-v;
       if(Math.min(u,v,w)<-1e-7)continue;
       const d=u*A[2]+v*B[2]+w*C[2], i=y*W+x;
       if(d<=depth[i])continue;
       depth[i]=d;const p=y*(1+W*3)+1+x*3;pix[p]=rgb[0];pix[p+1]=rgb[1];pix[p+2]=rgb[2];
     }
   }
 }
 const header=Buffer.alloc(13);header.writeUInt32BE(W,0);header.writeUInt32BE(H,4);header[8]=8;header[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(pix)),chunk('IEND',Buffer.alloc(0))]).toString('base64');
}
const pair=[project(t0),project(t1)];
const out=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="960" height="850" viewBox="0 0 960 850">
<rect width="100%" height="100%" fill="#182a36"/>
<image x="0" y="35" width="960" height="360" xlink:href="data:image/png;base64,${pair[0]}"/>
<image x="0" y="460" width="960" height="360" xlink:href="data:image/png;base64,${pair[1]}"/>
<g font-family="system-ui,sans-serif" fill="#f4f2e9" font-size="17">
<text x="24" y="26">Before · original liner · fixed side projection</text>
<text x="24" y="451">After · original liner · connected deckhouse skirts</text>
<text x="75" y="413" font-size="14">934 triangles · unsupported deck seams</text>
<text x="75" y="838" font-size="14">1,014 triangles · original hull, glazing and material palette</text>
</g></svg>`;
await writeFile(new URL('./liner-pair.svg',import.meta.url),out);

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const before=resolve(process.argv[2]||'baseline/axiom0-casino/floor'),after=resolve(process.argv[3]||'candidate/axiom0-casino/floor');
const THREE=await import(pathToFileURL(resolve(before,'three.module.js')));
const read=(dir)=>readFileSync(resolve(dir,'stl-kit.js'),'utf8');
const old=read(before), now=read(after), stem='const pipe = M(0x6a6e76, 0.5, 0.6);', end=' const dl = this.mesh';
const block=s=>s.slice(s.indexOf(stem),s.indexOf(end,s.indexOf(stem)));
const method=now.slice(now.indexOf('  /** Original fictional sidewalk canopy'),now.indexOf('  /* ---------------------------------------------- Night 2'));
const M=(color,roughness=.85,metalness=.03)=>new THREE.MeshStandardMaterial({color,roughness,metalness}),Bx=(...x)=>new THREE.BoxGeometry(...x);
const make=(src,low)=>{
 const g=new THREE.Group(), ctx={g,low,mesh(geo,mat,x,y,z){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o;}};
 if(src===now)ctx.sixthCanopy=Function('THREE','M','Bx','return ({'+method.slice(0,method.indexOf('  dispose()'))+'}).sixthCanopy')(THREE,M,Bx);
 Function('THREE','M','Bx','storeZ','storeS','storeLen',block(src)).call(ctx,THREE,M,Bx,-151.65,-189,74.7);
 g.updateMatrixWorld(true);return g;
};
const expand=g=>{const rows=[];g.traverse(o=>{if(!o.isMesh)return;const m=new THREE.Matrix4(), mat=o.material; let n=o.isInstancedMesh?o.count:1;
for(let i=0;i<n;i++){if(o.isInstancedMesh){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);}else m.copy(o.matrixWorld);
const p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();m.decompose(p,q,s);o.geometry.computeBoundingBox();const bounds=o.geometry.boundingBox.clone().applyMatrix4(m);
rows.push({name:o.name,p:p.toArray(),q,s:s.toArray(),bounds,triangles:(o.geometry.index?.count||o.geometry.attributes.position.count)/3,roughness:mat.roughness,metalness:mat.metalness});}});return rows;};
const same=(a,b,t=3e-5)=>Math.abs(a-b)<t;
test('exact source delta confined to the single original canopy block plus dedicated method',()=>{
 assert.equal(now.replace(method,'').replace(block(now),block(old)),old);
});
for(const low of [false,true]){
 let b=expand(make(old,low)), a=expand(make(now,low));let posts=a.filter(x=>x.name==='canopy-posts'),steel=a.filter(x=>x.name==='canopy-frame'),boards=a.filter(x=>x.name==='canopy-boards');
 let bp=b.filter(x=>x.triangles>12),roof=b.find(x=>x.triangles===12);
 test((low?'mobile':'desktop')+' preserves all 14 upright X/Z positions; all seat on plates and reach supports',()=>{
  assert.equal(posts.length,14);assert.equal(bp.length,14);
  const bases=steel.filter(x=>same(x.p[1],.105)),cross=steel.filter(x=>same(x.p[1],5.28));assert.equal(bases.length,14);assert.equal(cross.length,7);
  assert.equal(bp.filter(x=>x.p[2]<roof.bounds.min.z||x.p[2]>roof.bounds.max.z).length,2);
  posts.forEach((p,i)=>{assert.ok(same(p.p[0],bp[i].p[0])&&same(p.p[2],bp[i].p[2]));assert.ok(same(p.bounds.min.y,.125));assert.ok(same(bases[i].bounds.min.y,.085));assert.ok(same(bases[i].bounds.max.y,p.bounds.min.y));assert.ok(cross.some(x=>same(x.p[2],p.p[2])&&x.bounds.min.y<=p.bounds.max.y&&x.bounds.min.x<p.p[0]&&x.bounds.max.x>p.p[0]));});
 });
 test((low?'mobile':'desktop')+' every board seam bears at a frame, no unsupported post, all new braces overhead',()=>{
  const cross=steel.filter(x=>same(x.p[1],5.28)),rails=steel.filter(x=>same(x.p[1],5.17)),braces=steel.filter(x=>same(x.p[1],4.635));
  assert.equal(boards.length,60);assert.equal(rails.length,2);assert.equal(braces.length,12);
  let zb=[Math.min(...boards.map(x=>x.bounds.min.z)),Math.max(...boards.map(x=>x.bounds.max.z))];
  assert.ok(posts.every(x=>x.p[2]>zb[0]&&x.p[2]<zb[1]));
  assert.ok(boards.every(x=>same(x.bounds.min.y,5.34)&&same(x.bounds.max.y,5.46)&&cross.some(c=>c.bounds.max.y>=x.bounds.min.y&&c.p[2]>x.bounds.min.z-.071&&c.p[2]<x.bounds.max.z+.071)));
  for(const board of boards) for(const end of [board.bounds.min.z,board.bounds.max.z]){
    const closest=Math.min(...cross.map(c=>Math.abs(c.p[2]-end)));
    assert.ok(same(closest,0)||same(closest,.35),"all seams/end overhangs align to a frame");
  }
  assert.ok(rails.every(r=>cross.every(c=>r.bounds.max.y>=c.bounds.min.y&&r.bounds.min.x<c.bounds.max.x&&r.bounds.max.x>c.bounds.min.x)));
  assert.ok(boards.every(x=>same(x.roughness,.95)&&same(x.metalness,.03)));
  assert.ok(steel.every(x=>same(x.roughness,.5)&&same(x.metalness,.6)));
  assert.ok(braces.every(x=>x.bounds.min.y>4.0&&x.bounds.max.y<5.3));
  const x=[...new Set(boards.map(p=>p.p[0]))].sort((a,b)=>a-b);
  assert.ok(x.every((v,i)=>i===0||same(v-x[i-1],.26)));
  assert.ok(rails.every(r=>same(r.bounds.min.z,zb[0])&&same(r.bounds.max.z,zb[1])));
  console.log(JSON.stringify({low,postCount:posts.length,oldUnsupportedPosts:2,newUnsupportedPosts:0,oldRoofZ:[roof.bounds.min.z,roof.bounds.max.z],newRoofZ:zb,oldTriangles:b.reduce((s,x)=>s+x.triangles,0),newTriangles:a.reduce((s,x)=>s+x.triangles,0),oldDraws:b.length,newDraws:3,minimumBraceY:Math.min(...braces.map(x=>x.bounds.min.y)),oldBoardCount:1,newBoardCount:boards.length}));
 });
}

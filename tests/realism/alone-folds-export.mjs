import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]||'.'), out=process.argv[3];
const T=await import(pathToFileURL(root+'/axiom0-casino/floor/three.module.js'));
const {buildMedicalBed}=await import(pathToFileURL(root+'/axiom0-casino/floor/alone-medical-bed.js'));
const g=buildMedicalBed('medium');g.updateMatrixWorld(true);
const result=[];
for(const m of g.children) {
 const p=m.geometry.attributes.position, n=m.geometry.attributes.normal, idx=m.geometry.index.array;
 for(let j=0;j<(m.isInstancedMesh?m.count:1);j++){
  const mx=new T.Matrix4();
  if(m.isInstancedMesh)m.getMatrixAt(j,mx);
  mx.premultiply(m.matrixWorld);
  const nm=new T.Matrix3().getNormalMatrix(mx);
  const vertices=[],normals=[];
  for(let i=0;i<p.count;i++){
   const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mx);
   const normal=new T.Vector3().fromBufferAttribute(n,i).applyNormalMatrix(nm);
   vertices.push([v.x,-v.z,v.y]);normals.push([normal.x,-normal.z,normal.y]);
  }
  const faces=[];
  for(let i=0;i<idx.length;i+=3)faces.push([idx[i],idx[i+1],idx[i+2]]);
  result.push({name:m.name,vertices,normals,faces,color:m.material.color.toArray(),roughness:m.material.roughness,metalness:m.material.metalness});
 }
}
writeFileSync(out,JSON.stringify(result));

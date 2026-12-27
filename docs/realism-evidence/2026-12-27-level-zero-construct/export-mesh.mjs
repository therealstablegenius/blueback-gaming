// Export exact Three geometry for offline matched-camera comparison (not WebGL).
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';import {writeFileSync,readFileSync} from 'node:fs';import {registerHooks} from 'node:module';
const [root,out,quality]=process.argv.slice(2);
globalThis.location={search:''};globalThis.matchMedia=()=>({matches:false});
const floor=resolve(root,'axiom0-casino/floor');
const prefix=pathToFileURL(floor+'/').href;
registerHooks({load(url,context,next){if(url.startsWith(prefix)&&url.endsWith('.js'))return {format:'module',source:readFileSync(new URL(url),'utf8'),shortCircuit:true};return next(url,context);}});
const THREE=await import(pathToFileURL(resolve(floor,'three.module.js')));
const {makeOpponent}=await import(pathToFileURL(resolve(floor,'level-zero-ui.js')));
const object=makeOpponent(quality==='low');object.updateMatrixWorld(true);
const meshes=[];let triangles=0,batches=0;const materials=new Set();
object.traverse(o=>{if(!o.isMesh)return;
  const p=o.geometry.attributes.position,i=o.geometry.index;const count=o.isInstancedMesh?o.count:1;
  const faces=[];for(let j=0;j<(i?.count??p.count);j+=3)faces.push(i?[i.getX(j),i.getX(j+1),i.getX(j+2)]:[j,j+1,j+2]);
  const m=o.material;materials.add(m);batches++;triangles+=faces.length*count;
  for(let k=0;k<count;k++){const matrix=o.matrixWorld.clone();
    if(o.isInstancedMesh){const part=new THREE.Matrix4();o.getMatrixAt(k,part);matrix.multiply(part);}
    const vertices=[],v=new THREE.Vector3();for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(matrix);vertices.push([v.x,-v.z,v.y]);}
    meshes.push({name:o.name||'original-part',vertices,faces,color:m.color.toArray(),metalness:m.metalness,roughness:m.roughness,emissive:m.emissive.toArray(),emissiveIntensity:m.emissiveIntensity});
  }
});
const bounds=new THREE.Box3().setFromObject(object,true);
const metrics={triangles,batches,materials:materials.size,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},variant:quality};
writeFileSync(out,JSON.stringify({meshes,metrics}));
console.log(JSON.stringify(metrics));

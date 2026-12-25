// Run in a full checkout after npm install. Optional first argument is a
// verified copy of the original cave-kit.js, otherwise read the pinned Git blob.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import * as T from 'three';

const base='bbaa64259879e97f4161a703fd92c403aa9968e1';
const three=import.meta.resolve('three');
const hook=registerHooks({resolve(s,c,next){return next(s==='/casino-floor/three.module.js'?three:s,c)}});
const dir=mkdtempSync(join(tmpdir(),'blueback-ram-'));
const before=join(dir,'original.mjs');
writeFileSync(before,process.argv[2]?readFileSync(process.argv[2]):
  execFileSync('git',['show',base+':public/slaughterhouse9/cave-kit.js']));
const point=new T.Vector3();
function bottom(o){
 let min=Infinity;
 o.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const a=mesh.geometry.getAttribute('position');
  for(let i=0;i<a.count;i++){
   point.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);min=Math.min(min,point.y);
  }
 });
 return min;
}
try{
 for(const [name,url] of [['baseline',pathToFileURL(before).href],['candidate',new URL('../../../public/slaughterhouse9/cave-kit.js',import.meta.url).href]]){
  const {cavern,animal}=await import(url),k=cavern(2),goat=animal(k);
  goat.root.scale.setScalar(1.3);
  const legs=goat.root.children.filter(o=>o.isGroup&&Math.abs(o.position.x)>.2);
  let sample=0,floating=0,penetrating=0,min=Infinity,max=-Infinity,turnStart=0,meshes=0;
  legs.forEach(o=>o.traverse(x=>{if(x.isMesh)meshes++}));
  for(let turn=0;turn<10;turn++){
   const span=Math.max(1.75,3.1-.15*turn);
   for(let i=0;i<=120;i++){
    const distance=7.43*i/120;goat.root.position.z=-7.5+distance;
    if(goat.poseCharge)goat.poseCharge(distance);else goat.pose((turnStart+span*i/120)*14);
    k.scene.updateMatrixWorld(true);
    const low=Math.min(...legs.map(bottom));sample++;
    if(low>.015)floating++;if(low<-.015)penetrating++;min=Math.min(min,low);max=Math.max(max,low);
   }
   turnStart+=span+.42;
  }
  console.log(JSON.stringify({name,legs:legs.length,meshes,sample,floating,penetrating,min,max}));
  k.dispose();
 }
}finally{hook.deregister();rmSync(dir,{recursive:true,force:true})}

// Run from repo root, arg 1 exact parent lab directory and arg 2 output folder.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const old=resolve(process.argv[2]),out=resolve(process.argv[3]),candidate=resolve('simkit/aerospace-sdk/hohmann-transfer');
const get=async(path,fn)=>import(pathToFileURL(resolve(path,fn)).href);
const [T0,T1,A0,A1,V0,V1,E0,E1,M]=await Promise.all([
 get(old,'transfer.mjs'),get(candidate,'transfer.mjs'),get(old,'diagram.mjs'),get(candidate,'diagram.mjs'),
 get(old,'velocity-components.mjs'),get(candidate,'velocity-components.mjs'),get(old,'coast-energy.mjs'),get(candidate,'coast-energy.mjs'),get(candidate,'coast-momentum.mjs')]);
const exact=(a,b)=>{if(a!==b)throw Error('Unexpected pre-existing markup change');};
const outer=(e,m)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 489" width="400" height="489"><rect width="400" height="489" fill="#0c1524"/>${e.replace("<svg ","<svg x=\"0\" y=\"0\" width=\"400\" height=\"236\" ")}${m.replace("<svg ","<svg x=\"0\" y=\"236\" width=\"400\" height=\"253\" ")}</svg>`;
let orbit=0,velocity=0,energy=0;fs.mkdirSync(out,{recursive:true});
for(const [id,ri,rf] of [['raise',8e6,16e6],['lower',16e6,8e6],['same',8e6,8e6]]){
 const t0=T0.circularTransfer(4e14,ri,rf),t1=T1.circularTransfer(4e14,ri,rf);
 for(const f of [0,.25,.5,.75,1]){
  for(const tier of ['mobile','medium','high']){exact(A0.diagram(t0,f,tier),A1.diagram(t1,f,tier));orbit++;}
  exact(V0.velocityComponents(t0,f),V1.velocityComponents(t1,f));velocity++;
  exact(E0.coastEnergyDiagram(t0,f),E1.coastEnergyDiagram(t1,f));energy++;
 }
 for(const f of [0,.5,1]){
  const b=outer(E0.coastEnergyDiagram(t0,f),'');
  const a=outer(E1.coastEnergyDiagram(t1,f),M.coastMomentumDiagram(t1,f));
  fs.writeFileSync(resolve(out,`${id}-${f*100}-before.svg`),b);
  fs.writeFileSync(resolve(out,`${id}-${f*100}-after.svg`),a);
 }
}
console.log(JSON.stringify({identicalOrbitMarkup:orbit,identicalVelocityMarkup:velocity,identicalEnergyMarkup:energy,renderPairs:9}));

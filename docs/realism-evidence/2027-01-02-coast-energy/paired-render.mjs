import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [before,after,out]=process.argv.slice(2).map(p=>path.resolve(p));
const mod=(root,name)=>import(pathToFileURL(path.join(root,name)).href);
const {circularTransfer}=await mod(after,'transfer.mjs');
const {diagram:a}=await mod(before,'diagram.mjs');
const {diagram:b}=await mod(after,'diagram.mjs');
const {velocityComponents:av}=await mod(before,'velocity-components.mjs');
const {velocityComponents:bv}=await mod(after,'velocity-components.mjs');
const {coastEnergyDiagram,coastEnergy}=await mod(after,'coast-energy.mjs');
fs.mkdirSync(out,{recursive:true});
let orbits=0,velocities=0;
for(const [name,ri,rf] of [['raise',8e6,16e6],['lower',16e6,8e6],['same',8e6,8e6]]){
  const t=circularTransfer(4e14,ri,rf);
  for(const f of [0,.25,.5,.75,1]){
    assert.equal(av(t,f),bv(t,f));velocities++;
    for(const tier of ['mobile','medium','high']){
      assert.equal(a(t,f,tier),b(t,f,tier));orbits++;
    }
    if([0,.5,1].includes(f)){
      const k=String(f*100);
      fs.writeFileSync(path.join(out,name+'-'+k+'-energy.svg'),coastEnergyDiagram(t,f));
      console.log(name,k,JSON.stringify(coastEnergy(t,f)));
    }
    if(f===.5){
      fs.writeFileSync(path.join(out,name+'-orbit-before.svg'),a(t,f,'medium'));
      fs.writeFileSync(path.join(out,name+'-orbit-after.svg'),b(t,f,'medium'));
      fs.writeFileSync(path.join(out,name+'-velocity-before.svg'),av(t,f));
      fs.writeFileSync(path.join(out,name+'-velocity-after.svg'),bv(t,f));
    }
  }
}
console.log(orbits+' byte-identical orbital SVG states, '+velocities+' byte-identical local velocity states');

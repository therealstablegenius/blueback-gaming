import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [before,after,out]=process.argv.slice(2).map(p=>path.resolve(p));
const moduleAt=(root,name)=>import(pathToFileURL(path.join(root,name)).href);
const {circularTransfer}=await moduleAt(after,'transfer.mjs');
const {diagram:parent}=await moduleAt(before,'diagram.mjs');
const {diagram:candidate}=await moduleAt(after,'diagram.mjs');
const {velocityComponents}=await moduleAt(after,'velocity-components.mjs');
fs.mkdirSync(out,{recursive:true});let count=0;
for(const [name,ri,rf] of [['raise',8e6,16e6],['lower',16e6,8e6],['same',8e6,8e6]])
for(const tier of ['mobile','medium','high'])for(const f of [0,.25,.5,.75,1]){
  const t=circularTransfer(4e14,ri,rf),a=parent(t,f,tier),b=candidate(t,f,tier);
  assert.equal(a,b);count++;
  if(f===.5&&tier==='medium'){
    fs.writeFileSync(path.join(out,name+'-orbit-parent.svg'),a);
    fs.writeFileSync(path.join(out,name+'-orbit-candidate.svg'),b);
    fs.writeFileSync(path.join(out,name+'-components.svg'),velocityComponents(t,f));
  }
}
console.log(count+' byte-identical orbital SVG states');

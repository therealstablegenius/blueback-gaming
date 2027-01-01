import { mkdir,writeFile } from 'node:fs/promises';
import {createRequire} from 'node:module'; const sharp=createRequire(import.meta.url)('sharp');
import * as a from './baseline/transfer.mjs';
import * as b from './candidate/transfer.mjs';
import {diagram as baseline} from './baseline/diagram.mjs';
import {diagram as candidate} from './candidate/diagram.mjs';
import assert from 'node:assert/strict';
await mkdir('evidence',{recursive:true});
let pairs=0;
const budgets=[];
for(const [scenario,ri,rf] of [['out',8e6,16e6],['in',16e6,8e6],['same',8e6,8e6]])for(const tier of Object.keys(a.TIERS))for(const f of [0,.25,.5,.75,1]){
  const t=a.circularTransfer(4e14,ri,rf),u=b.circularTransfer(4e14,ri,rf);
  assert.deepEqual(t,u);assert.deepEqual(a.atFraction(t,f),b.atFraction(u,f));
  assert.deepEqual(a.velocityAtFraction(t,f),b.velocityAtFraction(u,f));
  const old=baseline(t,f,tier),next=candidate(u,f,tier);
  for(const re of [/<polyline[^>]+>/,/<line id="velocity-vector"[^>]+>/,/<circle cx="[^"]+" cy="[^"]+" r="4.5"[^>]+>/]){
    assert.equal(old.match(re)[0],next.match(re)[0]);
  }
  ++pairs;
  if(f===.5 && tier!=='high' && scenario!=='same'){
    const size=tier==='mobile'?400:800;
    for(const [version,svg] of [['before',old],['after',next]]){
      const stem=`evidence/${scenario}-${tier}-${version}`;
      await writeFile(stem+'.svg',svg);
      await sharp(Buffer.from(svg)).resize({width:size}).png().toFile(stem+'.png');
    }
    budgets.push({scenario,tier,svgBytesBefore:Buffer.byteLength(old),svgBytesAfter:Buffer.byteLength(next),addedDescendants:3});
  }
}
console.log(JSON.stringify({pairedUnchangedStates:pairs,budgets},null,2));

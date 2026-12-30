import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [base,candidate]=process.argv.slice(2);
assert(base && candidate, 'provide exact baseline and candidate dirs');
const get=d=>readFileSync(resolve(d,'paseo-mansion.js'),'utf8');
const old=get(base), next=get(candidate);
const core=await import(pathToFileURL(resolve(base,'paseo-core.js')));
const core2=await import(pathToFileURL(resolve(candidate,'paseo-core.js')));
const mountRE=/box\(G, ([\d.]+), ([\d.]+), ([\d.]+), rim\.material, 0, HOOPS\.rimY, ([\d.]+)\)\.name = 'paseo-rim-mount';/;
const boardRE=/const bb = box\(G, ([\d.]+), ([\d.]+), ([\d.]+), glassM, 0, ([\d.]+), ([\d.]+)\)/;
const torusRE=/new THREE\.TorusGeometry\(([\d.]+), ([\d.]+), 8, 32\)/;
const params=(s,re)=>{const m=s.match(re);assert(m,'required authored geometry');return m.slice(1).map(Number);};
const [bw,bh,bd,by,bz]=params(old,boardRE);
const [r,t]=params(old,torusRE);
assert.deepEqual(params(next,boardRE),params(old,boardRE));
assert.deepEqual(params(next,torusRE),params(old,torusRE));
assert.deepEqual(core.HOOPS,core2.HOOPS);
assert.equal(old.match(mountRE),null,'baseline must exhibit unsupported rim');
const [mw,mh,md,mz]=params(next,mountRE);
const y=core.HOOPS.rimY,z=core.HOOPS.rimZ;
const boardFront=bz+bd/2, rimBack=z-r-t, clearInner=z-r+t;
const min=mz-md/2,max=mz+md/2;
const gap=rimBack-boardFront;
assert(gap>.16 && gap<.18);
assert(min<boardFront && max>rimBack);
assert(mw<bw && y-mh/2>by-bh/2 && y+mh/2<by+bh/2);
assert(clearInner-max>=.00999);
let contacts=0;
for(let i=0;i<=24;i++){
 const x=-mw/2+mw*i/24, radial=Math.hypot(x,z-max);
 assert(Math.abs(radial-r)<t, 'mount end at y=0 must intersect torus tube');
 contacts++;
}
let rules=0;
for(let dist=0;dist<=14;dist+=.5)for(const contest of [0,1,4,9])for(const timing of [0,.5,1])for(const howard of [false,true]){
 const arg={dist,contest,timing,howard};
 assert.equal(core.shotChance(arg),core2.shotChance(arg));
 assert.equal(core.shotPoints(dist),core2.shotPoints(dist));
 assert.equal(core.releaseQuality(timing),core2.releaseQuality(timing));
 rules++;
}
const added=next.replace(/\n  \/\/ Original fictional gym:[^\n]*\n  \/\/ Board front[^\n]*\n  box\(G,[^\n]*paseo-rim-mount';/,'');
assert.equal(added,old,'only appended mount code permitted');
console.log(JSON.stringify({units:'authored model metres',baselineDirectGap:gap,candidateBoardOverlap:boardFront-min,candidateRimRearOverlap:max-rimBack,innerApertureClearance:clearInner-max,candidateContactSamples:contacts,rulesCompared:rules,originalRimAndBoardRetained:true,additionalMeshes:1,additionalBoxTriangles:12},null,2));

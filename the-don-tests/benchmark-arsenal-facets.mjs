// Optional local microbenchmark, not a release or timing gate.
// Default to the independent full-scan test reference, runnable from the
// existing game fixture. Use --historical with the exact pre-index module
// only when reproducing the earlier comparison. Never commit that module.
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {browseEquipment as updated} from '../public/the-don/arsenal.js';
import {MODEL_IDS} from '../public/the-don/arsenal-models.js';
import {EPISODES} from '../public/the-don/campaign.js';
import {referenceEquipment} from './arsenal-facet-reference.mjs';
const historical=process.argv.includes('--historical');
const original=historical?(await import('../public/the-don/arsenal-reference.js')).browseEquipment:referenceEquipment;
const baseline=historical?'supplied historical module':'independent full-scan predicate';
const entries=EPISODES.flatMap(chapter=>['','  rescue','iris','vehicle','not-a-match','medical'].map((query,i)=>({
 chapter,query,readiness:['all','inspectable','chapter-utility','vehicle','concept','prototype'][i],
 domain:i===5?'Medical':'all',modelIds:MODEL_IDS
})));
for(const opts of entries)assert.deepEqual(original(opts),updated(opts));
const iterations=300;
function run(fn){
 let checksum=0;const start=performance.now();
 for(let i=0;i<iterations;i++)for(const opts of entries)checksum+=fn(opts).ids.length;
 return {ms:performance.now()-start,checksum};
}
for(let i=0;i<30;i++)for(const opts of entries){original(opts);updated(opts);}
const pairs=[];
for(let i=0;i<5;i++){
 let a,b;
 if(i%2===0){a=run(original);b=run(updated);}else{b=run(updated);a=run(original);}
 assert.equal(a.checksum,b.checksum);
 pairs.push({baselineMs:a.ms,updatedMs:b.ms,checksum:a.checksum});
}
const median=key=>pairs.map(p=>p[key]).sort((a,b)=>a-b)[2];
console.log(JSON.stringify({baseline,inputCases:entries.length,requestsPerSample:entries.length*iterations,pairs,baselineMedianMs:median('baselineMs'),updatedMedianMs:median('updatedMs'),speedup:median('baselineMs')/median('updatedMs')},null,2));

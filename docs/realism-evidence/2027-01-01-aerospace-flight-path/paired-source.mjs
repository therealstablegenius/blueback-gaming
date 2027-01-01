import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [parent,candidate]=process.argv.slice(2);
const moduleAt=(root,file)=>import(pathToFileURL(resolve(root,file)).href);
const {circularTransfer,TIERS}=await moduleAt(parent,'transfer.mjs');
const {diagram:a}=await moduleAt(parent,'diagram.mjs');
const {diagram:b}=await moduleAt(candidate,'diagram.mjs');
let states=0,guideCount=0;
for(const [ri,rf] of [[8e6,16e6],[16e6,8e6],[8e6,8e6]])for(const tier of Object.keys(TIERS)){
 const t=circularTransfer(4e14,ri,rf);
 for(let i=0;i<=100;i++){
  let after=b(t,i/100,tier);
  guideCount+=after.includes('id="local-tangent-guide"')?1:0;
  const stripped=after.replace(' The pale dotted guide shows the prograde local tangent when it differs from the violet velocity direction. The signed flight-path angle is positive outward and negative inward.','')
  .replace(/<line id="local-tangent-guide"[^>]*\/>/,'')
  .replace(/  <text id="flight-path-angle"[^>]*>[^<]*<\/text>\n/,'')
  .replace('  \n  <g role="img" aria-label="Instantaneous velocity','  <g role="img" aria-label="Instantaneous velocity');
  assert.equal(stripped,a(t,i/100,tier));states++;
 }
}
console.log(JSON.stringify({states,guideCount,exactOriginalMarkupMatches:states}));

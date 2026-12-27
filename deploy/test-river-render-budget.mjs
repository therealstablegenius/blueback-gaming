// Source-level regression probe, not a WebGL benchmark.
// Run from the repository with: node deploy/test-river-render-budget.mjs
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../axiom0-casino/floor/riverboat.js', import.meta.url), 'utf8');
const start = source.indexOf('// A DPR cap alone');
const end = source.indexOf("addEventListener('resize', resize);", start);
if (start < 0 || end < 0) throw new Error('Renderer budget block not found');
const block = source.slice(start,end);

const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const make = new Function('renderer','camera','params','matchMedia','state', 'let {innerWidth, innerHeight, devicePixelRatio} = state;\n'+block+'\nreturn { riverPixelRatio, resize, change(w,h,d) { innerWidth=w; innerHeight=h; devicePixelRatio=d; resize(); } };');
let currentRatio=1, sets=0, sizes=[], updates=0, coarse=false, quality=null;
const renderer={getPixelRatio:()=>currentRatio,setPixelRatio:r=>{currentRatio=r;sets++},setSize:(w,h)=>sizes.push([w,h,currentRatio])};
const camera={aspect:0,updateProjectionMatrix:()=>updates++};
const ctl=make(renderer,camera,{get:()=>quality},()=>({matches:coarse}),{innerWidth:1920,innerHeight:1080,devicePixelRatio:1});
const samples=[[1920,1080,1,null,false,1],[3840,2160,1,null,false,.5],[2560,1440,2,null,false,.75],[390,844,3,null,true,1],[844,390,3,null,true,1],[320,568,2,'low',true,1],[1920,1080,1,'low',false,2/3],[3840,2160,1,'high',false,1],[390,844,3,'high',true,1.75],[1,1,NaN,null,false,1]];
for(const [w,h,d,q,c,r] of samples){
  assert(Math.abs(ctl.riverPixelRatio(w,h,d,q,c)-r)<1e-9, 'pixel profile '+w+'x'+h+' '+q);
  quality=q; coarse=c; ctl.change(w,h,d);
  assert(Math.abs(currentRatio-r)<1e-9 && camera.aspect===w/h,'resize ratio/aspect');
  assert(sizes.at(-1)[0]===w && sizes.at(-1)[1]===h,'CSS dimensions');
}
assert(updates===samples.length,'projection updates per resize');
const prior=sets; ctl.change(1,1,NaN);
assert(sets===prior,'avoid redundant DPR setter');
ctl.change(0,0,1);
assert(camera.aspect===1 && sizes.at(-1)[0]===1&&sizes.at(-1)[1]===1,'zero viewport guard');
console.log(JSON.stringify({profiles:samples.length,resizeCalls:sizes.length,passed:true}));

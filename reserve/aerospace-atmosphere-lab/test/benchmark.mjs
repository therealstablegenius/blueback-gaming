import {performance} from 'node:perf_hooks';
import {sampleGeometric} from '../standard-atmosphere.mjs';
import {pdasRatios} from '../vendor/pdas-reference.mjs';
import {AtmosphereAeroSolver} from '../../../axiom0-casino/floor/aerospace-core.js';
const old=new AtmosphereAeroSolver(),reuse=new Float64Array(4),relative=(actual,expected)=>Math.abs(actual-expected)/expected;
const max=[0,0,0],samples=[];for(let z=0;z<=80000;z+=10){const a=sampleGeometric(z,reuse),[s,d,t]=pdasRatios(z/1000);[t*288.15,d*101325,s*1.225].forEach((v,i)=>max[i]=Math.max(max[i],relative(a[i],v)));}
for(const z of [0,32000,40000,47000,48000,60000,80000])samples.push({geometricM:z,legacy:[...old.sampleAtmosphere(z)],standard:[...sampleGeometric(z,reuse)]});
const n=1000000;
function run(f){let sum=0;const start=performance.now();for(let i=0;i<n;i++){const h=(i*719)%80001;sum+=f(h)[1];}return {ms:performance.now()-start,checksum:sum};}
const legacy=h=>old.sampleAtmosphere(h),standard=h=>sampleGeometric(h,reuse);run(legacy);run(standard);
const times={legacy:[],standard:[]};for(let i=0;i<5;i++){for(const [key,fn] of (i%2?[['standard',standard],['legacy',legacy]]:[['legacy',legacy],['standard',standard]]))times[key].push(run(fn));}
const med=a=>a.map(x=>x.ms).sort((a,b)=>a-b)[Math.floor(a.length/2)];
console.log(JSON.stringify({node:process.version,reference:'PDAS original normalized algorithm port; shared 1976 equations, independent published table also separately checked',samplesCompared:8001,maxRelativeDeviation:{temperature:max[0],pressure:max[1],density:max[2]},samples,benchmark:{iterationsPerRun:n,warmupRunsPerModel:1,measuredRunsPerModel:5,legacyMedianMs:med(times.legacy),standardMedianMs:med(times.standard),times,note:'Host CPU only, reusable buffers, checksum pressure sum; different math and range; not a GPU or frame-rate benchmark.'}},null,2));

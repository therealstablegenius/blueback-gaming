import { createEducationalOrbit, twoBodyReference, PRESETS } from '../educational-orbit.js';
const norm=v=>Math.hypot(v.x,v.y,v.z), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z), report={node:process.version,kind:'CPU timings on this runner, not FPS',presets:{}};
for(const id of Object.keys(PRESETS)){
  const o=createEducationalOrbit(id), extrema={rMin:Infinity,rMax:0,vMin:Infinity,vMax:0,referenceDeltaMaxM:0,finiteDifferenceMaxMps:0};
  for(let i=0;i<=96;i++){
    const t=i*o.periodSeconds/96,s=o.sample(t),a=o.sample(t-.5).positionM,b=o.sample(t+.5).positionM;
    const r=norm(s.positionM),v=norm(s.velocityMps);
    extrema.rMin=Math.min(extrema.rMin,r); extrema.rMax=Math.max(extrema.rMax,r);
    extrema.vMin=Math.min(extrema.vMin,v); extrema.vMax=Math.max(extrema.vMax,v);
    extrema.referenceDeltaMaxM=Math.max(extrema.referenceDeltaMaxM,dist(s.positionM,twoBodyReference(id,t)));
    extrema.finiteDifferenceMaxMps=Math.max(extrema.finiteDifferenceMaxMps,dist(s.velocityMps,{x:b.x-a.x,y:b.y-a.y,z:b.z-a.z}));
  }
  let sum=0; for(let j=0;j<1000;j++)sum+=o.sample(j*4).positionM.x;
  const start=performance.now(); for(let j=0;j<10000;j++)sum+=o.sample(j*4).positionM.x;
  report.presets[id]={orbitMethod:o.method,periodSeconds:o.periodSeconds,...extrema,samples:10000,cpuMs:performance.now()-start,checksum:sum};
}
console.log(JSON.stringify(report,null,2));

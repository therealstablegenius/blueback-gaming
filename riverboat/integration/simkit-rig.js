// SIMKIT RIG GEOMETRY — shared rig layouts for the SimKit dynamics examples.
// Carried verbatim (RIG_CONFIGS + rigLayout) from the SimKit classroom branch's
// cdl-training-core.js so simkit-dynamics.js can run inside host games without
// importing the whole training core. Per institute/SIMKIT.md: example layouts
// only — not certified vehicle, vessel or aircraft parameters.
// Shared fleet geometry coordinates: nose +Z. Original Blueback fleet truck is
// generic, not an OEM scan; trailer box lengths are nominal 53/28 feet.
export const RIG_CONFIGS=Object.freeze({
 single:{label:'Single · 53 ft dry van',count:1,feet:53},
 doubles:{label:'Doubles · two 28 ft pups',count:2,feet:28},
 triples:{label:'Triples · three 28 ft pups',count:3,feet:28}
});
export function rigLayout(kind='single'){
 const config=RIG_CONFIGS[kind]||RIG_CONFIGS.single,trailers=[],dollies=[];let front=3.3;
 for(let i=0;i<config.count;i++){
  const rear=front-config.feet*.3048;
  trailers.push({n:i+1,front,rear,length:front-rear});
  if(i<config.count-1){const nextFront=rear-2.7;dollies.push({n:i+1,hitch:rear-.25,axle:nextFront-.55,plate:nextFront-.55,nextFront});front=nextFront;}
 }
 const rear=trailers.at(-1).rear;
 return {trailers,dollies,nose:8.03,rear,length:8.03-rear,center:(8.03+rear)/2};
}

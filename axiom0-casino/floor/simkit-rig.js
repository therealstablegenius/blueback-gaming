import { RigRegistry } from './simkit-core.js';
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
// RIG REGISTRY — every host game resolves its rig through the shared SimKit
// RigRegistry (simkit-core.js) instead of importing a layout directly, so a
// rig has one manifest — stations a view can focus, and a build() that hands
// back the rig spec — wherever it is used. Registering is done once, here;
// hosts only ever call RIG_REGISTRY.get(id).
export const RIG_REGISTRY=new RigRegistry();
for(const kind of Object.keys(RIG_CONFIGS)){
 RIG_REGISTRY.register(kind,Object.freeze({
  kind,label:RIG_CONFIGS[kind].label,
  stations(){const l=rigLayout(kind);return Object.freeze([{id:'nose',z:l.nose},...l.trailers.map(t=>Object.freeze({id:'trailer-'+t.n,front:t.front,rear:t.rear})),...l.dollies.map(d=>Object.freeze({id:'dolly-'+d.n,z:d.axle})),{id:'tail',z:l.rear}]);},
  build(){return rigLayout(kind);}
 }));
}
// River Run's boat, from riverboat/data/boats.json: the top-of-the-line
// offshore speedboat the player runs down the Missouri. Stations are the
// points a helm view or a checklist walks, bow to stern.
export const BOAT_STATIONS=Object.freeze([
 Object.freeze({id:'bow',label:'Bow — anchor and bow line'}),
 Object.freeze({id:'helm',label:'Helm — wheel, throttle and chartplotter'}),
 Object.freeze({id:'tank',label:'Fuel tank — 120 gal, vented aft'}),
 Object.freeze({id:'stern',label:'Stern — outboards, swim step and stern line'})
]);
export const BOAT_RIG=Object.freeze({id:'river-run-boat',name:'The Blueback Runner',class:'Top-of-the-line offshore speedboat',cruiseMph:35,topSpeedMph:78,tankGal:120,hull:'Black with gold stripe'});
RIG_REGISTRY.register('river-run-boat',Object.freeze({
 kind:'boat',label:'River Run — The Blueback Runner',
 stations(){return BOAT_STATIONS;},
 build(){return BOAT_RIG;}
}));
/** Resolve a rig manifest by id ('single' | 'doubles' | 'triples' | 'river-run-boat'). */
export const rigFor=(id)=>RIG_REGISTRY.get(id);

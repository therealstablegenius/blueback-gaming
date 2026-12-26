import * as THREE from './three.module.js';
// FAA-sourced AirNav record, checked 2026-12-25. Source precision is not a survey verification.
export const KMKC={lat:39.1229350,lon:-94.5928233,elevationM:756.9*.3048};
const p=(latMin,lonMin,elevFt)=>({lat:39+latMin/60,lon:-(94+lonMin/60),altM:elevFt*.3048});
export const RUNWAYS=[
  {id:'01/19',lengthM:6827*.3048,widthM:150*.3048,surface:'concrete',a:p(6.881323,35.720830,748.4),b:p(7.978238,35.403815,756.9)},
  {id:'04/22',lengthM:5050*.3048,widthM:100*.3048,surface:'asphalt',a:p(6.977700,35.910775,742.7),b:p(7.629323,35.247025,743.2)}
];
export function airportScenery(scene,geo,base){
  const group=new THREE.Group();group.name='KMKC geographic runway scenery (not navigation)';
  for(const r of RUNWAYS){
    const a=geo.toMeters(r.a.lat,r.a.lon),b=geo.toMeters(r.b.lat,r.b.lon),len=Math.hypot(b.x-a.x,b.z-a.z);
    const ox=-(b.z-a.z)/len*r.widthM/2,oz=(b.x-a.x)/len*r.widthM/2;
    // Elevation follows the published endpoint elevations; existing terrain is not modified.
    const ay=r.a.altM-base+.25,by=r.b.altM-base+.25+(r.id==='01/19'?.03:0);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([
      a.x+ox,ay,a.z+oz,a.x-ox,ay,a.z-oz,b.x+ox,by,b.z+oz,b.x-ox,by,b.z-oz],3));g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:r.surface==='concrete'?0x777a7b:0x404449,roughness:.95,side:THREE.DoubleSide}));
    m.name='Runway '+r.id;group.add(m);
  }
  scene.add(group);return group;
}

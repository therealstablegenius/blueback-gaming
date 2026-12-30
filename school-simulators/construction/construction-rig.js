// Original Blueback fictional miniature trolley, extracted from the room.
import {M} from './construction-core.js';
// Position solid pod by its forward lens face, not by the decorative signal.
const podInset=.515+.022/2-M.halfLength;
export const SENSOR_LAYOUT=Object.freeze({
 housingX:.43-podInset, fasciaX:.492-podInset, lensX:.515-podInset, beamX:.78-podInset
});
// Authored classroom dimensions in model metres; no physical load/rail certification.
export const TRACK_LAYOUT=Object.freeze({railCenterY:.06,railHeight:.06,sleeperHeight:.03,sleeperCenterY:.015,wheelSegments:64});
export function makeTrack(THREE,parent,{rail,black}){
 const rails=[],sleepers=[];
 const box=(name,w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.name=name;o.position.set(x,y,z);parent.add(o);return o;};
 for(const z of [-.34,.34]){
  rails.push(box('track-rail',7.12,TRACK_LAYOUT.railHeight,.085,-.05,TRACK_LAYOUT.railCenterY,z,rail));
  for(let x=-3.4;x<=3.4;x+=.4)sleepers.push(box('track-sleeper',.065,TRACK_LAYOUT.sleeperHeight,.18,x,TRACK_LAYOUT.sleeperCenterY,z,black));
 }
 return {rails,sleepers};
}
export function makeTrolley(THREE,{black,deck,rail,orange}){
 const cart=new THREE.Group(),solid=new THREE.Group(),wheels=[];
 solid.name='trolley-solid-envelope';cart.add(solid);
 const box=(p,w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;};
 const cyl=(p,r,len,x,y,z,m,segments=20)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,segments),m);o.position.set(x,y,z);o.rotation.x=Math.PI/2;p.add(o);return o;};
 box(solid,.90,.105,.79,0,.35,0,deck);box(solid,.83,.035,.7,0,.42,0,rail);
 for(let x of [-.395,.395])box(solid,.11,.14,.80,x,.37,0,orange);
 for(let x of [-.28,.28]){
  cyl(solid,.055,.80,x,.23,0,rail);
  for(let z of [-.34,.34]){const pivot=new THREE.Group();pivot.position.set(x,.23,z);solid.add(pivot);
   cyl(pivot,M.wheelR,.11,0,0,0,black,TRACK_LAYOUT.wheelSegments).name='wheel-tread';cyl(pivot,.085,.12,0,0,0,rail);box(pivot,.022,.19,.128,0,0,0,orange);wheels.push(pivot);}
 }
 // Keep original pod, shifted inward so all solid faces lie in +/- M.halfLength.
 box(solid,.105,.15,.22,SENSOR_LAYOUT.housingX,.48,0,black);
 box(solid,.036,.105,.15,SENSOR_LAYOUT.fasciaX,.48,0,rail);
 const sensorLens=new THREE.MeshStandardMaterial({color:0x65d7ac,roughness:.24,metalness:.2});
 sensorLens.emissive.setHex(0x258c62);sensorLens.emissiveIntensity=.55;
 box(solid,.022,.062,.105,SENSOR_LAYOUT.lensX,.48,0,sensorLens);
 // Symbolic signal, not a solid or calibrated range. Retain display offset.
 const sensorBeam=box(cart,.52,.026,.032,SENSOR_LAYOUT.beamX,.48,0,new THREE.MeshBasicMaterial({color:0x6ae1b7,transparent:true,opacity:.7,depthWrite:false}));
 sensorBeam.name='symbolic-signal-not-solid';
 return {cart,solid,wheels,sensorLens,sensorBeam};
}

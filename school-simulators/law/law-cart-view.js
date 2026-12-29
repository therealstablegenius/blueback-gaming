// Original Blueback fictional courtroom cart: visual kinematics only.
// +Z translation and +X rotation share sign for contact with horizontal Y=0 floor.
import {M} from './law-core.js';
export const WHEEL=Object.freeze({radius:.13,width:.09,segments:32,floorY:0,markerY:.001});
export function wheelRollAngle(z){return (z-M.archiveZ)/WHEEL.radius;}
export function makeCartWheel(THREE,rubber,witness,x,z){
 const pivot=new THREE.Group();pivot.position.set(x,WHEEL.floorY+WHEEL.radius,z);
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(WHEEL.radius,WHEEL.radius,WHEEL.width,WHEEL.segments),rubber);
 tire.rotation.z=Math.PI/2;pivot.add(tire);
 // One radial witness per outboard hub, in the pivot's YZ plane; not part of support radius.
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(.005,.07,.018),witness);
 stripe.position.set(Math.sign(x)*(WHEEL.width/2+.0025),.075,0);pivot.add(stripe);
 return pivot;
}
export function rollCartWheels(wheels,z){
 const angle=wheelRollAngle(z);
 for(const wheel of wheels)wheel.rotation.x=angle;
}
export function makeDockMarker(THREE,material,z){
 // Original color/footprint retained; coplanar floor decal offset 1 mm to avoid Z-fighting.
 // Never a raised collision platform.
 const marker=new THREE.Mesh(new THREE.PlaneGeometry(1.45,1.35),material);
 marker.rotation.x=-Math.PI/2;marker.position.set(0,WHEEL.floorY+WHEEL.markerY,z);
 return marker;
}

// Original fictional model-unit geometry; no hardware tolerances or load claims.
import * as THREE from './three.module.js';
import {MODEL,position,distance} from './ledger-room-core.js';
export const TRACK=Object.freeze({deckY:1.00,deckH:.10,deckW:.53,guideY:1.075,guideH:.055,guideW:.10,overhang:.30,bodyH:.18,shoeW:.09});
const deckBottom=TRACK.deckY-TRACK.deckH/2,guideTop=TRACK.guideY+TRACK.guideH/2;
function box(g,name,w,h,d,x,y,z,material){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.name=name;mesh.position.set(x,y,z);g.add(mesh);return mesh;
}
export function buildRailAssembly(id,materials){
 const group=new THREE.Group();group.name='replica-'+id+'-rail';
 const p=position(id,0),q=position(id,distance),x=p.x,z=q.z;
 const lengthZ=p.z-z+TRACK.overhang,lengthX=Math.abs(x-q.x)+TRACK.overhang;
 const decks=[
  box(group,'longitudinal-deck',TRACK.deckW,TRACK.deckH,lengthZ,x,TRACK.deckY,(p.z+z)/2,materials.dark),
  box(group,'transverse-deck',lengthX,TRACK.deckH,TRACK.deckW,(x+q.x)/2,TRACK.deckY,z,materials.dark)
 ];
 const guides=[
  box(group,'longitudinal-guide',TRACK.guideW,TRACK.guideH,lengthZ,x,TRACK.guideY,(p.z+z)/2,materials.rail),
  box(group,'transverse-guide',lengthX,TRACK.guideH,TRACK.guideW,(x+q.x)/2,TRACK.guideY,z,materials.rail)
 ];
 const reader=box(group,'reader-plate',.60,.10,.48,q.x,TRACK.deckY,z,materials.metal);
 // Grounded end and turn posts; same original material. Top meets underside
 // without the earlier turn pedestal penetrating .05 model units into its deck.
 const posts=[
  box(group,'rack-end-support',.36,deckBottom,.24,x,deckBottom/2,p.z-.15,materials.accent),
  box(group,'turn-support',.45,deckBottom,.31,x,deckBottom/2,z,materials.accent),
  box(group,'reader-end-support',.36,deckBottom,.30,q.x,deckBottom/2,z,materials.accent)
 ];
 return {group,decks,guides,reader,posts};
}
export function attachSliderShoe(item,material){
 // Fill only the measured gap while preserving the original body and trajectory.
 const gap=MODEL.y-TRACK.bodyH/2-guideTop;
 if(!(gap>0&&TRACK.shoeW<=TRACK.guideW))throw Error('Invalid classroom slider clearance');
 return box(item,'rail-contact-shoe',TRACK.shoeW,gap,TRACK.shoeW,0,-TRACK.bodyH/2-gap/2,0,material);
}

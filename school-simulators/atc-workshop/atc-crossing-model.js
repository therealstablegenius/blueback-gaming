import {IDS,position,GATE} from './atc-crossing-core.js';
export function createBoard(THREE,solo){
 const root=new THREE.Group(), colors={amber:0xe4aa42,azure:0x58b7d8}, tracks={};
 const mat=(color,metalness=.1,roughness=.65)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const slate=mat(0x263945),top=mat(0x162b35),rail=mat(0x8196a1,.65,.36),lane=mat(0x3b5059),black=mat(0x192126),rubber=mat(0x172124),cream=mat(0xd8ddcf),red=mat(0xc05a42),green=mat(0x4dceaa);
 const ownGeo=new Set(),ownMat=new Set([slate,top,rail,lane,black,rubber,cream,red,green]);
 const box=(p,w,h,d,x,y,z,m)=>{const g=new THREE.BoxGeometry(w,h,d);ownGeo.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
 const cyl=(p,r,h,x,y,z,m)=>{const g=new THREE.CylinderGeometry(r,r,h,20);ownGeo.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;};
 box(root,43,.65,43,0,-.58,0,slate);box(root,42,.22,42,0,-.11,0,top);
 for(const x of [-19,19])for(const z of [-19,19])box(root,1.2,.8,1.2,x,-1.24,z,rubber);
 box(root,40,.025,5,0,.015,0,lane);box(root,5,.03,40,0,.025,0,lane);
 box(root,12,.035,12,0,.04,0,slate);
 for(let i=-18;i<=18;i+=3){if(Math.abs(i)<7)continue;box(root,1.1,.035,.10,i,.07,0,cream);box(root,.10,.035,1.1,0,.07,i,cream);}
 for(const id of IDS){
  const isA=id==='amber',m=mat(colors[id],.35,.42);ownMat.add(m);
  const group=new THREE.Group();root.add(group);
  // Existing original Blueback procedural plane model, scaled as a tabletop model (not aircraft scale).
  const plane=solo('plane',colors[id],{detail:true,shadow:false});
  plane.scale.setScalar(.30);plane.position.y=.065;plane.rotation.y=isA?Math.PI/2:0;
  plane.traverse(o=>{if(o.isInstancedMesh)o.onBeforeRender=()=>{};});group.add(plane);
  const marker=cyl(group,.34,.22,0,.95,0,m);marker.visible=false;
  const gate=new THREE.Group();root.add(gate);gate.position.set(isA?GATE/4+2:0,.04,isA?0:GATE/4+2);if(isA)gate.rotation.y=Math.PI/2;
  box(gate,.22,.85,.28,-2.5,.42,0,rail);const arm=new THREE.Group();gate.add(arm);arm.position.set(-2.5,.75,0);
  box(arm,4.9,.12,.13,2.45,0,0,m);
  const console=new THREE.Group();root.add(console);console.position.set(isA?-15:15,.08,17.5);
  box(console,6,.5,3,0,.25,0,black);box(console,5.3,.12,2.4,0,.56,0,rail);
  const lever=new THREE.Group();console.add(lever);lever.position.set(-1.4,.65,0);
  box(lever,.18,1.1,.18,0,.55,0,rail);cyl(lever,.32,.25,0,1.18,0,m);
  const lamp=cyl(console,.32,.14,1.45,.74,0,red);
  tracks[id]={plane,group,gate,arm,lever,lamp,marker};
 }
 // Seat the existing ownership puck on an unused tabletop quadrant, clear of both aircraft paths.
 const indicator=cyl(root,.75,.18,8,.09,8,cream);
 function update(s){
  for(const id of IDS){const t=s.tracks[id],o=tracks[id],p=position(id,t);
   o.group.position.set(p[0],0,p[1]);o.arm.rotation.z=s.owner===id?Math.PI*.49:0;
   o.lever.rotation.x=t.requested?-.56:.56;o.lamp.material=t.link&&t.requested?green:red;
   o.marker.visible=t.link; // sample indicator only; plane is labelled simulated ground truth
  }
  indicator.material=s.owner?tracks[s.owner].marker.material:cream;
 }
 let disposed=false;function dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const o of Object.values(tracks))o.plane.traverse(m=>{if(m.isMesh){m.geometry?.dispose();for(const p of [].concat(m.material||[]))if(!p.userData.keep)p.dispose();}});for(const g of ownGeo)g.dispose();for(const m of ownMat)m.dispose();}
 return {root,tracks,indicator,update,dispose};
}

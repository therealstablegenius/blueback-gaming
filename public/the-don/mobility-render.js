// Original low-poly fleet and fictional scenery; no maps or real aircraft systems.
import * as T from '../casino-floor/three.module.js';
import {buildCharacterRig} from './character-rig.js';
import {normalizeHumanScale,mountPlayerInCockpit,scaleVehicleVisuals,measureObject} from './PlayerScaleManager.js';
import {createSuitCharacter,setSeatedPose,updateSteeringPose,batchStaticCharacter,batchSeatedLowerBody} from './DonCharacterFactory.js';
import {HumanScaleCameraRig,CAMERA_PRESETS} from './HumanScaleCameraRig.js';
const mat=(color,roughness=.7,metalness=.2,emissive=0)=>new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?0.7:0});
const part=(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.rotation.set(rx,ry,rz);g.add(a);return a};
const box=(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(g,new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
const oval=(g,m,x,y,z,w,h,d)=>{const a=part(g,new T.SphereGeometry(1,12,8),m,x,y,z);a.scale.set(w,h,d);return a};
const tube=(g,m,x,y,z,r1,r2,l,rx=0,rz=0)=>part(g,new T.CylinderGeometry(r1,r2,l,10),m,x,y,z,rx,0,rz);
const loop=(g,m,x,y,z,r,t=.1,rx=0)=>part(g,new T.TorusGeometry(r,t,6,24),m,x,y,z,rx);
const wing=(g,m,x,y,z,w,d,sign=1)=>{const pts=new T.Shape();pts.moveTo(0,0);pts.lineTo(sign*w,-d*.65);pts.lineTo(sign*w*.8,-d);pts.lineTo(0,-d*.65);pts.closePath();const geo=new T.ExtrudeGeometry(pts,{depth:.12,bevelEnabled:false});geo.rotateX(-Math.PI/2);return part(g,geo,m,x,y,z)};
// Keep the original standard display mesh for Garden callers. Only mobility
// operations request the explicit higher/lower geometry tiers.
export function aircraft(c,detail='standard'){
 const detailed=detail==='detailed',reduced=detail==='reduced';
 const ellipsoid=(...args)=>{const [g,m,x,y,z,w,h,d]=args;
  const a=part(g,new T.SphereGeometry(1,detailed?24:reduced?8:12,detailed?14:reduced?5:8),m,x,y,z);a.scale.set(w,h,d);return a};
 const cylinder=(g,m,x,y,z,r1,r2,l,rx=0,rz=0)=>part(g,new T.CylinderGeometry(r1,r2,l,detailed?20:reduced?6:10),m,x,y,z,rx,0,rz);
 const duct=(g,m,x,y,z,r,t=.1,rx=0)=>part(g,new T.TorusGeometry(r,t,detailed?8:reduced?4:6,detailed?32:reduced?10:24),m,x,y,z,rx);
 const variant=detail!=='standard';
 const g=new T.Group(),shell=mat(c.paint,.45,.44),dark=mat(0x202f35,.78,.15),glass=mat(0x6ab2c9,.22,.35),light=mat(0x85e4d4,.4,.2,0x52cbb2);g.userData.spin=[];if(variant){glass.transparent=true;glass.opacity=.35;glass.depthWrite=false;}
 const spinner=(x,y,z,r)=>{const q=new T.Group();q.position.set(x,y,z);g.add(q);box(q,dark,0,0,0,r*2,.07,.14);box(q,light,0,0,0,.12,.07,r*2);g.userData.spin.push(q)};
 const wings=(w,d,y=0)=>{wing(g,shell,0,y,.4,w,d,1);wing(g,shell,0,y,.4,w,d,-1)};
 switch(c.style){
 case 'jet':case 'delta':case 'cargo':
  const cargo=c.style==='cargo',uncrewed=variant&&c.id==='kite',wide=variant&&c.id==='aster';
  ellipsoid(g,shell,0,0,0,cargo?1.1:wide?.85:uncrewed?.44:.65,uncrewed?.38:.6,cargo?3.7:uncrewed?1.95:3.1);
  ellipsoid(g,glass,0,uncrewed?.28:.48,uncrewed?-.6:-1.1,uncrewed?.24:.45,uncrewed?.15:.38,uncrewed?.36:.8).name='cockpit-canopy';
  wings(cargo?4.8:uncrewed?2.3:wide?3.6:c.style==='delta'?3.5:3.1,uncrewed?1.8:2.8,.05);
  for(const x of [-.8,.8]){
   ellipsoid(g,dark,x,-.1,uncrewed?.6:1.0,uncrewed?.18:.35,uncrewed?.18:.35,uncrewed?.55:1.15);
   box(g,shell,x,uncrewed?.35:.65,uncrewed?1.0:2.0,.18,uncrewed?.55:wide?1.45:1.2,uncrewed?.5:.85,0,0,x*.25);
   box(g,light,x,-.15,uncrewed?1.1:2.0,.18,.16,.1);
   if(detailed){box(g,dark,x,.13,.55,.28,.05,.85);box(g,light,Math.sign(x)*(cargo?3.3:uncrewed?1.6:2.1),.17,1.3,.18,.055,.42)}
  }
  break;
 case 'rotor':case 'tandem':
  ellipsoid(g,shell,0,0,-.2,1.25,.95,2.3);ellipsoid(g,glass,0,.2,-1.3,.95,.58,.85);box(g,shell,0,0,2.4,.45,.45,3.1);
  for(const x of [-.95,.95])box(g,dark,x,-1,0,.14,.14,3.2);
  spinner(0,1.05,c.style==='tandem'?-1:0,3);if(c.style==='tandem')spinner(0,1.1,1.6,2.7);else box(g,shell,0,.6,3.6,.18,1.1,.7);
  if(detailed){for(const x of [-1.14,1.14]){box(g,glass,x,.25,.05,.07,.44,.94);box(g,dark,x,-.28,.05,.09,.11,1.3);box(g,light,x,-.49,.25,.09,.13,.45)}}
  break;
 case 'wing':case 'glider':case 'canopy':
  ellipsoid(g,shell,0,0,0,.35,.45,1.45);wings(c.style==='glider'?3.5:2.3,c.style==='canopy'?2.3:1.6,c.style==='canopy'?.8:0);
  box(g,dark,0,-.45,0,.7,.4,.8);
  if(detailed){box(g,glass,0,.23,-.35,.38,.24,.4);for(const x of [-1.35,1.35])box(g,light,x,.11,.62,.20,.06,.36)}
  if(c.style==='canopy')for(const x of [-.7,.7])box(g,dark,x,.25,0,.08,1.1,.08);break;
 case 'bike':case 'sled':case 'board':case 'trike':
  ellipsoid(g,shell,0,0,0,.47,.32,1.5);box(g,dark,0,.3,.2,.45,.22,.6);
  for(const x of [-.75,.75]){ellipsoid(g,dark,x,-.05,.15,.3,.21,.95);box(g,light,x,-.05,1,.23,.14,.1)}
  if(c.style==='trike')ellipsoid(g,shell,0,-.24,-1.1,.36,.27,.36);if(c.style==='board')box(g,shell,0,-.28,0,1.65,.15,2.5);
  if(detailed){for(const x of [-.7,.7]){box(g,light,x,.15,-.22,.12,.06,.62);box(g,shell,x,.08,-.65,.40,.12,.29)}box(g,glass,0,.39,-.38,.38,.15,.29)}
  break;
 case 'pod':case 'ring':case 'twin':
  ellipsoid(g,shell,0,0,0,.8,.55,1.15);ellipsoid(g,glass,0,.42,-.25,.56,.36,.65);
  if(c.style==='ring'){duct(g,dark,0,0,0,1.55,.23,Math.PI/2);spinner(0,.12,0,1.3)}
  else for(const x of [-1.2,1.2]){duct(g,shell,x,.1,0,.65,.17,Math.PI/2);spinner(x,.12,0,.55)}
  if(detailed){for(const x of [-.38,.38])box(g,light,x,.46,.58,.12,.07,.34);box(g,dark,0,-.35,.35,.64,.14,.45)}
  break;
 case 'hover':
  ellipsoid(g,dark,0,-.23,0,1.7,.45,2.5);box(g,shell,0,.24,.1,2.7,.45,3.9);box(g,glass,0,.8,-.65,1.7,.65,1.2);
  for(const x of [-.85,.85]){duct(g,shell,x,1.05,1.4,.64,.17);box(g,light,x,1.05,1.43,.13,1.05,.12)}
  if(detailed){for(const x of [-1.25,1.25]){box(g,light,x,.53,-.32,.10,.10,2.05);box(g,dark,x,.72,.83,.12,.44,1.2)}}
  break;
 case 'kart':
  box(g,shell,0,.28,0,1.5,.42,2.6);box(g,dark,0,.65,.4,.8,.5,.8);
  for(const x of [-.91,.91])for(const z of [-.88,.88]){
   cylinder(g,dark,x,.2,z,.42,.42,.32,0,Math.PI/2);
   if(detailed)cylinder(g,shell,x+Math.sign(x)*.18,.2,z,.24,.24,.08,0,Math.PI/2);
  }
  // Stylized, fictional pulse prop; no real weapon dimensions, mechanics or aiming instructions.
  box(g,dark,0,1.01,-.2,.5,.28,.6);box(g,shell,0,1.04,-.75,.3,.22,.65);box(g,light,0,1.04,-1.08,.19,.13,.08);
  if(c.id==='shieldkart')box(g,shell,0,.8,-.7,1.35,.65,.13,0,0,0);
  if(detailed){for(const x of [-.69,.69])box(g,light,x,.37,-1.24,.24,.14,.08);box(g,dark,0,.55,.97,.78,.08,.49)}
  break;
 case 'sub':
  if(variant){ellipsoid(g,shell,0,0,.45,1.1,1.1,2.85);(()=>{const dome=part(g,new T.SphereGeometry(1,reduced?8:16,reduced?5:10),glass,0,0,-2.25);dome.scale.set(1.02,.95,1.05);dome.name='cockpit-dome'})()}else ellipsoid(g,shell,0,0,0,1.1,1,3.5);box(g,shell,0,1.05,.1,.75,.9,1.0);box(g,dark,0,1.7,.1,.14,.65,.14);
  for(const x of [-1.2,1.2]){box(g,shell,x,0,1.85,.85,.14,1.2);reduced?box(g,light,x*.6,-.1,-2.05,.22,.22,.18):ellipsoid(g,light,x*.6,-.1,-2.05,.17,.17,.12)}
  duct(g,dark,0,0,2.95,.62,.12);
  if(detailed){for(const x of [-.94,.94]){box(g,light,x,.31,-.25,.09,.13,2.15);box(g,dark,x,.36,1.25,.1,.35,.85)}box(g,glass,0,1.33,-.43,.50,.24,.07)}
  break;
 }
 return g;
}
export const vehicleModelBudget=root=>{
 let triangles=0,meshes=0;root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});
 return {triangles,meshes};
};
export function createVehicleLOD(c){
 const root=new T.Group(),high=aircraft(c,'detailed'),low=aircraft(c,'reduced');
 root.add(high,low);low.visible=false;
 const sizing=scaleVehicleVisuals(high,low,c);
 root.userData={high,low,sizing,level:'detailed',budgets:{detailed:vehicleModelBudget(high),reduced:vehicleModelBudget(low)}};
 return root;
}
export function setVehicleLOD(root,mode,distance){
 // Hysteresis prevents tier oscillation at the transition; explicit modes override distance.
 const data=root.userData;
 const level=mode==='detailed'||mode==='reduced'?mode:
  data.level==='detailed'?(distance>44?'reduced':'detailed'):(distance<36?'detailed':'reduced');
 data.high.visible=level==='detailed';data.low.visible=level==='reduced';data.level=level;
 return level;
}
export function mobilityQuality(mode,coarse,dpr){
 const preference=['auto','detailed','reduced'].includes(mode)?mode:'auto';
 const tier=preference==='auto'?(coarse?'reduced':'auto'):preference;
 return {preference,tier,pixelRatio:Math.min(Math.max(.5,Number.isFinite(dpr)&&dpr>0?dpr:1),tier==='reduced'?1:1.4)};
}
function animateVehicleLOD(root,time){
 // Drive both variants from the same simulation clock, preserving animated rotors on a tier switch.
 for(const mesh of [root.userData.high,root.userData.low])for(const rotor of mesh.userData.spin)rotor.rotation.y=time*9;
}


// Batch repeated *fictional* cavern scenery by geometry/material and adjacent
// section pairs. Local pair bounds preserve coarse frustum culling while
// sharing the same PBR materials, geometry and exact original transforms.
export function createCaveScenery(color){
 const root=new T.Group();
 const rock=mat(color,.92,.05),metal=mat(0x374b52,.6,.44),glow=mat(0x99eed8,.45,.2,0x65d5c6);
 const sphere=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry(1,1,1),column=new T.CylinderGeometry(1.5,2.3,31,10);
 const transform=new T.Object3D();
 const batch=(name,geo,material,placements)=>{
  const mesh=new T.InstancedMesh(geo,material,placements.length);mesh.name=name;
  for(let i=0;i<placements.length;i++){
   const [x,y,z,sx,sy,sz,rz=0]=placements[i];
   transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.rotation.set(0,0,rz);transform.updateMatrix();
   mesh.setMatrixAt(i,transform.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);
 };
 for(let start=0;start<10;start+=2){
  const rocks=[],beams=[],panels=[],columns=[];
  for(let i=start;i<start+2;i++){
   const z=-i*58-26;
   for(const sign of [-1,1]){
    rocks.push([sign*(63+(i%3)*4),20,z,24,29,35,sign*.12]);
    beams.push([sign*31,3,z,25,6,24]);panels.push([sign*31,6.2,z,18,.18,4]);
    for(let j=0;j<3;j++){beams.push([sign*(23+j*7),10,z-7,4,8,5]);panels.push([sign*(23+j*7),13,z-4.4,2.8,1.3,.15])}
    columns.push([sign*49,17,z,1,1,1]);
   }
   rocks.push([0,41,z,85,12,36,i%2?.07:-.07]);
   panels.push([0,34,z,30,.28,.45]);beams.push([0,.05,z,105,.12,1.2]);
  }
  batch('cave-rock-'+start,sphere,rock,rocks);
  batch('cave-structure-'+start,cube,metal,beams);
  batch('cave-light-'+start,cube,glow,panels);
  batch('cave-column-'+start,column,metal,columns);
 }
 root.userData.stats={instances:root.children.reduce((sum,m)=>sum+m.count,0),batches:root.children.length};
 return root;
}

// Full-size, articulated pilot in both quality tiers. Keep the existing sculpted
// rig in detail mode and the standalone procedural factory in Reduced mode.
export function attachPilot(root,c,don,reduced=false){
 if(c.id==='kite')return null; // uncrewed remote station
 const k=root.userData.sizing.factor,seat=new T.Group(),style=c.style;
 let y=.1,z=-1.1;
 if(c.kind==='land'){y=.65;z=.4}
 else if(c.kind==='sub'){y=-.5;z=-2.35}
 else if(c.kind==='surface'){y=.42;z=-.65}
 else if(style==='rotor'||style==='tandem'){y=.06;z=-1.25}
 else if(c.kind==='personal'){y=.25;z=.05}
 seat.position.set(0,y*k.y,z*k.z);root.add(seat);
 const standing=style==='board'||style==='wing'||style==='canopy';
 const pilot=reduced?createSuitCharacter({don,detail:'reduced'}):buildCharacterRig(don);
 // Detach the old handheld prop before measuring bounds or posing pilot hands.
 if(!reduced){const wrist=pilot.userData.arms?.[1]?.wrist;const prop=wrist?.children.find(o=>o.isGroup);if(prop)wrist.remove(prop)}
 if(standing){normalizeHumanScale(pilot);seat.add(pilot);pilot.rotation.y=Math.PI}
 else{mountPlayerInCockpit(pilot,seat,{pose:r=>setSeatedPose(r,true),forwardOffset:.05});if(reduced)batchSeatedLowerBody(pilot)}
 root.userData.pilot={model:pilot,seat,standing,height:pilot.userData.normalizedStandingHeight??1.82};
 return root.userData.pilot;
}
function launchReferences(world,c,reduced){
 if(c.kind!=='land')return;const root=new T.Group();world.add(root);
 const metal=mat(0x495c5e),yellow=mat(0xd6a74c),floor=-.3;
 // Human scale reference props outside the central launch path; no collision or course changes.
 for(const side of [-1,1]){
  const figure=createSuitCharacter({don:false,detail:'reduced'});figure.position.set(side*6,floor,-4.2);figure.rotation.y=side*Math.PI/2;root.add(figure);
  box(root,metal,side*7.6,floor+1.1,-8,.14,2.2,.14);box(root,metal,side*5.7,floor+1.1,-8,.14,2.2,.14);box(root,metal,side*6.65,floor+2.13,-8,2.04,.14,.20);
  box(root,yellow,side*9,floor+.5,-4,3,1,.12);
 }
 // 24 metre wide launch frame provides a visual tunnel reference without narrowing physics.
 box(root,metal,-12,floor+3,-12,.3,6,.5);box(root,metal,12,floor+3,-12,.3,6,.5);box(root,metal,0,floor+6,-12,24,.25,.5);batchStaticCharacter(root);
}
function dispose(root){const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))ms.add(m)});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());root.clear()}
export class MobilityRenderer{
 constructor(host,quality='auto'){
  this.quality=mobilityQuality(quality,matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:700px)').matches,devicePixelRatio);this.host=host;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(this.quality.pixelRatio);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;host.append(this.renderer.domElement);
  this.renderer.domElement.setAttribute('aria-label','3D fictional mobility simulation');this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(60,1,.1,2500);this.cameraRig=new HumanScaleCameraRig(this.camera);this.scene.add(this.camera);this.root=new T.Group();this.scene.add(this.root);this.station=new T.Group();this.camera.add(this.station);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.resize();
 }
 resize(){const w=Math.max(this.host.clientWidth,1),h=Math.max(this.host.clientHeight,1);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
 setup(s){
  dispose(this.root);dispose(this.station);this.cameraRig.reset();this.lastRenderTime=undefined;
  const cave=s.craft.kind==='land',sub=s.craft.kind==='sub',surf=s.craft.kind==='surface';
  const sky=cave?0x15232a:sub?0x123a4d:0x9bbed0;
  this.scene.background=new T.Color(sky);this.scene.fog=new T.Fog(sky,cave?35:sub?40:190,cave?340:sub?180:850);
  const hemi=new T.HemisphereLight(cave?0xa9c9cf:0xe8f1f6,cave?0x3c2d25:0x5a6956,cave?1.9:2.8);this.root.add(hemi);
  const sun=new T.DirectionalLight(sub?0x94cce0:0xffe2b7,2.3);sun.position.set(40,95,25);this.root.add(sun);this.sun=sun;
  const ground=mat(cave?0x504a40:sub?0x476b6b:surf?0x356d82:0x847e64,.86,.1);
  box(this.root,ground,0,sub?-67:-.8,-250,740,1,900);
  this.gateMeshes=[];const gateMat=mat(0xc3f7dc,.45,.15,0x57ad90);
  for(const g of s.gates){const ring=loop(this.root,gateMat,g.x,g.y,g.z,g.r,cave?.7:.52);this.gateMeshes.push(ring)}
  this.caveScenery=null;
  if(cave){
    this.caveScenery=createCaveScenery(s.cave.color);this.root.add(this.caveScenery);
  }else if(sub){
    const reef=mat(0x557b75,.84),light=mat(0x99dcea,.6,.1,0x71b7ca);
    for(let i=0;i<40;i++){const x=((i*47)%220)-110,z=-18-i*16;oval(this.root,reef,x,-59,z,5+(i%6),4+i%5,6);if(i%3===0)oval(this.root,light,x,-49-i%7,z,0.5,0.5,0.5)}
  }else{
    const terrain=mat(surf?0x7e9277:0x968b71,.95),cloud=mat(0xe0eef0,.9);
    for(let i=0;i<30;i++){const x=(i%2?1:-1)*(125+(i*37)%160),z=-i*29;const h=surf?8+i%5:15+(i*13)%45;part(this.root,new T.ConeGeometry(18+(i%6)*4,h,7),terrain,x,h*.5,z);}
    if(!surf)for(let i=0;i<16;i++){const x=((i*47)%320)-160;oval(this.root,cloud,x,104+((i*17)%35),-i*39-35,14+(i%4)*6,4,8)}
    if(surf){const wake=mat(0x8abbbd,.55);for(let i=0;i<26;i++)box(this.root,wake,(i*23)%140-70,.01,-i*25,12,.04,.2)}
  }
  this.player=createVehicleLOD(s.craft);this.wing=createVehicleLOD(s.craft);this.root.add(this.player,this.wing);
  attachPilot(this.player,s.craft,s.role==='don',this.quality.tier==='reduced');attachPilot(this.wing,s.craft,s.role==='ally',this.quality.tier==='reduced');launchReferences(this.root,s.craft,this.quality.tier==='reduced');
  const frame=mat(0x222e33,.55,.3),trim=mat(s.craft.paint,.55,.38),screen=mat(0x65bdb2,.45,.15,0x25967c);
  const open=s.craft.station==='open flight deck',remote=s.craft.station==='remote station';
  // Camera-local instrument shroud, canopy pillars and visible stick. Distinct station layouts follow the vehicle class.
  box(this.station,frame,0,-.64,-1.12,2.7,.35,.44,-.12);
  box(this.station,trim,0,-.45,-1.25,2.5,.075,.12);
  for(const x of [-.55,.55]){box(this.station,screen,x,-.57,-.85,.46,.18,.06,-.14);box(this.station,frame,x,-.35,-1.3,.53,.1,.08)}
  if(!open){for(const sign of [-1,1])box(this.station,frame,sign*1.16,.15,-1.45,.10,1.1,.12,0,0,sign*.22);box(this.station,trim,0,.68,-1.48,2.6,.09,.1)}
  if(remote||sub){box(this.station,frame,0,-.24,-1.23,1.1,.13,.08);for(const x of [-.38,0,.38])box(this.station,screen,x,-.25,-1.16,.25,.045,.02)}
  this.aux=loop(this.root,mat(0x9be9df,.45,.2,0x6ae1d3),0,0,0,5,.12);this.aux.visible=false;
  this.pulse=new T.Group();const pulseMat=mat(0x86d4dd,.4,.15,0x62d4df);for(let i=0;i<3;i++)oval(this.pulse,pulseMat,0,0,-i*1.4,.09,.09,.45);this.root.add(this.pulse);this.pulse.visible=false;
  this.render(s);
 }
 render(s){
  for(const [obj,p] of [[this.player,s.player],[this.wing,s.wing]]){const y=s.craft.kind==='land'?-.3-obj.userData.sizing.bounds.min.y:p.y;obj.position.set(p.x,y,p.z);obj.rotation.set(s.pitch*.5,0,s.bank*.7);animateVehicleLOD(obj,s.time)}
  const first=s.view==='station';this.player.visible=!first;this.station.visible=first;
  const kind=s.craft.kind,pilot=this.player.userData.pilot;
  for(const obj of [this.player,this.wing]){const p=obj.userData.pilot;if(p&&!p.standing)updateSteeringPose(p.model,-s.bank/.26,s.pitch/.18)}
  this.cameraRig.setMode(first?'cockpit':'chase');
  const dt=this.lastRenderTime===undefined?.016:Math.max(0,s.time-this.lastRenderTime);this.lastRenderTime=s.time;
  const floorY=this.player.userData.sizing.bounds.min.y;
  // Calibrate the station to the real seat/floor rather than a scaled hull origin.
  const preset=CAMERA_PRESETS[kind==='land'?'ground':kind]||CAMERA_PRESETS.air;
  const cockpitFloor=kind==='land'?floorY:pilot?pilot.seat.position.y-(pilot.standing?0:.53):floorY;
  const stationEye=new T.Vector3(0,cockpitFloor+(pilot?.standing?1.65:preset.eye),pilot?.seat.position.z??-.25);
  this.cameraRig.update(this.player,kind,dt,s.speed/s.craft.speed,{floorY,stationEye});
  for(const obj of [this.player,this.wing])setVehicleLOD(obj,this.quality.tier,obj.position.distanceTo(this.camera.position));
  for(let i=0;i<this.gateMeshes.length;i++)this.gateMeshes[i].visible=i>=s.gate;
  this.sun.intensity=s.lights?2.3:.65;this.pulse.visible=s.auxTime>0&&s.craft.kind==='land';this.pulse.position.set(s.player.x,s.player.y+1,s.player.z-5-(.8-s.auxTime)*8);this.aux.material.color.setHex(s.auxMode==='rescue'?0xf4bc7d:0x9be9df);this.aux.visible=s.auxTime>0&&s.craft.kind!=='land';this.aux.position.set(s.player.x,s.player.y,s.player.z-8);this.aux.scale.setScalar(1+(1-s.auxTime/.8)*2);
  this.renderer.render(this.scene,this.camera);
 }
 telemetry(){
  const describe=o=>({level:o.userData.level,visible:o.visible,...o.userData.budgets[o.userData.level],dimensionsM:{x:+o.userData.sizing.size.x.toFixed(2),y:+o.userData.sizing.size.y.toFixed(2),z:+o.userData.sizing.size.z.toFixed(2)},pilotHeightM:o.userData.pilot?+o.userData.pilot.height.toFixed(3):null,pilotMounted:!!o.userData.pilot,pilotPose:o.userData.pilot?{standing:o.userData.pilot.standing,steering:o.userData.pilot.model.userData.arms.map(a=>+a.shoulder.rotation.x.toFixed(3))}:null});
  return {quality:this.quality.preference,tier:this.quality.tier,pixelRatio:this.renderer.getPixelRatio(),player:describe(this.player),partner:describe(this.wing),camera:{fov:this.camera.fov,near:this.camera.near,mode:this.cameraRig.mode,offsetM:+this.camera.position.distanceTo(this.player.position).toFixed(2)},sceneTriangles:this.renderer.info.render.triangles,drawCalls:this.renderer.info.render.calls,caveScenery:this.caveScenery?{...this.caveScenery.userData.stats}:null};
 }
 close(){this.observer.disconnect();dispose(this.root);dispose(this.station);this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove()}
}

// Original Blueback arcade station art. These are fictional game-energy and
// movement indicators, not real cockpit, navigation or vehicle controls.
import * as T from '../casino-floor/three.module.js';

export function stationProfile(c){
 if(c.station==='remote station')return 'relay';
 if(c.kind==='sub')return 'deep';
 if(c.kind==='surface')return 'bridge';
 if(c.kind==='land'||c.kind==='ground')return 'rover';
 if(c.station==='open flight deck')return 'deck';
 if(c.style==='rotor'||c.style==='tandem')return 'lift';
 if(c.style==='cargo')return 'transport';
 return 'flight';
}

// Build only the requested detail tier. All parts share a small set of
// geometry and PBR materials owned by this scene. The central instrument bank
// remains camera-local so it cannot intercept world geometry or input.
export function createMobilityStation(c,detail='detailed'){
 const reduced=detail==='reduced',profile=stationProfile(c),root=new T.Group();
 root.name='original-station-'+profile;
 const material=(color,roughness=.65,metalness=.2,emissive=0)=>new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive ? .85 : 0});
 const shell=material(0x202f38,.55,.35),trim=material(c.paint,.42,.55),grip=material(0x31454d,.9,.03);
 const glass=material(0x122d36,.27,.3),pace=material(0xb6e8ff,.43,.15,0x58b7de),reserve=material(0x8ae9b3,.42,.15,0x43b87a);
 const cube=new T.BoxGeometry(1,1,1);let cylinder;
 const mount=(parent,g,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);parent.add(o);return o;
 };
 const box=(p,m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>mount(p,cube,m,x,y,z,w,h,d,rx,ry,rz);
 const tube=(p,m,x,y,z,r,h,rx=0,rz=0)=>mount(p,cylinder??=new T.CylinderGeometry(1,1,1,reduced?6:12),m,x,y,z,r,h,r,rx,0,rz);
 const open=c.station==='open flight deck'||c.station==='open bridge';
 // Wide peripheral body stays in the lower/outer camera margins, as before.
 box(root,shell,0,-.64,-1.12,2.7,.30,.44,-.12);
 box(root,trim,0,-.47,-1.26,2.48,.055,.12);
 for(const sign of [-1,1]){
  box(root,shell,sign*.62,-.54,-1.01,.52,.19,.11,-.12);
  if(!reduced)box(root,glass,sign*.62,-.52,-.93,.41,.12,.025,-.12);
  if(!open){
   box(root,shell,sign*1.16,.15,-1.45,.10,1.1,.12,0,0,sign*.22);
  }else if(!reduced){
   box(root,trim,sign*.88,-.37,-1.12,.08,.32,.08,0,0,sign*.18);
  }
 }
 if(!open)box(root,trim,0,.68,-1.48,2.6,.07,.10);

 // Compact twin indicators (power/reserve) sized for portrait as well as
 // landscape. The accessible HTML HUD retains the same numeric values.
 const bank=new T.Group();bank.name='arcade-indicators';bank.position.set(0,-.39,-1.28);root.add(bank);
 box(bank,shell,0,0,0,.53,.23,.09);
 box(bank,glass,0,0,.051,.48,.18,.019);
 const bar=(y,m)=>{
  box(bank,grip,0,y,.067,.37,.043,.012);
  const fill=box(bank,m,-.185,y,.08,.37,.027,.009);fill.name=m===pace?'power-fill':'reserve-fill';return fill;
 };
 const powerFill=bar(.039,pace),reserveFill=bar(-.039,reserve);
 if(!reduced){
  box(bank,trim,-.225,0,.073,.025,.14,.012);
  box(bank,trim,.225,0,.073,.025,.14,.012);
 }

 // Eight art profiles share the same fictional status contract but have
 // distinct grip/console silhouettes. This assembly moves with the game
 // bank/pitch; it does not control any real vehicle or add simulation logic.
 const motion=new T.Group();motion.name='arcade-motion-'+profile;
 motion.position.set(0,-.59,-.92);root.add(motion);
 const steer=(x=0)=>{
  tube(motion,trim,x,.075,0,.023,.14,-.16);
  tube(motion,grip,x,.15,.012,.045,.065,Math.PI/2);
 };
 if(profile==='flight'){steer();if(!reduced)box(motion,pace,0,.167,.045,.028,.021,.012)}
 else if(profile==='lift'){steer(-.18);steer(.18)}
 else if(profile==='transport'){
  box(motion,trim,0,.065,0,.10,.13,.08);
  box(motion,grip,0,.13,0,.34,.045,.052);
  for(const sign of [-1,1]){
   box(motion,grip,sign*.165,.195,0,.053,.17,.063,0,0,sign*.32);
   if(!reduced)box(motion,pace,sign*.16,.205,.037,.025,.043,.014);
  }
 }else if(profile==='rover'||profile==='deck'){
  const width=profile==='deck'?.44:.36;
  tube(motion,trim,0,.07,0,.028,.15,-.16);
  box(motion,grip,0,.154,0,width,.045,.055);
  for(const sign of [-1,1])box(motion,grip,sign*(width*.44),.188,0,.052,.11,.052,0,0,sign*.17);
  if(!reduced)box(motion,trim,0,.155,.035,.10,.063,.022);
 }else if(profile==='deep'){
  // Distinct enclosed survey station: two short sculpted control pods.
  for(const x of [-.15,.15]){
   tube(motion,trim,x,.075,0,.035,.14,-.20);
   if(reduced)box(motion,grip,x,.151,.008,.091,.07,.10);
   else tube(motion,grip,x,.157,.012,.056,.085,Math.PI/2);
  }
  if(!reduced)box(motion,reserve,0,.125,.037,.067,.028,.021);
 }else if(profile==='bridge'){
  // Compact fictional ring grip, flattened on reduced meshes.
  tube(motion,trim,0,.063,0,.026,.13,-.15);
  if(reduced){
   box(motion,grip,0,.164,0,.29,.06,.052);
   for(const sign of [-1,1])box(motion,grip,sign*.12,.195,0,.05,.10,.052);
  }else{
   const wheel=new T.TorusGeometry( .15,.022,6,18);
   mount(motion,wheel,grip,0,.18,0,1,1,1);
   box(motion,trim,0,.18,0,.25,.025,.025);
  }
 }else{
  // Remote survey relay / puzzle-console twin abstract paddles.
  for(const x of [-.13,.13]){
   box(motion,trim,x,.07,0,.085,.14,.085,-.2);
   box(motion,grip,x,.15,.015,.10,.046,.10);
  }
 }
 root.userData={profile,tier:reduced?'reduced':'detailed',bank,motion,powerFill,reserveFill};
 updateMobilityStation(root,{throttle:.55,energy:100,bank:0,pitch:0});
 return root;
}
const bounded=(value,min,max,fallback=0)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
export function updateMobilityStation(root,state){
 const {powerFill,reserveFill,motion}=root.userData;
 // Preserve left alignment and never allocate geometry/materials per frame.
 const fill=(mesh,fraction)=>{mesh.visible=fraction>0;mesh.scale.x=.37*Math.max(.001,fraction);mesh.position.x=-.185+mesh.scale.x/2};
 fill(powerFill,bounded(state.throttle,0,1));
 fill(reserveFill,bounded(state.energy,0,100)/100);
 motion.rotation.z=bounded(state.bank,-.26,.26)*1.2;
 motion.rotation.x=bounded(state.pitch,-.18,.18)*1.5;
}

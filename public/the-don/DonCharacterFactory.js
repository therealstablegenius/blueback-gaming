// Procedural fictional pilot. All dimensions in metres; no external avatar required.
import * as T from '../casino-floor/three.module.js';
import {normalizeHumanScale,TARGET_HUMAN_HEIGHT_M,measureObject} from './PlayerScaleManager.js';
export const HUMAN_HEIGHT=TARGET_HUMAN_HEIGHT_M;
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const mat=(color,roughness=.65)=>new T.MeshStandardMaterial({color,roughness});
const mesh=(p,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const clamp=v=>T.MathUtils.clamp(Number.isFinite(v)?v:0,-1,1);
// Batch static same-material pieces while retaining independent joint pivots.
// The meshes have no UV textures; position and normal are sufficient for PBR.
function batchMeshes(parent,meshes){
 if(meshes.length<2)return;
 parent.updateWorldMatrix(true,true);
 const inverse=parent.matrixWorld.clone().invert(),batches=new Map();
 for(const o of meshes){const ar=batches.get(o.material)||[];ar.push(o);batches.set(o.material,ar)}
 for(const [material,parts] of batches){
  if(parts.length<2)continue;
  const positions=[],normals=[];
  for(const o of parts){
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
   positions.push(...geo.getAttribute('position').array);normals.push(...geo.getAttribute('normal').array);
   geo.dispose();o.geometry.dispose();o.removeFromParent();
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.computeBoundingSphere();
  const o=new T.Mesh(geo,material);o.castShadow=o.receiveShadow=true;parent.add(o);
 }
}
export function batchStaticCharacter(root){
 const meshes=[],materials=new Map();root.traverse(o=>{if(o.isMesh){
  const m=o.material;
  if(m.isMeshStandardMaterial&&!m.map&&!m.normalMap&&!m.transparent){const key=[m.color.getHex(),m.roughness,m.metalness,m.emissive.getHex(),m.emissiveIntensity].join(':');if(materials.has(key)&&materials.get(key)!==m){o.material=materials.get(key);m.dispose()}else materials.set(key,m)}
  meshes.push(o)
 }});batchMeshes(root,meshes);return root;
}
// A vehicle-mounted pilot's legs stay seated; batch these only after final placement.
// Arm and head joints still animate independently. Generic factory characters stay fully articulated.
export function batchSeatedLowerBody(root){
 const pelvis=root.userData.pelvis;if(!pelvis||!root.userData.seated)return root;
 const parts=pelvis.children.filter(o=>o.isMesh);
 for(const l of root.userData.legs)l.hip.traverse(o=>{if(o.isMesh)parts.push(o)});
 batchMeshes(pelvis,parts);return root;
}
export function setSeatedPose(root,seated=true){
 const u=root.userData;u.seated=seated;
 for(const l of u.legs||[]){l.hip.rotation.x=seated?-Math.PI/2:0;l.knee.rotation.x=seated?Math.PI/2:0;l.ankle.rotation.x=0}
 for(const a of u.arms||[]){a.shoulder.rotation.set(seated?-.68:0,0,0);a.elbow.rotation.x=seated?-.85:0}
 if(u.head)u.head.rotation.set(0,0,0);
 return root;
}
// Compatible with both the lightweight procedural model and the existing detailed character rig.
export function updateSteeringPose(root,steer=0,pitch=0){
 const u=root.userData;if(!u.seated)return;
 const x=clamp(steer),y=clamp(pitch);
 for(const [i,a] of (u.arms||[]).entries()){
  const side=i?1:-1;
  a.shoulder.rotation.x=-.68+y*.22+side*x*.18;
  a.shoulder.rotation.z=-x*.12;
  a.elbow.rotation.x=-.85-y*.18-side*x*.1;
  if(a.wrist)a.wrist.rotation.x=y*.12;
 }
 if(u.head){u.head.rotation.y=-x*.25;u.head.rotation.x=y*.15}
}
export function createCharacter({suitColor=0x111827,shirtColor=0xf8fafc,tieColor=0xdc2626,skinColor=0xf1c27d,hairColor=0xd5ae61,seated=true,don=true,detail='detailed'}={}){
 const root=new T.Group();root.name='FullScaleDon_1_82m';
 const low=detail==='reduced',segments=low?8:18,rings=low?5:12;
 const cloth=mat(don?suitColor:0x48584d),shirt=mat(shirtColor,.5),tie=mat(tieColor,.4),skin=mat(don?skinColor:0xb78e70,.55),hair=mat(don?hairColor:0x352d26,.5),shoe=mat(0x090d16,.3),eye=mat(0x26323c,.35);
 const oval=(p,m,x,y,z,w,h,d,s=segments,r=rings)=>{const o=mesh(p,new T.SphereGeometry(1,s,r),m,x,y,z);o.scale.set(w,h,d);return o};
 const pelvis=group(root,0,.94,0);oval(pelvis,cloth,0,0,0,.183,.115,.125);
 const torso=group(pelvis,0,.31,0);oval(torso,cloth,0,0,0,.22,.31,.145);
 if(don){
  box(torso,shirt,0,.02,.137,.145,.43,.015);const kt=box(torso,tie,0,-.025,.151,.048,.35,.018);kt.rotation.z=.025;
  for(const s of [-1,1]){const lapel=box(torso,cloth,s*.093,.12,.132,.063,.245,.033);lapel.rotation.z=s*.29}
 }else{box(torso,shirt,0,.12,.145,.14,.085,.014);box(torso,cloth,0,-.1,.15,.28,.18,.05)}
 mesh(torso,new T.CylinderGeometry(.055,.065,.105,low?6:12),skin,0,.312,0);
 const head=group(torso,0,.46,0);
 oval(head,skin,0,0,0,.096,.123,.103);oval(head,skin,0,-.067,.025,.075,.065,.084);
 for(const s of [-1,1]){
  oval(head,skin,s*.097,-.014,-.01,.017,.034,.019,8,5);
  oval(head,skin,s*.035,.027,.091,.037,.016,.024,8,5);
  oval(head,eye,s*.035,.012,.096,.012,.008,.01,8,5);
 }
 oval(head,skin,0,-.007,.106,.021,.028,.039,8,5);
 oval(head,mat(0x9f5e52),0,-.065,.092,.037,.007,.013,8,5);
 oval(head,hair,0,.096,-.014,.104,.066,.107);
 for(let i=0;i<(low?2:5);i++){const h=oval(head,hair,-.045+i*.017,.116-i*.003,.044,.069,.031,.069,low?8:12,6);h.rotation.z=-.21;h.rotation.x=.19}
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const hip=group(pelvis,side*.108,-.045,0);oval(hip,cloth,0,-.198,0,.085,.225,.087);
  const knee=group(hip,0,-.41,0);oval(knee,cloth,0,-.188,0,.07,.215,.069);
  const ankle=group(knee,0,-.4,0);oval(ankle,shoe,0,-.035,.065,.077,.055,.141);legs.push({hip,knee,ankle});
  const shoulder=group(torso,side*.213,.186,0);oval(shoulder,cloth,0,-.143,0,.068,.17,.071);
  const elbow=group(shoulder,0,-.305,0);oval(elbow,cloth,0,-.132,0,.058,.154,.061);
  const wrist=group(elbow,0,-.278,0);oval(wrist,skin,0,-.045,.018,.047,.066,.036);arms.push({shoulder,elbow,wrist});
 }
 root.userData={...root.userData,head,torso,pelvis,arms,legs,seated:false,don};
 if(low){const groups=[];root.traverse(o=>{if(o.isGroup)groups.push(o)});for(const g of groups)batchMeshes(g,g.children.filter(o=>o.isMesh))}
 normalizeHumanScale(root);root.userData.normalizedStandingHeight=measureObject(root).size.y;
 // Pose only after standing normalization; seated bounds must not be scaled to 1.82 m.
 if(seated)setSeatedPose(root,true);
 return {mesh:root,updateSteering:(steer,pitch)=>updateSteeringPose(root,steer,pitch),setSeated:v=>setSeatedPose(root,v)};
}
export function createSuitCharacter(options={}){return createCharacter({...options,seated:options.seated??false}).mesh}
export const DonCharacterFactory={createCharacter,createSuitCharacter,HUMAN_HEIGHT,setSeatedPose,updateSteeringPose};

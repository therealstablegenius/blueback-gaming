import * as T from '../casino-floor/three.module.js';
const p=(eye,back,height,look,fov)=>Object.freeze({eye,back,height,look,fov});
export const CAMERA_PRESETS=Object.freeze({
 ground:p(1.22,6.8,2.6,8,60),sub:p(1.15,9.5,3.2,10,62),air:p(1.28,13.5,3.8,16,65),
 personal:p(1.18,7.5,2.8,10,62),surface:p(1.18,9,3.1,12,62)
});
const domain=v=>v==='land'?'ground':v;
export class HumanScaleCameraRig{
 constructor(camera){
  this.camera=camera;this.mode='chase';this.currentPos=new T.Vector3();this.currentLookAt=new T.Vector3();this.initialized=false;this.lastDomain='';
  camera.near=.1;camera.far=2500;camera.fov=62;camera.updateProjectionMatrix();
 }
 toggleView(){return this.setMode(this.mode==='chase'?'cockpit':'chase')}
 setMode(mode){const next=mode==='cockpit'||mode==='station'?'cockpit':'chase';if(next!==this.mode){this.mode=next;this.initialized=false}return this.mode}
 reset(){this.initialized=false;this.lastDomain=''}
 // Vehicles in this game face local -Z; positive local Z is behind.
 // Strip visual scaling from the pose: offsets always remain physical metres.
 update(vehicle,kind='air',dt=.016,paceRatio=0,{floorY=0,eyeZ=0,eyeHeight,stationEye}={}){
  const key=domain(kind),preset=CAMERA_PRESETS[key]||CAMERA_PRESETS.air;
  dt=T.MathUtils.clamp(Number.isFinite(dt)?dt:.016,0,.1);
  const ratio=T.MathUtils.clamp(Number.isFinite(paceRatio)?paceRatio:0,0,1);
  const snap=!this.initialized||this.lastDomain!==key;this.lastDomain=key;
  const targetFov=preset.fov+ratio*6;
  const fov=snap?targetFov:T.MathUtils.lerp(this.camera.fov,targetFov,1-Math.exp(-6*dt));
  if(Math.abs(this.camera.fov-fov)>.01){this.camera.fov=fov;this.camera.updateProjectionMatrix()}
  vehicle.updateWorldMatrix(true,false);
  const origin=vehicle.getWorldPosition(new T.Vector3()),q=vehicle.getWorldQuaternion(new T.Quaternion());
  const world=v=>v.applyQuaternion(q).add(origin);
  const up=new T.Vector3(0,1,0);
  if(this.mode==='cockpit'){
   const eye=stationEye?.clone()||new T.Vector3(0,floorY+(eyeHeight??preset.eye),eyeZ);
   const aim=eye.clone().add(new T.Vector3(0,0,-preset.look));
   this.currentPos.copy(world(eye));this.currentLookAt.copy(world(aim));up.applyQuaternion(q);
  }else{
   // Stable horizon: don't bank the chase camera with the vehicle.
   const behind=new T.Vector3(0,0,preset.back).applyQuaternion(q);behind.y=0;
   if(behind.lengthSq()<.0001)behind.set(0,0,preset.back);else behind.setLength(preset.back);
   const desiredPos=origin.clone().add(behind).add(new T.Vector3(0,preset.height,0));
   const desiredLook=origin.clone().add(new T.Vector3(0,.85,-Math.min(4,preset.look)).applyQuaternion(q));
   const a=snap?1:1-Math.exp(-10*dt);
   this.currentPos.lerp(desiredPos,a);this.currentLookAt.lerp(desiredLook,a);
  }
  this.camera.up.copy(up);this.camera.position.copy(this.currentPos);this.camera.lookAt(this.currentLookAt);this.initialized=true;
 }
}

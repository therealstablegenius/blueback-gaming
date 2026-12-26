// Visual units are metres. Simulation positions remain abstract arcade coordinates.
import * as THREE from '../casino-floor/three.module.js';
export const TARGET_HUMAN_HEIGHT_M=1.82;
export function measureObject(root){
 root.updateWorldMatrix(true,true);
 const b=new THREE.Box3().setFromObject(root);
 const size=b.getSize(new THREE.Vector3());
 return {box:b,size};
}
export function normalizeHumanScale(root,targetHeight=TARGET_HUMAN_HEIGHT_M){
 if(!root?.isObject3D||!Number.isFinite(targetHeight)||targetHeight<=0)return root;
 const {size}=measureObject(root);
 if(!Number.isFinite(size.y)||size.y<=.0001)return root;
 root.scale.multiplyScalar(targetHeight/size.y);
 const {box}=measureObject(root);
 // Convert the desired world-space y displacement to the root parent's coordinates.
 const delta=new THREE.Vector3(0,-box.min.y,0);
 if(root.parent){
  const origin=root.parent.worldToLocal(new THREE.Vector3(0,0,0));
  root.parent.worldToLocal(delta);delta.sub(origin);
 }
 root.position.add(delta);root.updateWorldMatrix(true,true);
 root.userData.normalizedStandingHeight=targetHeight;
 return root;
}
export function mountPlayerInCockpit(root,anchor,{seatedHeightOffset=-.48,forwardOffset=.05,pose}={}){
 if(!root?.isObject3D||!anchor?.isObject3D)return root;
 // Seat anchor may be nested inside an imported scaled craft; preserve metre offsets.
 const anchorScale=anchor.getWorldScale(new THREE.Vector3());
 if([anchorScale.x,anchorScale.y,anchorScale.z].some(v=>!Number.isFinite(v)||Math.abs(v)<1e-6))throw new RangeError('Cockpit anchor has invalid world scale');
 // Normalize detached, in standing pose, so a parent scale or seated bounds cannot shrink it.
 root.removeFromParent();if(root.userData.seated){for(const l of root.userData.legs||[]){l.hip.rotation.set(0,0,0);l.knee.rotation.set(0,0,0);l.ankle.rotation.set(0,0,0)}for(const a of root.userData.arms||[]){a.shoulder.rotation.set(0,0,0);a.elbow.rotation.set(0,0,0)}if(root.userData.head)root.userData.head.rotation.set(0,0,0);root.userData.seated=false}root.position.set(0,0,0);root.rotation.set(0,0,0);
 normalizeHumanScale(root);
 const measuredHeight=measureObject(root).size.y;
 const hip=root.userData?.legs?.[0]?.hip;
 let hipY=null;if(hip){root.updateWorldMatrix(true,true);hipY=hip.getWorldPosition(new THREE.Vector3()).y-root.position.y}
 if(typeof pose==='function')pose(root);root.userData.seated=typeof pose==='function';
 anchor.add(root);root.scale.divide(new THREE.Vector3(Math.abs(anchorScale.x),Math.abs(anchorScale.y),Math.abs(anchorScale.z)));root.position.set(0,hipY===null?seatedHeightOffset:-hipY,forwardOffset).divide(anchorScale);root.rotation.set(0,Math.PI,0);root.updateWorldMatrix(true,true);
 root.userData.normalizedStandingHeight=measuredHeight;
 return root;
}
export function visualLengthFor(c){
 if(c.kind==='land')return 4.6;
 if(c.id==='kite')return 5;
 if(c.style==='cargo')return 14;
 if(c.style==='rotor'||c.style==='tandem')return 11;
 if(c.kind==='air')return 11;
 if(c.kind==='surface')return 6.2;
 if(c.kind==='sub')return 6.5;
 return 3.5;
}
export function scaleVehicleVisuals(high,low,c){
 const {size}=measureObject(high);
 const z=visualLengthFor(c)/Math.max(.01,size.z);
 const factor=c.kind==='land'?new THREE.Vector3(2/Math.max(.01,size.x),1.75/Math.max(.01,size.y),z):c.kind==='sub'?new THREE.Vector3(1,1,z):new THREE.Vector3(z,z,z);
 for(const v of [high,low]){v.scale.copy(factor);const canopy=v.getObjectByName('cockpit-canopy');if(canopy&&c.id!=='kite'&&(c.style==='jet'||c.style==='delta'))canopy.scale.x=.55/factor.x;v.updateWorldMatrix(true,true)}
 const measured=measureObject(high);
 return {factor,bounds:measured.box,size:measured.size};
}
export const PlayerScaleManager={normalizeHumanScale,mountPlayerInCockpit,measureObject};

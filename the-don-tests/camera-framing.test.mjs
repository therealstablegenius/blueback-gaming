import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildCharacterRig,updateCharacterRig} from '../public/the-don/character-rig.js';
import {CAMERA_FOV,DEFAULT_GAMEPLAY_VIEW,gameplayFrame} from '../public/the-don/camera-framing.js';
function bounds(actor,camera){
 actor.updateMatrixWorld(true);const b=new T.Box3().setFromObject(actor),p=[];
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])p.push(new T.Vector3(x,y,z).project(camera));
 return {left:(Math.min(...p.map(v=>v.x))+1)/2,right:(Math.max(...p.map(v=>v.x))+1)/2,top:(1-Math.max(...p.map(v=>v.y)))/2,bottom:(1-Math.min(...p.map(v=>v.y)))/2};
}
function frame(player,ally,aspect,view){const f=gameplayFrame(player,ally,aspect,view),cam=new T.PerspectiveCamera(CAMERA_FOV,aspect,.1,240);cam.position.set(f.position.x,f.position.y,f.position.z);cam.lookAt(f.target.x,f.target.y,f.target.z);cam.updateMatrixWorld(true);return cam}
test('full-body default: nearby actual rigs framed head-to-foot at both roles and representative desktop/portrait ratios',()=>{
 assert.equal(DEFAULT_GAMEPLAY_VIEW,'full');const p={x:0,z:31,hp:100,heading:Math.PI},a={x:3,z:33,hp:100,heading:Math.PI};
 for(const aspect of [.5,.65,1,1.5,2.2]){
  const camera=frame(p,a,aspect,'full'),wide=frame(p,a,aspect,'wide');
  for(const [state,don] of [[p,true],[a,false],[p,false],[a,true]]){
   const rig=buildCharacterRig(don);updateCharacterRig(rig,state,0,true);
   const b=bounds(rig,camera),w=bounds(rig,wide);const height=b.bottom-b.top;
   assert.ok(b.left>=0&&b.right<=1&&b.top>=0&&b.bottom<=1,JSON.stringify({aspect,b}));
   assert.ok(height>=.2&&height>3*(w.bottom-w.top),JSON.stringify({aspect,b,w}));
  }
 }
});
test('wide camera keeps the existing map-like angle and distant/dead companion does not pull the close camera',()=>{
 const p={x:12,z:-5,hp:100},a={x:38,z:36,hp:100};
 assert.deepEqual(gameplayFrame(p,a,1.9,'wide'),{position:{x:12,y:39,z:22},target:{x:12,y:0,z:-11}});
 assert.deepEqual(gameplayFrame(p,a,.6),gameplayFrame(p,{...p,hp:0},.6));
 assert.deepEqual(gameplayFrame(p,{...p,x:15,hp:0},.6),gameplayFrame(p,{...p,hp:0},.6));
});

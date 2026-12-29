// Original Blueback mannequin reuses Dec 26 sweep geometry; indexed chair and patch model added.
import {COLS,ROWS,ZONES,zone,liftOffset,swivelAngle,TUFT_HEIGHTS,CUTTER_BOX_Y,CUTTER_BOX_HEIGHT,RING_TUBE,RING_Y,guardOriginOffset} from './barber-chair-core.js';
const TAU=Math.PI*2;
export function surface(T,theta,phi){
  const p=new T.Vector3(.64*Math.sin(phi)*Math.sin(theta),2.16+.83*Math.cos(phi),.63*Math.sin(phi)*Math.cos(theta));
  const normal=new T.Vector3(p.x/.64**2,(p.y-2.16)/.83**2,p.z/.63**2).normalize();
  return {p,normal};
}
export function angles(zone,f,row=.5){
  return zone===4?[(f-.5)*TAU,.08+.58*row]:[zone*Math.PI/2+(f-.5)*Math.PI/2,.67+(.83*row)];
}
export function clipPose(T,zone,position,row,grade=2){
  const [theta,phi]=angles(zone,position/100,(row+.5)/ROWS);
  const {p,normal}=surface(T,theta,phi);
  const tangent=new T.Vector3(Math.cos(theta),0,-Math.sin(theta));tangent.addScaledVector(normal,-tangent.dot(normal)).normalize();
  const third=new T.Vector3().crossVectors(tangent,normal).normalize();
  return {position:p.addScaledVector(normal,guardOriginOffset(grade)),quaternion:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(tangent,normal,third)),normal};
}
export function createBarberScene(T,{low=false}={}){
  const root=new T.Group(), pivot=new T.Group(), materials=[],geometries=[]; root.add(pivot);
  const mat=(color,roughness=.68,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness});materials.push(m);return m;};
  const mesh=(g,m,x,y,z,parent=pivot)=>{geometries.push(g);const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=!low;a.receiveShadow=!low;parent.add(a);return a;};
  const skin=mat(0xa87961,.77), dark=mat(0x242728), leather=mat(0x31454c,.56), steel=mat(0x949da6,.34,.82), cape=mat(0x647e85,.84), eye=mat(0x29242a),hairMat=mat(0x2a211d,.86), floorMat=mat(0x454a4e,.78);
  mesh(new T.CylinderGeometry(1.13,1.23,.15,48),dark,0,.075,0,root);
  mesh(new T.CylinderGeometry(.39,.39,.57,32),steel,0,.38,0,root);
  const ram=mesh(new T.CylinderGeometry(.22,.22,.78,24),steel,0,.48,0,pivot);
  mesh(new T.CylinderGeometry(.94,.86,.24,40),leather,0,.83,0);
  const back=mesh(new T.BoxGeometry(1.5,1.23,.23),leather,0,1.34,-.62);back.rotation.x=-.12;
  mesh(new T.CylinderGeometry(.23,.33,.5,32),skin,0,1.47,0);
  const capeMesh=mesh(new T.CylinderGeometry(.28,.81,.58,36),cape,0,1.18,0);
  for(const side of [-1,1]){mesh(new T.BoxGeometry(.17,.14,.8),leather,side*.97,1.16,.04);mesh(new T.BoxGeometry(.115,.47,.11),steel,side*.97,.94,.05);}
  const foot=mesh(new T.BoxGeometry(.65,.12,.56),dark,0,.37,.89);
  const head=mesh(new T.SphereGeometry(1,40,28),skin,0,2.16,0);head.scale.set(.64,.83,.63);
  for(const side of [-1,1]){
    const ear=mesh(new T.SphereGeometry(1,20,14),skin,.625*side,2.12,0);ear.scale.set(.14,.23,.11);
    const e=mesh(new T.SphereGeometry(1,16,12),eye,side*.23,2.14,.557);e.scale.set(.09,.036,.035);
  }
  const nose=mesh(new T.SphereGeometry(1,20,14),skin,0,1.99,.625);nose.scale.set(.105,.17,.13);
  const lip=mesh(new T.SphereGeometry(1,20,12),mat(0x83564d),0,1.79,.54);lip.scale.set(.17,.035,.03);
  mesh(new T.CylinderGeometry(2.2,2.2,.06,48),floorMat,0,-.05,0,root);
  mesh(new T.CylinderGeometry(.36,.43,.09,32),steel,1.55,.07,.43,root);
  mesh(new T.CylinderGeometry(.09,.13,1.02,24),steel,1.55,.59,.43,root);
  const tray=mesh(new T.BoxGeometry(.66,.1,.58),dark,1.55,1.13,.43,root);
  const samples=low?2:4, g=new T.ConeGeometry(low?.073:.052,1,5), hair=new T.InstancedMesh(g,hairMat,ZONES.length*ROWS*COLS*samples);
  geometries.push(g);hair.castShadow=!low;hair.receiveShadow=!low;hair.instanceMatrix.setUsage(T.DynamicDrawUsage);pivot.add(hair);
  const anchors=[];
  for(let z=0;z<ZONES.length;z++)for(let row=0;row<ROWS;row++)for(let cell=0;cell<COLS;cell++)for(let j=0;j<samples;j++){
    const f=(cell+((j%2)+.5)/2)/COLS, band=(row+(Math.floor(j/2)+.5)/(samples/2))/ROWS;
    const [theta,phi]=angles(z,f,band);anchors.push(surface(T,theta,phi));
    const k=anchors.length-1;hair.setColorAt(k,new T.Color().setRGB(.63+(k%7)*.045,.61+(k%5)*.045,.58+(k%3)*.06));
  }
  const clip=new T.Group();root.add(clip);
  const body=mesh(new T.BoxGeometry(.14,.34,.17),mat(0x234e59,.42,.2),0,.17,0,clip);
  mesh(new T.BoxGeometry(.22,.055,.20),steel,0,.015,0,clip);
  const cutter=mesh(new T.BoxGeometry(.19,CUTTER_BOX_HEIGHT,.19),dark,0,CUTTER_BOX_Y,0,clip);
  mesh(new T.SphereGeometry(.035,12,8),mat(0xd6be77,.36,.25),0,.23,.092,clip);
  const ring=mesh(new T.TorusGeometry(.15,RING_TUBE,6,32),mat(0xffd58a,.45),0,RING_Y,0,clip);ring.rotation.x=Math.PI/2;
  // Static parked pose: seat the visible tool envelope on its original tray,
  // centered in the tray footprint. The hidden engagement ring is not a support.
  // Calculate once in chair-root coordinates at construction, never in draw/sync.
  const parkRotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
  clip.quaternion.copy(parkRotation);clip.updateMatrixWorld(true);
  const bounds=new T.Box3(),partBounds=new T.Box3();
  for(const part of clip.children)if(part!==ring)bounds.union(partBounds.setFromObject(part,true));
  const trayTop=tray.position.y+tray.geometry.parameters.height/2;
  const parkPosition=new T.Vector3(tray.position.x-(bounds.min.x+bounds.max.x)/2,
    trayTop-bounds.min.y,tray.position.z-(bounds.min.z+bounds.max.z)/2);
  clip.position.copy(parkPosition);clip.updateMatrixWorld(true);
  // Original low-profile handle rest: two visible support contacts, not gravity simulation.
  const handleBounds=partBounds.setFromObject(body,true);
  const restHeight=handleBounds.min.y-trayTop;
  const restPad=mesh(new T.BoxGeometry(.12,restHeight,.19),leather,
    (handleBounds.min.x+handleBounds.max.x)/2,trayTop+restHeight/2,
    (handleBounds.min.z+handleBounds.max.z)/2,root);
  // Target row geometry is a 12-point guide anchored to the actual scalp.
  const guideGeom=new T.BufferGeometry();guideGeom.setAttribute('position',new T.BufferAttribute(new Float32Array(COLS*3),3));
  const guide=new T.Points(guideGeom,new T.PointsMaterial({color:0xe6bc67,size:.035,depthTest:true}));
  geometries.push(guideGeom);materials.push(guide.material);pivot.add(guide);
  const temp=new T.Object3D(),up=new T.Vector3(0,1,0),previous=new Int8Array(ZONES.length*ROWS*COLS).fill(-1);
  let disposed=false,lastZone=-1,lastRow=-1;
  function sync(s,grade=2){
    const z=zone(s);let dirty=false;
    pivot.position.y=liftOffset(s);pivot.rotation.y=swivelAngle(s);capeMesh.visible=s.cape;
    for(let i=0;i<previous.length;i++){
      const patch=i%(ROWS*COLS),zz=Math.floor(i/(ROWS*COLS)),value=s.values[zz][patch];
      if(previous[i]===value)continue;previous[i]=value;dirty=true;
      const height=TUFT_HEIGHTS[value];
      for(let k=i*samples;k<(i+1)*samples;k++){
        const a=anchors[k];temp.position.copy(a.p).addScaledVector(a.normal,height*.5);
        temp.quaternion.setFromUnitVectors(up,a.normal);temp.scale.set(1,height,1);temp.updateMatrix();hair.setMatrixAt(k,temp.matrix);
      }
    }
    if(dirty){hair.instanceMatrix.needsUpdate=true;hair.computeBoundingSphere();}
    if(lastZone!==z||lastRow!==s.row){
      const pos=guideGeom.attributes.position;
      for(let c=0;c<COLS;c++){
        const [theta,phi]=angles(z,(c+.5)/COLS,(s.row+.5)/ROWS);
        const a=surface(T,theta,phi);a.p.addScaledVector(a.normal,.16);
        pos.setXYZ(c,a.p.x,a.p.y,a.p.z);
      }
      pos.needsUpdate=true;guideGeom.computeBoundingSphere();lastZone=z;lastRow=s.row;
    }
    pivot.updateMatrixWorld(true);
    if(s.enabled){
      const pose=clipPose(T,z,s.position,s.row,grade);
      clip.position.copy(pivot.localToWorld(pose.position));clip.quaternion.copy(pivot.quaternion).multiply(pose.quaternion);
    }else{clip.position.copy(parkPosition);clip.quaternion.copy(parkRotation);}
    ring.visible=s.enabled;
  }
  function dispose(){if(disposed)return;disposed=true;for(const g of new Set(geometries))g.dispose();for(const m of new Set(materials))m.dispose();hair.dispose();}
  return {root,pivot,hair,clip,cutter,ring,anchors,guide,ram,foot,capeMesh,tray,restPad,sync,dispose,samples};
}

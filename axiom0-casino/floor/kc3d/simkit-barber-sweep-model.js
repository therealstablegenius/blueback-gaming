export const COUNT=12, MAX_DELTA=12;
export const ZONES=['Front','Right','Back','Left','Crown'];
export const PRESETS={contrast:[2,1,1,1,3],even:[2,2,2,2,2]};
export function initial(preset='contrast'){
  return {preset:Object.hasOwn(PRESETS,preset)?preset:'contrast',zone:0,position:0,ready:false,enabled:false,values:ZONES.map(()=>Array(COUNT).fill(3))};
}
export function prepare(s){s.ready=true;return s;}
export function power(s,on){s.enabled=Boolean(on)&&s.ready;return s;}
export function select(s,zone){
  if(Number.isInteger(zone)&&zone>=0&&zone<ZONES.length){s.zone=zone;s.position=0;s.enabled=false;}
  return s;
}
export function move(s,destination,grade){
  if(!Number.isFinite(destination)||destination<0||destination>100)return {changed:0,contact:false};
  const old=s.position;s.position=destination;
  const delta=Math.abs(destination-old);
  if(!s.enabled||!delta||delta>MAX_DELTA||![1,2,3].includes(grade))return {changed:0,contact:false};
  let changed=0,contact=false;
  for(let i=0;i<COUNT;i++){
    const center=(i+.5)*100/COUNT;
    if(center>=Math.min(old,destination)&&center<=Math.max(old,destination)){
      contact=true;
      if(s.values[s.zone][i]>grade){s.values[s.zone][i]=grade;changed++;}
    }
  }
  return {changed,contact};
}
export function summary(s,zone=s.zone){
  const target=PRESETS[s.preset][zone];
  return s.values[zone].reduce((a,n)=>{a[n===target?'match':n>target?'long':'short']++;return a;},{match:0,long:0,short:0,target});
}
export function allSummary(s){return s.values.reduce((a,_,i)=>{const b=summary(s,i);for(const k of ['match','long','short'])a[k]+=b[k];return a;},{match:0,long:0,short:0});}
const TAU=Math.PI*2;
export function surface(T,theta,phi){
  const p=new T.Vector3(.64*Math.sin(phi)*Math.sin(theta),2.16+.83*Math.cos(phi),.63*Math.sin(phi)*Math.cos(theta));
  const normal=new T.Vector3(p.x/.64**2,(p.y-2.16)/.83**2,p.z/.63**2).normalize();
  return {p,normal};
}
function angles(zone,f,row=.5){
  return zone===4?[(f-.5)*TAU,.08+.58*row]:[zone*Math.PI/2+(f-.5)*Math.PI/2,.67+(.83*row)];
}
export function clipPose(T,zone,position){
  const [theta,phi]=angles(zone,position/100);
  const {p,normal}=surface(T,theta,phi);
  const tangent=new T.Vector3(Math.cos(theta),0,-Math.sin(theta));tangent.addScaledVector(normal,-tangent.dot(normal)).normalize();
  const third=new T.Vector3().crossVectors(tangent,normal).normalize();
  return {position:p.addScaledVector(normal,.11),quaternion:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(tangent,normal,third)),normal};
}
export function createBarberScene(T,{low=false}={}){
  const root=new T.Group(), materials=[],geometries=[];
  const mat=(color,roughness=.68,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness});materials.push(m);return m;};
  const mesh=(g,m,x,y,z,parent=root)=>{geometries.push(g);const a=new T.Mesh(g,m);a.position.set(x,y,z);a.castShadow=!low;a.receiveShadow=!low;parent.add(a);return a;};
  const skin=mat(0xa87961,.77), dark=mat(0x242728), leather=mat(0x31454c,.56), steel=mat(0x949da6,.34,.82), cape=mat(0x647e85,.84), eye=mat(0x29242a),hairMat=mat(0x2a211d,.86), floorMat=mat(0x454a4e,.78);
  mesh(new T.CylinderGeometry(1.13,1.23,.15,48),dark,0,.075,0);
  mesh(new T.CylinderGeometry(.3,.39,.6,32),steel,0,.43,0);
  mesh(new T.CylinderGeometry(.94,.86,.24,40),leather,0,.83,0);
  const back=mesh(new T.BoxGeometry(1.5,1.23,.23),leather,0,1.34,-.62);back.rotation.x=-.12;
  mesh(new T.CylinderGeometry(.23,.33,.5,32),skin,0,1.47,0);
  mesh(new T.CylinderGeometry(.28,.81,.58,36),cape,0,1.18,0);
  const head=mesh(new T.SphereGeometry(1,40,28),skin,0,2.16,0);head.scale.set(.64,.83,.63);
  for(const side of [-1,1]){
    const ear=mesh(new T.SphereGeometry(1,20,14),skin,.625*side,2.12,0);ear.scale.set(.14,.23,.11);
    const e=mesh(new T.SphereGeometry(1,16,12),eye,side*.23,2.14,.557);e.scale.set(.09,.036,.035);
  }
  const nose=mesh(new T.SphereGeometry(1,20,14),skin,0,1.99,.625);nose.scale.set(.105,.17,.13);
  const lip=mesh(new T.SphereGeometry(1,20,12),mat(0x83564d),0,1.79,.54);lip.scale.set(.17,.035,.03);
  mesh(new T.CylinderGeometry(1.8,1.8,.06,48),floorMat,0,-.05,0);
  const samples=low?8:16, g=new T.ConeGeometry(low?.073:.052,1,5), hair=new T.InstancedMesh(g,hairMat,ZONES.length*COUNT*samples);
  geometries.push(g);hair.castShadow=!low;hair.receiveShadow=!low;hair.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(hair);
  const anchors=[];
  for(let zone=0;zone<ZONES.length;zone++)for(let cell=0;cell<COUNT;cell++)for(let j=0;j<samples;j++){
    const cols=2,rows=samples/cols;
    const seed=zone*131+cell*17+j*7, wobble=((seed%13)-6)/(low?15:30);
    const f=(cell+(j%cols+.5+wobble)/cols)/COUNT, row=(Math.floor(j/cols)+.5+wobble)/rows;
    const [theta,phi]=angles(zone,f,row);const anchor=surface(T,theta,phi);anchors.push(anchor);
    const k=anchors.length-1;hair.setColorAt(k,new T.Color().setRGB(.63+(k%7)*.045,.61+(k%5)*.045,.58+(k%3)*.06));
  }
  const clip=new T.Group();root.add(clip);
  const body=mesh(new T.BoxGeometry(.14,.34,.17),mat(0x234e59,.42,.2),0,.17,0,clip);
  mesh(new T.BoxGeometry(.22,.055,.20),steel,0,.015,0,clip);
  mesh(new T.BoxGeometry(.19,.03,.19),dark,0,-.02,0,clip);
  mesh(new T.SphereGeometry(.035,12,8),mat(0xd6be77,.36,.25),0,.23,.092,clip);
  const ring=mesh(new T.TorusGeometry(.15,.012,6,32),mat(0xffd58a,.45),0,-.085,0,clip);ring.rotation.x=Math.PI/2;
  const temp=new T.Object3D();let disposed=false;
  function sync(s){
    const lengths=[0,.038,.088,.15];
    for(let k=0;k<anchors.length;k++){
      const a=anchors[k],cell=Math.floor(k/samples)%COUNT,zone=Math.floor(k/(samples*COUNT)),height=lengths[s.values[zone][cell]];
      temp.position.copy(a.p).addScaledVector(a.normal,height*.48);
      temp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),a.normal);temp.scale.set(1,height,1);temp.updateMatrix();hair.setMatrixAt(k,temp.matrix);
    }
    hair.instanceMatrix.needsUpdate=true;hair.computeBoundingSphere();
    const pose=clipPose(T,s.zone,s.position);clip.position.copy(pose.position);clip.quaternion.copy(pose.quaternion);ring.visible=s.enabled;
  }
  function dispose(){if(disposed)return;disposed=true;for(const g of new Set(geometries))g.dispose();for(const m of new Set(materials))m.dispose();hair.dispose();}
  return {root,hair,clip,anchors,sync,dispose,samples};
}

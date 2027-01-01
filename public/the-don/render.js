import * as T from '../casino-floor/three.module.js';
import {SIZE,EXIT,rng,COMPANION_RECOVERY_RANGE} from './game-core.js';
import {buildCharacterRig,updateCharacterRig,clearRecordedArticulation,rigSnapshot} from './character-rig.js';
import {buildPalm} from './environment-palm.js';
import {createCrateFactory} from './environment-crate.js';
const TAU=Math.PI*2;
// The existing fictional arena surfaces are unchanged. Share their heights
// and footprint bounds with pickup and character presentation so cases,
// feet and civilian markers sit on the visible surface. Only presentation Y changes.
const FLOOR_Y=-.06,ROAD_Y=.005,ROAD_THICKNESS=.08;
const cityTheme=theme=>['port','city','island','fortress','river'].includes(theme);
// Optional footprint radius is only for existing horizontal presentation
// rings. A disk/rectangle intersection conservatively places their entire
// unchanged circle above the highest existing surface it can overlap.
const touchesRoad=(x,z,r)=>Math.max(0,Math.abs(x)-4.5)**2+Math.max(0,Math.abs(z)-51)**2<=r*r||
 Math.max(0,Math.abs(x)-51)**2+Math.max(0,Math.abs(z-8)-3.5)**2<=r*r;
const arenaGroundY=(ep,x,z,r=0)=>cityTheme(ep.theme)&&touchesRoad(x,z,r)
 ?ROAD_Y+ROAD_THICKNESS/2:FLOOR_Y;
const RING_CLEARANCE=.03;
const materials={};
const mat=(color,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const mesh=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o};
const box=(w,h,d,m,x=0,y=0,z=0)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);
const sphere=(r,m,x=0,y=0,z=0)=>mesh(new T.SphereGeometry(r,16,12),m,x,y,z);
const cylinder=(a,b,h,m,x=0,y=0,z=0)=>mesh(new T.CylinderGeometry(a,b,h,16),m,x,y,z);
function terrainTexture(seed,color){const r=rng(seed),c=document.createElement('canvas');c.width=c.height=256;const cx=c.getContext('2d');cx.fillStyle='#b4a48e';cx.fillRect(0,0,256,256);for(let i=0;i<9000;i++){let v=130+Math.floor(r()*75);cx.fillStyle='rgba('+v+','+(v-9)+','+(v-19)+',.35)';cx.fillRect(r()*256,r()*256,1+r()*3,1+r()*3)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(15,15);t.colorSpace=T.SRGBColorSpace;return t}
function drone(boss=false){const g=new T.Group(),metal=mat(boss?0x414559:0x4f5860,.35,.6),glow=new T.MeshStandardMaterial({color:0xffa26c,emissive:0xf35830,emissiveIntensity:1.5});if(boss){g.add(box(2.8,2.8,1.9,metal,0,2.25,0),box(3.6,.65,2.2,metal,0,3.3,0),box(1.25,.9,1.2,metal,0,4.13,0),box(.8,.22,.08,glow,0,4.25,.64));for(let i of [-1,1]){g.add(box(.7,2.2,.8,metal,i*1.9,2.0,0),box(.8,1.6,1.1,metal,i*.85,.87,0));}g.add(box(.75,.75,.12,glow,0,2.35,1.02))}
 else{g.add(box(1.22,.48,1.06,metal,0,1.45,0),box(.68,.16,.12,glow,0,1.45,.57));for(const i of [-1,1]){g.add(box(.94,.12,.15,metal,i*.82,1.47,0),cylinder(.31,.31,.12,metal,i*1.17,1.48,0),cylinder(.24,.24,.05,glow,i*1.17,1.39,0));}}return g}
function building(g,x,z,w,d,h,m,city=false){let b=box(w,h,d,m,x,h/2,z);g.add(b,box(w+.28,.23,d+.28,mat(0x958d76),x,h+.1,z));let windowMat=mat(city?0x45696e:0x323d3e,.25,.3);for(let f=1;f<h-1;f+=2.2)for(let j=-w/2+.9;j<w/2-.35;j+=1.55){g.add(box(.65,.82,.065,windowMat,x+j,f,z+d/2+.04));g.add(box(.65,.82,.065,windowMat,x+j,f,z-d/2-.04));}}
function rocks(g,x,z,r,h){let o=mesh(new T.DodecahedronGeometry(r,0),mat(0x8b765e),x,h*.5,z);o.scale.y=h/r;g.add(o)}
export class WorldRenderer{
 constructor(host){this.host=host;this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(48,1,.1,240);this.inspectionCamera=new T.PerspectiveCamera(38,1,.1,150);this.inspectionState=null;this.contextLost=false;this.gameplayView='close';this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.22;this.low=matchMedia('(pointer:coarse)').matches||new URLSearchParams(location.search).get('quality')==='low';this.renderer.shadowMap.enabled=!this.low;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.host.append(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','Fictional 3D campaign arena');this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(this.contextLost)return;this.contextLost=true;document.dispatchEvent(new Event('don-context-lost'))});this.world=new T.Group();this.scene.add(this.world);this.camTarget=new T.Vector3();this.camPosition=new T.Vector3();this.objects=new Map();this.pulseMeshes=[];this.resize=()=>{if(this.contextLost)return;let w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,this.low?1:1.5,Math.sqrt(1920*1080/(w*h))));this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.inspectionState)this.inspectDon(this.inspectionState);else if(this.player&&this.lastGameplayState){this.updateGameplayCamera(this.lastGameplayState,0,true);this.renderGameplay()}};this.observer=new ResizeObserver(this.resize);this.observer.observe(host);this.resize();this.ray=new T.Raycaster();this.plane=new T.Plane(new T.Vector3(0,1,0),0)}
 disposeGroup(g){g.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();if(o.geometry)o.geometry.dispose();if(o.material){let ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(m.map)m.map.dispose();m.dispose()}}});g.clear()}
 setup(ep,s){this.disposeGroup(this.world);this.world.clear();this.objects.clear();this.pulseMeshes=[];this.ep=ep;this.scene.background=new T.Color(ep.sky);this.scene.fog=new T.Fog(ep.sky,55,142);
 const ambient=new T.HemisphereLight(0xdce6ed,ep.ground,2.05);this.world.add(ambient);
 const sun=new T.DirectionalLight(ep.light,3.0);sun.position.set(-26,54,24);sun.castShadow=!this.low;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-54;sun.shadow.camera.right=54;sun.shadow.camera.top=54;sun.shadow.camera.bottom=-54;sun.shadow.bias=-.0003;this.world.add(sun);
 const r=rng(ep.id*1007),m=mat(ep.ground,.95),colorTexture=terrainTexture(ep.id,ep.ground);m.map=colorTexture;
 let floor=mesh(new T.PlaneGeometry(190,190),m,0,FLOOR_Y,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;this.world.add(floor);
 // Low-cost perimeter silhouettes differ by environment, never actual battle-site geometry.
 const city=cityTheme(ep.theme),walls=mat(city?0x8b8473:0x9e825e),road=mat(0x575f60,.95),lineM=mat(0xbaad79);
 if(city){this.world.add(box(9,ROAD_THICKNESS,102,road,0,ROAD_Y,0),box(102,ROAD_THICKNESS,7,road,0,ROAD_Y,8));for(let z=-46;z<45;z+=6)this.world.add(box(.18,.01,2.5,lineM,0,.06,z));}
 for(let i=0;i<(this.low?16:28);i++){const a=i/(this.low?16:28)*TAU;const dist=50+r()*13;const x=Math.cos(a)*dist,z=Math.sin(a)*dist;if(city){building(this.world,x,z,5+r()*8,5+r()*8,ep.theme==='city'?12+r()*28:5+r()*12,walls,ep.theme==='city')}else{rocks(this.world,x,z,4+r()*8,7+r()*11)}}
 if(['coast','island','port','river'].includes(ep.theme)){const water=mesh(new T.PlaneGeometry(60,190),new T.MeshStandardMaterial({color:0x416f79,roughness:.28,metalness:.2}),-68,-.025,0);water.rotation.x=-Math.PI/2;this.world.add(water)}
 // Props only outside the central objective corridor.
 const placeCrate=createCrateFactory({low:this.low});
 for(let i=0;i<18;i++){let x=(i%2?1:-1)*(29+r()*9),z=-30+r()*60;if(ep.theme==='dunes'||ep.theme==='mountain'||ep.theme==='canyon')rocks(this.world,x,z,1.2+r()*1.6,1.6+r()*2.6);else if(i%3===0)this.world.add(buildPalm({x,z,low:this.low}));else this.world.add(placeCrate({x,z}))}
 const ring=new T.Mesh(new T.RingGeometry(4.5,5,48),new T.MeshBasicMaterial({color:0x6ae8f4,side:T.DoubleSide,transparent:true,opacity:.9}));ring.rotation.x=-Math.PI/2;ring.position.set(EXIT.x,.08,EXIT.z);this.world.add(ring);this.exitRing=ring;
 const gate=new T.Group();gate.position.set(EXIT.x,0,EXIT.z);gate.add(box(.4,4,.4,mat(0x4c6161),-4,2,0),box(.4,4,.4,mat(0x4c6161),4,2,0),box(8.4,.35,.45,mat(0x4c6161),0,4,0),box(3.7,.23,.5,new T.MeshStandardMaterial({color:0x64daea,emissive:0x64daea,emissiveIntensity:.85}),0,3.7,0));this.world.add(gate);
 this.checkIn=null;this.dialogueContext=null;
 this.player=buildCharacterRig(s.mode==='don');this.ally=buildCharacterRig(s.mode==='ally');this.world.add(this.player,this.ally);
 // A hollow coral ring depicts the existing proximity threshold, independently
 // of the animated actor. It is recreated/disposed with the episode world.
 this.recoveryRing=new T.Mesh(new T.RingGeometry(COMPANION_RECOVERY_RANGE-.15,COMPANION_RECOVERY_RANGE,48),new T.MeshBasicMaterial({color:0xff9977,side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}));
 this.recoveryRing.rotation.x=-Math.PI/2;this.recoveryRing.visible=false;this.world.add(this.recoveryRing);
 const beacon=new T.Group();beacon.add(cylinder(.6,1.0,.7,mat(0x455b59),0,.35,0),cylinder(.12,.16,4,mat(0x6f857d),0,2,0),sphere(.4,new T.MeshStandardMaterial({color:0x7be6ad,emissive:0x53ad84,emissiveIntensity:1.8}),0,4.1,0));beacon.position.set(0,0,4);beacon.visible=ep.mode==='defend';this.world.add(beacon);this.beacon=beacon;
 this.shieldMesh=mesh(new T.SphereGeometry(1.95,20,16),new T.MeshBasicMaterial({color:0x79d7f2,transparent:true,opacity:.2,wireframe:true,depthWrite:false}));this.shieldMesh.visible=false;this.world.add(this.shieldMesh);
 this.update(s,.016,true);
 }
 marker(kind,id){
  // A civilian's rig is its world-space root; the interaction ring shares that
  // root, not the animated body, so it stays on the ground during the gait.
  // Stable game-core objective IDs are o0, o1, ...; only their presentation
  // phases differ. Unknown IDs keep the original default animation.
  const slot=/^o[0-9]+$/.test(id??'')?Number(id.slice(1)):0;
  const g=kind==='data'?new T.Group():buildCharacterRig(false,true,slot);
  if(kind==='data')g.add(box(.95,.65,.75,mat(0x485651),0,.325,0),box(.62,.18,.6,new T.MeshStandardMaterial({color:0xf0ce75,emissive:0xbf8c30,emissiveIntensity:1}),0,.715,0));
  const ring=new T.Mesh(new T.RingGeometry(1.2,1.35,30),new T.MeshBasicMaterial({color:0xf4d17d,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=RING_CLEARANCE;g.add(ring);g.userData.groundRing=ring;return g;
 }
 positionObjective(o,ob,dt,instant=false){
  const floor=arenaGroundY(this.ep,ob.x,ob.z),ring=o.userData.groundRing;
  // Keep the actor/case on its own floor; only its existing indicator lifts
  // over a raised road when the circle straddles that edge.
  ring.position.y=RING_CLEARANCE+(arenaGroundY(this.ep,ob.x,ob.z,ring.geometry.parameters.outerRadius)-floor);
  if(ob.kind==='data'){o.position.set(ob.x,floor,ob.z);return}
  // Movement is still owned by game-core. Use its measured displacement
  // and heading to animate rescue/escort participants, without inventing a
  // second navigation system or changing objective positions.
  updateCharacterRig(o,{x:ob.x,z:ob.z,heading:ob.heading??o.rotation.y,hp:100},dt,instant);
  o.position.y=floor;
 }
 objectiveSnapshot(){
  return this.lastGameplayState?.objects.map(ob=>{
   const o=this.objects.get(ob.id);
   const result={id:ob.id,kind:ob.kind,state:ob.state,x:ob.x,z:ob.z,heading:ob.heading??null,visible:!!o?.visible};
   if(o?.userData.civilian)result.rig=rigSnapshot(o);
   return result;
  })??[];
 }
 position(o,p,dt,instant=false){updateCharacterRig(o,p,dt,instant);o.position.y=arenaGroundY(this.ep,p.x,p.z)}
 setDialogueContext(context){this.dialogueContext=context||null}
 beginCheckIn(s){
  this.checkIn={time:s.time,player:{x:s.player.x,z:s.player.z}};
 }
 checkInPose(s){
  const start=this.checkIn;
  if(!start)return null;
  const elapsed=s.time-start.time,dx=s.player.x-s.ally.x,dz=s.player.z-s.ally.z;
  const playerTravel=Math.hypot(s.player.x-start.player.x,s.player.z-start.player.z);
  const distance=Math.hypot(dx,dz);
  // The gesture belongs to this exchange. Movement resumes the locomotion pose.
  if(elapsed>=2||s.status!=='playing'||s.ally.hp<=0||playerTravel>.45||distance>5){
   this.checkIn=null;
   return null;
  }
  // Let the companion finish its ordinary approach before turning in place.
  if(distance>3)return null;
  return {heading:distance>.1?Math.atan2(dx,dz):s.ally.heading,elapsed};
 }
 speechHeading(s){
  // Only an actual, current fictional speaking context may address a nearby
  // player. The rig independently suppresses facing while walking or hurt.
  if(!this.dialogueContext||s.status!=='playing'||s.ally.hp<35||s.player.hp<=0)return null;
  const dx=s.player.x-s.ally.x,dz=s.player.z-s.ally.z,range=Math.hypot(dx,dz);
  return range>.1&&range<=5?Math.atan2(dx,dz):null;
 }
 characterSnapshot(){return {player:rigSnapshot(this.player),ally:rigSnapshot(this.ally)}}
 // Fixed world heading preserves existing WASD/touch directions and pointer-to-ground aiming.
 // The close framing changes only the view; arena-unit positions and character sizes are untouched.
 updateGameplayCamera(s,dt,instant=false){
  let x=s.player.x,z=s.player.z,targetY=0,lead=6,height=39,back=27;
  if(this.gameplayView==='close'){
   const distance=Math.hypot(s.ally.x-x,s.ally.z-z);
   if(distance<8){const weight=.38*Math.min(1,Math.max(0,(8-distance)/3));x+=(s.ally.x-x)*weight;z+=(s.ally.z-z)*weight}
   // Portrait devices need more lateral room for both full-body companions.
   const portrait=Math.max(0,Math.min(1,(1-this.camera.aspect)/.48));
   targetY=1.1;lead=.85;height=7.7+portrait*2.2;back=8.8+portrait*2.0;
  }
  const target=new T.Vector3(x,targetY,z-lead),pos=new T.Vector3(x,height,z+back),blend=instant?1:1-Math.exp(-dt*5);
  this.camTarget.lerp(target,blend);this.camera.position.lerp(pos,blend);this.camera.lookAt(this.camTarget);this.camera.updateMatrixWorld();
 }
 setGameplayView(view,s){
  if(view!=='close'&&view!=='wide')return false;
  this.gameplayView=view;this.updateGameplayCamera(s,0,true);this.renderGameplay();return true;
 }
 cameraSnapshot(){
  const rect=this.renderer.domElement.getBoundingClientRect(),project=(actor,camera=this.camera)=>{
   const bounds=new T.Box3().setFromObject(actor,true),points=[];
   for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])points.push(new T.Vector3(x,y,z).project(camera));
   const lo=Math.min(...points.map(p=>p.y)),hi=Math.max(...points.map(p=>p.y)),left=Math.min(...points.map(p=>p.x)),right=Math.max(...points.map(p=>p.x));
   return {height:Math.round((hi-lo)*rect.height/2),onScreen:left>=-1&&right<=1&&lo>=-1&&hi<=1};
  };
  const result={view:this.gameplayView,player:project(this.player),ally:project(this.ally)};
  if(this.inspectionState){
   const actor=this.inspectionState.mode==='don'?this.player:this.ally;
   result.inspectionFace=project(actor.userData.head,this.inspectionCamera);
  }
  return result;
 }
 inspectDon(s){const actor=s.mode==='don'?this.player:this.ally;if(!actor.visible)return false;
  // Separate camera: inspection never changes pointer-to-ground mapping or gameplay pose.
  this.inspectionState=s;const camera=this.inspectionCamera;camera.aspect=this.camera.aspect;camera.updateProjectionMatrix();
  const front=new T.Vector3(.39,0,1).applyAxisAngle(new T.Vector3(0,1,0),actor.rotation.y).normalize();
  // Frame the scaled face and shoulders rather than magnifying the whole actor.
  const face=actor.userData.head.getWorldPosition(new T.Vector3());
  const portrait=Math.max(0,Math.min(1,(1-camera.aspect)/.55));
  camera.position.copy(face).addScaledVector(front,2.35+portrait*.35);camera.position.y=face.y+.05;
  camera.lookAt(face.x,face.y-.26,face.z);
  const other=actor===this.player?this.ally:this.player,wasVisible=other.visible;
  // The close-up is a presentation-only view; avoid occlusion by the other participant.
  other.visible=false;try{this.renderer.render(this.scene,camera)}finally{other.visible=wasVisible}return true}
 endInspection(){this.inspectionState=null}
 renderGameplay(){this.endInspection();this.renderer.render(this.scene,this.camera)}
 // No simulation step or camera update: only the paused recorded mouth pose.
 freezeNarrationPose(){if(clearRecordedArticulation(this.ally)&&!this.contextLost)this.renderGameplay()}
 entity(id,kind){let o=this.objects.get(id);if(!o){o=kind==='drone'||kind==='boss'?drone(kind==='boss'):this.marker(kind,id);this.objects.set(id,o);this.world.add(o)}return o}
 update(s,dt,instant=false,speechLevel=0){
 this.lastGameplayState=s;
 this.position(this.player,s.player,dt,instant);
 updateCharacterRig(this.ally,s.ally,dt,instant,this.checkInPose(s),this.dialogueContext,true,this.speechHeading(s),speechLevel);
 this.ally.position.y=arenaGroundY(this.ep,s.ally.x,s.ally.z);
 // Downed companions remain visible at their actual game-core position;
 // the recovery ring disappears only when they return to positive HP.
 this.ally.visible=true;
 this.recoveryRing.visible=s.ally.hp<=0;
 this.recoveryRing.position.set(s.ally.x,arenaGroundY(this.ep,s.ally.x,s.ally.z,COMPANION_RECOVERY_RANGE)+RING_CLEARANCE,s.ally.z);
 let used=new Set();for(const d of s.drones){if(d.hp<=0)continue;const o=this.entity(d.id,'drone');o.position.set(d.x,.15*Math.sin(s.time*3+d.z),d.z);o.rotation.y=d.heading||0;used.add(d.id)}
 if(s.boss?.hp>0){const o=this.entity('boss','boss');o.position.set(s.boss.x,0,s.boss.z);o.rotation.y=Math.atan2(s.player.x-s.boss.x,s.player.z-s.boss.z);used.add('boss')}
 for(const ob of s.objects){if(ob.state==='secured')continue;const o=this.entity(ob.id,ob.kind);this.positionObjective(o,ob,dt,instant);if(ob.kind==='data')o.rotation.y=s.time*.8;used.add(ob.id)}
 for(const [id,o] of this.objects)if(!used.has(id))o.visible=false;else o.visible=true;
 const all=[...s.shots.map(p=>[p,0x8feafa]),...s.enemyShots.map(p=>[p,0xff9868])];while(this.pulseMeshes.length<all.length){const o=mesh(new T.SphereGeometry(.15,6,5),new T.MeshBasicMaterial({color:0x8feafa}));o.castShadow=false;this.world.add(o);this.pulseMeshes.push(o)}this.pulseMeshes.forEach((o,i)=>{o.visible=i<all.length;if(o.visible){const [p,color]=all[i];o.position.set(p.x,.85,p.z);o.material.color.setHex(color)}});
 this.shieldMesh.visible=s.shieldActive>0;this.shieldMesh.position.set(s.player.x,1.1,s.player.z);this.exitRing.material.opacity=s.extraction?.95:.34;this.exitRing.scale.setScalar(s.extraction?1+.04*Math.sin(s.time*6):1);this.beacon.visible=s.episode.mode==='defend';
 this.updateGameplayCamera(s,dt,instant);
 this.renderer.render(this.scene,this.camera);
 }
 groundPoint(x,y){const r=this.renderer.domElement.getBoundingClientRect(),p=new T.Vector2((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);this.ray.setFromCamera(p,this.camera);const v=new T.Vector3();return this.ray.ray.intersectPlane(this.plane,v)?{x:v.x,z:v.z}:null}
}



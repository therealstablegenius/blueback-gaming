import * as THREE from '../three.module.js';
import {createTelemetry} from './telemetry.js';

// All geometry is original procedural classroom art. Coordinates: +Z forward, +Y up,
// +X driver's left. The rig's scene transform is owned by the caller.
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const colors={shell:0x26343e,dash:0x435460,trim:0x1b242b,steel:0x64727a,seat:0x263743,hood:0x245575};
export const CAB_SCREEN_NAMES=['ClusterScreen','CenterScreen','LidarScreen','TelemetryScreen','DiagnosticScreen','WindshieldHUD'];
export function createDevCab(){
 const group=new THREE.Group();group.name='SemiCabDevKit';
 const materials=new Set(),geometries=new Set(),textures=new Set(),targets=[];
 const mat=(color,roughness=.68,metalness=.1)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.add(m);return m};
 const shell=mat(colors.shell),dash=mat(colors.dash,.78),trim=mat(colors.trim,.7),steel=mat(colors.steel,.35,.55),seat=mat(colors.seat,.9),hood=mat(colors.hood,.42,.35);
 function mesh(parent,geometry,material,x,y,z){geometries.add(geometry);const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m}
 function box(parent,x,y,z,w,h,d,m){return mesh(parent,new THREE.BoxGeometry(w,h,d),m,x,y,z)}
 function panel(name,w,h,x,y,z,rotation=0,transparent=false){
  const c=document.createElement('canvas');c.width=512;c.height=name==='ClusterScreen'?192:288;
  const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.add(tex);tex.minFilter=THREE.LinearFilter;
  const panel=new THREE.Group();panel.name=name;panel.position.set(x,y,z);panel.rotation.y=Math.PI+rotation;group.add(panel);
  if(!transparent){box(panel,0,0,-.035,w+.045,h+.045,.065,trim);box(panel,0,0,-.07,w+.012,h+.012,.015,steel);}
  const m=new THREE.MeshBasicMaterial({map:tex,transparent,opacity:transparent?.98:1,depthWrite:!transparent,toneMapped:false});materials.add(m);
  const surface=mesh(panel,new THREE.PlaneGeometry(w,h),m,0,0,.001);if(transparent)surface.renderOrder=20;
  return {canvas:c,ctx,tex,panel};
 }
 // Shell, two-tone dash, raised binnacle and hood, vents, passenger seat, console.
 box(group,0,1.45,4.9,1.73,.72,1.57,hood);box(group,0,1.91,3.90,2.22,.46,.64,shell);
 box(group,0,2.15,3.75,2.20,.13,.68,dash);box(group,.52,2.23,3.61,.78,.18,.23,trim);
 for(const x of [-1.13,1.13]){box(group,x,2.77,4.10,.09,1.35,.12,shell);box(group,x,2.02,2.86,.13,.34,2.38,dash);box(group,x,1.82,2.86,.12,.22,2.38,trim);box(group,x,2.20,2.8,.13,.09,.35,steel);}
 box(group,0,3.43,2.95,2.40,.13,2.42,shell);
 box(group,0,1.36,2.75,2.38,.14,2.65,trim);
 box(group,0,1.46,2.48,1.88,.04,1.52,dash);
 box(group,-.61,1.59,2.53,.68,.19,.67,seat);box(group,-.61,1.91,2.2,.69,.66,.17,seat);
 box(group,-.05,1.75,2.85,.28,.2,.68,dash);
 for(const x of [-.18,.17,.91]){box(group,x,2.12,3.39,.16,.08,.025,trim);for(let i=0;i<4;i++)box(group,x,2.09+i*.017,3.372,.13,.005,.007,steel);}
 for(let i=0;i<6;i++)box(group,-.08+i*.075,1.98,3.34,.047,.055,.028,i===3?steel:trim);
 const wheel=new THREE.Group();wheel.name='SteeringWheel';wheel.position.set(.55,2.23,3.07);wheel.rotation.x=-.34;group.add(wheel);
 mesh(wheel,new THREE.TorusGeometry(.255,.032,12,44),trim,0,0,0);
 box(wheel,0,0,0,.45,.062,.045,steel);box(wheel,0,-.115,0,.07,.23,.045,steel);
 const hub=mesh(wheel,new THREE.CylinderGeometry(.092,.102,.06,24),trim,0,0,-.02);hub.rotation.x=Math.PI/2;
 box(group,.55,2.12,3.35,.12,.11,.45,steel);
 const cluster=panel('ClusterScreen',.64,.24,.55,2.43,3.52);
 const center=panel('CenterScreen',.37,.22,-.08,2.29,3.42,-.10);
 // Stacked passenger-side engineering monitors; angled toward the driving position.
 const lidar=panel('LidarScreen',.55,.31,-.68,2.96,3.75,-.26);
 const telem=panel('TelemetryScreen',.55,.31,-.68,2.60,3.75,-.26);
 const diag=panel('DiagnosticScreen',.55,.31,-.68,2.24,3.75,-.26);
 box(group,-.68,2.57,3.85,.07,.96,.07,steel);
 const hud=panel('WindshieldHUD',.92,.50,.41,2.88,4.04,0,true);
 // Render-target mirrors, rear-view scene only; no fake image movement.
 const mirrors=[-1,1].map(side=>{
  const x=side*1.42, y=2.75,z=3.96;
  box(group,side*1.26,y,z,.39,.055,.055,steel);
  const rt=new THREE.WebGLRenderTarget(160,224,{depthBuffer:true});rt.texture.colorSpace=THREE.LinearSRGBColorSpace;rt.texture.repeat.x=-1;rt.texture.offset.x=1;targets.push(rt);
  const m=new THREE.MeshBasicMaterial({map:rt.texture,toneMapped:false});materials.add(m);
  const frame=new THREE.Group();frame.name=side>0?'LeftMirror':'RightMirror';frame.position.set(x,y,z);frame.rotation.y=Math.PI;group.add(frame);
  box(frame,0,0,-.035,.35,.47,.075,trim);mesh(frame,new THREE.PlaneGeometry(.30,.42),m,0,0,.008);
  const camera=new THREE.PerspectiveCamera(64,160/224,.08,160);camera.name=frame.name+'Camera';
  return{rt,camera,side,origin:V(x,y,z),target:V(side*3.8,2.1,-21)};
 });
 let mirrorAt=-Infinity, mirrorFrames=0, nextMirror=0;const data=createTelemetry();
 function bg(p,title){
  const{ctx:g,canvas:c}=p;g.clearRect(0,0,c.width,c.height);g.fillStyle='#07121c';g.fillRect(0,0,c.width,c.height);
  g.fillStyle='#112d3b';g.fillRect(0,0,c.width,42);g.font='bold 22px monospace';g.textAlign='left';g.fillStyle='#d6f1f4';g.fillText(title,14,28);return g;
 }
 function text(g,s,x,y,size=24,color='#d1e3eb'){g.font=size+'px monospace';g.fillStyle=color;g.textAlign='left';g.fillText(s,x,y);}
 function draw(s){
  let g=bg(cluster,'TRUTH LOGISTICS  /  SIM');text(g,Math.round(s.mph)+' MPH',22,119,70,'#5fe7d1');text(g,'I-70 '+s.direction+'  ·  '+s.trailers+' TRAILER(S)',20,164,21);
  g=bg(center,'ROUTE STATE');text(g,'MILE '+s.mile.toFixed(2),20,105,43,'#f4cf81');text(g,s.direction+'  /  '+s.phase.toUpperCase(),20,167,26);text(g,'OFFLINE SIMULATION',20,243,20,'#9eb5c1');
  g=bg(lidar,'SIM PERCEPTION  /  SCHEMATIC');
  g.strokeStyle='#5cceba';g.lineWidth=3;g.beginPath();g.moveTo(110,248);g.lineTo(200,66);g.moveTo(402,248);g.lineTo(312,66);g.stroke();
  const lane=THREE.MathUtils.clamp((s.lane-13.05)*22,-115,115);g.fillStyle='#f4cf81';g.fillRect(244+lane,210,24,37);g.strokeStyle='#f4cf81';g.strokeRect(224+lane,200,64,57);
  text(g,'LANE '+s.lane.toFixed(2)+' m',16,66,19);text(g,'NO SENSOR / OBJECT DETECTION',15,278,18,'#a8bbc6');
  g=bg(telem,'SIM TELEMETRY  /  10 Hz');
  const history=data.history,gx=18,gy=202,gw=476,gh=140;g.strokeStyle='#284859';g.lineWidth=1;
  for(let i=0;i<4;i++){g.beginPath();g.moveTo(gx,gy-i*gh/3);g.lineTo(gx+gw,gy-i*gh/3);g.stroke();}
  for(const [key,scale,color,offset] of [['mph',85,'#55e5ce',0],['steer',2,'#f1ba65',.5],['acceleration',12,'#7eabf9',.5]]){
   g.beginPath();g.strokeStyle=color;g.lineWidth=3;history.forEach((a,i)=>{const x=gx+i*gw/59,y=gy-THREE.MathUtils.clamp(a[key]/scale+offset,0,1)*gh;i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();
  }
  text(g,'SPEED '+s.mph.toFixed(1),15,231,20,'#55e5ce');text(g,'STEER '+s.steer.toFixed(2),15,259,20,'#f1ba65');text(g,'ACCEL '+s.acceleration.toFixed(1),248,259,20,'#7eabf9');
  g=bg(diag,'ARTICULATION  /  SIM');
  g.strokeStyle='#58ad9d';g.lineWidth=4;for(let i=0;i<s.trailers;i++){const x=20+i*158;g.strokeRect(x,76,130,64);text(g,'T'+(i+1),x+20,119,26);}
  text(g,'JOINT '+s.articulation.toFixed(1)+' deg',18,185,26,'#f4cf81');text(g,'AIR / CAN NOT CONNECTED',18,250,22,'#99abb5');
  g=hud.ctx;g.clearRect(0,0,512,288);g.strokeStyle='#69f4bd';g.lineWidth=5;g.beginPath();g.moveTo(154,270);g.lineTo(230,143);g.moveTo(358,270);g.lineTo(282,143);g.stroke();text(g,Math.round(s.mph)+' MPH',16,102,34,'#69f4bd');text(g,'SIM HUD',16,130,20,'#69f4bd');
  for(const p of [cluster,center,lidar,telem,diag,hud])p.tex.needsUpdate=true;
 }
 return {group,wheel,mirrors,data,get mirrorFrames(){return mirrorFrames},
  update(run){wheel.rotation.z=-THREE.MathUtils.clamp(Number(run.steer)||0,-1,1)*.8;if(data.update(run))draw(data.current);},
  renderMirrors(renderer,scene,now,lowPower=false){
   if(!group.visible||now-mirrorAt<(lowPower?260:170))return false;
   mirrorAt=now;group.updateWorldMatrix(true,false);
   const old=renderer.getRenderTarget(),visible=group.visible,previousAutoClear=renderer.autoClear;
   try{group.visible=false;renderer.autoClear=true;
    const m=mirrors[nextMirror];nextMirror=1-nextMirror;
    m.camera.position.copy(group.localToWorld(m.origin.clone()));m.camera.lookAt(group.localToWorld(m.target.clone()));renderer.setRenderTarget(m.rt);renderer.render(scene,m.camera);
    mirrorFrames++;return true;
   }finally{renderer.setRenderTarget(old);renderer.autoClear=previousAutoClear;group.visible=visible;}
  },
  resetMirrors(){mirrorAt=-Infinity;nextMirror=0;},
  dispose(){group.removeFromParent();for(const t of targets)t.dispose();for(const t of textures)t.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
 };
}

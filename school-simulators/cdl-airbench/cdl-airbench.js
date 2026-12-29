import * as THREE from './three.module.js';
import {initial,tick,clock,balance,ACTUATOR,actuatorPose,feedGeometry,feedWitness} from './cdl-airbench-model.js';
const $=id=>document.getElementById(id);const all=s=>Array.from(document.querySelectorAll(s));
let state=initial(),cmd={pedal:0,supply:false,fault:-1},paused=false,disposed=false,view='overview';const accumulator=clock();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');paused=reduced.matches;let renderer,contextLost=false;
const percent=x=>Math.round(x*100)+'%';let renders=0,frames=[],lastFrame=0;

try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}
catch { $('fallback').textContent='3D WebGL is unavailable. No equipment animation can be verified on this device.';all('button,input').forEach(x=>x.disabled=true); }
if(renderer){
 const stage=$('stage');renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;stage.append(renderer.domElement);$('fallback').hidden=true;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x1b2933);scene.fog=new THREE.Fog(0x1b2933,18,36);
 const camera=new THREE.PerspectiveCamera(42,1,.1,50);
 scene.add(new THREE.HemisphereLight(0xc1d9ee,0x283139,2.1));
 const key=new THREE.DirectionalLight(0xffedcf,3.0);key.position.set(-4,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:18});key.shadow.normalBias=.025;scene.add(key);
 const fill=new THREE.DirectionalLight(0x9ad6ff,1.4);fill.position.set(5,3,-4);scene.add(fill);
 const mats=new Set(),geos=new Set(),targets=[];const mat=(color,metalness=.15,roughness=.55)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});mats.add(m);return m};
 const steel=mat(0x82929a,.7,.36),dark=mat(0x263741,.5,.49),rubber=mat(0x20272b,.04,.78),bench=mat(0x2a424a,.5,.5),bright=mat(0xb9c5c9,.73,.32),cyan=mat(0x248d9c,.38,.44),amber=mat(0xc28339,.4,.45),floor=mat(0x23343e,.05,.93),red=mat(0xb94139,.15,.5);
 function mesh(g,m,parent=scene,x=0,y=0,z=0){geos.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 const box=(w,h,d,m,p,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,p,x,y,z);
 const cyl=(r,l,m,p,x,y,z,r2=r)=>mesh(new THREE.CylinderGeometry(r,r2,l,32),m,p,x,y,z);
 const tube=(pts,r,m,p=scene)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a=>new THREE.Vector3(...a))),48,r,10,false),m,p);
 const floorMesh=box(32,.1,32,floor,scene,0,-.15,0);floorMesh.castShadow=false;
 box(7.3,.18,3.6,bench,scene,0,.85,0);for(const x of [-3.25,3.25])for(const z of [-1.4,1.4])box(.2,.8,.2,dark,scene,x,.4,z);for(const z of [-1.43,1.43])box(6.7,.12,.12,steel,scene,0,.28,z);
 const back=box(7.1,.12,.15,bright,scene,0,1.03,-1.65);
 function label(txt,color= '#e2edf1'){
  const c=document.createElement('canvas');c.width=384;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#182b34';ctx.fillRect(0,0,384,96);ctx.strokeStyle='#6b929e';ctx.lineWidth=4;ctx.strokeRect(3,3,378,90);ctx.fillStyle=color;ctx.font='bold 36px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,192,48);
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const sm=new THREE.SpriteMaterial({map:texture,depthTest:false});const s=new THREE.Sprite(sm);s.scale.set(1.29,.323,1);scene.add(s);return {s,texture,sm};
 }
 const labels=[];
 function mark(txt,x,y,z,color){let l=label(txt,color);l.s.position.set(x,y,z);labels.push(l);l.s.userData.label=txt;return l.s;}
 const circuit=[],aSpec=ACTUATOR;
 const pin=(p,x,y,z,length)=>{const o=cyl(.022,length,bright,p,x,y,z);o.rotation.x=Math.PI/2;return o;};
 const barPose=(o,x1,y1,x2,y2)=>{o.position.x=(x1+x2)/2;o.position.y=(y1+y2)/2;o.rotation.z=Math.atan2(y2-y1,x2-x1);};
 for(let i=0;i<2;i++){
  const x=i?1.85:-1.85,m=i?amber:cyan,group=new THREE.Group();scene.add(group);group.position.set(x,1.48,-.75);
  const tank=cyl(.42,1.8,m,group,0,0,0);tank.rotation.z=Math.PI/2;tank.userData.view=i?'b':'a';targets.push(tank);
  for(const s of [-1,1]){const cap=mesh(new THREE.SphereGeometry(.42,32,16),m,group,s*.9,0,0);cap.scale.x=.57;cap.userData.view=tank.userData.view;targets.push(cap); const band=cyl(.45,.11,bright,group,s*.61,0,0);band.rotation.z=Math.PI/2;box(.15,.18,.76,dark,group,s*.61,-.49,0);}
  for(const s of [-1,1]){const port=cyl(.09,.14,bright,group,s*.63,.44,0);port.rotation.z=.0;}
  const gauge=cyl(.22,.09,dark,scene,x,2.02,-.25);gauge.rotation.x=Math.PI/2;
  const face=cyl(.19,.015,bright,scene,x,2.02,-.19);face.rotation.x=Math.PI/2;
  const needle=new THREE.Group();needle.position.set(x,2.02,-.17);scene.add(needle);box(.025,.16,.018,red,needle,0,.065,0);cyl(.025,.02,dark,needle,0,0,0).rotation.x=Math.PI/2;
  const feed=feedGeometry(THREE,x);const supplyHose=mesh(feed.hose,m);
  const supplyCollar=mesh(feed.collar,bright,scene,...feed.collarPosition);supplyCollar.rotation.z=Math.PI/2;
  const chamber=new THREE.Group();chamber.position.set(x,1.22,.68);scene.add(chamber);const housing=cyl(.29,aSpec.housingLength,steel,chamber,aSpec.housingCenter,0,0);housing.rotation.z=Math.PI/2;housing.userData.view='actuator';targets.push(housing);
  // Annular guide face: opaque housing remains an exterior schematic.
  const hf=aSpec.flangeLength/2;
  const flange=mesh(new THREE.LatheGeometry([[.085,-hf],[.33,-hf],[.33,hf],[.085,hf],[.085,-hf]].map(([r,y])=>new THREE.Vector2(r,y)),32),dark,chamber,aSpec.flangeCenter,0,0);flange.rotation.z=Math.PI/2;
  const rod=cyl(.075,aSpec.rodLength,bright,chamber,aSpec.rodTip0-aSpec.rodLength/2,0,0);rod.rotation.z=Math.PI/2;
  // Both bars have fixed authored lengths. A grounded pivot and three visible
  // cross-pins show the closed assembly rather than an unanchored rotation.
  box(.11,.08,.20,dark,chamber,aSpec.pivotX,-.24,.10);
  pin(chamber,aSpec.pivotX,aSpec.pivotY,.12,.18);
  const rocker=box(aSpec.rockerLength,.045,.05,amber,chamber,0,0,.15);
  const coupler=box(aSpec.couplerLength,.045,.04,bright,chamber,0,0,.09);
  const slidePin=pin(chamber,aSpec.rodTip0,0,.085,.24);
  const elbowPin=pin(chamber,0,0,.12,.18);
  const pose={};
  const disc=cyl(.37,.095,steel,chamber,.85,-.08,0);disc.rotation.z=Math.PI/2;for(let j=0;j<8;j++){const a=j*Math.PI/4;cyl(.027,.11,dark,chamber,.91,-.08+Math.sin(a)*.23,Math.cos(a)*.23).rotation.z=Math.PI/2;}
  const jaw=box(.12,.26,.37,rubber,chamber,.73,.12,0);const leak=mesh(new THREE.TorusGeometry(.135,.025,8,24),red,scene,x-.63,2.13,-.75);leak.rotation.x=Math.PI/2;leak.visible=false;
  mark('CIRCUIT '+(i?'B':'A'),x,2.58,-.77,i?'#ffc479':'#a0eaf4'); 
  circuit.push({needle,rod,rocker,coupler,slidePin,elbowPin,pose,jaw,leak,supplyHose,supplyCollar,housing});
 }
 // Spring indicator is a distinct schematic moving helical coil on B only.
 const springGroup=new THREE.Group();springGroup.position.set(1.29,1.31,1.15);scene.add(springGroup);
 const points=[];for(let i=0;i<=120;i++){let t=i/120;points.push([t*.65,Math.cos(t*10*Math.PI)*.105,Math.sin(t*10*Math.PI)*.105]);}
 const springDisplay=tube(points,.025,bright,springGroup);
 mark('SERVICE ACTUATORS',0,.65,1.75);mark('SPRING B',2.39,.66,1.5,'#ffc479');
 const views={overview:[[6.3,4.9,7.2],[0,1.25,0]],a:[[-5,4.1,5],[-1.85,1.5,-.15]],b:[[5,4.1,5],[1.85,1.5,-.15]],actuator:[[2.1,3.1,5.7],[.3,1.18,.7]]};
 const updateView=v=>{if(!views[v])return;view=v;camera.position.fromArray(views[v][0]);camera.lookAt(new THREE.Vector3(...views[v][1]));for(const l of labels)l.s.visible=v==='overview'||v==='a'&&l.s.userData.label==='CIRCUIT A'||v==='b'&&['CIRCUIT B','SPRING B'].includes(l.s.userData.label)||v==='actuator'&&['SERVICE ACTUATORS','SPRING B'].includes(l.s.userData.label);all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));};
 const resize=()=>{if(disposed)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.fov=w<h?54:42;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};const observer=new ResizeObserver(resize);observer.observe(stage);resize();updateView('overview');
 const ray=new THREE.Raycaster();renderer.domElement.addEventListener('pointerup',e=>{const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const hit=ray.intersectObjects(targets,false)[0];if(hit)updateView(hit.object.userData.view);});
 all('[data-view]').forEach(b=>b.onclick=()=>updateView(b.dataset.view));
 function updateControls(){ $('supply').textContent='Supply: '+(cmd.supply?'on':'off');$('supply').setAttribute('aria-pressed',String(cmd.supply));$('pause').textContent=paused?'Resume':'Pause';$('pause').setAttribute('aria-pressed',String(paused));all('[data-fault]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.fault===cmd.fault)));$('command').value=percent(cmd.pedal);}
 function setStatus(){ $('status').textContent=(paused?'Paused. ':'')+(cmd.fault<0?'No simulated fault.':'Simulated leak in circuit '+(cmd.fault?'B':'A')+'.')+' Model supply '+(cmd.supply?'on.':'off.')+' Values are normalized, not actual pressure.';}
 $('pedal').oninput=e=>{cmd.pedal=+e.target.value/100;updateControls();};
 $('release').onclick=()=>{$('pedal').value='0';cmd.pedal=0;updateControls();};$('supply').onclick=()=>{cmd.supply=!cmd.supply;updateControls();setStatus();};$('pause').onclick=()=>{paused=!paused;accumulator.reset();updateControls();setStatus();};
 all('[data-fault]').forEach(b=>b.onclick=()=>{cmd.fault=+b.dataset.fault;updateControls();setStatus();});
 $('reset').onclick=()=>{state=initial();cmd={pedal:0,supply:false,fault:-1};paused=reduced.matches;accumulator.reset();$('pedal').value='0';updateControls();setStatus();};
 $('export').onclick=()=>{const blob=new Blob([JSON.stringify({schema:'blueback-fictional-airbench-1',units:'normalized',state,imbalance:[balance(state,0),balance(state,1)]},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='blueback-airbench-snapshot.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 function renderModel(){for(let i=0;i<2;i++){const p=state.charge[i],t=state.travel[i],c=circuit[i];c.needle.rotation.z=(.5-p)*Math.PI*1.4;const pose=actuatorPose(t,c.pose);c.rod.position.x=pose.rodX;barPose(c.rocker,pose.pivotX,pose.pivotY,pose.pinX,pose.pinY);barPose(c.coupler,pose.tipX,0,pose.pinX,pose.pinY);c.slidePin.position.x=pose.tipX;c.elbowPin.position.x=pose.pinX;c.elbowPin.position.y=pose.pinY;c.jaw.position.y=.12-t*.09;c.leak.visible=state.fault===i;$(['a','b'][i]).value=percent(p);$(['ma','mb'][i]).value=p; $(['ta','tb'][i]).value=percent(t);}springDisplay.scale.x=1-.58*state.spring;$('spring').value=percent(state.spring);}
 function frame(now){if(disposed)return;const delta=lastFrame?(now-lastFrame)/1000:0;lastFrame=now;if(delta>0&&frames.length<600)frames.push(delta*1000);
  if(!paused&&!document.hidden&&!contextLost)accumulator.step(delta,()=>{state=tick(state,cmd);});
  if(!contextLost){renderModel();renderer.render(scene,camera);renders++;}requestAnimationFrame(frame);}
 let stopped=false;function stop(){if(stopped)return;stopped=true;disposed=true;observer.disconnect();mats.forEach(m=>m.dispose());geos.forEach(g=>g.dispose());labels.forEach(l=>{l.texture.dispose();l.sm.dispose();});renderer.dispose();}
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;paused=true;accumulator.reset();updateControls();$('status').textContent='Graphics context lost. Waiting for recovery; bench is paused.';});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;paused=true;updateControls();$('status').textContent='Graphics restored. Bench remains paused; resume when ready.';});
 reduced.addEventListener('change',()=>{if(reduced.matches){paused=true;accumulator.reset();updateControls();setStatus();}});
 addEventListener('pagehide',e=>{if(!e.persisted)stop();});document.addEventListener('visibilitychange',()=>{accumulator.reset();lastFrame=0;});
 // Local test instrumentation only; no identifiers, network, or persistent capture.
 if(new URLSearchParams(location.search).has('qa'))Object.defineProperty(window,'__airbenchQA',{value:()=>({state:structuredClone(state),renders,frames:frames.slice(),view,paused,reduced:reduced.matches,three:THREE.REVISION,renderer:renderer.getContext().getParameter(renderer.getContext().RENDERER),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,feed:circuit.map(c=>feedWitness(THREE,c.supplyHose,c.supplyCollar,c.housing)),linkage:circuit.map(c=>({rodX:c.rod.position.x,rodLength:c.rod.geometry.parameters.height,slideX:c.slidePin.position.x,elbow:[c.elbowPin.position.x,c.elbowPin.position.y],rocker:[c.rocker.position.x,c.rocker.position.y,c.rocker.rotation.z,c.rocker.geometry.parameters.width],coupler:[c.coupler.position.x,c.coupler.position.y,c.coupler.rotation.z,c.coupler.geometry.parameters.width]})),hitPoint:(()=>{const v=targets[0].getWorldPosition(new THREE.Vector3()).project(camera),r=renderer.domElement.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};})()})});
 updateControls();setStatus();requestAnimationFrame(frame);
}

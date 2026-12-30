import * as THREE from './three.module.js';
import {buildDumpRig,setDumpView} from './cdl-rig-view.js';
import {initial,evaluate,step,clock,HULL,CONTACTS,seatShortHoist} from './dump-stability-model.js';
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
let state=initial(),target=initial(),paused=false,disposed=false,contextLost=false,dirty=true,view='overview',ghost=false,ticks=0,draws=0,last=0;
const fields=Object.keys(state),reduced=matchMedia('(prefers-reduced-motion: reduce)'),acc=clock();let renderer;
const frames=[],drawIntervals=[];let lastDraw=0;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}
catch{$('fallback').textContent='WebGL unavailable. This interactive model is paused and controls are disabled.';all('button,input').forEach(x=>x.disabled=true);}
if(renderer){
 const stage=$('stage');stage.append(renderer.domElement);$('fallback').hidden=true;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x293844);scene.fog=new THREE.Fog(0x293844,40,75);const camera=new THREE.PerspectiveCamera(38,1,.1,100);
 scene.add(new THREE.HemisphereLight(0xe7f0ff,0x675b45,2));const key=new THREE.DirectionalLight(0xffe4bd,2.8);key.position.set(-13,22,12);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-12,right:12,top:13,bottom:-13,near:1,far:44});key.shadow.normalBias=.035;scene.add(key);const fill=new THREE.DirectionalLight(0x9dc8e9,1.3);fill.position.set(13,8,-12);scene.add(fill);
 const group=new THREE.Group();scene.add(group);const mat=(color,m=.05,r=.7)=>new THREE.MeshStandardMaterial({color,metalness:m,roughness:r});
 const box=(w,h,d,m,parent,x,y,z,shadow=true)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;};
 box(80,.3,80,mat(0x38434b),scene,0,-4.6,0,false);const steel=mat(0x596d78,.6,.38),surface=mat(0x344b57,.17,.78),edge=mat(0xc3a56b,.18,.56);
 // Entire platform, original rig and overlay share one roll transform, origin at plane center.
 box(7,.3,13.2,surface,group,0,-.15,2.35,false);for(const x of [-3.42,3.42])box(.12,.065,13.2,edge,group,x,.03,2.35,false);
 for(let z=-3.75;z<8.8;z+=1.25)box(6.7,.012,.022,steel,group,0,.009,z,false);
 const pedestal=box(2.4,3.8,4.4,steel,scene,0,-2.3,2.35);const pivot=new THREE.Mesh(new THREE.CylinderGeometry(.58,.58,13.4,32),steel);pivot.rotation.x=Math.PI/2;pivot.position.set(0,-.58,2.35);scene.add(pivot);
 const rig=buildDumpRig({paint:0xb18a45});group.add(rig);
 const originalMaterials=new Set();rig.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>originalMaterials.add(m));}});
 const originalProps=new Map([...originalMaterials].map(m=>[m,{transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite}]));
 function setGhost(on){ghost=on;for(const [m,p] of originalProps){m.transparent=on||p.transparent;m.opacity=on?.20:p.opacity;m.depthWrite=on?false:p.depthWrite;m.needsUpdate=true;}rig.traverse(o=>{if(o.isMesh)o.castShadow=!on;});$('ghost').setAttribute('aria-pressed',String(on));dirty=true;}
 const point=(r,color,y=0)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,12),new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false}));m.position.y=y;m.renderOrder=20;group.add(m);return m;};
 const centers=CONTACTS.map(p=>{const m=point(.10,0xf3f6ee,.045);m.position.set(p[0],.045,p[2]);return m;});
 const hullGeom=new THREE.BufferGeometry().setFromPoints([...HULL,HULL[0]].map(p=>new THREE.Vector3(p[0],.035,p[2])));
 const outline=new THREE.Line(hullGeom,new THREE.LineBasicMaterial({color:0xf6f4df,depthTest:false,depthWrite:false}));outline.renderOrder=18;group.add(outline);
 const poly=new THREE.BufferGeometry();poly.setAttribute('position',new THREE.Float32BufferAttribute(HULL.flatMap(p=>[p[0],.024,p[2]]),3));poly.setIndex([0,2,1,0,3,2]);poly.computeVertexNormals();
 const region=new THREE.Mesh(poly,new THREE.MeshBasicMaterial({color:0x69c9c2,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));group.add(region);
 const cg=point(.20,0xffc366),proj=point(.19,0x67e5db);
 const lineGeo=new THREE.BufferGeometry();lineGeo.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(6),3));
 const ray=new THREE.Line(lineGeo,new THREE.LineBasicMaterial({color:0xffffc2,depthTest:false,depthWrite:false}));ray.renderOrder=19;group.add(ray);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.25,.025,8,32),new THREE.MeshBasicMaterial({color:0x65e3d8,depthTest:false,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=20;group.add(ring);
 // Mark a model-plane projection without claiming pressure/contact force.
 const views={overview:{pos:[16,13,19],look:[0,1.35,2.3]},rear:{pos:[0,9,-18],look:[0,1.5,1.9]},top:{pos:[0,24,2.35],look:[0,0,2.35]}};
 function setView(v){if(!views[v])return;view=v;all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));dirty=true;}
 function resize(){if(disposed)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?48:38;camera.updateProjectionMatrix();dirty=true;}
 const obs=new ResizeObserver(resize);obs.observe(stage);resize();
 function apply(s){const e=evaluate(s);group.rotation.z=e.roll;setDumpView(rig,{bed:e.angle,payload:e.controls.payload,gate:false});seatShortHoist(rig);// Seat the lowered hoist on its original bed anchor.
  // Anchor the existing cargo box to the bed floor while scaling volume; preserve shared rig behavior elsewhere.
  rig.userData.load.position.x=e.loadX;rig.userData.load.position.y=e.payloadShape.translateY;rig.userData.load.scale.y=e.payloadShape.scaleY;rig.userData.load.scale.x=.52;cg.position.fromArray(e.center);proj.position.set(e.projection[0],.055,e.projection[2]);ring.position.set(e.projection[0],.054,e.projection[2]);
  const l=lineGeo.attributes.position;l.setXYZ(0,...e.center);l.setXYZ(1,...e.projection);l.needsUpdate=true;lineGeo.computeBoundingSphere();
  const o=$('relation'),label=e.relation==='inside'?'Inside outline':e.relation==='outside'?'Outside outline':'On outline';if(o.textContent!==label){o.textContent=label;$('status').textContent=label+' in this fictional model; no real-world operating conclusion.';}o.parentElement.parentElement.dataset.relation=e.relation;
  $('margin').value=e.margin.toFixed(3)+' model units';$('center').value=e.center[1].toFixed(2)+' model units';$('angle').value=(e.angle*180/Math.PI).toFixed(1)+'° (illustrative)';for(const k of fields)$(k+'-out').value=Math.round(s[k]*100)+'%';return e;
 }
 let current=apply(state);
 function draw(now){const v=views[view],factor=camera.aspect<1.05?1.20:1;camera.position.fromArray(v.pos);if(factor>1){camera.position.sub(new THREE.Vector3(...v.look)).multiplyScalar(factor).add(new THREE.Vector3(...v.look));}camera.up.set(0,view==='top'?0:1,view==='top'?1:0);camera.lookAt(new THREE.Vector3(...v.look));renderer.render(scene,camera);draws++;if(lastDraw&&drawIntervals.length<1200)drawIntervals.push(now-lastDraw);lastDraw=now;dirty=false;}
 function setTarget(k,v){target[k]=v;if(reduced.matches&&!paused){state={...target};current=apply(state);dirty=true;}}
 fields.forEach(k=>$(k).oninput=e=>setTarget(k,+e.target.value/100));
 all('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));$('ghost').onclick=()=>setGhost(!ghost);
 function pause(v){paused=v;acc.reset();$('pause').setAttribute('aria-pressed',String(v));$('pause').textContent=v?'Resume motion':'Pause motion';if(!v&&reduced.matches){state={...target};current=apply(state);dirty=true;}}
 $('pause').onclick=()=>pause(!paused);
 $('reset').onclick=()=>{state=initial();target=initial();ticks=0;acc.reset();pause(false);fields.forEach(k=>$(k).value=String(target[k]*100));current=apply(state);setView('overview');setGhost(false);dirty=true;};
 $('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({schema:'blueback-illustrative-dump-stability-1',modelUnits:true,simulationTicks:ticks,state,observation:current},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='blueback-dump-stability.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
 function frame(now){if(disposed)return;const dt=last?(now-last)/1000:0;last=now;const active=!paused&&!contextLost&&!document.hidden&&!reduced.matches&&fields.some(k=>state[k]!==target[k]);if(active){if(dt>0&&frames.length<1200)frames.push(dt*1000);acc.step(dt,()=>{state=step(state,target);ticks++;});current=apply(state);dirty=true;}else acc.reset();if(dirty&&!contextLost&&!document.hidden)draw(now);requestAnimationFrame(frame);}
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;pause(true);$('status').textContent='Graphics context lost. Model paused.';});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{contextLost=false;dirty=true;$('status').textContent='Graphics restored; model is paused until resumed.';});
 reduced.addEventListener('change',()=>{if(reduced.matches&&!paused){state={...target};current=apply(state);dirty=true;}});document.addEventListener('visibilitychange',()=>{last=0;acc.reset();});addEventListener('pagehide',e=>{if(e.persisted||disposed)return;disposed=true;obs.disconnect();const mats=new Set(),geos=new Set();scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());renderer.dispose();});
 if(new URLSearchParams(location.search).has('qa'))Object.defineProperty(window,'__dumpStabilityQA',{value:()=>{group.updateMatrixWorld(true);const a=cg.getWorldPosition(new THREE.Vector3()).toArray(),p=new THREE.Vector3(...current.projection).applyMatrix4(group.matrixWorld).toArray(),h=rig.userData.bed.getWorldPosition(new THREE.Vector3()).toArray();const {bed,ram,ramInner,ramOuter}=rig.userData,base=ram.getWorldPosition(new THREE.Vector3()),anchor=bed.localToWorld(new THREE.Vector3(0,.19,4.55)),axis=anchor.clone().sub(base).normalize(),innerStart=ramInner.localToWorld(new THREE.Vector3(0,-.5,0)),innerEnd=ramInner.localToWorld(new THREE.Vector3(0,.5,0)),outerEnd=ramOuter.localToWorld(new THREE.Vector3(0,.5,0));const hoist={endpointError:innerEnd.distanceTo(anchor),overlap:outerEnd.clone().sub(innerStart).dot(axis),length:anchor.distanceTo(base)};return {hoist,state:{...state},target:{...target},observation:current,actualCenter:a,actualProjection:p,actualHinge:h,actualContactCenters:centers.map(x=>x.getWorldPosition(new THREE.Vector3()).toArray()),actualBedRotation:rig.userData.bed.rotation.x,actualLoadOffset:rig.userData.load.position.x,actualCargoCenter:rig.userData.cargo.getWorldPosition(new THREE.Vector3()).toArray(),actualCargoBottom:rig.userData.cargo.localToWorld(new THREE.Vector3(0,-.34,0)).toArray(),actualCargoVisible:rig.userData.load.visible,paused,reduced:reduced.matches,view,ghost,ticks,draws,activeFrameIntervalsMs:frames.slice(),drawIntervalsMs:drawIntervals.slice(),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,three:THREE.REVISION};}});
 requestAnimationFrame(frame);
}

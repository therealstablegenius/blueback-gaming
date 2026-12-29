import * as THREE from './three.module.js'; // supplied by staged, existing three@0.170.0
import {createOrbit,toSceneUnits,SYNTHETIC_PARAMS,SCENE_METERS_PER_UNIT,SAMPLE_TIERS} from './orbit.mjs';
const query=new URLSearchParams(location.search);
const circle=query.get('model')==='circle';
const tier=Object.hasOwn(SAMPLE_TIERS,query.get('tier'))?query.get('tier'):'medium';
const orbit=createOrbit({...SYNTHETIC_PARAMS,eccentricity:circle?0:SYNTHETIC_PARAMS.eccentricity});
const model=document.querySelector('#model'),view=document.querySelector('#view'),status=document.querySelector('#status');
model.textContent=circle?'Comparison: circular constant-radius approximation':'Candidate: eccentric, inclined two-body ellipse';
let phase=0,renderer,scene,camera,marker;
const report={model:circle?'circle':'ellipse',tier,three:THREE.REVISION,segments:SAMPLE_TIERS[tier],fallback:false};
function update(){
 const seconds=orbit.periodSeconds*phase/4,state=orbit.stateAtSeconds(seconds);
 const speed=Math.hypot(...state.velocityMetersPerSecond);
 status.textContent=`Quarter ${phase}/4 · Radius ${(state.radiusMeters/1000).toLocaleString('en-US',{maximumFractionDigits:0})} km · Speed ${speed.toFixed(1)} m/s · Time ${(seconds/3600).toFixed(2)} h`;
 Object.assign(report,{phase,seconds,radiusMeters:state.radiusMeters,speed,positionMeters:state.positionMeters});
 if(renderer){
   marker.position.set(...toSceneUnits(state.positionMeters,SCENE_METERS_PER_UNIT));
   renderer.render(scene,camera);
   Object.assign(report,{marker:marker.position.toArray(),camera:camera.position.toArray(),
     cameraProjection:camera.projectionMatrix.toArray(),drawCalls:renderer.info.render.calls,
     triangles:renderer.info.render.triangles,lines:renderer.info.render.lines});
 }
 if(report.fallback)Object.assign(report,{marker:null,camera:null,cameraProjection:null,drawCalls:null,triangles:null,lines:null});
 window.__orbitFixture={...report};
}
function resize(){
 if(!renderer)return;
 const w=view.clientWidth,h=view.clientHeight,aspect=w/Math.max(1,h);
 const k=Math.max(17,17/aspect);
 camera.left=-k*aspect;camera.right=k*aspect;camera.top=k;camera.bottom=-k;
 camera.updateProjectionMatrix();renderer.setSize(w,h,false);update();
}
try{
 renderer=new THREE.WebGLRenderer({antialias:tier!=='low',powerPreference:'low-power'});
 renderer.setPixelRatio(1);renderer.setClearColor(0x050915);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 view.append(renderer.domElement);
 scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-17,17,17,-17,.1,200);
 camera.position.set(15,27,19);camera.lookAt(0,0,0);
 const body=new THREE.Mesh(new THREE.SphereGeometry(.82,24,16),new THREE.MeshStandardMaterial({color:0xc37029,emissive:0x7e330b,emissiveIntensity:.6,roughness:.85}));
 scene.add(body);
 scene.add(new THREE.HemisphereLight(0x9cbcef,0x44485a,1.1));
 const key=new THREE.DirectionalLight(0xffe0b8,3);key.position.set(5,10,8);scene.add(key);
 const points=orbit.sampleOrbit(SAMPLE_TIERS[tier]).map(p=>new THREE.Vector3(...toSceneUnits(p,SCENE_METERS_PER_UNIT)));
 const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x70d5f5}));
 scene.add(line);
 marker=new THREE.Mesh(new THREE.SphereGeometry(.41,tier==='low'?12:20,tier==='low'?8:12),new THREE.MeshStandardMaterial({color:0xcdeeff,metalness:.1,roughness:.4,emissive:0x275b73,emissiveIntensity:.6}));
 scene.add(marker);
 // Two restrained axes in the inertial plane for identical camera comparison.
 const axes=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([
   new THREE.Vector3(-14,0,0),new THREE.Vector3(14,0,0),new THREE.Vector3(0,0,-14),new THREE.Vector3(0,0,14)]),new THREE.LineBasicMaterial({color:0x263753}));
 scene.add(axes);
 const canvas=renderer.domElement;
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();report.fallback=true;renderer=null;canvas.remove();document.querySelector('#fallback').hidden=false;update()},{once:true});
 new ResizeObserver(resize).observe(view);resize();
}catch(err){
 report.fallback=true;renderer=null;document.querySelector('#fallback').hidden=false;
}
const setPhase=n=>{phase=Math.min(4,Math.max(0,n));update();};
document.querySelector('#next').addEventListener('click',()=>setPhase(phase+1));
document.querySelector('#back').addEventListener('click',()=>setPhase(phase-1));
document.querySelector('#reset').addEventListener('click',()=>setPhase(0));
update();

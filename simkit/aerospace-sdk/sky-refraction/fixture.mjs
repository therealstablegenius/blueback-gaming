import * as T from './three.module.js';
import {refractYUpDirection} from './refraction.mjs';
const get=id=>document.getElementById(id), stage=get('stage');
const tier=new URLSearchParams(location.search).get('tier')||'high';
const segments={high:48,medium:32,mobile:16}[tier];
if(!segments)throw new Error('unknown fixture tier');
const RAD=Math.PI/180, radius=20;
let scene,camera,renderer,marker,mode='airless';
try {
 renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
 renderer.setPixelRatio(1);
 stage.prepend(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color(0x182d47);
 camera=new T.PerspectiveCamera(4,1,.1,100);
 camera.position.set(0,0,0);camera.lookAt(0,0,-1);
 // Deliberately unlit artificial reference marker, not a sun model.
 marker=new T.Mesh(new T.CircleGeometry(0.065,segments),new T.MeshBasicMaterial({color:0xffd877}));
 scene.add(marker);
 const g=new T.BufferGeometry().setFromPoints([new T.Vector3(-100,0,-21),new T.Vector3(100,0,-21)]);
 const horizon=new T.Line(g,new T.LineBasicMaterial({color:0x98c5ee}));
 scene.add(horizon);
} catch {
 renderer=null;get('fallback').hidden=false;
}
function update(){
 const h=Number(get('alt').value), geo=[0,Math.sin(h*RAD),-Math.cos(h*RAD)];
 const model=refractYUpDirection(geo);
 const apparent=mode==='refracted', dir=apparent?model.direction:geo;
 const altitude=apparent?model.apparentAltitudeDeg:h;
 get('before').setAttribute('aria-pressed',String(!apparent));
 get('after').setAttribute('aria-pressed',String(apparent));
 get('reading').textContent=(apparent?'Refracted':'Airless')+' elevation: '+altitude.toFixed(4)+'° · display shift '+(apparent?model.liftArcmin:0).toFixed(2)+' arcmin';
 const info={mode,tier,segments,trueAltitudeDeg:h,displayAltitudeDeg:altitude,liftArcmin:apparent?model.liftArcmin:0,webgl:!!renderer};
 if(renderer){
  const w=stage.clientWidth,hpx=stage.clientHeight;
  renderer.setSize(w,hpx,false);camera.aspect=w/hpx;camera.updateProjectionMatrix();
  marker.position.set(...dir).multiplyScalar(radius);renderer.render(scene,camera);
  const projected=marker.position.clone().project(camera);
  Object.assign(info,{position:marker.position.toArray(),camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),pixel:[(projected.x+1)*w/2,(1-projected.y)*hpx/2],size:[w,hpx],calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,lines:renderer.info.render.lines,three:T.REVISION});
 }
 window.skyFixture=info;
}
get('before').addEventListener('click',()=>{mode='airless';update()});
get('after').addEventListener('click',()=>{mode='refracted';update()});
get('alt').addEventListener('change',update);
new ResizeObserver(update).observe(stage);
update();

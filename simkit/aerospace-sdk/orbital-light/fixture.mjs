import * as T from './three.module.js';
import {sceneLightFraction} from './eclipse.mjs';
const get=id=>document.getElementById(id), stage=get('stage');
const tier=new URLSearchParams(location.search).get('tier')||'high';
const segments={high:48,medium:24,mobile:12}[tier];
if(!segments)throw new Error('unknown fixture tier');
let renderer,scene,camera,sun,mode='unattenuated',contextLost=false;
try {
 renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
 renderer.setPixelRatio(1);stage.prepend(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color(0x07111f);
 camera=new T.PerspectiveCamera(35,1,.1,100);camera.position.set(4,3,6.8);camera.lookAt(0,0,0);
 const hull=new T.MeshStandardMaterial({color:0xa9b7c4,roughness:.54,metalness:.25});
 const blue=new T.MeshStandardMaterial({color:0x244d93,roughness:.33,metalness:.2});
 const frame=new T.MeshStandardMaterial({color:0x8a959b,roughness:.66,metalness:.2});
 const black=new T.MeshStandardMaterial({color:0x252e3c,roughness:.76,metalness:.1});
 const group=new T.Group();scene.add(group);
 const box=(w,h,d,x,y,z,m)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);group.add(mesh);return mesh};
 box(1.4,1.0,1.1,0,0,0,hull);
 const housing=new T.Mesh(new T.CylinderGeometry(.31,.31,.3,segments),black);housing.rotation.x=Math.PI/2;housing.position.z=.69;group.add(housing);
 for(const sign of [-1,1]){
  box(.22,.08,.1,sign*.81,0,0,frame);
  box(1.25,.045,.72,sign*1.54,0,0,blue);
  for(const local of [-.61,.61])box(.025,.06,.76,sign*1.54+local,0,0,frame);
  for(const z of [-.35,.35])box(1.25,.06,.025,sign*1.54,0,z,frame);
 }
 // The lamp is a directional rendering proxy, not a modeled star.
 sun=new T.DirectionalLight(0xfff2dc,2.5);sun.position.set(3,5,4);scene.add(sun);
 scene.add(new T.AmbientLight(0xc1d3ff,.12));
 // Three registers its restoration handlers in its constructor. Our listeners
 // only manage the fixture presentation, preserving selection and scene state.
 renderer.domElement.addEventListener('webglcontextlost',event=>{
  event.preventDefault();contextLost=true;update();
 });
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  contextLost=false;requestAnimationFrame(update);
 });
}catch{renderer=null;get('fallback').hidden=false}
function update(){
 const degrees=Number(get('geometry').value),q=degrees*Math.PI/180;
 const model=sceneLightFraction([0,0,0],[1e7,0,0],46000,[1e6*Math.cos(q),1e6*Math.sin(q),0],100000);
 const fraction=mode==='attenuated'?model.fraction:1;
 get('before').setAttribute('aria-pressed',String(mode==='unattenuated'));
 get('after').setAttribute('aria-pressed',String(mode==='attenuated'));
 get('reading').textContent='Direct-light multiplier: '+(fraction*100).toFixed(2)+'%';
 const available=!!renderer&&!contextLost&&!renderer.getContext().isContextLost();
 if(renderer){
  renderer.domElement.hidden=!available;
  renderer.domElement.style.display=available?'block':'none';
 }
 get('fallback').hidden=available;
 const info={mode,tier,segments,degrees,modelFraction:model.fraction,fraction,webgl:available,
  graphics:available?'ready':renderer?'lost':'unavailable'};
 if(available){
  const w=stage.clientWidth,h=stage.clientHeight;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  sun.intensity=2.5*fraction;renderer.render(scene,camera);
  const gl=renderer.getContext(), bytes=new Uint8Array(w*h*4);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  let total=0;for(let i=0;i<bytes.length;i+=4)total+=.2126*bytes[i]+.7152*bytes[i+1]+.0722*bytes[i+2];
  Object.assign(info,{size:[w,h],camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),meanLuma:total/(w*h),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,light:sun.intensity,three:T.REVISION});
 }
 window.orbitLightFixture=info;
}
get('before').addEventListener('click',()=>{mode='unattenuated';update()});
get('after').addEventListener('click',()=>{mode='attenuated';update()});
get('geometry').addEventListener('change',update);new ResizeObserver(update).observe(stage);update();

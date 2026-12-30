import * as T from './three.module.js';
import {sceneLightFraction} from '../orbital-light/eclipse.mjs';
import {arrayPlan,buildArrayDetail,TIERS,PANEL} from './array.mjs';
const get=id=>document.getElementById(id),stage=get('stage');
const tier=new URLSearchParams(location.search).get('tier')||'high';
if(!Object.hasOwn(TIERS,tier))throw new Error('unknown fixture tier');
const plan=arrayPlan(tier);
let renderer,scene,camera,sun,detail,plates=[],blue,backing,mode='plain',lost=false;
try{
 renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setPixelRatio(1);stage.prepend(renderer.domElement);
 scene=new T.Scene();scene.background=new T.Color(0x07111f);
 camera=new T.PerspectiveCamera(35,1,.1,100);camera.position.set(4,3,6.8);camera.lookAt(0,0,0);
 const hull=new T.MeshStandardMaterial({color:0xa9b7c4,roughness:.54,metalness:.25});
 blue=new T.MeshStandardMaterial({color:0x244d93,roughness:.33,metalness:.2});
 backing=new T.MeshStandardMaterial({color:0x29303c,roughness:.79,metalness:.12});
 const frame=new T.MeshStandardMaterial({color:0x8a959b,roughness:.66,metalness:.2});
 const black=new T.MeshStandardMaterial({color:0x252e3c,roughness:.76,metalness:.1});
 const group=new T.Group();scene.add(group);
 const box=(w,h,d,x,y,z,m)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);group.add(mesh);return mesh};
 // Exact baseline hull, frame, camera and lamp constants from the existing orbital-light fixture.
 box(1.4,1.0,1.1,0,0,0,hull);
 const housing=new T.Mesh(new T.CylinderGeometry(.31,.31,.3,TIERS[tier].segments),black);housing.rotation.x=Math.PI/2;housing.position.z=.69;group.add(housing);
 for(const sign of [-1,1]){
  box(.22,.08,.1,sign*.81,0,0,frame);
  plates.push(box(PANEL.width,PANEL.thickness,PANEL.depth,sign*PANEL.x,0,0,blue));
  for(const local of [-.61,.61])box(.025,.06,.76,sign*1.54+local,0,0,frame);
  for(const z of [-.35,.35])box(1.25,.06,.025,sign*1.54,0,z,frame);
 }
 detail=buildArrayDetail(T,tier);scene.add(detail.group);
 sun=new T.DirectionalLight(0xfff2dc,2.5);sun.position.set(3,5,4);scene.add(sun);
 scene.add(new T.AmbientLight(0xc1d3ff,.12));
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;update()});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{lost=false;requestAnimationFrame(update)});
}catch{if(renderer){renderer.domElement.remove();renderer.dispose()}renderer=null}
function update(){
 const degrees=Number(get('geometry').value),q=degrees*Math.PI/180;
 const fraction=sceneLightFraction([0,0,0],[1e7,0,0],46000,[1e6*Math.cos(q),1e6*Math.sin(q),0],100000).fraction;
 const enabled=mode==='cells';
 get('before').setAttribute('aria-pressed',String(!enabled));get('after').setAttribute('aria-pressed',String(enabled));
 get('reading').textContent=(enabled?'64 illustrative cells · ':'Plain panels · ')+plan.span.toFixed(2)+' m span · '+(fraction*100).toFixed(2)+'% direct light';
 const available=!!renderer&&!lost&&!renderer.getContext().isContextLost();
 if(renderer){renderer.domElement.hidden=!available;renderer.domElement.style.display=available?'block':'none'}
 get('fallback').hidden=available;
 const info={tier,mode,degrees,fraction,webgl:available,graphics:available?'ready':renderer?'lost':'unavailable',cellCount:enabled?plan.cells.length:0,span:plan.span};
 if(available){
  detail.group.visible=enabled;for(const p of plates)p.material=enabled?backing:blue;
  const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.zoom=Math.min(1,camera.aspect/.98);camera.updateProjectionMatrix();sun.intensity=2.5*fraction;renderer.render(scene,camera);
  const gl=renderer.getContext(),bytes=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  let hash=2166136261;for(const b of bytes)hash=Math.imul(hash^b,16777619)>>>0;
  // Background is uniform; compare each pixel with the corner background.
  // The fixture has no floor or sky texture, so this bounds the visible probe.
  let minX=w,maxX=-1,minY=h,maxY=-1;
  for(let i=0;i<bytes.length;i+=4){
   if(bytes[i]===bytes[0]&&bytes[i+1]===bytes[1]&&bytes[i+2]===bytes[2])continue;
   const pixel=i/4,x=pixel%w,y=Math.floor(pixel/w);
   minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  }
  const bounds={minX,maxX,minY,maxY};
  Object.assign(info,{hash,bounds,zoom:camera.zoom,size:[w,h],camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,three:T.REVISION});
 }
 window.probeArrayFixture=info;
}
get('before').addEventListener('click',()=>{mode='plain';update()});get('after').addEventListener('click',()=>{mode='cells';update()});get('geometry').addEventListener('change',update);new ResizeObserver(update).observe(stage);update();

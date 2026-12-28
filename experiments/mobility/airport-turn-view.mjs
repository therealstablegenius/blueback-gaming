import {createAirportTurnService} from './airport-turn-service.mjs';
const $=id=>document.getElementById(id),canvas=$('scene'),stage=$('stage'),controls=[$('turn'),$('slope'),$('camera'),$('reset'),$('time')];
let ready=false,render=()=>{},clean=()=>{};
function unavailable(text){ready=false;for(const e of controls)e.disabled=true;canvas.hidden=true;$('fallback').hidden=false;$('status').textContent=text;}
async function init(){
 let renderer,observer,scene;
 try{
  const T=await import('../../axiom0-casino/floor/three.module.js');
  renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
  scene=new T.Scene();scene.background=new T.Color(0x273949);
  const camera=new T.PerspectiveCamera(42,1,.1,400);camera.position.set(51,68,41);camera.lookAt(0,0,-25);
  scene.add(new T.HemisphereLight(0xd8f1ff,0x5c6751,2));const light=new T.DirectionalLight(0xfff7dc,3);light.position.set(20,80,30);scene.add(light);
  const ground=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({color:0x52616b,roughness:.92,side:T.DoubleSide}));scene.add(ground);
  const mat=(color,roughness=.45,metalness=.25)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const metal=mat(0xcad8dc),blue=mat(0x408ead),rubber=mat(0x222c30,.85,.02),marker=mat(0xf9cb65);
  const shape=new T.Group();scene.add(shape);
  const cube=(w,h,d,m,xyz)=>{const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(...xyz);shape.add(mesh);return mesh;};
  // Original diagnostic silhouette; Z negative is nose, axle reference at group origin.
  const body=new T.Mesh(new T.CapsuleGeometry(.55,4.1,6,12),metal);body.rotation.x=Math.PI/2;body.position.set(0,1.1,-1);shape.add(body);
  cube(9,.12,1.45,blue,[0,1.0,-.4]);cube(3,.13,.9,blue,[0,1.25,2.2]);cube(.12,1.25,1.4,blue,[0,1.6,2.0]);
  for(const [x,z] of [[-1.15,0],[1.15,0],[0,-3]])cube(.09,.7,.09,metal,[x,.62,z]);
  const wheelMeshes=[.26,.36,.36].map(radius=>{const carrier=new T.Group();scene.add(carrier);const rolling=new T.Group();carrier.add(rolling);const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,.18,20),rubber);mesh.rotation.z=Math.PI/2;rolling.add(mesh);const mark=new T.Mesh(new T.BoxGeometry(.19,.03,.045),marker);mark.position.set(0,radius-.012,0);rolling.add(mark);return {carrier,rolling,tire:mesh};});
  const route=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0x9de9e6}));scene.add(route);
  const stands=[0,1,2].map(i=>{const m=new T.Mesh(new T.RingGeometry(1.5,1.7,32),new T.MeshBasicMaterial({color:[0x68e5c3,0xf7ce6f,0x90b7ff][i],side:T.DoubleSide}));scene.add(m);return m;});
  const V=o=>new T.Vector3(o.x,o.y,o.z),basis=(r,n,f)=>new T.Matrix4().makeBasis(r,n,f.clone().negate());
  const ray=new T.Raycaster();
  let sim;
  function resetModel(){
   const slope=$('slope').value==='1';
   sim=createAirportTurnService({origin:{x:0,y:0,z:0},turn:Number($('turn').value),grade:slope?.03:0,crossfall:slope?.04:0});
   const a=sim.sample(0),n=V(a.normal);ground.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);ground.position.set(0,0,0);ground.updateMatrixWorld(true);
   const pts=[];for(let t=0;t<=67;t+=.25){const p=sim.sample(t);pts.push(V(p).addScaledVector(n,.035));}
   route.geometry.dispose();route.geometry=new T.BufferGeometry().setFromPoints(pts);
   [12,51,67].forEach((t,i)=>{stands[i].position.copy(V(sim.sample(t)).addScaledVector(n,.05));stands[i].quaternion.copy(ground.quaternion);});
  }
  render=()=>{
   if(!ready||renderer.getContext().isContextLost())return;
   const time=Number($('time').value),a=sim.sample(time),n=V(a.normal),f=V(a.forward),r=V(a.right);
   shape.position.copy(V(a));shape.quaternion.setFromRotationMatrix(basis(r,n,f));
   let max=0,maxTireGap=-Infinity,minTireGap=Infinity;const vertex=new T.Vector3();
   a.wheels.forEach((w,i)=>{
    const c=wheelMeshes[i],angle=w.steerRadians,wr=r.clone().multiplyScalar(Math.cos(angle)).addScaledVector(f,-Math.sin(angle)),wf=f.clone().multiplyScalar(Math.cos(angle)).addScaledVector(r,Math.sin(angle));
    c.carrier.position.copy(V(w.center));c.carrier.quaternion.setFromRotationMatrix(basis(wr,n,wf));c.rolling.rotation.x=-w.rollRadians;
    ray.set(c.carrier.position.clone().addScaledVector(n,1),n.clone().negate());const hit=ray.intersectObject(ground,false)[0];
    max=Math.max(max,hit?hit.point.distanceTo(V(w.contact)):Infinity);
    // Independent finite mesh surface check: closest vertex to the analytic plane.
    c.carrier.updateMatrixWorld(true);const positions=c.tire.geometry.attributes.position;let min=Infinity;
    for(let j=0;j<positions.count;j++){vertex.fromBufferAttribute(positions,j).applyMatrix4(c.tire.matrixWorld);min=Math.min(min,vertex.dot(n));}
    maxTireGap=Math.max(maxTireGap,min);minTireGap=Math.min(minTireGap,min);
   });
   $('seconds').textContent=time.toFixed(1)+' s';$('phase').textContent=a.phase;$('speed').textContent=a.speedMps.toFixed(2)+' m/s';$('fuel').textContent=Math.round(a.fuelFraction*100)+'%';$('residual').textContent=Number.isFinite(max)?max.toExponential(2)+' m':'no hit';
   canvas.dataset.contactResidual=String(max);canvas.dataset.maxTireGap=String(maxTireGap);canvas.dataset.minTireGap=String(minTireGap);canvas.dataset.wheelRadii=a.wheels.map(w=>w.radius).join(',');canvas.dataset.turn=String($('turn').value);
   const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
   // Fixed framing with tighter mobile field; depicts all synthetic stands.
   if($('camera').value==='gear'){
    const target=V(a).addScaledVector(n,.9),offset=r.clone().multiplyScalar(8).addScaledVector(f,-5).addScaledVector(n,3.8);
    camera.position.copy(target).addScaledVector(offset,Math.max(1,1.2/camera.aspect));camera.lookAt(target);
   }else{
    camera.position.set(51,68,41).multiplyScalar(Math.max(1,1.25/camera.aspect));camera.position.z-=25*(Math.max(1,1.25/camera.aspect)-1);camera.lookAt(0,0,-25);
   }
   renderer.render(scene,camera);canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);
  };
  clean=()=>{observer?.disconnect();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();};
  $('turn').addEventListener('change',()=>{if(ready){resetModel();render();}});$('slope').addEventListener('change',()=>{if(ready){resetModel();render();}});
  $('time').addEventListener('input',render);$('camera').addEventListener('change',render);$('reset').addEventListener('click',()=>{if(ready){$('time').value='0';render();}});
  observer=new ResizeObserver(render);observer.observe(stage);
  resetModel();ready=true;for(const e of controls)e.disabled=false;$('status').textContent='3D synthetic geometry ready';render();
 }catch{renderer?.dispose();unavailable('3D unavailable · diagnostic paused');}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable('3D interrupted · diagnostic paused');});
window.addEventListener('pagehide',()=>{ready=false;clean();},{once:true});
init();

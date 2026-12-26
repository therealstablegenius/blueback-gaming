import { createStage } from './stage.js';
import { drawFlatStage } from './stage-flat.js';
import { buildImpala } from './impala.js';
import { LANES, clamp } from './core.js';
import { facadeWindows, facadeParts, worldPart } from './facades.js';
import { loadRoadMaterials } from './road-materials.js';
import { ROAD_Y, GRADE_Y, ROAD_EDGE, WALK_TILE, roadExtent, sidewalkProfile, surfaceData, parkingOffset } from './road-surface.js';
const PAL={city:['#080e19','#293646',0x6a85b7],industrial:['#1b141a','#483139',0xff985d],rural:['#111d24','#233827',0xc0d6b1],void:['#161123','#342140',0xb982ff],storm:['#101d25','#1f353d',0x8fc8d1],dawn:['#553c45','#a78979',0xffc48c]};
const assetRoot='/casino-floor/kc3d/';

// One shared mesh for the Passenger. Each row describes a horizontal ellipse
// [height, lateral offset, width radius, depth radius, longitudinal offset].
function passengerGeometry(T){
 const vertices=[],colors=[],indices=[],sides=14;
 function form(front,edge,rows){
  const a=new T.Color(front),b=new T.Color(edge),base=vertices.length/3;
  for(let j=0;j<rows.length;j++){
   const [y,x,w,d,z=0]=rows[j];
   for(let i=0;i<sides;i++){
    const angle=2*Math.PI*i/sides,dx=Math.sin(angle);
    vertices.push(x+w*dx,y,z+d*Math.cos(angle));
    const col=a.clone().lerp(b,Math.pow(dx,4));
    colors.push(col.r,col.g,col.b);
    if(!j)continue;
    const p=base+j*sides+i,q=base+j*sides+(i+1)%sides;
    indices.push(p-sides,q-sides,p,q-sides,q,p);
   }
  }
 }
 const coat=0x300610,rim=0xff3421;
 // One shoulder is too high, both wrists hang below the knees.
 form(coat,rim,[[.68,0,.33,.12],[1.42,0,.24,.14],[1.86,0,.17,.13],[2.35,0,.34,.16],[2.52,.03,.38,.16],[2.71,.08,.09,.07],[2.85,.1,.055,.05]]);
 for(const side of [-1,1]){
  const s=side;
  form(0x210710,rim,[[.06,.16*s,.04,.13,-.03],[.2,.16*s,.07,.09],[.66,.19*s,.075,.07],[1.05,.14*s,.11,.09]]);
  form(coat,rim,[[.36,.61*s,0,0,-.07],[.63,.64*s,.05,.08,-.04],[.85,.63*s,.045,.05],[1.58,.52*s,.081,.09],[2.39,.36*s,.11,.12],[2.57+.05*s,.29*s,.045,.065]]);
 }
 // A porcelain face slopes the wrong way on the neck.
 form(0xffdfbc,0xfc563a,[[2.68,.06,.03,.05,-.09],[2.8,.09,.125,.14,-.09],[3.05,.17,.205,.18,-.09],[3.22,.21,.16,.14,-.09],[3.29,.22,0,0,-.09]]);
 for(const s of [-1,1]){
  const x=.16+.082*s,y=3.07-.035*s;
  form(0x19040a,0x19040a,[[y-.065,x-.015,0,0,-.26],[y,x,.045,.032,-.25],[y+.045,x+.01,0,0,-.25]]);
 }
 form(0x150308,0x150308,[[2.76,.075,0,0,-.23],[2.91,.116,.042,.036,-.25],[2.98,.13,0,0,-.27]]);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(indices);
 return geo;
}

function veil(r){
 if(r.reduced||!['drive','paused'].includes(r.phase))return 0;
 const p=r.z/r.length,t=clamp(Math.min((p-.32)/.15,(.88-p)/.15),0,1);
 return t*t*(3-2*t);
}

// A second, inverted street follows the same bends overhead. Its architecture
// and lights are batched into one draw and never enter the collision model.
function reflectedStreet(T,boxGeo,route,length){
 const rows=[];
 function block(d,lane,y,w,h,depth,color){
  const p=route.sample(d,lane);
  rows.push([p.x,y,p.z,p.angle,w,h,depth,color]);
 }
 for(let d=4;d<length;d+=8){
  block(d,0,21,12,.18,8.05,0x455262);
  for(const s of [-1,1])block(d,1.6*s,20.86,.16,.04,3.1,0xffecd1);
 }
 for(let d=18,i=0;d<length;d+=26,i++)for(const side of [-1,1]){
  const h=5+((i*7+side*2+4)%6);
  block(d,side*10,21-h/2,7,h,12,0x394150);
  for(let j=2;j<h;j+=2.4)for(let k=-1;k<=1;k++){
   block(d-6.05,side*(10+k*1.6),21-j,.7,1,.05,k===0?0xd9aa95:0x81959f);
  }
  block(d,side*6,18,.12,6,.12,0x939aa7);
  block(d,side*5,15,2,.12,.12,0x939aa7);
  block(d,side*4.3,15.15,.76,.2,.45,0xffcec0);
 }
 const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false});
 const echo=new T.InstancedMesh(boxGeo,mat,rows.length),dummy=new T.Object3D(),tint=new T.Color();
 rows.forEach(([x,y,z,angle,w,h,depth,color],i)=>{
  dummy.position.set(x,y,z);dummy.rotation.y=angle;dummy.scale.set(w,h,depth);dummy.updateMatrix();
  echo.setMatrixAt(i,dummy.matrix);echo.setColorAt(i,tint.setHex(color));
 });
 return echo;
}

export async function createView(canvas,onStatus){
 let T,renderer;
 try{
  T=await import('/casino-floor/three.module.js');
  const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
  if(!context)throw Error('WebGL2 unavailable');
  renderer=new T.WebGLRenderer({canvas,context,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.45,Math.sqrt(1600000/(innerWidth*innerHeight))));
  renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.4;
 }catch(e){canvas=replaceCanvas(canvas);onStatus('Accessible road view');return flat(canvas);}
 const stage=createStage(T,renderer);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,420);
 const root=new T.Group();scene.add(root);
 const ambient=new T.HemisphereLight(0x91afd5,0x2d2124,1.9);scene.add(ambient);
 const moon=new T.DirectionalLight(0xb7cbfb,2.2);moon.position.set(18,25,-14);scene.add(moon);
 const boxGeo=new T.BoxGeometry(1,1,1), cylGeo=new T.CylinderGeometry(1,1,1,24), orbGeo=new T.SphereGeometry(1,20,12);
 const mat=(color,roughness=.75,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const basic=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const asphalt=mat(0x30343b,.92),brick=mat(0x3d3238,.85),sidewalk=mat(0x55565a,.92);
 const dirt=mat(0x232b24,.99),mark=mat(0xd2bc83,.86),windowMat=mat(0x40515d,.36,.12),warmWindow=mat(0x76552d,.52,.05),chrome=mat(0xd3d4d6,.23,.92),red=basic(0xff452e),amber=basic(0xffb852);
 const facadeFrame=mat(0x8c8478,.82,.08);
 warmWindow.emissive.setHex(0xb87938);warmWindow.emissiveIntensity=.65;
 const facadeMaterials={frame:facadeFrame,glass:windowMat,warm:warmWindow};
 const beam=new T.SpotLight(0xffe6c2,130,75,.43,.43,1.9);scene.add(beam,beam.target);
 let pbrRevision=0, motor=null, run=null,clueMeshes=new Map(),props=[],loadGeneration=0,lost=false;
 function mesh(g,m,x,y,z,w=1,h=1,d=1,parent=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;}
 const box=(m,x,y,z,w,h,d,p=root)=>mesh(boxGeo,m,x,y,z,w,h,d,p);
 const impala=buildImpala(T),car=impala.car;scene.add(car);
 // Inspection is a presentation-only space. Hide street furniture so that
 // the orbit never clips a lamp or building, particularly on portrait screens.
 const showroomFloor=new T.Mesh(new T.PlaneGeometry(40,40),mat(0x343943,.87,0));
 showroomFloor.rotation.x=-Math.PI/2;showroomFloor.visible=false;scene.add(showroomFloor);
 const key=new T.DirectionalLight(0xffdec0,1.6);
 key.position.set(-5,7,2);key.target.position.set(0,0,-7);camera.add(key,key.target);scene.add(camera);
 const figure=passengerGeometry(T),shroud=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const ring=new T.RingGeometry(.82,1,36),haze=document.createElement('canvas');
 haze.width=haze.height=128;
 const pen=haze.getContext('2d'),glow=pen.createRadialGradient(64,64,0,64,64,64);
 glow.addColorStop(0,'#ff321ada');glow.addColorStop(.48,'#ff160b82');glow.addColorStop(1,'#ff170000');
 pen.fillStyle=glow;pen.fillRect(0,0,128,128);
 const halo=new T.SpriteMaterial({map:new T.CanvasTexture(haze),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 // Warm shafts at the kerb without adding a light per lamp.
 const lampCanvas=document.createElement('canvas');
 lampCanvas.width=lampCanvas.height=96;
 const lampCtx=lampCanvas.getContext('2d'),fade=lampCtx.createRadialGradient(48,48,0,48,48,48);
 fade.addColorStop(0,'#fff');fade.addColorStop(.13,'#ffffff86');fade.addColorStop(.48,'#ffffff28');fade.addColorStop(1,'#ffffff00');
 lampCtx.fillStyle=fade;lampCtx.fillRect(0,0,96,96);
 const lightMap=new T.CanvasTexture(lampCanvas);
 const luminous={map:lightMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false};
 const lampGlass=basic(0xffe8bc);
 const glowMat=new T.SpriteMaterial({...luminous,color:0xffac59,opacity:.7});
 const lightPool=new T.MeshBasicMaterial({...luminous,color:0xf59644,opacity:.24});
 const patch=new T.PlaneGeometry(1,1);
 const trunk=mat(0x201a19),leaf=mat(0x18272a,.95),crown=new T.IcosahedronGeometry(1,1);
 let echo=null;
 const loader=new T.TextureLoader();
 loadRoadMaterials(T,loader,assetRoot,[[asphalt,'wet_asphalt',[3,1]],[brick,'dark_brick',[2,2]],[sidewalk,'sidewalk',[1,1]]],({complete,revision})=>{
  pbrRevision=revision;onStatus('3D · Blueback PBR '+complete+'/3');
 },{lowCost:matchMedia('(pointer: coarse)').matches});
 // All vehicle code stays in the shared game build. Optional assets never block progress.
 import('/casino-floor/motor-pool.js').then(m=>{motor=m;m.dusk(1);if(run)parkCars();}).catch(()=>{});
 function parkCars(){if(!motor||!run)return;const generation=loadGeneration;if(props.some(x=>x.userData.genineTraffic))return;
  for(let j=0;j<6&&35+j*63<run.length-10;j++)try{const v=motor.solo(j%2?'sedan':'coupe',j%2?0x23323e:0x403133,{detail:false,shadow:false});const pt=run.route.sample(Math.min(run.length-10,35+j*63),(j%2?1:-1)*parkingOffset(v.userData.W));v.position.set(pt.x,GRADE_Y,pt.z);v.rotation.y=pt.angle+(j%2?0:Math.PI);v.userData.genineTraffic=true;if(generation===loadGeneration){root.add(v);props.push(v);}}catch{}
 }
 function clear(){
  if(echo){echo.dispose();echo.material.dispose();echo=null;}
  for(const obj of root.children){if(obj.userData.ownedRoad)obj.geometry.dispose();if(obj.userData.ownedFacade)obj.dispose();}
  root.clear();props=[];clueMeshes.clear();loadGeneration++;
 }
 function reset(r){
  run=r;clear();if(r.scene)stage.reset(r.chapter,r.scene);const [sky,ground,light]=PAL[r.chapter.theme];scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,r.chapter.theme==='dawn'?.012:.017);moon.color.setHex(light);dirt.color.set(ground).multiplyScalar(.29);
  const length=r.length,route=r.route;
  box(dirt,0,GRADE_Y-.125,0,3000,.25,3000);
  // Keep the source centerline and gameplay lanes unchanged; close the visual
  // cross-section with metric sidewalk sides and continuous battered curbs.
  const [from,to]=roadExtent(route,length);
  function ribbon(material,profile,tileWidth,tileLength){
   const data=surfaceData(route,from,to,profile,tileWidth,tileLength);
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));geo.setIndex(data.indices);geo.computeVertexNormals();
   const m=new T.Mesh(geo,material);m.userData.ownedRoad=true;root.add(m);
  }
  ribbon(asphalt,[[-ROAD_EDGE,ROAD_Y],[ROAD_EDGE,ROAD_Y]],ROAD_EDGE*2,20);
  for(const side of [-1,1])ribbon(sidewalk,sidewalkProfile(side),WALK_TILE,WALK_TILE);
  function roadBox(m,lane,y,d,w,h,depth){const p=route.sample(d,lane),o=box(m,p.x,y,p.z,w,h,depth);o.rotation.y=p.angle;return o;}
  for(let z=4;z<length-4;z+=8)for(const x of [-1.6,1.6])roadBox(mark,x,.035,z,.10,.025,3.1);
  const compact=Math.min(innerWidth,innerHeight)<600;
  const facadeBatches=new Map();
  for(const side of [-1,1]){
   for(let z=8;z<length;z+=29){
    const i=Math.floor(z/29),city=['city','industrial','storm','void'].includes(r.chapter.theme);
    if(city){const h=4+((i*7+r.chapter.id*3)%13),w=6+(i%3)*3,d=12+(i%4)*2,x=side*(15+(i%2)*4);
     const body=roadBox(brick,x,h/2,z,w,h,d);
     const building={w,h,d,side,index:i,compact},pose={x:body.position.x,z:body.position.z,angle:body.rotation.y};
     // 116 m route sections bound each batch's culling sphere, even on
     // long routes. Both sides can share the same material batch.
     const section=Math.floor(i/4);
     if(!facadeBatches.has(section))facadeBatches.set(section,{frame:[],glass:[],warm:[]});
     const batches=facadeBatches.get(section);
     for(const win of facadeWindows(building))for(const part of facadeParts(building,win)){
      const p=worldPart(part,pose);batches[p.kind].push(p);
     }
    }else{const h=4+(i%5),p=route.sample(z,side*(11+i%4*2));mesh(cylGeo,trunk,p.x,h/2,p.z,.21,h,.21);
     for(let k=-1;k<=1;k++)mesh(crown,leaf,p.x+k*1.23,h-.81*Math.abs(k),p.z+Math.sin(13*i+k),1.85,2.45-Math.abs(k)*.71,1.91).rotation.y=i+k;
    }
    const p=route.sample(z,side*7.5);mesh(cylGeo,chrome,p.x,2.8,p.z,.12,5.6,.12);roadBox(chrome,side*6.8,5.6,z,1.4,.11,.1);const lamp=roadBox(lampGlass,side*6.2,5.5,z,.45,.13,.32);
    const aureole=new T.Sprite(glowMat);aureole.position.copy(lamp.position);aureole.position.y-=.12;aureole.scale.set(4.2,3.7,1);root.add(aureole);
    const lit=route.sample(z,side*5.3);
    const pool=mesh(patch,lightPool,lit.x,ROAD_Y+.055,lit.z,10,17,1);pool.rotateY(lit.angle);pool.rotateX(-Math.PI/2);
   }
  }
  // At most three material batches per 116 m section. No per-window draw
  // objects. Shared cube geometry/materials survive a reset.
  const dummy=new T.Object3D();
  for(const batches of facadeBatches.values())for(const [kind,rows] of Object.entries(batches)){
   if(!rows.length)continue;
   const batch=new T.InstancedMesh(boxGeo,facadeMaterials[kind],rows.length);
   for(let i=0;i<rows.length;i++){
    const p=rows[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.angle,0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();
    batch.setMatrixAt(i,dummy.matrix);
   }
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.userData.ownedFacade=true;root.add(batch);
  }
  // Camera looks down local +Z. Positive road offsets project to screen left.
  for(const o of r.objects){const g=new T.Group();const p=route.sample(o.z,-LANES[o.lane]);g.position.set(p.x,0,p.z);g.rotation.y=p.angle;root.add(g);
   if(o.kind==='clue'){let m=mesh(orbGeo,amber,0,1.25,0,.53,.53,.53,g);m.name='fragment';box(amber,0,.13,0,1.7,.035,1.7,g);box(amber,0,2.7,0,.055,3.1,.055,g);}
   else{
    mesh(figure,shroud,0,.04,0,1,1,1,g);
    const aura=new T.Sprite(halo);aura.position.set(0,1.65,.35);aura.scale.set(3.3,5,1);g.add(aura);
    mesh(ring,red,0,.075,0,1.13,.83,1,g).rotation.x=-Math.PI/2;
   }
   clueMeshes.set(o.id,g);
  }
  car.position.set(0,ROAD_Y,0);parkCars();
 }
 function size(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 let prevWidth=0,prevHeight=0,previousStill=null;
 function draw(r,beat){
  if(lost)return;
  if(run!==r)reset(r);
  if(canvas.clientWidth!==prevWidth||canvas.clientHeight!==prevHeight){prevWidth=canvas.clientWidth;prevHeight=canvas.clientHeight;size();}
  if(beat){previousStill=null;stage.draw(r,beat);return;}
  const still=r.phase==='drive'?null:[r.chapter.id,r.route.key,r.phase,r.reduced,r.inspectAngle,prevWidth,prevHeight,pbrRevision,props.length,r.z].join('|');
  if(still&&previousStill===still)return;
  previousStill=still;
  impala.update(r);
  const route=r.route,p=route.sample(r.z,-r.x),front=route.sample(Math.min(r.length,r.z+45),-r.x);car.position.set(p.x,ROAD_Y,p.z);car.rotation.y=p.angle-(LANES[r.lane]-r.x)*.05;
  beam.position.set(p.x,.95,p.z);beam.target.position.set(front.x,0,front.z);
  const inspecting=r.inspectAngle!=null;
  root.visible=!inspecting;
  showroomFloor.visible=inspecting;
  if(inspecting)showroomFloor.position.set(p.x,ROAD_Y,p.z);
  const playing=r.phase==='drive'||(r.phase==='paused'&&!inspecting);
  const dx=Math.sin(p.angle),dz=Math.cos(p.angle);
  if(playing){
    // Keep all three lanes and the contact point in view, including portrait.
    const portrait=camera.aspect<.88;
    const back=portrait?14.6:10.2, height=portrait?5.15:3.94;
    const centre=route.sample(r.z,-r.x*(portrait?.46:.76));
    camera.position.set(centre.x-dx*back,height,centre.z-dz*back);
    camera.lookAt(centre.x+dx*16,portrait?2.62:.46,centre.z+dz*16);
  }else{
    const angle=(r.inspectAngle??48)*Math.PI/180+p.angle;
    const radius=Math.max(5.45,7.2/camera.aspect);
    camera.position.set(p.x-Math.sin(angle)*radius,1.31+radius*.055,p.z-Math.cos(angle)*radius);
    const shift=Math.sin(2*(angle-p.angle))*Math.min(.72,3.8/radius);
    camera.lookAt(p.x+Math.cos(angle)*shift,.71-radius*.048,p.z-Math.sin(angle)*shift);
  }
  const strength=veil(r);
  if(strength&&!echo){echo=reflectedStreet(T,boxGeo,route,r.length);root.add(echo);}
  if(echo){echo.visible=strength>0;echo.material.opacity=.8*strength;}
  for(const o of r.objects){
   const g=clueMeshes.get(o.id);g.visible=!o.done;
   if(o.kind==='clue'){
    const m=g.getObjectByName('fragment');
    m.position.y=1.35+(r.reduced?0:Math.sin(r.time*3+o.z)*.22);
    m.rotation.y=r.reduced?0:r.time*1.5;
   }
  }
  renderer.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;onStatus('Graphics interrupted — pause and reload if needed');});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;previousStill=null;onStatus('3D restored');});
 onStatus('3D · Blueback runtime');
 return {draw,reset,inspectable:true};
}
function replaceCanvas(old){const n=old.cloneNode(false);old.replaceWith(n);return n;}
function flat(canvas){
 const c=canvas.getContext('2d');let run;
 return {reset(r){run=r;},draw(r,beat){
  if(beat)return drawFlatStage(canvas,r,beat);
  if(!c)return;run=r;const w=canvas.width=canvas.clientWidth*devicePixelRatio,h=canvas.height=canvas.clientHeight*devicePixelRatio;
  const [sky,ground]=PAL[r.chapter.theme];c.fillStyle=sky;c.fillRect(0,0,w,h);c.fillStyle=ground;c.fillRect(0,h*.35,w,h*.65);
  const horizon=h*.35,roadTop=w*.09,driverY=h*.78,depth=(driverY-horizon)/(h-horizon);
  // Contact occurs at the car, not the bottom edge below the touch controls.
  const span=f=>(roadTop+(w*.44-roadTop)*f)*.65;
  const project=(lane,d)=>{const f=depth*clamp(1-d/120,0,1);return [w/2+(lane-1)*span(f),horizon+(h-horizon)*f];};
  const strength=veil(r);
  if(strength){
   c.save();c.globalAlpha=strength*.65;c.fillStyle='#455262';
   c.beginPath();c.moveTo(w*.06,0);c.lineTo(w*.94,0);c.lineTo(w*.59,horizon*.92);c.lineTo(w*.41,horizon*.92);c.fill();
   for(let i=0;i<9;i++){
    const height=horizon*(.4+(i*7%5)/10);
    for(const x of [i*w*.04,w-(i+1)*w*.04]){
     c.fillStyle='#394150';c.fillRect(x,0,w*.038,height);
     c.fillStyle='#d9aa95';for(let j=h*.03;j<height;j+=h*.05)c.fillRect(x+w*.012,j,w*.012,h*.014);
    }
   }
   c.restore();
  }
  c.fillStyle='#30323c';c.beginPath();c.moveTo(w/2-roadTop,horizon);c.lineTo(w/2+roadTop,horizon);c.lineTo(w*.94,h);c.lineTo(w*.06,h);c.fill();
  c.strokeStyle='#ab9b71';c.lineWidth=2;for(const a of [-1,1]){c.beginPath();c.moveTo(w/2+a*roadTop/3,horizon);c.lineTo(w/2+a*w*.15,h);c.stroke();}
  for(const o of [...r.objects].reverse()){
   const d=o.z-r.z;if(o.done||d<0||d>120)continue;
   const [x,y]=project(o.lane,d),s=(5+(1-d/120)*20)*Math.min(devicePixelRatio,2);
   if(o.kind==='clue'){
    c.fillStyle='#ffc16d';c.beginPath();c.arc(x,y,s,0,Math.PI*2);c.fill();
   }else{
    c.save();c.translate(x,y);c.scale(s,s);
    c.lineWidth=.15;c.strokeStyle='#ff442b';c.beginPath();c.ellipse(0,0,1,.29,0,0,Math.PI*2);c.stroke();
    c.fillStyle='#460313';c.beginPath();c.moveTo(-.16,0);c.lineTo(-.34,-2.35);c.lineTo(-.68,-.45);
    c.lineTo(-.45,-2.48);c.lineTo(.4,-2.57);c.lineTo(.68,-.45);c.lineTo(.32,-2.2);c.lineTo(.16,0);c.fill();c.stroke();
    c.fillStyle='#ffdbbb';c.beginPath();c.ellipse(.11,-2.88,.23,.36,.36,0,Math.PI*2);c.fill();
    c.fillStyle='#21020b';c.fillRect(.05,-2.91,.1,.25);c.restore();
   }
  }
  const x=w/2+r.x/3.2*span(depth),y=driverY;
  c.save();c.translate(x,y);
  const unit=Math.min(w*.0011,h*.0016);c.scale(unit,unit);
  c.fillStyle='#040506';c.beginPath();c.ellipse(0,24,93,14,0,0,Math.PI*2);c.fill();
  c.fillStyle='#0c1219';c.strokeStyle='#9aaab4';c.lineWidth=1.7;
  c.beginPath();c.moveTo(-78,18);c.lineTo(-81,-14);c.lineTo(-61,-22);c.lineTo(-49,-47);
  c.lineTo(49,-47);c.lineTo(61,-22);c.lineTo(81,-14);c.lineTo(78,18);c.closePath();c.fill();c.stroke();
  c.fillStyle='#203244';c.beginPath();c.moveTo(-55,-21);c.lineTo(-45,-42);
  c.lineTo(45,-42);c.lineTo(55,-21);c.closePath();c.fill();c.stroke();
  c.fillStyle='#707e87';c.fillRect(-79,6,158,9);c.fillStyle='#14171a';c.fillRect(-16,5,32,12);
  c.fillStyle='#fcd991';c.textAlign='center';c.font='bold 7px serif';c.fillText('GENINE',0,13);
  for(const side of [-1,1]){
   c.fillStyle='#08090a';c.fillRect(side*62-10,18,20,10);
   for(const a of [35,50,65]){
    c.fillStyle=r.braking?'#fff4bb':'#ff271e';c.shadowBlur=10;c.shadowColor='#ff1400';
    c.beginPath();c.arc(side*a,-4,5.8,0,Math.PI*2);c.fill();c.stroke();c.shadowBlur=0;
   }
  }
  c.restore();
 }};
}

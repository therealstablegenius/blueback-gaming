import { LANES, clamp } from './core.js';
const PAL={city:['#080e19','#293646',0x6a85b7],industrial:['#1b141a','#483139',0xff985d],rural:['#111d24','#233827',0xc0d6b1],void:['#161123','#342140',0xb982ff],storm:['#101d25','#1f353d',0x8fc8d1],dawn:['#553c45','#a78979',0xffc48c]};
const assetRoot='/casino-floor/kc3d/';
export async function createView(canvas,onStatus){
 let T,renderer;
 try{
  T=await import('/casino-floor/three.module.js');
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.4;
 }catch(e){canvas=replaceCanvas(canvas);onStatus('Accessible road view');return flat(canvas);}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,420);
 const root=new T.Group();scene.add(root);
 const ambient=new T.HemisphereLight(0x91afd5,0x2d2124,1.9);scene.add(ambient);
 const moon=new T.DirectionalLight(0xb7cbfb,2.2);moon.position.set(18,25,-14);scene.add(moon);
 const boxGeo=new T.BoxGeometry(1,1,1), cylGeo=new T.CylinderGeometry(1,1,1,24), orbGeo=new T.SphereGeometry(1,20,12);
 const mat=(color,roughness=.75,metalness=.05)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const basic=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const asphalt=mat(0x30343b,.92),brick=mat(0x3d3238,.85),sidewalk=mat(0x55565a,.92);
 const dirt=mat(0x232b24,.99),mark=mat(0xd2bc83,.86),windowMat=basic(0x4d535a),warmWindow=basic(0x9e7b44),chrome=mat(0xd3d4d6,.23,.92),black=mat(0x293947,.32,.55),glass=mat(0x202f3c,.11,.51),rubber=mat(0x111214,.97),red=basic(0xff452e),white=basic(0xffeed3),amber=basic(0xffb852);
 const beam=new T.SpotLight(0xffe6c2,130,75,.43,.43,1.9);scene.add(beam,beam.target);
 let pbrCount=0, motor=null, run=null,clueMeshes=new Map(),props=[],loadGeneration=0,lost=false;
 function mesh(g,m,x,y,z,w=1,h=1,d=1,parent=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;}
 const box=(m,x,y,z,w,h,d,p=root)=>mesh(boxGeo,m,x,y,z,w,h,d,p);
 // Original vintage-inspired silhouette, not a licensed scan or the modern Blueback vehicle mesh.
 const car=new T.Group();scene.add(car);
 const ghostMat=new T.MeshBasicMaterial({color:0xfb5547,transparent:true,opacity:.76,toneMapped:false});
 const shaped=(points,depth,material,x,y,z)=>{const shape=new T.Shape();for(let j=0;j<points.length;j++){const [a,b]=points[j];if(j===0)shape.moveTo(a,b);else shape.lineTo(a,b);}shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.045});const m=new T.Mesh(geo,material);m.rotation.y=-Math.PI/2;m.position.set(x,y,z);car.add(m);return m;};
 // Low, long, bevelled body with deck, shaped hardtop greenhouse and chrome trim.
 shaped([[-2.61,.53],[-2.66,.90],[-2.35,1.02],[-.9,1.08],[1.8,1.02],[2.55,.91],[2.63,.63],[2.34,.47],[-2.36,.47]],1.87,black,.935,0,0);
 shaped([[-1.79,1.03],[-1.12,1.57],[-.72,1.64],[.30,1.63],[1.0,1.07]],1.57,glass,.785,0,0);
 shaped([[-1.14,1.54],[-.84,1.65],[-.62,1.68],[.11,1.68],[.32,1.63]],1.63,black,.815,0,0);
 box(black,0,.99,1.58,1.83,.11,1.86,car);box(black,0,.99,-1.94,1.86,.12,1.04,car);
 for(const x of [-.86,.86]){box(chrome,x,1.03,0,.035,.035,5.15,car);box(chrome,x,1.35,-.17,.045,.6,.085,car);}
 box(chrome,0,.68,-2.68,1.99,.17,.13,car);box(chrome,0,.68,2.68,1.99,.17,.13,car);
 box(black,0,.91,2.69,1.75,.21,.08,car);box(chrome,0,.93,2.75,1.17,.055,.05,car);
 for(const x of [-.73,-.48,-.23,.23,.48,.73]){let o=mesh(cylGeo,red,x,.94,-2.72,.095,.09,.095,car);o.rotation.x=Math.PI/2;}
 for(const x of [-.74,-.48,.48,.74]){let o=mesh(cylGeo,white,x,.91,2.73,.102,.10,.102,car);o.rotation.x=Math.PI/2;}
 for(const x of [-1,1])for(const z of [-1.67,1.64]){let o=mesh(cylGeo,rubber,x,.38,z,.37,.23,.37,car);o.rotation.z=Math.PI/2;let hub=mesh(cylGeo,chrome,x*1.01,.38,z,.20,.25,.20,car);hub.rotation.z=Math.PI/2;}
 box(chrome,0,.86,-2.75,.33,.19,.03,car);
 const loader=new T.TextureLoader();
 for(const [m,name,repeat] of [[asphalt,'wet_asphalt',[3,1]],[brick,'dark_brick',[2,2]],[sidewalk,'sidewalk',[1,1]]]){
  loader.load(assetRoot+name+'_basecolor.webp',t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat);m.map=t;m.color.set(0xd3d3d3);m.needsUpdate=true;pbrCount++;onStatus('3D · Blueback PBR '+pbrCount+'/3');},undefined,()=>{});
  loader.load(assetRoot+name+'_normal.webp',t=>{t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat);m.normalMap=t;m.normalScale.set(.45,.45);m.needsUpdate=true;},undefined,()=>{});
 }
 // All vehicle code stays in the shared game build. Optional assets never block progress.
 import('/casino-floor/motor-pool.js').then(m=>{motor=m;m.dusk(1);if(run)parkCars();}).catch(()=>{});
 function parkCars(){if(!motor||!run)return;const generation=loadGeneration;if(props.some(x=>x.userData.genineTraffic))return;
  for(let j=0;j<6;j++)try{const v=motor.solo(j%2?'sedan':'coupe',j%2?0x23323e:0x403133,{detail:false,shadow:false});const pt=run.route.sample(Math.min(run.length-10,35+j*63),j%2?8:-8);v.position.set(pt.x,0,pt.z);v.rotation.y=pt.angle+(j%2?0:Math.PI);v.userData.genineTraffic=true;if(generation===loadGeneration){root.add(v);props.push(v);}}catch{}
 }
 function clear(){for(const obj of root.children){if(obj.userData.ownedRoad)obj.geometry.dispose();}root.clear();props=[];clueMeshes.clear();loadGeneration++;}
 function reset(r){
  run=r;clear();const [sky,ground,light]=PAL[r.chapter.theme];scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,r.chapter.theme==='dawn'?.012:.017);moon.color.setHex(light);dirt.color.set(ground);
  const length=r.length,route=r.route;
  box(dirt,0,-.18,0,3000,.25,3000);
  // Continuous ribbons follow the sampled source centerline, with stylized lane and curb widths.
  function ribbon(material,left,right,y){
   const pos=[],uv=[],idx=[];let i=0;
   const from=-Math.min(route.start,22),to=length+Math.min(25,route.sourceLength-route.start-length);
   for(let d=from;;d=Math.min(to,d+4)){
    const a=route.sample(d,left),b=route.sample(d,right);pos.push(a.x,y,a.z,b.x,y,b.z);uv.push(0,d/20,1,d/20);
    if(i){const k=i*2;idx.push(k-2,k,k-1,k-1,k,k+1);}i++;if(d>=to)break;
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
   const m=new T.Mesh(geo,material);m.userData.ownedRoad=true;root.add(m);
  }
  ribbon(asphalt,-5.75,5.75,.01);ribbon(sidewalk,-7.25,-5.75,.09);ribbon(sidewalk,5.75,7.25,.09);
  function roadBox(m,lane,y,d,w,h,depth){const p=route.sample(d,lane),o=box(m,p.x,y,p.z,w,h,depth);o.rotation.y=p.angle;return o;}
  for(let z=4;z<length-4;z+=8)for(const x of [-1.6,1.6])roadBox(mark,x,.035,z,.10,.025,3.1);
  for(const side of [-1,1]){
   for(let z=8;z<length;z+=29){
    const i=Math.floor(z/29),city=['city','industrial','storm','void'].includes(r.chapter.theme);
    if(city){const h=4+((i*7+r.chapter.id*3)%13),w=6+(i%3)*3,d=12+(i%4)*2,x=side*(15+(i%2)*4);
     roadBox(brick,x,h/2,z,w,h,d);
     for(let y=2;y<h-.5;y+=2.5)for(let wx=-2;wx<=2;wx+=2)roadBox((i+y+wx)%3<1?warmWindow:windowMat,x+wx,y,Math.max(0,z-d/2-.03),.8,1.1,.05);
    }else{const h=4+(i%5),p=route.sample(z,side*(11+i%4*2));mesh(cylGeo,brick,p.x,h/2,p.z,.32,h,.32);mesh(orbGeo,dirt,p.x,h,p.z,2.1,2.3,2.1);}
    const p=route.sample(z,side*7.5);mesh(cylGeo,chrome,p.x,2.8,p.z,.12,5.6,.12);roadBox(chrome,side*6.8,5.6,z,1.4,.11,.1);roadBox(warmWindow,side*6.2,5.5,z,.45,.13,.32);
   }
  }
  for(const o of r.objects){const g=new T.Group();const p=route.sample(o.z,LANES[o.lane]);g.position.set(p.x,0,p.z);g.rotation.y=p.angle;root.add(g);
   if(o.kind==='clue'){let m=mesh(orbGeo,amber,0,1.25,0,.53,.53,.53,g);m.name='fragment';box(amber,0,.13,0,1.7,.035,1.7,g);box(amber,0,2.7,0,.055,3.1,.055,g);}
   else{mesh(orbGeo,ghostMat,0,1.28,0,.57,1.28,.46,g);box(red,0,.03,0,2.1,.05,1.25,g);}
   clueMeshes.set(o.id,g);
  }
  car.position.set(0,0,0);parkCars();
 }
 function size(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 let prevWidth=0,prevHeight=0;
 function draw(r){
  if(lost)return;
  if(run!==r)reset(r);
  if(canvas.clientWidth!==prevWidth||canvas.clientHeight!==prevHeight){prevWidth=canvas.clientWidth;prevHeight=canvas.clientHeight;size();}
  const route=r.route,p=route.sample(r.z,r.x),front=route.sample(Math.min(r.length,r.z+45),r.x);car.position.set(p.x,0,p.z);car.rotation.y=p.angle+(LANES[r.lane]-r.x)*.05;
  beam.position.set(p.x,.95,p.z);beam.target.position.set(front.x,0,front.z);
  let playing=r.phase==='drive'||r.phase==='paused';
  const dx=Math.sin(p.angle),dz=Math.cos(p.angle);
  if(playing){camera.position.set(p.x-dx*10.8,5.6,p.z-dz*10.8);camera.lookAt(p.x+dx*18,1.1,p.z+dz*18);}
  else{camera.position.set(p.x-dz*8.7-dx*10,4.4,p.z+dx*8.7-dz*10);camera.lookAt(p.x+dx*2.5,1,p.z+dz*2.5);}
  for(const o of r.objects){const g=clueMeshes.get(o.id);g.visible=!o.done;if(o.kind==='clue'){const m=g.getObjectByName('fragment');m.position.y=1.35+Math.sin(r.time*3+o.z)*.22;m.rotation.y=r.time*1.5;}}
  renderer.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;onStatus('Graphics interrupted — pause and reload if needed');});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;onStatus('3D restored');});
 onStatus('3D · Blueback runtime');
 return {draw,reset};
}
function replaceCanvas(old){const n=old.cloneNode(false);old.replaceWith(n);return n;}
function flat(canvas){
 const c=canvas.getContext('2d');let run;
 return {reset(r){run=r;},draw(r){
  if(!c)return;run=r;const w=canvas.width=canvas.clientWidth*devicePixelRatio,h=canvas.height=canvas.clientHeight*devicePixelRatio;
  const [sky,ground]=PAL[r.chapter.theme];c.fillStyle=sky;c.fillRect(0,0,w,h);c.fillStyle=ground;c.fillRect(0,h*.35,w,h*.65);
  const horizon=h*.35, roadTop=w*.09;const project=(lane,d)=>{const f=clamp(1-d/120,0,1),sw=roadTop+(w*.44-roadTop)*f;return [w/2+(lane-1)*sw*.62,horizon+(h-horizon)*f];};
  c.fillStyle='#30323c';c.beginPath();c.moveTo(w/2-roadTop,horizon);c.lineTo(w/2+roadTop,horizon);c.lineTo(w*.94,h);c.lineTo(w*.06,h);c.fill();
  c.strokeStyle='#ab9b71';c.lineWidth=2;for(const a of [-1,1]){c.beginPath();c.moveTo(w/2+a*roadTop/3,horizon);c.lineTo(w/2+a*w*.15,h);c.stroke();}
  for(const o of [...r.objects].reverse()){const d=o.z-r.z;if(o.done||d<0||d>120)continue;const [x,y]=project(o.lane,d),s=5+(1-d/120)*20;c.fillStyle=o.kind==='clue'?'#ffc16d':'#e64c43';c.beginPath();c.arc(x,y,s,0,Math.PI*2);c.fill();}
  const x=w/2+r.x/3.2*w*.26,y=h*.83;c.fillStyle='#111921';c.fillRect(x-w*.065,y-h*.052,w*.13,h*.1);c.fillStyle='#e94b3a';for(let i=-3;i<=3;i++)if(i)c.fillRect(x+i*w*.016,y+h*.025,w*.009,h*.015);
 }};
}

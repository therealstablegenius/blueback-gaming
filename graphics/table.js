// Adapted from therealstablegenius/blueback3dengine b64e1a1193a0d06ccdb7073ea4675ad0b1ab6c29.
// Visual-only adapter. Render the server projection, never infer an opponent's cards.
// Nothing here changes rules, payouts, RNG or ledgers: totals shown on the felt are
// presentation of the cards the server already sent to this seat.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {AxiomHyperEngine} from './AxiomHyperEngine.js';
import {AxiomRenderEngine} from './AxiomRenderEngine.js';
import {cardFace,cardBack,dominoFace,dominoBack,chipTop,chipSide,feltTile,woodGrain,slotFace,wheelArt,crapsLayout,RED_NUMBERS} from './table-art.js';
import {bjTotal,dominoEnds,layoutTray,snakeChain,columnOffsets,crapsSpot,wheelAngle,WHEEL} from './table-layout.js';
const tau=Math.PI*2;

window.mountBlueback=host=>{
 const engine=new AxiomRenderEngine(host),hyper=new AxiomHyperEngine(host,engine);
 const {scene,camera,renderer}=engine;
 engine.controls.enabled=false;renderer.domElement.style.touchAction='pan-y';renderer.shadowMap.enabled=false;
 renderer.localClippingEnabled=true;renderer.toneMappingExposure=.82;
 scene.background=new T.Color(0x0d0809);scene.fog=null;
 // Warm overhead pool of light over the felt; the engine's key and rim lights remain.
 const pool=new T.PointLight(0xffe2b8,2.2,12,1.4);pool.position.set(0,.5,3.4);scene.add(pool);
 const cache=new Map(),mats=new Map(),geos=new Map(),group=new T.Group();scene.add(group);
 const tex=(key,w,h,draw,opts={})=>{
  if(cache.has(key))return cache.get(key);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';draw(ctx,w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=opts.data?T.NoColorSpace:T.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  if(opts.repeat){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(...opts.repeat)}
  cache.set(key,map);return map;
 };
 const mat=(key,make)=>{if(!mats.has(key))mats.set(key,make());return mats.get(key)};
 const geo=(key,make)=>{if(!geos.has(key)){const g=make();g.userData.shared=true;geos.set(key,g)}return geos.get(key)};
 // Physical materials: lacquered brass, cabinet chrome, glass, laminated card stock, ivory polymer.
 const brass=new T.MeshPhysicalMaterial({color:0xd9a54e,metalness:1,roughness:.28,clearcoat:.4,clearcoatRoughness:.2});
 const chrome=new T.MeshPhysicalMaterial({color:0xe9edf2,metalness:1,roughness:.16});
 const blackMetal=new T.MeshPhysicalMaterial({color:0x14100f,metalness:.85,roughness:.38,clearcoat:.6,clearcoatRoughness:.25});
 const dark=new T.MeshPhysicalMaterial({color:0x3a0812,roughness:.34,metalness:.35,clearcoat:.7,clearcoatRoughness:.18});
 const ivory=new T.MeshPhysicalMaterial({color:0xfbf3df,roughness:.42,clearcoat:.5,clearcoatRoughness:.3});
 const glass=new T.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:.04,transparent:true,opacity:.11,clearcoat:1,clearcoatRoughness:.02,depthWrite:false,envMapIntensity:1.6});
 const stock=new T.MeshPhysicalMaterial({color:0xe9e3d6,roughness:.7,metalness:0});
 const tileBody=new T.MeshPhysicalMaterial({color:0xf1ead9,roughness:.36,clearcoat:.65,clearcoatRoughness:.22});
 const tileBack=new T.MeshPhysicalMaterial({color:0x1d1a20,roughness:.3,clearcoat:.8,clearcoatRoughness:.15});
 const leather=new T.MeshPhysicalMaterial({color:0x24110d,roughness:.5,clearcoat:.35,clearcoatRoughness:.45,sheen:.4,sheenColor:new T.Color(0x6a3a28)});
 const woodMat=()=>mat('wood',()=>new T.MeshPhysicalMaterial({map:tex('wood-v2',512,128,woodGrain,{repeat:[3,1]}),roughness:.38,clearcoat:.9,clearcoatRoughness:.12}));
 const glow=(color)=>mat('glow'+color,()=>new T.MeshBasicMaterial({color,transparent:true,opacity:.55,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));
 function glowFrame(w,h,color,parent=group,x=0,y=0,z=-.012,t=.045){
  const g=geo('gframe'+[w,h,t].map(n=>n.toFixed(3)),()=>{const o=rounded(w+t*2,h+t*2,Math.min(w,h)*.1+t);o.holes.push(new T.Path(rounded(w,h,Math.min(w,h)*.1).getPoints(8)));return new T.ShapeGeometry(o,8)});
  return mesh(g,glow(color),x,y,z,parent);
 }
 const art=(key,w,h,fn,rough=.55,extra={})=>mat(key,()=>new T.MeshPhysicalMaterial({map:tex(key,w,h,fn),metalness:0,roughness:rough,envMapIntensity:.55,...extra}));
 const flat=(key,w,h,fn)=>mat(key,()=>new T.MeshBasicMaterial({map:tex(key,w,h,fn),transparent:true,depthWrite:false,toneMapped:false}));
 const LS=1.45; // label scale: labels must stay legible on a 150-220 px tall stage
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');

 function mesh(g,m,x=0,y=0,z=0,parent=group){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 const box=(w,h,d,m,x,y,z,parent)=>mesh(geo('rb'+[w,h,d].map(n=>n.toFixed(3)),()=>new RoundedBoxGeometry(w,h,d,3,Math.min(.055,d/3,w/3,h/3))),m,x,y,z,parent);
 function rounded(w,h,r){
  const x=w/2,y=h/2,s=new T.Shape();
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
  s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s;
 }
 function faceGeo(w,h,r){
  return geo('face'+w.toFixed(3)+'x'+h.toFixed(3),()=>{
   const g=new T.ShapeGeometry(rounded(w,h,r),6),p=g.attributes.position,uv=g.attributes.uv;
   for(let j=0;j<p.count;j++)uv.setXY(j,p.getX(j)/w+.5,p.getY(j)/h+.5);return g});
 }
 // ---- Text --------------------------------------------------------------
 function label(text,size0,{color='#f8e7c0',bg=null,font='700',family='Georgia, serif',border=null,x=0,y=0,z=.02,parent=group,align='center'}={}){
  const size=size0*LS;text=String(text);const key='label:'+[text,color,bg,font,family,border].join('|');
  const m=mat(key,()=>{
   const probe=document.createElement('canvas').getContext('2d');probe.font=font+' 72px '+family;
   const tw=Math.ceil(probe.measureText(text).width)+(bg?72:24);
   const map=tex(key,tw,104,(c,w,h)=>{
    c.font=font+' 72px '+family;
    if(bg){c.fillStyle=bg;c.beginPath();c.roundRect(4,6,w-8,h-12,44);c.fill();if(border){c.strokeStyle=border;c.lineWidth=5;c.stroke()}}
    c.fillStyle='#0009';c.fillText(text,w/2+2,h/2+5);c.fillStyle=color;c.fillText(text,w/2,h/2+3);
   });
   const mm=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});mm.userData.aspect=tw/104;return mm;
  });
  const w=size*m.userData.aspect,o=mesh(geo('plane1',()=>new T.PlaneGeometry(1,1)),m,x,y,z,parent);
  o.scale.set(w,size,1);if(align==='left')o.position.x+=w/2;if(align==='right')o.position.x-=w/2;o.userData.label=text;return o;
 }
 // ---- Physical props ----------------------------------------------------
 const CARD_R=.075;
 function card(v,w,{back=false,parent=group}={}){
  const h=w*1.4,t=w*.012,g=new T.Group();parent.add(g);
  const body=geo('cardbody'+w.toFixed(3),()=>{const e=new T.ExtrudeGeometry(rounded(w,h,w*CARD_R),{depth:t,bevelEnabled:false,curveSegments:6});e.translate(0,0,-t/2);return e});
  mesh(body,stock,0,0,0,g);
  const hidden=back||v==null||typeof v!=='number';
  const front=mesh(faceGeo(w,h,w*CARD_R),hidden?art('cardback-v2',320,448,cardBack,.5,{clearcoat:.25}):art('card-v2:'+v,320,448,(c,W,H)=>cardFace(c,W,H,v),.62,{envMapIntensity:.35}),0,0,t/2+.0006,g);
  const rear=mesh(faceGeo(w,h,w*CARD_R),art('cardback-v2',320,448,cardBack,.5,{clearcoat:.25}),0,0,-t/2-.0006,g);rear.rotation.y=Math.PI;
  g.userData={w,h,face:front};return g;
 }
 function shadow(w,h,parent=group,x=0,y=0,z=-.004){
  const m=mat('contact',()=>new T.MeshBasicMaterial({map:tex('contact-v2',256,256,c=>{c.clearRect(0,0,256,256);c.shadowColor='#000';c.shadowBlur=26;c.fillStyle='#000a';c.beginPath();c.roundRect(40,40,176,176,18);c.fill()}),transparent:true,depthWrite:false,opacity:.6,toneMapped:false}));
  const o=mesh(geo('plane1',()=>new T.PlaneGeometry(1,1)),m,x+.012,y-.016,z,parent);o.scale.set(w*1.32,h*1.32,1);return o;
 }
 function domino(v,len,{back=false,parent=group,vertical=false}={}){
  const wid=len/2,d=wid*.32,g=new T.Group(),inner=new T.Group();parent.add(g);g.add(inner);
  if(vertical)inner.rotation.z=-Math.PI/2;
  box(len,wid,d,back?tileBack:tileBody,0,0,0,inner);
  if(!back){
   const f=mesh(faceGeo(len*.95,wid*.92,wid*.08),art('domino-v2:'+v.join('-'),512,256,(c,W,H)=>dominoFace(c,W,H,v),.4,{clearcoat:.6,clearcoatRoughness:.2}),0,0,d/2+.0015,inner);
   g.userData.face=f;
  }else mesh(faceGeo(len*.95,wid*.92,wid*.08),art('domino-back-v2',512,256,dominoBack,.35,{clearcoat:.8}),0,0,d/2+.0015,inner);
  g.userData.depth=d;return g;
 }
 const CHIP={red:['#b3122a','#f4efe6'],blue:['#1d3f8f','#f4efe6'],green:['#0f6b3f','#f4efe6'],black:['#1b1a1c','#e5c06e'],gold:['#c89b3c','#2b1a0c']};
 function chips(stake,color,x,y,parent=group,r=.11){
  const n=Math.max(1,Math.min(8,Math.ceil(stake/60))),h=r*.2,g=new T.Group();g.position.set(x,y,0);parent.add(g);
  const [base,edge]=CHIP[color]||CHIP.red;
  const side=mat('chipside'+color,()=>new T.MeshPhysicalMaterial({map:tex('chipside-v2'+color,256,32,(c,W,H)=>chipSide(c,W,H,base,edge),{repeat:[1,1]}),roughness:.45,clearcoat:.5}));
  const top=mat('chiptop'+color,()=>new T.MeshPhysicalMaterial({map:tex('chiptop-v2'+color,256,256,(c,W,H)=>chipTop(c,W,H,base,edge)),roughness:.4,clearcoat:.6,clearcoatRoughness:.2}));
  const cg=geo('chip'+r.toFixed(3),()=>{const c=new T.CylinderGeometry(r,r,h,40,1);c.rotateX(Math.PI/2);return c});
  for(let i=0;i<n;i++){const o=mesh(cg,[side,top,top],(i%2?.004:-.003),(i%3-1)*.003,h/2+i*h*1.02,g)}
  shadow(r*1.6,r*1.6,g,0,0,.001);
  return g;
 }
 // ---- Table shell: wood rail, leather pad, sheen felt and printed layout ----
 function shell(W,H,feltColor,print){
  const rail=.16,outer=rounded(W+rail*2,H+rail*2,.34),inner=rounded(W,H,.24);outer.holes.push(new T.Path(inner.getPoints(12)));
  const pad=new T.ExtrudeGeometry(outer,{depth:.06,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:4,curveSegments:12});
  mesh(pad,leather,0,0,-.08);
  const trimO=rounded(W+.03,H+.03,.25),trimI=rounded(W-.01,H-.01,.235);trimO.holes.push(new T.Path(trimI.getPoints(12)));
  mesh(new T.ExtrudeGeometry(trimO,{depth:.03,bevelEnabled:false,curveSegments:12}),woodMat(),0,0,-.05);
  const felt=mat('felt'+feltColor,()=>new T.MeshPhysicalMaterial({color:feltColor,map:tex('felt-tile-v2',256,256,feltTile,{repeat:[W*1.5,H*1.5]}),roughness:.95,envMapIntensity:.35,sheen:.7,sheenRoughness:.65,sheenColor:new T.Color(feltColor).lerp(new T.Color(0xffffff),.18)}));
  mesh(new T.ShapeGeometry(rounded(W,H,.24),12),felt,0,0,-.03);
  if(print)mesh(geo('printplane'+W.toFixed(2)+H.toFixed(2),()=>new T.PlaneGeometry(W,H)),print,0,0,-.028);
 }
 const printMat=(key,W,H,draw)=>mat(key,()=>new T.MeshStandardMaterial({map:tex(key,Math.round(W*200),Math.round(H*200),(c,w,h)=>{c.scale(200,200);draw(c,W,H)}),transparent:true,depthWrite:false,roughness:.9}));
 const printText=(c,text,x,y,size,color='#e7c98299',font='700')=>{c.font=font+' '+size+'px Georgia, serif';c.fillStyle=color;c.fillText(text,x,y)};
 const outline=(c,x,y,w,h,r=.06,color='#e7c98266',lw=.018)=>{c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.stroke()};

 // ---- Scene state -------------------------------------------------------
 let key='',objects=[],controls=[],raf=0,view={w:5,h:2},rotor=null,ball=null,priorRound=-1,spin=null,began=0;
 let prev=new Map(),next=new Map(),roomId=null,trays=[],anims=[],lastFrame=null,lost=false;
 const scroll=new Map();
 const aspect=()=>Math.max(.5,(host.clientWidth||980)/(host.clientHeight||200));
 // Register a placed prop under a stable identity. If it is new, it is dealt in; if it moved, it
 // glides from the old spot; if its face changed (hole card turned) it flips. Unchanged props stay put.
 function place(o,id,{from=null,sig='',delay=0}={}){
  const pos=o.position.clone(),rz=o.rotation.z;next.set(id,{x:pos.x,y:pos.y,z:pos.z,rz,sig});
  if(reduce.matches)return o;
  const old=prev.get(id);
  if(!old){if(prev.size||from?.always)anims.push({o,kind:'deal',from:from||{x:pos.x,y:pos.y+.6},to:pos,rz,delay})}
  else if(Math.hypot(old.x-pos.x,old.y-pos.y)>.01)anims.push({o,kind:'move',from:old,to:pos,rz,delay});
  if(old&&old.sig!==sig&&sig)anims.push({o,kind:'flip',to:pos,rz,delay});
  return o;
 }
 function stepAnims(now){
  let live=false;
  for(const a of anims){
   if(a.t0==null)a.t0=now+a.delay;
   const t=Math.min(1,Math.max(0,(now-a.t0)/(a.kind==='flip'?420:a.kind==='spin'?2600:380))),e=1-(1-t)**3;
   if(a.kind==='flip'){a.o.rotation.y=Math.PI*(1-e);a.o.position.z=a.to.z+.25*Math.sin(Math.PI*t)}
   else if(a.kind==='spin'){a.step(e,t)}
   else if(a.kind==='tumble'){a.o.rotation.x=a.rx*(1-e);a.o.rotation.y=a.ry*(1-e);a.o.position.set(a.from.x+(a.to.x-a.from.x)*e,a.from.y+(a.to.y-a.from.y)*e,a.to.z+.5*Math.sin(Math.PI*t))}
   else{a.o.position.set(a.from.x+(a.to.x-a.from.x)*e,a.from.y+(a.to.y-a.from.y)*e,a.to.z+(a.kind==='deal'?.3:.12)*Math.sin(Math.PI*t));a.o.rotation.z=a.rz+(a.kind==='deal'?(1-e)*.35:0)}
   if(t<1)live=true;
  }
  if(!live)anims=[];
  return live;
 }
 function render(now){
  if(lost)return;
  const angle=hyper._stepDeterministicPhysics(now);
  let live=stepAnims(now);
  if(spin){
   const t=reduce.matches?1:Math.min(1,Math.max(0,(now-began)/850));
   objects.forEach((o,i)=>{const q=Math.min(1,t*1.35/(1+i*.055));o.rotation.x=(1-q)**2*tau;o.position.z=o.userData.z+.13*Math.sin(q*Math.PI)});
   if(t<1)live=true;else{spin=null;hyper.injectAxiomTelemetry({})}
  }
  group.rotation.y=spin&&!reduce.matches?Math.sin(angle)*.025:0;
  renderer.render(scene,camera);
  cancelAnimationFrame(raf);if(live)raf=requestAnimationFrame(render);
 }
 const kick=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(render)};
 function fit(){
  const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=30;camera.near=.05;camera.far=60;
  const tilt=lastFrame?.grid?0:.16,dist=Math.max(view.w/camera.aspect,view.h)*1.035/(2*Math.tan(camera.fov*Math.PI/360))+.36;
  camera.position.set(0,-Math.sin(tilt)*dist,Math.cos(tilt)*dist);camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
 }
 let lastAspect=0;
 const observer=new ResizeObserver(()=>{
  const a=aspect();
  // Layouts depend on the stage shape; rebuild tables when the shape changes meaningfully.
  if(lastFrame&&!lastFrame.grid&&Math.abs(a-lastAspect)/a>.04){key='';draw(lastFrame,true)}else{fit();render(performance.now())}
 });observer.observe(host);

 // ---- Context loss: hand the room back to the DOM table, rebuild on restore --
 const canvas=renderer.domElement;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;cancelAnimationFrame(raf);document.body.classList.remove('rendered');document.body.classList.add('webgl-lost')});
 canvas.addEventListener('webglcontextrestored',()=>{
  lost=false;document.body.classList.remove('webgl-lost');
  try{const pm=new T.PMREMGenerator(renderer);scene.environment?.dispose?.();scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;pm.dispose()}catch(err){console.warn('environment rebuild',err)}
  for(const t of cache.values())t.needsUpdate=true;
  key='';prev=new Map();
  window.dispatchEvent(new Event('blueback3d:restored'));
 });

 // ---- Input: recursive picking mapped to the hand index, tray dragging, arrows --
 const ray=new T.Raycaster(),zPlane=new T.Plane(new T.Vector3(0,0,1),0),hit=new T.Vector3();
 function toWorld(e){
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  return ray.ray.intersectPlane(zPlane,hit)?hit.clone():null;
 }
 const trayAt=p=>p&&trays.find(t=>t.overflow&&p.y>t.y-t.band&&p.y<t.y+t.band&&p.x>t.x0-.3&&p.x<t.x1+.3);
 let drag=null,suppress=false;
 canvas.addEventListener('pointerdown',e=>{const p=toWorld(e),t=trayAt(p);suppress=false;drag=t?{t,x:p.x,start:t.offset,id:e.pointerId,moved:false}:null});
 canvas.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;const p=toWorld(e);if(!p)return;
  const dx=p.x-drag.x;if(!drag.moved&&Math.abs(dx)<.06)return;
  if(!drag.moved){drag.moved=true;try{canvas.setPointerCapture(e.pointerId)}catch{}}
  setOffset(drag.t,drag.start-dx);suppress=true;
 });
 const endDrag=()=>{drag=null};
 canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
 canvas.addEventListener('wheel',e=>{
  const t=trayAt(toWorld(e));if(!t)return;
  const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.shiftKey?e.deltaY:0;if(!d)return;
  e.preventDefault();setOffset(t,t.offset+d*.004);
 },{passive:false});
 function setOffset(t,v){
  t.offset=Math.max(0,Math.min(t.max,v));scroll.set(t.id,t.offset);
  t.holder.position.x=-t.offset;
  t.arrows[0].visible=t.offset>.01;t.arrows[1].visible=t.offset<t.max-.01;
  t.items.forEach(o=>{const x=o.position.x-t.offset;o.visible=x>t.x0-o.userData.w&&x<t.x1+o.userData.w});
  kick();
 }
 canvas.addEventListener('click',e=>{
  if(suppress){suppress=false;return}
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  const c=ray.intersectObjects(controls,true)[0];
  if(c){let o=c.object;while(o&&!o.userData.onPick)o=o.parent;o?.userData.onPick();return}
  for(const h of ray.intersectObjects(objects.filter(o=>o.visible),true)){
   let o=h.object;while(o&&!objects.includes(o))o=o.parent;if(!o)continue;
   const t=o.userData.tray;if(t&&(h.point.x<t.x0-.01||h.point.x>t.x1+.01))continue;
   window.stagePick?.(objects.indexOf(o));return;
  }
 });

 // A horizontal hand tray: fixed-size items, clipped to its window and scrollable when long.
 function tray(id,items,{x0,x1,y,itemW,itemH=itemW*1.4,gap,make,selected=[],marks=[]}){
  const t={id,x0,x1,y,band:itemH/2+.06,items:[],holder:new T.Group(),offset:0,max:0,overflow:false,arrows:[]};
  group.add(t.holder);
  const L=layoutTray(items.length,itemW,gap,x1-x0);t.max=L.max;t.overflow=L.overflow;
  const planes=[new T.Plane(new T.Vector3(1,0,0),-(x0-.02)),new T.Plane(new T.Vector3(-1,0,0),x1+.02)];
  items.forEach((v,i)=>{
   const o=make(v,i,t.holder);o.position.x=(x0+x1)/2+L.xs[i];o.position.y=y+(selected.includes(i)?itemW*.22:0);
   o.userData.tray=t;o.userData.w=itemW;
   if(t.overflow)o.traverse(m=>{if(m.material&&!Array.isArray(m.material)){const k=m.material.uuid+':clip:'+id;m.material=mat(k,()=>{const c=m.material.clone();c.clippingPlanes=planes;return c})}});
   if(selected.includes(i))glowFrame(o.userData.gw||itemW*1.04,o.userData.gh||itemW*1.44,0xffc96a,o,0,0,.004,.05);
   if(marks[i]){const g=mesh(geo('plane1',()=>new T.PlaneGeometry(1,1)),glow(0x6dffb0),0,-(o.userData.gh||itemW*1.4)/2-.035,0,o);g.scale.set(itemW*.8,.03,1)}
   objects.push(o);t.items.push(o);
  });
  for(const s of [-1,1]){
   const a=label(s<0?'‹':'›',itemW*.9,{bg:'#000000b0',border:'#e2b766',color:'#ffe2a1',x:s<0?x0+.02:x1-.02,y,z:.12});
   a.userData.onPick=()=>setOffset(t,t.offset+s*(x1-x0)*.8);controls.push(a);t.arrows.push(a);a.visible=false;
  }
  if(t.overflow){
   // Keep the player's scroll; reveal newly added items and the latest selection.
   const memo=scroll.get(id+':n');let o=scroll.has(id)?scroll.get(id):0;
   if(memo!=null&&items.length>memo)o=t.max;
   const winW=x1-x0;
   if(selected.length){const xi=L.xs[selected.at(-1)];o=Math.min(Math.max(o,xi+winW/2-winW+itemW/2+.02-0),xi+winW/2-itemW/2-.02)}
   setOffset(t,o);
   label('Drag or use ‹ › to see all '+items.length,itemW*.2,{color:'#f3d79acc',font:'600',family:'system-ui, sans-serif',x:(x0+x1)/2,y:y-itemH/2-.1,z:.05});
  }
  scroll.set(id+':n',items.length);trays.push(t);return t;
 }

 function clear(){
  group.traverse(o=>{if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose()});
  group.clear();objects=[];controls=[];trays=[];rotor=null;ball=null;spin=null;anims=[];cancelAnimationFrame(raf);
 }
 function animate(kind){cancelAnimationFrame(raf);began=performance.now();spin=kind;hyper.injectAxiomTelemetry({targetKelvin:6800,angularMultiplier:9,flux:1.4})}

 // ---- Slot cabinets: chrome bezel, smoked glass, curved reel strips --------
 function reels(grid){
  const n=grid.length,m=grid[0].length,w=4.95/n,h=1.64/m;
  if(objects.length===0){
   box(5.42,2.06,.3,chrome,0,0,-.3);box(5.3,1.95,.26,blackMetal,0,0,-.2);
   box(5.16,1.8,.06,dark,0,0,-.08);
   for(let i=0;i<=n;i++)box(.05,1.76,.14,brass,(i-n/2)*w,0,.05);
   for(let i=0;i<n*m;i++){
    const g=new T.PlaneGeometry(w-.085,h-.015,1,32),pos=g.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setZ(j,-.22*pos.getY(j)**2);
    const o=mesh(g,ivory,(Math.floor(i/m)-(n-1)/2)*w,((m-1)/2-i%m)*h,.14);o.userData.z=.14;objects.push(o)
   }
   // Reel-window shading top and bottom sells the drum curvature.
   const shade=flat('reelshade-v1',8,256,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#000c');g.addColorStop(.18,'#0000');g.addColorStop(.82,'#0000');g.addColorStop(1,'#000c');c.fillStyle=g;c.fillRect(0,0,W,H)});
   mesh(new T.PlaneGeometry(5.0,1.74),shade,0,0,.19);
   // Smoked cabinet glass with a soft diagonal reflection streak.
   mesh(new T.PlaneGeometry(5.2,1.86),glass,0,0,.24);
   const streak=flat('glass-streak-v1',512,128,(c,W,H)=>{const g=c.createLinearGradient(0,0,W,H);g.addColorStop(.3,'#fff0');g.addColorStop(.42,'#ffffff16');g.addColorStop(.47,'#ffffff07');g.addColorStop(.55,'#fff0');c.fillStyle=g;c.fillRect(0,0,W,H)});
   mesh(new T.PlaneGeometry(5.2,1.86),streak,0,0,.245);
  }
  grid.flat().forEach((v,i)=>objects[i].material=mat('slot-v2:'+v,()=>new T.MeshPhysicalMaterial({map:tex('slot-v2:'+v,512,512,(c,W,H)=>slotFace(c,W,H,v)),roughness:.32,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:.6})));
 }

 // ---- Games --------------------------------------------------------------
 const FELT={green:0x0d5a43,teal:0x0b4b4f,red:0x5c0f1d,brown:0x4a382b,blue:0x173f66};
 function frame(Hgt,maxRatio=3.4,minW=0){const W=Math.max(minW,Math.min(Hgt*maxRatio,Hgt*aspect()-.4));view={w:W+.5,h:Hgt+.5};return W}
 function hand(id,cards,W,y,cw,{selected=[],x0=-W/2+.2,x1=W/2-.2,back=false}={}){
  return tray(id,cards,{x0,x1,y,itemW:cw,gap:cw*.12,selected,make:(v,i,parent)=>{
   const g=card(v,cw,{back,parent});g.userData.gw=cw*1.04;g.userData.gh=cw*1.44;shadow(cw,cw*1.4,g,0,0,-.006);
   place(g,id+':'+(typeof v==='number'?v:'x'+i),{from:{x:W/2-.4,y:.9},sig:String(v),delay:i*70});return g}});
 }
 function row(id,cards,cx,y,cw,{overlap=.62,sideways=[],source={x:0,y:1.2}}={}){
  const step=cw*overlap;cards.forEach((v,i)=>{
   const g=card(v,cw);g.position.set(cx+(i-(cards.length-1)/2)*step,y,i*.004);if(sideways.includes(i))g.rotation.z=Math.PI/2;
   shadow(cw,cw*1.4,g,0,0,-.006);
   place(g,id+':'+i,{from:source,sig:v==null?'down':String(v),delay:i*90});
  });
 }
 const totalText=v=>v.total>21?'BUST '+v.total:v.natural?'BLACKJACK':(v.soft&&v.total<21?'SOFT ':'')+v.total;

 function blackjack(s,p){
  const H=2.6,W=frame(H,4.8);
  shell(W,H,FELT.green,printMat('bjprint'+W.toFixed(2),W,H,(c,w,h)=>{c.translate(w/2,h/2);
   printText(c,'BLACKJACK PAYS 3 TO 2',0,-.06,.14);printText(c,'DEALER STANDS ON SOFT 17',0,.1,.09,'#e7c98277','600')}));
  const dealer=s?.dealer||[null,null],mine=s?(s.finished?s.hands?.[p]:s.hand)||[]:[],cw=.6,dy=.68,py=-.5;
  // Dealer band (top): the hole card shows the Blueback back until the server reveals it.
  row('dealer',dealer,0,dy,cw,{source:{x:W/2-.45,y:.95}});
  const known=dealer.filter(v=>typeof v==='number'),hidden=dealer.some(v=>v==null);
  const dv=bjTotal(known),dl=-((dealer.length-1)*cw*.62+cw)/2-.14;
  label('DEALER',.13,{x:dl,y:dy+.17,align:'right',color:'#f1d394'});
  label(hidden?dv.total+' + ?':totalText(dv),.19,{bg:'#0b1612e6',border:'#d9b46a',color:hidden?'#f4e2b8':dv.total>21?'#ff8a8a':'#ffffff',x:dl,y:dy-.1,align:'right'});
  if(hidden)label('HOLE CARD',.06,{x:((dealer.length-1)*cw*.62)/2,y:dy-cw*.7-.08,color:'#d8c79bcc',family:'system-ui, sans-serif'});
  // Shoe at the dealer's left (stage right).
  if(W>3.9){const shoe=box(.56,.74,.18,blackMetal,W/2-.5,dy,0);card(null,.46,{parent:shoe}).position.set(-.02,0,.1)}
  // Player band (bottom) is a tray: cards keep their size and scroll if the hand grows long.
  const trayW=Math.min(W-3.0,Math.max(cw*1.3,mine.length*cw*1.12));
  hand('me',mine,W,py,cw,{x0:-trayW/2,x1:trayW/2});
  const pv=bjTotal(mine),lx=-trayW/2-.14;
  label('YOU',.13,{x:lx,y:py+.17,align:'right',color:'#f1d394'});
  if(mine.length)label(totalText(pv),.19,{bg:'#0b1612e6',border:'#d9b46a',color:pv.total>21?'#ff8a8a':pv.natural?'#ffe08a':'#ffffff',x:lx,y:py-.1,align:'right'});
  const rx=trayW/2+.32;
  if(s?.stakes){chips(s.stakes[p],'red',rx,py+.12,group,.13);label('STAKE '+s.stakes[p],.06,{x:rx,y:py-.12,color:'#f3e3bf',family:'system-ui, sans-serif'})}
  if(s?.results?.[p]!=null){const r=s.results[p];label(r>0?'WIN +'+r:r<0?'LOSE '+r:'PUSH',.13,{bg:r>0?'#0f5132ee':r<0?'#5a1020ee':'#333e',border:'#ffd98a',x:rx,y:py-.34})}
  // Other seat: a card count only while live (never infer their cards); the hand once settled.
  {
   const wide=W>6.6,ox=-W/2+(wide?.9:.62),oy=wide?-.38:dy-.02,oh=s?.finished?s.hands?.[1-p]:null;
   label('OTHER SEAT',.09,{x:ox,y:oy+.36,color:'#e7c982cc'});
   const list=oh||Array.from({length:s?.opponentCount||0},()=>null);
   list.forEach((v,i)=>{const g=card(v,.36);g.position.set(ox+(i-(list.length-1)/2)*.2,oy,i*.003);place(g,'opp:'+i,{from:{x:W/2-.45,y:.9},sig:v==null?'down':String(v)})});
   if(oh)label(totalText(bjTotal(oh)),.09,{x:ox,y:oy-.36,color:'#fff'});
  }
 }

 function dominoes(s,p){
  const H=2.5,W=frame(H,4.8);
  shell(W,H,FELT.brown,null);
  const board=s?.board||[],mine=s?.hand||(s?[]:[[6,6],[5,3],[4,1],[2,2],[6,3]]),ends=dominoEnds(board);
  // Chain region: upper 60% of the table. Snakes in rows; doubles stand crosswise.
  const top=1.1,bottom=-.22;
  const chain=snakeChain(board,{width:Math.min(W-1.0,8.5),height:top-bottom,maxLen:.62}),len=chain.len;
  const oy=(top+bottom)/2+(chain.rows-1)*len*.8/2;
  if(!board.length)label(s?'Lead any tile':'Dominoes',.16,{x:0,y:.55,color:'#f1d394aa'});
  chain.tiles.forEach((t,i)=>{
   const g=domino(t.show,len,{vertical:t.double});g.position.set(t.x,oy-t.row*len*.8,0);
   shadow(t.double?len/2:len,t.double?len:len/2,g,0,0,-g.userData.depth/2-.002);
   place(g,'chain:'+[...t.tile].sort().join('-'),{from:{x:0,y:-.9}});
  });
  // Playable ends: glowing markers with the number that must be matched.
  if(board.length){
   for(const [side,e] of [['LEFT',chain.left],['RIGHT',chain.right]]){
    const ey=oy-e.row*chain.len*.8;
    mesh(geo('ring',()=>new T.RingGeometry(.085,.115,40)),glow(0x7dffb8),e.x,ey,.08);
    label(String(e.value),.12,{color:'#cffff0',x:e.x,y:ey,z:.09,font:'900',family:'system-ui, sans-serif'});
    label(side+' END',.085,{bg:'#06231aee',border:'#7dffb8',color:'#cffff0',x:e.x,y:ey+(side==='LEFT'?.17:-.17),z:.1,family:'system-ui, sans-serif'});
   }
  }
  // Hand tray: vertical tiles, never shrunk; scroll when long. Playable tiles underlined.
  const tl=.6,marks=mine.map(t=>!board.length||t.some(x=>ends.includes(x)));
  tray('dom-hand',mine,{x0:-W/2+.55,x1:W/2-1.25,y:-.78,itemW:tl/2,itemH:tl,gap:tl*.16,selected:[],marks:s&&s.turn===p&&!s.finished?marks:[],make:(v,i,parent)=>{
   const g=domino(v,tl,{parent,vertical:true});g.userData.gw=tl/2*1.06;g.userData.gh=tl*1.04;
   shadow(tl/2,tl,g,0,0,-g.userData.depth/2-.002);
   return place(g,'hand:'+[...v].sort().join('-'),{from:{x:W/2-.7,y:-.3},delay:i*60});
  }});
  // Boneyard and other seat.
  const bx=W/2-.6;
  label('BONEYARD '+(s?.stockCount??'—'),.1,{x:bx,y:-.38,color:'#f0d39bcc'});
  for(let i=0;i<Math.min(6,s?.stockCount??0);i++){const g=domino([0,0],.3,{back:true});g.position.set(bx-.12+(i%3)*.12,-.62-Math.floor(i/3)*.17,0);g.rotation.z=Math.PI/2+(i%2?.05:-.04)}
  if(s)label('OTHER SEAT · '+s.opponentCount+' TILES',.09,{x:bx,y:-1.03,color:'#f0d39bcc'});
 }

 function solitaire(s){
  const H=2.7,b=s?.board,W=frame(H,3.2,0);
  shell(W,H,FELT.teal,null);
  const cw=Math.min(.42,(W-.4)/12.6),ch=cw*1.4,colGap=cw*1.16,ox=-cw*.52,left=-colGap*3+ox;
  const topY=H/2-.14-ch/2,tabTop=topY;
  // Stock and waste on the left, foundations on the right; tableau in the middle.
  const sx=left-colGap*1.45,fx=left+colGap*7.35;
  const slot=(x,y,text)=>{const o=mesh(faceGeo(cw,ch,cw*CARD_R),mat('slot',()=>new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.22,depthWrite:false})),x,y,-.02);if(text)label(text,cw*.42,{x,y,z:-.015,color:'#ffffff40'});return o};
  slot(sx,topY,'↺');
  const stockN=b?.stockCount??24;
  for(let i=0;i<Math.min(4,stockN);i++){const g=card(null,cw);g.position.set(sx-i*.012,topY+i*.012,i*.006)}
  label('STOCK '+stockN,cw*.24,{x:sx,y:topY-ch/2-.08,color:'#e9f3e8cc',family:'system-ui, sans-serif'});
  const waste=b?.waste||[];
  slot(sx,topY-ch-.3);
  waste.slice(-3).forEach((v,i,a)=>{const g=card(v,cw);g.position.set(sx-cw*.1+i*cw*.12,topY-ch-.3,.01+i*.006);shadow(cw,ch,g,0,0,-.006);if(i===a.length-1)place(g,'c:'+v,{from:{x:sx,y:topY}})});
  label('WASTE',cw*.24,{x:sx,y:topY-ch*1.5-.38,color:'#e9f3e8cc',family:'system-ui, sans-serif'});
  const suits='♠♥♦♣';
  for(let f=0;f<4;f++){
   const x=fx+(f%2)*colGap,y=topY-Math.floor(f/2)*(ch+.12),pile=b?.foundations?.[f]||[];
   slot(x,y,suits[f]);
   if(pile.length){const g=card(pile.at(-1),cw);g.position.set(x,y,.01);shadow(cw,ch,g,0,0,-.006);place(g,'c:'+pile.at(-1),{})}
  }
  label('FOUNDATIONS',cw*.24,{x:fx+colGap/2,y:topY-ch*1.5-.2,color:'#e9f3e8cc',family:'system-ui, sans-serif'});
  if(s?.opponentFoundations!=null)label('Other seat: '+s.opponentFoundations+'/52',cw*.24,{x:fx+colGap/2,y:topY-ch*1.5-.38,color:'#f3d79acc',family:'system-ui, sans-serif'});
  const cols=b?.tableau||Array.from({length:7},(_,i)=>({cards:[...Array(i).fill(null),i*7%52]}));
  const avail=tabTop-(-H/2+.1+ch/2);
  cols.forEach((t,ci)=>{
   const x=left+ci*colGap,list=t.cards||[];
   slot(x,tabTop,'K');
   const ys=columnOffsets(list.map(v=>v==null),{down:ch*.12,up:ch*.27,avail});
   list.forEach((v,i)=>{
    const g=card(v,cw);g.position.set(x,tabTop-ys[i],.004+i*.005);if(i===list.length-1)shadow(cw,ch,g,0,0,-.006);
    place(g,v==null?'down:'+ci+':'+i:'c:'+v,{from:{x:sx,y:topY},sig:v==null?'down':String(v),delay:prev.size?0:(ci+i)*25});
   });
  });
 }

 function baccarat(s,p){
  const H=2.5,W=frame(H);
  const zx=Math.min(W*.27,2.05),ZW=Math.min(1.95,W*.4),ZH=1.3;
  shell(W,H,FELT.red,printMat('bacprint'+W.toFixed(2),W,H,(c,w,h)=>{c.translate(w/2,h/2);
   outline(c,-zx,.05,ZW,ZH,.12,'#f1cf8a77',.02);outline(c,zx,.05,ZW,ZH,.12,'#f1cf8a77',.02);outline(c,0,.75,.7,.36,.1,'#f1cf8a55',.016);
   printText(c,'PLAYER',-zx,-.85,.17);printText(c,'BANKER',zx,-.85,.17);printText(c,'TIE',0,.75,.12,'#f1cf8a88')}));
  const P=s?.player||[],B=s?.banker||[],cw=.56;
  if(!P.length)label(s?.locked?.[p]?'Waiting for the other seat':'Pick Player, Banker or Tie',.13,{x:0,y:.12,color:'#f7deb0cc'});
  row('pl',P,-zx,.0,cw,{overlap:1.08,sideways:[2],source:{x:0,y:1.1}});
  row('bk',B,zx,.0,cw,{overlap:1.08,sideways:[2],source:{x:0,y:1.1}});
  const res=s?.result;
  if(s?.totals){
   [[-zx,s.totals[0],'player'],[zx,s.totals[1],'banker']].forEach(([x,v,side])=>{
    const win=res===side||res==='tie';
    label(String(v),.22,{bg:win?'#ffd77ae8':'#000000c8',border:'#ffe1a0',color:win?'#3b0c0c':'#fff',x:x+(x<0?ZW/2-.05:-ZW/2+.05),y:.8});
    if(res===side)glowFrame(ZW,ZH,0xffd36a,group,x,-.05,-.02,.06);
   });
   label(res==='tie'?'TIE '+s.totals[0]+'–'+s.totals[1]:(res==='player'?'PLAYER':'BANKER')+' WINS '+Math.max(...s.totals)+'–'+Math.min(...s.totals),W<5.2?.11:.14,{bg:'#140608e8',border:'#ffd98a',x:0,y:W<5.2?.98:.3});
  }
  // Pick markers: your chip (and the other seat's once revealed).
  const spot={player:[-zx-ZW/2+.22,-.55],banker:[zx+ZW/2-.22,-.55],tie:[0,-.75]};
  (s?.picks||[]).forEach((pick,seat)=>{if(pick&&spot[pick]){const[x,y]=spot[pick];chips(60,seat===p?'gold':'blue',x+(seat===p?0:.26),y,group,.1);if(seat===p)label('YOUR PICK',.07,{x,y:y-.17,color:'#ffe7b5'})}});
 }

 function craps(s,p){
  const H=2.5,W=frame(H,3.4),LW=Math.min(W,6.6),LH=H;
  shell(W,H,FELT.green,printMat('crapsprint'+W.toFixed(2),W,H,(c,w,h)=>{c.translate((w-LW)/2,0);crapsLayout(c,LW,LH)}));
  const at=(k,pt,i)=>{const r=crapsSpot(k,pt,LW,LH);return [r.x-LW/2+(i%3)*.09,LH/2-r.y+Math.floor(i/3)*.06]};
  const counts=new Map();
  for(const b of s?.bets||[]){const parent=b.parent!=null?(s.bets.find(x=>x.id===b.parent)):null;const k=b.kind==='odds'?(parent?.kind||'pass')+':odds':b.kind;const pt=b.point??parent?.point??null;const slot=k+':'+pt;const n=counts.get(slot)||0;counts.set(slot,n+1);const [x,y]=at(k,pt,n);chips(b.stake,b.p===p?'red':'blue',x,y,group,.095)}
  // Puck: OFF on the come-out (black, corner), ON over the established point box.
  const pk=crapsSpot('puck',s?.point??null,LW,LH),pg=new T.Group();pg.position.set(pk.x-LW/2,LH/2-pk.y,.03);group.add(pg);
  const on=s?.point!=null;
  mesh(geo('puck',()=>{const c=new T.CylinderGeometry(.13,.13,.05,40);c.rotateX(Math.PI/2);return c}),on?ivory:blackMetal,0,0,0,pg);
  label(on?'ON':'OFF',.09,{color:on?'#111':'#fff',font:'900',family:'system-ui, sans-serif',z:.03,parent:pg});
  place(pg,'puck',{sig:String(s?.point)});
  // Dice resting in the come box (right), tumbling only when a new roll arrives.
  const dice=s?.dice||[5,2],dz=.12;
  dice.forEach((v,i)=>{
   const g=new T.Group();g.position.set(LW*.22+i*.3,LH/2-LH*.43,dz);group.add(g);
   box(.24,.24,.24,mat('die',()=>new T.MeshPhysicalMaterial({color:0xc4182a,roughness:.12,transmission:0,clearcoat:1,clearcoatRoughness:.05})),0,0,0,g);
   mesh(faceGeo(.2,.2,.03),art('die-v2:'+v,256,256,(c,w,h)=>{c.fillStyle='#c4182a';c.fillRect(0,0,w,h);const d=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][v];c.fillStyle='#fff8ec';for(const j of d){c.beginPath();c.arc(128+(j%3-1)*68,128+(Math.floor(j/3)-1)*68,21,0,tau);c.fill()}},.15,{clearcoat:1}),0,0,.121,g);
   g.rotation.z=(i?.32:-.18);
   const id='die:'+i,old=prev.get(id);next.set(id,{x:g.position.x,y:g.position.y,z:dz,rz:g.rotation.z,sig:String(s?.rolls)});
   if(!reduce.matches&&old&&old.sig!==String(s?.rolls))anims.push({o:g,kind:'tumble',from:{x:W/2-.3,y:-.2},to:g.position.clone(),rx:tau*2+i,ry:tau*1.5,delay:i*60});
  });
  if(s){
   label(on?'POINT '+s.point:'COME-OUT',.13,{bg:'#000000c0',border:'#f1d394',x:LW*.22+.15,y:LH/2-LH*.43+.27,z:.2});
   const hist=(s.history||[]).slice(0,6).map(h=>h.total).join(' · ');
   if(hist&&W>LW+.8)label('LAST '+hist,.09,{x:LW/2+.1,y:-.95,align:'left',color:'#f7deb0cc',family:'system-ui, sans-serif'});
   if(W>LW+1.4){label('YOU '+s.bank[p],.11,{x:LW/2+.12,y:.75,align:'left',color:'#ffd0d0'});label('OTHER '+s.bank[1-p],.11,{x:LW/2+.12,y:.55,align:'left',color:'#cfe0ff'});label('ROLL '+s.rolls+'/30',.11,{x:LW/2+.12,y:.35,align:'left',color:'#f7deb0'})}
  }
 }

 function roulette(s,p){
  const H=2.5,W=frame(H);
  shell(W,H,FELT.red,null);
  const R=1.0,cx=W>4.2?-W*.18:0,n=s?.number;
  const base=new T.Group();base.position.set(cx,0,0);group.add(base);
  mesh(new T.CylinderGeometry(R+.12,R+.16,.16,96).rotateX(Math.PI/2),woodMat(),0,0,-.02,base);
  mesh(new T.TorusGeometry(R+.06,.035,12,128),brass,0,0,.07,base);
  rotor=new T.Group();base.add(rotor);
  // Pocket ring and number ring are separate printed annuli so the result pocket is unambiguous.
  mesh(new T.RingGeometry(R*.52,R,148,1),art('wheel-v3',1024,1024,wheelArt,.35,{clearcoat:.8,clearcoatRoughness:.1}),0,0,.08,rotor);
  for(let i=0;i<37;i++){const a=i*tau/37+tau/74,f=box(.012,R*.2,.035,brass,0,0,0,rotor);f.position.set(Math.sin(a)*R*.62,Math.cos(a)*R*.62,.1);f.rotation.z=-a}
  mesh(new T.CylinderGeometry(R*.5,R*.42,.12,64).rotateX(Math.PI/2),dark,0,0,.12,rotor);
  for(let k=0;k<4;k++){const a=k*tau/4,arm=box(.05,R*.4,.04,brass,0,0,0,rotor);arm.position.set(Math.sin(a)*R*.2,Math.cos(a)*R*.2,.2);arm.rotation.z=-a}
  mesh(new T.SphereGeometry(.1,32,16),brass,0,0,.22,rotor);
  // Fixed pointer at twelve o'clock; the winning pocket is turned under it and holds the ball.
  const ptr=new T.Mesh(new T.ConeGeometry(.1,.2,3),brass);ptr.rotation.z=Math.PI;ptr.position.set(0,R+.06,.2);base.add(ptr);
  // Result window: a fixed brass bracket around the pocket under the pointer.
  {const a=tau/37,f=new T.Shape();f.absarc(0,0,R*.86,Math.PI/2-a*.62,Math.PI/2+a*.62,false);f.absarc(0,0,R*.56,Math.PI/2+a*.62,Math.PI/2-a*.62,true);
   const h=new T.Shape();h.absarc(0,0,R*.83,Math.PI/2-a*.5,Math.PI/2+a*.5,false);h.absarc(0,0,R*.59,Math.PI/2+a*.5,Math.PI/2-a*.5,true);f.holes.push(h);
   mesh(new T.ShapeGeometry(f,6),n!=null?glow(0xffe08a):brass,0,0,.19,base)}
  const end=wheelAngle(n??0);rotor.rotation.z=end;
  if(n!=null){
   ball=mesh(new T.SphereGeometry(.07,32,16),ivory,0,R*.71,.16,base);
   const sig='n'+n+':'+s.picks?.join(),old=prev.get('wheel');next.set('wheel',{x:0,y:0,z:0,rz:end,sig});
   if(!reduce.matches&&old&&old.sig!==sig){anims.push({kind:'spin',delay:0,step:(e)=>{rotor.rotation.z=end+tau*3*(1-e);const ba=-tau*5*(1-e);ball.position.set(Math.sin(ba)*R*(.71+.2*(1-e)),Math.cos(ba)*R*(.71+.2*(1-e)),.14)}})}
  }else next.set('wheel',{x:0,y:0,z:0,rz:end,sig:'none'});
  // Result plaque and a three-spot pick layout (red, black, zero) beside the wheel.
  const lx=W>4.2?W*.2:0,ly=W>4.2?0:-1.4;
  if(W>4.2){
   const red=n!=null&&RED_NUMBERS.includes(n),col=n==null?'#000000c0':n===0?'#0a6a43':red?'#b3122a':'#141418';
   label(n==null?'—':String(n),.5,{bg:col,border:'#ffd98a',color:'#fff',x:lx,y:.62});
   label(n==null?(s?.locked?.[p]?'Waiting for the other seat':'Pick red, black or zero'):(n===0?'GREEN ZERO':red?'RED':'BLACK'),.13,{x:lx,y:.25,color:'#ffe7b5'});
   const spots={red:[-.62,'#b3122a','RED'],black:[0,'#141418','BLACK'],zero:[.62,'#0a6a43','0']};
   for(const [k,[dx,c,t]] of Object.entries(spots)){
    const won=s?.result===k;
    const pad=mesh(faceGeo(.56,.42,.06),mat('rspot'+k,()=>new T.MeshPhysicalMaterial({color:c,roughness:.7,sheen:.6})),lx+dx,-.45,-.02);
    if(won)glowFrame(.56,.42,0xffd36a,group,lx+dx,-.45,-.015,.05);
    label(t,.12,{x:lx+dx,y:-.45,color:'#fff'});void pad;
   }
   (s?.picks||[]).forEach((pick,seat)=>{if(pick&&spots[pick])chips(60,seat===p?'gold':'blue',lx+spots[pick][0]+(seat===p?-.12:.14),-.76,group,.09)});
  }else if(n!=null){
   const red=RED_NUMBERS.includes(n);
   label(n+' '+(n===0?'GREEN':red?'RED':'BLACK'),.16,{bg:n===0?'#0a6a43':red?'#b3122a':'#141418',border:'#ffd98a',x:cx+R+.55,y:-.8});
  }
 }

 function cardsTable(game,s,p,selection){
  const H=2.4,W=frame(H);
  shell(W,H,game==='poker'||game==='holdem'?FELT.green:FELT.blue,null);
  const num=a=>Array.isArray(a)&&a.length&&a.every(v=>typeof v==='number')?a:null;
  const mine=num(s?.hand)||num(s?.hands?.[p])||(s?[]:[0,25,37,49,9]),cw=.5;
  hand('cards',mine,W,-.42,cw,{selected:selection||[],x0:-W/2+.5,x1:W/2-.5});
  if(s?.hands&&num(s.hands[1-p])){row('opp',s.hands[1-p],0,.68,.36,{overlap:.7});if(s.result)label(String(s.result),.11,{x:0,y:.3,color:'#ffe7b5'})}
  else if(s?.opponentCount!=null||s?.counts){
   const n=s.opponentCount??s.counts?.[1-p]??0;row('opp',Array.from({length:n},()=>null),-W*.25,.68,.3,{overlap:.38});
   label('OTHER SEAT · '+n,.09,{x:-W*.25,y:.36,color:'#e9e1cfcc'});
  }
  if(s&&'upcard' in s){
   const sx=W*.18;for(let i=0;i<Math.min(4,s.stockCount||0);i++){const g=card(null,.4);g.position.set(sx-i*.01,.62+i*.01,i*.005)}
   label('STOCK '+(s.stockCount??0),.08,{x:sx,y:.25,color:'#e9e1cfcc'});
   if(s.upcard!=null){const g=card(s.upcard,.4);g.position.set(sx+.55,.62,.01);shadow(.4,.56,g,0,0,-.006);place(g,'up:'+s.upcard,{from:{x:sx,y:.62}});label('UPCARD',.08,{x:sx+.55,y:.25,color:'#e9e1cfcc'})}
  }
  (s?.melds||[]).slice(-3).forEach((m,i)=>{const list=num(m.cards||m);if(list)row('meld'+i,list,W*.38,.75-i*.42,.26,{overlap:.5})});
 }

 function table(game,s,p,selection){
  if(game==='blackjack')return blackjack(s,p);
  if(game==='dominoes')return dominoes(s,p);
  if(game==='solitaire')return solitaire(s);
  if(game==='baccarat')return baccarat(s,p);
  if(game==='craps')return craps(s,p);
  if(game==='roulette')return roulette(s,p);
  return cardsTable(game,s,p,selection);
 }

 function draw(data,relayout=false){
  const {game,room,selection}=data;let {grid}=data;
  const p=room?.seat,s=room?.state;
  if(game==='slots')grid=s?.last[p]?.grid||[['SEVEN'],['BAR'],['CHERRY']];
  const nextKey=game+':'+(grid?grid.length:JSON.stringify([room?.id,room?.version,selection]));
  if(nextKey!==key){
   const sameRoom=room?.id&&room.id===roomId;
   clear();key=nextKey;
   if(!grid){
    // Keep identities across versions of the same room so only real events animate.
    if(!sameRoom){prev=new Map();scroll.clear()}
    next=new Map();roomId=room?.id||null;
    table(game,s,p,selection);
    if(relayout||!s)anims=[];
    if(!sameRoom&&s&&!reduce.matches&&!relayout){/* first sight of a table: a single deal-in */for(const o of objects)anims.push({o,kind:'deal',from:{x:o.position.x,y:o.position.y+.5},to:o.position.clone(),rz:o.rotation.z,delay:0})}
    prev=next;lastAspect=aspect();
   }else{view={w:5,h:2};roomId=null}
   fit();
  }
  if(grid){
   reels(grid);
   if(game==='slots'&&s?.rounds[p]!==priorRound){priorRound=s?.rounds[p];if(priorRound)animate('reels')}
   if(data.spinning){
    hyper.injectAxiomTelemetry({targetKelvin:6800,angularMultiplier:8});
    objects.forEach((o,i)=>o.rotation.x=Math.sin(performance.now()*.042+i)*.36);
   }
   else if(!spin){objects.forEach(o=>o.rotation.x=0);hyper.injectAxiomTelemetry({})}
  }
  render(performance.now());
 }
 const api=data=>{lastFrame=data;if(lost)return false;draw(data);return true};
 api.isLost=()=>lost;
 return api;
};

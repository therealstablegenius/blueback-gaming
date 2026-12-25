// The scenes have their own light rig and lens, but use the road's GL context.
// Local +Z is downstage. Actors, coupe and geometry survive chapter changes.
import { makeActor } from './cast.js';
import { buildImpala } from './impala.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const pi=Math.PI;
export function createStage(T,renderer){
 const world=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.035,95);
 const set=new T.Group(),cast=new Map(),seats=[],materials=new Set(),maps=new Set();
 const cube=new T.BoxGeometry(),quad=new T.PlaneGeometry(),orb=new T.SphereGeometry(1,12,8);
 const cylinder=new T.CylinderGeometry(1,1,1,12),flag=new T.ConeGeometry(1,1,3);
 const coupe=buildImpala(T).car;
 const fill=new T.HemisphereLight(0x819dcc,0x8c686f,.92);
 const key=new T.DirectionalLight(0xffd6a9,2.5),rim=new T.DirectionalLight(0x78cbff,4.4);
 const bounce=new T.PointLight(0xff401c,7,7);
 key.position.set(-5,4,5);rim.position.set(6,4,-4);bounce.position.set(.75,1.1,2.2);
 world.add(set,coupe,fill,key,rim,bounce);
 const vec=new T.Vector3(),dummy=new T.Object3D(),ink=new T.Color();
 const batches=new Map();
 let place,first,particles,roles,auction,chapterId;
 function texture(w,h,fn){
  const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
 }
 const fade=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [d,v] of [[0,'#fff'],[.16,'#ffffffb5'],[.42,'#ffffff41'],[1,'#ffffff00']])g.addColorStop(d,v);
  c.fillStyle=g;c.fillRect(0,0,128,128);
 });
 // The pavement has broken glints instead of a second full scene reflection.
 let seed=1933;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 const ground=texture(512,512,(c,w,h)=>{
  c.fillStyle='#4d525b';c.fillRect(0,0,w,h);
  for(let i=0;i<18500;i++){
   c.fillStyle=random()>.4?'#11182738':'#d0e6ff26';c.fillRect(random()*w,random()*h,random()*9,.8+random()*1.3);
  }
  c.fillStyle='#0e161d87';c.fillRect(0,0,w,1.5);c.fillRect(0,0,1.5,h);
 });
 ground.wrapS=ground.wrapT=T.RepeatWrapping;ground.repeat.set(16,16);
 const floor=new T.Mesh(quad,new T.MeshStandardMaterial({map:ground,roughness:.38,metalness:.15}));
 floor.rotation.x=-pi/2;floor.scale.set(68,68,1);world.add(floor);
 const lit=new T.MeshStandardMaterial({roughness:.74});
 const bright=new T.MeshBasicMaterial({toneMapped:false});
 const shadow=new T.MeshBasicMaterial({map:fade,color:0x010305,transparent:true,depthWrite:false,opacity:.96});
 const ellipse=new T.CircleGeometry(1,16);
 const castShade=new T.MeshBasicMaterial({color:0x050913,transparent:true,depthWrite:false,opacity:.47});
 function mesh(parent,geo,mat,x,y,z,w,h,d){
  const o=new T.Mesh(geo,mat);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;
 }
 function stamp(g,m,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const k=g.id+'-'+m.id;
  if(!batches.has(k))batches.set(k,{g,m,rows:[]});
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
  batches.get(k).rows.push([dummy.matrix.clone(),color]);
 }
 function assemble(){
  for(const {g,m,rows} of batches.values()){
   const o=new T.InstancedMesh(g,m,rows.length);
   rows.forEach(([mx,color],i)=>{o.setMatrixAt(i,mx);o.setColorAt(i,ink.setHex(color));});
   set.add(o);
  }
  batches.clear();
 }
 const box=(c,...args)=>stamp(cube,lit,c,...args);
 const glow=(c,...args)=>stamp(cube,bright,c,...args);
 const post=(x,y,z,h,r=.042,c=0x37383f)=>stamp(cylinder,lit,c,x,y,z,r,h,r);
 function unique(m){materials.add(m);return m;}
 function halo(x,y,z,size,color=0xffb46b,opacity=.48){
  const sprite=new T.Sprite(unique(new T.SpriteMaterial({color,map:fade,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})));
  sprite.position.set(x,y,z);sprite.scale.set(size,size,1);set.add(sprite);
 }
 function spill(x,z,w,h,color,opacity){
  const mat=unique(new T.MeshBasicMaterial({map:fade,color,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending,toneMapped:false}));
  mesh(set,quad,mat,x,.014,z,w,h,1).rotation.x=-pi/2;
 }
 function sign(label,subtitle,x,y,z,w,h,bg='#42151a',fg='#f7dfa7'){
  const map=texture(768,224,(c,a,b)=>{
   c.fillStyle=bg;c.fillRect(0,0,a,b);c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(9,9,a-18,b-18);
   c.strokeRect(16,16,a-32,b-32);c.textAlign='center';c.fillStyle=fg;
   c.font='bold 88px Georgia,serif';c.fillText(label,a*.5,subtitle?114:144,a-75);
   if(subtitle){c.font='bold 36px sans-serif';c.fillText(subtitle,a*.5,178,a-88);}
   for(let i=0;i<1600;i++){c.fillStyle='#1107053c';c.fillRect(random()*a,random()*b,random()*3,random()*6);}
  });
  maps.add(map);
  mesh(set,quad,unique(new T.MeshBasicMaterial({map,toneMapped:false})),x,y,z,w,h,1);
  box(0x1b1a20,x,y,z-.063,w+.08,h+.08,.12);
 }
 function windowBay(x,z,hue){
  box(0x19222d,x,2,z,2.8,3.7,.12);
  for(let j=-1;j<=1;j++)for(let k=0;k<5;k++){
   const c=hue||[0x254054,0x223443,0x3b5260,0x614533][Math.floor(random()*4)];
   glow(c,x+.84*j,.66+k*.695,z+.08,.79,.64,.045);
  }
  box(0x544740,x,.22,z,3,.09,.25);
 }
 function skyline(){
  for(let i=-11;i<=11;i++){
   const x=i*2.7,h=3+random()*9,z=-14-random()*8;
   box(0x121927,x,h/2,z,2.66,h,3);
   for(let j=1;j<h-.5;j+=.92)for(let k=-1;k<=1;k++)if(random()>.46)
    glow(random()>.7?0xe99e5a:0x6a96a8,x+.67*k,j,z+1.55,.28,.42,.05);
  }
 }
 function lamp(x,z,h){
  post(x,h/2,z,h);const dir=x>0?-1:1;
  box(0x423c38,x+dir*.44,h,z,.96,.09,.11);
  glow(0xffefc7,x+dir*.8,h-.1,z,.52,.12,.33);
  halo(x+dir*.8,h-.2,z,3.4);spill(x+dir*.8,z+1.6,2.3,11,0xffb369,.34);
 }
 function podium(x,z){
  box(0x281517,x,.08,z,2,.16,1.86);
  box(0x5d2820,x,.69,z+.57,.89,.97,.28);
  box(0x3d1b14,x,1.20,z+.57,1.16,.12,.56);
  for(const s of [-1,1])box(0xa67e48,x+.42*s,.67,z+.725,.038,.88,.04);
  sign('LOT  65','NO RESERVE',x,.82,z+.834,.87,.34);
  post(x-.23,1.268,z+.57,.016,.14,0x28150f);
 }
 // The people far back in the lot never move. Their faces are turned
 // away from the auctioneer even as his hammer falls.
 function audience(x,z,i){
  const c=[0x151621,0x34222a,0x1b222a,0x29202c][i%4],h=1.52+random()*.32;
  const add=(color,y,w,t,d,dx=0)=>stamp(orb,lit,color,x+dx,y,z,w,t,d);
  add(c,h-.57,.236,.344,.142);
  add(c,h-.84,.216,.241,.139);
  add(0x553128,h-.225,.08,.112,.08);add(0x422620,h-.13,.102,.126,.1);
  add(0x0c1015,h-.064,.106,.084,.098);
  if(i%2===0)post(x,h-.061,z,.024,.173,0x101019);
  for(const side of [-1,1]){
   add(c,h-.657,.064,.346,.075,.211*side);
   add(c,(h-.878)/2,.091,(h-.878)/2,.111,.103*side);
   add(0x0b0b10,.065,.076,.062,.151,.103*side);
  }
  mesh(set,quad,shadow,x,.025,z,1.9,1.66,1).rotation.x=-pi/2;
 }
 function auctionLot(){
  skyline();
  for(let i=-3;i<=3;i++)windowBay(3.25*i,-6.6,0);
  box(0x34272a,0,2.5,-6.94,24,5,.48);
  box(0x181e24,0,4.38,-6.34,24,.21,.5);
  sign('ESTATE AUCTION','P R O S P E C T   •   LOT  65',-.7,3.19,-5.85,5.15,1.25);
  for(const s of [-1,1]){
   lamp(s*4.9,-3.8,4.1);
   for(let j=0;j<4;j++){
    const x=s*(5.7+j*.38),z=2-j*2.8;
    box(0x7e6b4d,x,.02,z,.05,.02,2.6);
    box(0x20252a,x,1.04,z,.14,2.1,.14);
    box(0x5b4336,x,1.27,z-1.4,.055,.09,2.8);
   }
  }
  for(let j=-11;j<=11;j++){
   const x=j*.53,y=3.97+.03*j*j*.31;
   stamp(flag,lit,[0xaa301d,0xf5c577,0x28415d][(j+12)%3],x,y,-3.82,.206,.49,.045,0,0,pi);
   box(0x604b38,x,y+.25,-3.82,.55,.022,.023,0,0,j*.035);
   if(j%2===0){stamp(orb,bright,0xffddb0,x,y+.21,-3.75,.051,.065,.05);halo(x,y+.21,-3.7,.75);}
  }
  if(auction)podium(3.28,1.23);
  if(first) for(let i=0;i<11;i++)audience(-4.91+i*.928,-5.45+random()*.75,i);
  halo(-4.35,2.83,-4.01,5.8,0xff8138,.32);
  halo(3.1,1.92,-3.2,5.4,0x7fbafa,.34);
  spill(-2.34,.3,1.64,11.4,0xff8d48,.39);
  spill(.03,-.5,3.42,11.45,0x568abc,.38);
 }
 function interior(){
  const hospital=place==='hospital',motel=place==='motel';
  box(hospital?0x51686a:motel?0x542e29:0x5f4638,0,2.5,-3.6,24,5,.2);
  for(let i=-11;i<=11;i++){
   box(0x221c20,i*.87,.45,-3.45,.045,.91,.055);
   box(0x211716,i*.87,.93,-3.44,.87,.08,.09);
  }
  if(hospital){
   for(let k=-6;k<=6;k++)box(0x466268,k*1.3,1.7,-3.39,.044,3.4,.1);
   windowBay(-2.1,-3.3,0x537486);
   for(let j=0;j<17;j++)box(0x67777a,-2.1,.75+j*.17,-3.15,2.74,.07,.08,.32);
   sign('WARD  9','INTENSIVE CARE',1.7,2.27,-3.31,2.54,.67,'#184349','#c6f8ff');
   box(0xa4b8bb,1.7,.76,-1.86,2.4,.24,1.2);
   for(const side of [-1,1]){
    box(0x9ca4a5,1.7+side*1.19,.74,-1.86,.055,.75,1.2);
    for(const e of [-1,1])post(1.7+side*1.12,.38,-1.86+e*.48,.76);
   }
   post(.08,.98,-1.66,1.96,.017);glow(0x92ffff,.08,1.59,-1.66,.12,.27,.08);
  }else{
   windowBay(-2.8,-3.31,0x20435a);
   box(0x211619,1.96,1.26,-3.24,1.48,2.53,.18);
   box(0x62412f,1.96,1.22,-3.11,1.25,2.43,.11);
   stamp(orb,lit,0xc49354,2.38,1.1,-3,.071,.071,.071);
   if(motel)sign('1965','',1.96,1.78,-3.03,.53,.26,'#1a1515');
   else {box(0x312020,-.62,.58,-2.89,2.04,1.16,.49);box(0x110c10,-.62,.45,-2.62,1.49,.91,.08);
    glow(0xf58438,-.62,.12,-2.56,.97,.12,.1);halo(-.62,.3,-2.45,2.2);}
   for(const x of [-3.5,3.5]){
    post(x,.81,-1.53,1.62,.027,0xc7934a);post(x,.02,-1.53,.045,.24);
    stamp(cylinder,bright,0xffcf7a,x,1.61,-1.53,.29,.38,.29);halo(x,1.6,-1.53,1.76);
   }
   if(motel){sign('M O T E L','VACANCY',-2.86,2.13,-3.13,2.18,.68,'#140f18','#ff5754');halo(-2.86,2.13,-3,3.1,0xff1a24);}
   box(0x602426,0,.007,1.4,6,.012,4.4);
  }
 }
 function industrial(){
  for(let j=-4;j<=4;j++){
   const x=j*3.5;windowBay(x,-7);
   box(0x32404d,x+1.74,3,-6.8,.23,6,.27);
   for(const z of [-7,-4,-1])box(0x292e34,x+1.74,4,z,.18,.18,3);
   if(j%2===0){glow(0xbffcff,x,3.57,-2.8,2,.046,.14);halo(x,3.54,-2.8,1.99,0x8cb9ff);}
  }
  const factory=place==='factory';
  sign(factory?'ASSEMBLY  09':'BROOKS',factory?'FINAL INSPECTION':'MOTOR   •   SERVICE',-.26,2.72,-6.05,4,1.04,'#103343','#e9faff');
  for(const s of [-1,1]){
   for(let j=0;j<7;j++)box(j%2?0x9c2d19:0x813425,s*3.9,.11+j*.19,-2.45,1.46,.178,.65);
   for(let j=0;j<6;j++)post(s*4.45,.15+j*.27,-1.32,.248,.47,0x171a1c);
   if(factory)for(let j=0;j<9;j++){
    box(0x394146,s*4,1,-2-j*1.2,2,.28,1.18);
    post(s*4,.63,-2-j*1.2,1.26,.09);
    box(0x181c26,s*4,3,-2-j*1.2,1.64,.63,.91);
   }
  }
 }
 function sanctuary(){
  const church=place==='church',museum=place==='museum';
  for(const s of [-1,1]){
   for(let i=0;i<8;i++){
    const z=2-i*3;
    post(s*4,3.1,z,6.2,.26,museum?0xb5a896:0x393740);
    post(s*4,.23,z,.46,.42);post(s*4,5.9,z,.46,.42);
    if(church||museum){
     box(0x4a2e23,s*3,4.85,z,.24,4.25,.25,0,0,s*.65);
     for(let k=0;k<8;k++)glow([0x184156,0x803f3f,0xa9723f,0x195768][k%4],s*4.3,2.46,z-1.4+k*.31,.085,3+.8*Math.sin(k*.45),.28);
    }
    if(church){box(0x5b3723,s*2.15,.44,z-3,2.4,.13,.73);box(0x492f22,s*2.15,.66,z-3.35,2.35,.81,.11);}
    if(museum&&i<4){post(s*3.52,.4,z,.8,.034,0x896d3b);box(0x541225,s*3.52,.72,z-1.5,.024,.035,3);}
    if(!museum){glow(0xffb97e,s*3.32,1.65,z,.07,.28,.07);halo(s*3.32,1.79,z,1.65);}
   }
  }
  if(church){
   glow(0xffd6a2,0,3,-9,.21,4.5,.21);glow(0xffd6a2,0,3.85,-9,2.48,.22,.22);halo(0,3.85,-8.9,6);
   box(0x602116,0,.013,-6,1.64,.022,21);
  }else if(museum)sign('GENINE','CHEVROLET   •   1965',0,2.65,-5.8,4.1,1.22,'#192325');
  else{
   for(let i=0;i<6;i++){
    const z=-5-i*3,w=2.35+i*.15;
    for(const s of [-1,1])glow(0x80425c,s*w,2.25,z,.034,4.5,.02);
    glow(0x925372,0,4.51,z,w*2,.035,.03);
   }
   glow(0xffb8ac,0,1.7,-23,1.72,3.4,.05);halo(0,1.8,-22,8,0xcc3344);
  }
 }
 function road(){
  const street=place==='street';
  if(street||place==='yard')skyline();
  for(const s of [-1,1])for(let i=0;i<8;i++){
   let z=3-i*5;
   box(0xe7aa56,s*.09,.008,z,.048,.012,4.98);
   box(0xe2dfcc,s*3.69,.008,z,.09,.01,2.25);
   if(i%2===1)lamp(5*s,z,4.3);
   if(street){
    box(0x302b32,8*s,3.3,z-2,4.3,6.67,4.91);
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)
     glow(random()>.49?0xd39b58:0x26475f,s*5.81,1.44+j*1.72,z-k*1.66,.1,.84,.73);
   }else{
    box(0x7c8186,s*4.73,.73,z,.11,.21,5.01);post(s*4.75,.36,z,.72);
    glow(0xfc5531,s*4.68,.73,z,.16,.13,.09);
   }
   if(place==='yard'){
    for(let j=0;j<5;j++)box(j%2?0x382326:0x252f3e,s*(5+random()*3),j*.44+.22,z,3.7,.43,1.45,0,random(),random()*.15);
   }
  }
  if(place==='highway')sign('MILE  9','NO EXIT',0,3,-11,3.3,1.2,'#0c5044','#fffde7');
  if(place==='dawn'){
   stamp(orb,bright,0xffe9bc,-3,2.42,-25,1.61,1.61,1.61);
   halo(-3,2.42,-23,22,0xffc591,.88);spill(-1,-6,4,28,0xffb87a,.53);
  }
 }
 function reset(chapter,scene){
  for(const a of cast.values())a.root.visible=false;
  for(const obj of set.children)if(obj.isInstancedMesh)obj.dispose();
  set.clear();seats.length=0;
  materials.forEach(m=>m.dispose());materials.clear();
  maps.forEach(m=>m.dispose());maps.clear();
  if(particles)particles.geometry.dispose();
  chapterId=chapter.id;place=scene.place;seed=chapter.id*3374;
  first=chapter.id===1;
  roles=[...new Set(scene.beats.map(b=>b.role))];
  auction=place==='auction'&&roles[0]!=='auctioneer'&&roles.includes('auctioneer');
  const dawn=place==='dawn',voided=place==='void',sterile=['hospital','factory'].includes(place);
  const sky=dawn?0xa96c5b:voided?0x231223:sterile?0x091d25:0x0c1723;
  world.background=new T.Color(sky);world.fog=new T.FogExp2(sky,dawn?.042:.057);
  rim.color.setHex(dawn?0xffb85d:voided?0xff4276:0x7bcfff);
  key.color.setHex(sterile?0xedf9ff:dawn?0xffe4c6:0xffd3aa);
  bounce.intensity=sterile?1.8:voided?4:2.6;
  if(place==='auction')auctionLot();
  else if(['home','hospital','motel'].includes(place))interior();
  else if(['garage','factory'].includes(place))industrial();
  else if(['museum','church','void'].includes(place))sanctuary();
  else road();
  assemble();
  coupe.visible=['garage','auction','street','yard','factory','highway','dawn','museum'].includes(place);
  coupe.position.set(first?2.1:1.59,0,first?-.95:-4.70);
  coupe.rotation.y=first?2.55:chapter.id%3===1?-.92:2.26;
  for(let i=0;i<roles.length;i++){
   const role=roles[i];let actor=cast.get(role);
   if(!actor){
    actor=makeActor(T,role);cast.set(role,actor);world.add(actor.root);
   }
   actor.root.visible=true;
   const shade=new T.Group();set.add(shade);
   const pool=mesh(shade,quad,shadow,0,0,0,1.71,1.56,1);pool.rotation.x=-pi/2;
   const contact=mesh(shade,ellipse,castShade,0,.001,.03,.264,.197,1);contact.rotation.x=-pi/2;
   const trail=mesh(shade,quad,shadow,.42,.003,-.54,1.36,3.2,1);
   trail.rotation.order='YXZ';trail.rotation.set(-pi/2,-.66,0);
   seats.push({...actor,shade,role});
  }
  const grain=new T.BufferGeometry(),xyz=new Float32Array(324);
  for(let i=0;i<xyz.length;i+=3){xyz[i]=random()*16-8;xyz[i+1]=random()*7-1;xyz[i+2]=random()*12-9;}
  grain.setAttribute('position',new T.BufferAttribute(xyz,3));
  particles=new T.Points(grain,unique(new T.PointsMaterial({map:fade,color:0xffdeaf,size:.034,transparent:true,opacity:.6,depthWrite:false})));
  set.add(particles);
 }
 function draw(r,beat){
  const time=r.stageTime||0,motion=r.reduced?0:1,p=ease(beat.progress),i=beat.index;
  const steer=(r.stageX||0)*.38;
  const who=seats.find(s=>s.role===beat.role)||seats[0];
  particles.position.set(.27*Math.sin(time*.64)*motion,.48*Math.sin(time*.42)*motion,0);
  const w=renderer.domElement.width,h=renderer.domElement.height;
  camera.aspect=w/Math.max(1,h);
  const slim=camera.aspect<1;
  for(let k=0;k<seats.length;k++){
   const actor=seats[k],talk=actor===who,lead=first?actor.role==='alex':k===0;
   const stand=auction&&actor.role==='auctioneer';
   let action=talk?beat.action:'idle',amount=talk?beat.progress:1;
   let x=[-.8,.78,-2.03,2.12][k]??(k+1)*.65,z=[1.7,1.53,1.09,.68][k]??0,y=0;
   let turn=x>0?-.69:.58;
   if(seats.length===1){x=0;turn=.08;}
   if(first){
    if(lead){x=-1.08;turn=i===0?-.65:.5;}
    else if(actor.role==='elder'){x=-2.39;turn=.96;z=1.41;}
   }
   if(stand){x=3.28;y=.16;z=1.23;turn=0;}
   if(lead&&!stand){
    x+=steer;
    // The lead comes to their mark inside the dialogue, not behind a menu.
    const walk=action==='walk'||action==='run',run=action==='run';
    if(i===0){
     const duration=Math.min(beat.duration*.91,walk||first?2.5:1.19);
     const distance=Math.min(run?3.86:2.91,duration*(run?2.72:1.24));
     const q=clamp(beat.t/duration);
     z-=distance*(1-q);
     if(q<1){action=run?'run':'walk';turn*=ease((q-.65)*3);}
     else if(walk)action='idle';
     if(!walk&&!first)amount=clamp((beat.t-duration)/Math.max(.2,beat.duration-duration));
    }
    if(!talk&&first&&i===2){action='bid';amount=1;}
   }
   if(action==='recoil')z+=p*.19;
   if(i>0&&(action==='walk'||action==='run')){
    turn=0;const duration=action==='walk'?1.5:.84;
    z-=(1-clamp(beat.t/duration))*1.97;
    if(beat.t>=duration)action='idle';
   }
   if(beat.action==='embrace'&&(actor.role==='emily'||actor.role==='alex')){
    const close=ease(beat.progress*1.75);
    const side=actor.role==='alex'?1:-1;
    x+=(-1.3+side*.217-x)*close;
    z+=(1.51-z)*close;
    turn+=(-side*1.43-turn)*close;
    action='embrace';amount=close;
   }
   actor.root.position.set(x,y,z);actor.root.rotation.y=turn;
   actor.shade.position.set(x,y+.033,z);
   actor.pose(action,time,talk&&beat.speaking!==false,amount);
  }
  // Keep eyelines high enough for subtitles, including on narrow phones.
  let target=who.root.position;
  let cx=target.x,cy=target.y+who.height*.762,cz=target.z;
  let yaw=target.x>0?-.35:.34;
  let span=1.79,eye=cy+.08,width=1.43;
  if(i===0){
   const lead=seats.find(s=>s.role===(first?'alex':roles[0]));
   target=lead.root.position;
   const drift=motion*ease(beat.progress);
   cx=first?target.x+(slim?.02:.58)-(slim?.62:1.08)*drift:target.x*.58;
   cy=target.y+lead.height*(.555+.085*drift);cz=target.z*.45+.49;
   span=3.23-drift*.68;width=first?3.89-1.36*drift:2.45;
   yaw=first?-.058+.22*drift:chapterId%2===0?.11:-.11;
   eye=1.04+.4*drift;
   if(beat.action==='kneel'){cy-=.29;eye-=.18;}
  }else if(beat.action==='embrace'){
   cx=-1.28;cy=1.24;span=1.87;eye=1.52;width=1.95;yaw=.05;
  }else if(beat.action==='hammer'){
   cx-=.14;cy=1.48;span=2.14;width=1.72;yaw=-.18;eye=1.51;
  }else if(beat.action==='bid'){
   cy=1.36;span=2.44;width=1.59;yaw=.34;eye=1.08;
  }else if(beat.action==='kneel'){cy-=.52;eye-=.49;span=2.12;}
  else if(beat.action==='cover'||beat.action==='mourn'||beat.action==='listen'||beat.action==='recoil'){
   span=1.37;cy+=.065;width=1.11;eye=cy+.12;
  }
  if(i>0&&(beat.action==='walk'||beat.action==='run')){
   cy=who.height*.57;span=2.7;yaw=.03;eye=1.22;
  }
  const slide=motion*(p-.5);
  yaw+=slide*.12;
  const fov=slim?38:32;
  const distance=Math.max(span-slide*.16,width/camera.aspect)/2/Math.tan(fov*pi/360);
  camera.fov=fov;camera.updateProjectionMatrix();
  if(beat.tableau){
   // Off-axis framing preserves the lens and physical blocking under the choices.
   camera.projectionMatrix.elements[slim?9:8]-=slim?.47:.44;
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  camera.position.set(cx+Math.sin(yaw)*distance,eye,cz+Math.cos(yaw)*distance);
  camera.lookAt(vec.set(cx,cy,cz));
  renderer.render(world,camera);
 }
 return {reset,draw};
}

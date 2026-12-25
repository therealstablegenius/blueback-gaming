// THE UNDERGROUND HUB — the Burning Spear (motorcycle club & daiquiri bar) and the doors below it.
// Fiction; scripted agents, no LLM connected. Play credits only. Pure rules live in underground-core.js.
import * as THREE from './three.module.js';
import { loadWorld, cells } from './underground-store.js';
import { World, PLACES, LEVELS, COUNCIL, NIGHTLIFE, MANOR, APEX, roster, councilSession } from './underground-core.js';
import { Speaker } from './bb-speech.js';

const $ = (id) => document.getElementById(id);
const CITIES = { kc: 'Kansas City', stl: 'St. Louis', como: 'Columbia', jc: 'Jefferson City', ldn: 'London' };
const cityKey = new URLSearchParams(location.search).get('city') || 'kc';
$('city').textContent = (CITIES[cityKey] || 'Kansas City') + ' · beneath the marquee district';
const world = loadWorld();

/* ---------------- 3D bar: original metric fixtures and surface artwork ---------------- */
const params=new URLSearchParams(location.search), coarse=matchMedia('(pointer: coarse)').matches;
const high=['high','ultra'].includes(params.get('quality'));
const low=params.get('quality')==='low'||(coarse&&!high);
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.toggle('touch',coarse);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x101013);scene.fog=new THREE.FogExp2(0x101013,.022);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,80);camera.position.set(0,1.6,7);
const renderer=new THREE.WebGLRenderer({antialias:!low});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.15:1.5,Math.sqrt(1920*1080/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight);}
resize();document.body.prepend(renderer.domElement);const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Burning Spear 3D room. Drag or use arrows to look, W A S D to move.');
scene.add(new THREE.HemisphereLight(0xffe1bc,0x6b5349,.65),new THREE.AmbientLight(0x9d9cae,.26));
const lamp=(x,y,z,c,i,range=16)=>{const l=new THREE.PointLight(c,i,range,2);l.position.set(x,y,z);scene.add(l);return l;};
const fixtures=[[0,3.12,2.2,0xffcf9b,120],[-4.8,3,-5.5,0xffb77c,120],[4.8,3,-5.5,0xffd5a7,120],[0,2.8,-11.6,0xffae6c,52]];
if(high){for(const [x,y,z,c,i] of fixtures)lamp(x,y,z,c,i,19);}
else {lamp(0,3.12,2.2,0xffcf9b,117,19);lamp(0,3,-6,0xffc18e,178,21);}

const mat=(color,roughness=.75,metalness=0)=>high?new THREE.MeshStandardMaterial({color,roughness,metalness}):new THREE.MeshBasicMaterial({color,vertexColors:true});
const hash=(x,y)=>{let h=Math.imul(x+23,374761393)+Math.imul(y-17,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967295;};
const mix=(a,b,t)=>a+(b-a)*t;
function surface(kind,size,repeat){
  // Original tileable color and packed bump/roughness. All texels deterministic,
  // no downloaded/licensed graphics, and no texture tied to gameplay randomness.
  const col=new Uint8Array(size*size*4),detail=new Uint8Array(col.length);
  const n=(u,v,w,h=w)=>{const x=u*w,y=v*h,i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*(3-2*f),b=g*g*(3-2*g),wrap=(z,m)=>(z%m+m)%m,H=(i,j)=>hash(wrap(i,w)+17*w,wrap(j,h)+31*h);return mix(mix(H(i,j),H(i+1,j),a),mix(H(i,j+1),H(i+1,j+1),a),b);};
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=(y*size+x)*4,fine=n(u,v,64),grain=hash(x,y),cloud=n(u,v,7);
    let r,g,b,h,rough;
    if(kind==='walnut'){
      const wave=.5+.5*Math.sin((v*16+.88*n(u,v,4,7)+.3*n(u,v,9,13))*Math.PI*2);
      const long=n(u,v,5,47),tone=cloud*.4+wave*.33+long*.27;
      r=51+tone*68;g=30+tone*38;b=20+tone*23;h=.46+wave*.12+long*.11+(fine-.5)*.04;rough=.48+long*.22;
    }else if(kind==='brick'){
      const rows=9,cols=4,rv=v*rows,row=Math.floor(rv),cx=u*cols+(row%2)*.5,brick=Math.floor(cx);
      const edge=Math.min(cx-brick,1-(cx-brick),(rv-row)*.66,(1-(rv-row))*.66),m=THREE.MathUtils.smoothstep(edge,.018,.045);
      const tone=hash(brick%cols,row)*.6+cloud*.26+fine*.14;
      r=mix(50,70+tone*38,m);g=mix(47,42+tone*21,m);b=mix(42,31+tone*18,m);h=.25+m*.38+fine*.05;rough=.88-m*.13;
    }else{
      const tx=u*4,ty=v*4,edge=Math.min(tx%1,1-tx%1,ty%1,1-ty%1),tile=THREE.MathUtils.smoothstep(edge,.013,.035);
      const tone=hash(Math.floor(tx),Math.floor(ty))*.55+cloud*.3+fine*.15, vein=n(u,v,19,11);
      r=mix(45,45+tone*45+vein*10,tile);g=mix(43,43+tone*41+vein*8,tile);b=mix(41,43+tone*36+vein*7,tile);h=.24+tile*.34+(fine-.5)*.07;rough=.81-tile*.21;
    }
    const byte=t=>Math.round(Math.max(0,Math.min(255,t)));
    col[i]=byte(r+(grain-.5)*7);col[i+1]=byte(g+(grain-.5)*6);col[i+2]=byte(b+(grain-.5)*5);col[i+3]=255;
    detail[i]=detail[i+2]=byte(h*255);detail[i+1]=byte(rough*255);detail[i+3]=255;
  }
  const tex=(data,srgb)=>{const t=new THREE.DataTexture(data,size,size);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
  return{map:tex(col,true),detail:tex(detail,false)};
}
function textured(kind,repeat,bump=.05){const maps=surface(kind,low?128:256,repeat);return high?new THREE.MeshStandardMaterial({map:maps.map,bumpMap:maps.detail,bumpScale:bump,roughnessMap:maps.detail,roughness:1,metalness:0}):new THREE.MeshBasicMaterial({map:maps.map,vertexColors:true});}
const walnut=textured('walnut',[1,1],.018),floorMat=textured('slate',[10,8],.035),brick=textured('brick',[9,1.6],.065);
const trim=mat(0x291c17,.53),black=mat(0x242526,.63),ceiling=mat(0x24201d,.86),brass=mat(0x9a6b33,.34,.55),leather=mat(0x502d24,.65),glass=mat(0x5f9397,.22,.12),stone=mat(0x393b3a,.28,.06);
const shade=mat(0x39261b,.48,.25),glow=new THREE.MeshBasicMaterial({color:0xffddaa,toneMapped:false});
const bottleMats=[0x546844,0xa26c32,0x758f89,0x714d34,0x8f7060].map(c=>mat(c,.3,.05)),caps=mat(0x302a22,.45,.3),label=mat(0xc8b28a,.82);
const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,high?12:8),sphereGeo=new THREE.SphereGeometry(1,high?12:8,high?8:6);
const batches=new Map(),m4=new THREE.Matrix4(),vv=new THREE.Vector3(),ss=new THREE.Vector3(),qq=new THREE.Quaternion(),ee=new THREE.Euler();
function batch(geo,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  let byMat=batches.get(geo);if(!byMat)batches.set(geo,byMat=new Map());let items=byMat.get(m);if(!items)byMat.set(m,items=[]);
  m4.compose(vv.set(x,y,z),qq.setFromEuler(ee.set(rx,ry,rz)),ss.set(w,h,d));items.push(m4.clone());
}
const box=(x,y,z,w,h,d,m,ry=0)=>batch(boxGeo,m,x,y,z,w,h,d,0,ry);
const cyl=(x,y,z,r,h,m,rx=0,rz=0)=>batch(cylGeo,m,x,y,z,r,h,r,rx,0,rz);
// Default diffuse fixture illumination is stored in instance colors and per-vertex
// face variation. High quality retains full dynamic PBR for capable devices.
const diffuseNormal=(x,y,z)=>.60+.36*Math.max(0,y)+.16*Math.max(0,z)+.15*Math.max(0,-x);
if(!high)for(const geo of [boxGeo,cylGeo,sphereGeo]){
 const a=geo.attributes.normal,col=[];for(let i=0;i<a.count;i++){const k=diffuseNormal(a.getX(i),a.getY(i),a.getZ(i));col.push(k,k,k);}geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
}
function flush(){
 const c=new THREE.Color(),f=new THREE.Color(),p=new THREE.Vector3();
 for(const [geo,materials] of batches)for(const [m,items] of materials){
  const I=new THREE.InstancedMesh(geo,m,items.length);items.forEach((v,i)=>{I.setMatrixAt(i,v);
   if(!high&&m.vertexColors){p.setFromMatrixPosition(v);c.setRGB(.50,.45,.40);
    for(const [x,y,z,lc,li] of fixtures){const d2=(x-p.x)**2+(y-p.y)**2+(z-p.z)**2;f.setHex(lc).multiplyScalar(li*.19/(d2+1));c.add(f);}I.setColorAt(i,c);}
  });I.computeBoundingSphere();scene.add(I);
 }batches.clear();
}
function plane(w,h,x,y,z,rx,ry,m){
 const geo=new THREE.PlaneGeometry(w,h,high?1:Math.ceil(w/.9),high?1:Math.ceil(h/.9));
 const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);o.updateMatrixWorld(true);
 if(!high){
  // A static diffuse light field for the room shell, evaluated at mesh vertices
  // from the authored fixtures. No runtime shadow passes, no claim of GI.
  const p=new THREE.Vector3(),normal=new THREE.Vector3(0,0,1).transformDirection(o.matrixWorld),c=new THREE.Color(),f=new THREE.Color(),v=new THREE.Vector3(),col=[];
  const a=geo.attributes.position;for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);c.setRGB(.38,.34,.30);
   for(const [lx,ly,lz,lc,li] of fixtures){v.set(lx,ly,lz).sub(p);const d2=v.lengthSq();v.normalize();const k=li*.20*Math.max(0,normal.dot(v))/(d2+.8);f.setHex(lc).multiplyScalar(k);c.add(f);}
   col.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));o.material=new THREE.MeshBasicMaterial({map:m.map??null,color:m.map?0xffffff:m.color,vertexColors:true});
 }
 scene.add(o);return o;
}
plane(26,22,0,0,-2,-Math.PI/2,0,floorMat);plane(26,22,0,4,-2,Math.PI/2,0,ceiling);
plane(26,4,0,2,-13,0,0,brick);plane(26,4,0,2,9,0,Math.PI,brick);plane(22,4,-13,2,-2,0,Math.PI/2,brick);plane(22,4,13,2,-2,0,-Math.PI/2,brick);
// Timber crown moulding and pilasters; actual door targets remain untouched.
for(const z of [-12.85,8.85]){box(0,.13,z,26,.26,.16,trim);box(0,3.82,z,26,.22,.22,walnut);}
for(const x of [-12.85,12.85]){box(x,.13,-2,.16,.26,22,trim);box(x,3.82,-2,.22,.22,22,walnut);for(const z of [-12,-6,0,6,8.3])box(x,2,z,.35,4,.35,trim);}
for(const z of [-9,-2,5]){box(0,3.88,z,26,.22,.38,trim);}
// Original spun-metal pendant in metres: curved outer shade, a rolled lip,
// an inner wall and a slightly recessed opal diffuser. Separate geometry
// is shared by all three fixtures. Existing light positions/energy stay fixed.
function pendantGeometry(qualityHigh){
 const segments=qualityHigh?24:12;
 const lathe=(profile,closed=false)=>{
  const geo=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),segments);
  const n=geo.attributes.normal,v=new THREE.Vector3(),w=new THREE.Vector3();
  for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i).normalize();n.setXYZ(i,v.x,v.y,v.z);}
  // LatheGeometry's endpoints are duplicated; smooth the closed profile seam.
  if(closed)for(let i=0;i<=segments;i++){
   const a=i*profile.length,b=a+profile.length-1;
   v.fromBufferAttribute(n,a).add(w.fromBufferAttribute(n,b)).normalize();
   n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
  }
  return geo;
 };
 const shell=lathe([[.231,-.111],[.239,-.124],[.255,-.122],[.270,-.111],[.280,-.092],
  [.278,-.064],[.259,-.017],[.221,.034],[.161,.081],[.092,.111],[.077,.115],
  [.075,.102],[.151,.066],[.208,.022],[.246,-.024],[.262,-.066],[.264,-.091],[.231,-.111]],true);
 const diffuser=lathe([[0,-.016],[.113,-.016],[.213,-.010],[.233,0],[.233,.012],[0,.012]]);
 if(!qualityHigh){
  const n=shell.attributes.normal,col=[];
  for(let i=0;i<n.count;i++){const k=diffuseNormal(n.getX(i),n.getY(i),n.getZ(i));col.push(k,k,k);}
  shell.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 }
 return {shell,diffuser};
}
const {shell:pendantShell,diffuser:pendantDiffuser}=pendantGeometry(high);
for(const [x,z] of [[0,2.2],[-4.8,-5.5],[4.8,-5.5]]){
  cyl(x,3.72,z,.025,.55,brass);cyl(x,3.9775,z,.09,.045,brass);
  batch(pendantShell,shade,x,3.27,z,1,1,1);
  batch(pendantDiffuser,glow,x,3.166,z,1,1,1);
  cyl(x,3.46,z,.08,.16,brass);
}
// Front bar: inset veneer panels, stone overhang, raised brass kick rail.
box(0,.56,-5,9,1.12,1.22,trim);box(0,1.16,-5,9.25,.17,1.48,stone);box(0,.12,-4.33,9.15,.18,.11,trim);
for(let i=0;i<6;i++){const x=-3.75+i*1.5;box(x,.57,-4.365,1.38,.74,.08,walnut);box(x,.57,-4.305,1.11,.57,.045,trim);box(x,.57,-4.274,1.02,.49,.035,walnut);}
cyl(0,.26,-4.08,.036,8.8,brass,0,Math.PI/2);
for(const x of [-4,-2,0,2,4])box(x,.26,-4.2,.055,.055,.27,brass);
for(let i=0;i<6;i++){
 const x=-3.6+i*1.45,z=-3.55;cyl(x,.79,z,.28,.10,leather);cyl(x,.69,z,.23,.08,brass);cyl(x,.37,z,.043,.65,black);cyl(x,.042,z,.24,.07,black);
}
// Back bar: open shelves physically layered, bottles with necks, caps, labels.
box(0,.55,-12.35,9.5,1.10,.9,walnut);box(0,1.15,-12.3,9.65,.12,1.05,stone);
box(0,2.25,-12.82,9.65,2.0,.18,trim);
for(const y of [1.42,2.13,2.82])box(0,y,-12.40,9.65,.10,.70,walnut);
for(let i=0;i<7;i++)box(-4.75+i*1.58,2.13,-12.42,.095,1.59,.67,walnut);
for(let row=0;row<2;row++)for(let i=0;i<21;i++){
 const x=-4.48+i*.446,z=-12.16,y=1.48+row*.71,h=.27+hash(i,row)*.16,r=.073+hash(i+8,row)*.025,m=bottleMats[(i+row)%bottleMats.length];
 cyl(x,y+h*.43,z,r,h*.86,m);cyl(x,y+h*.94,z,r*.6,h*.2,m);cyl(x,y+h*1.07,z,r*.52,h*.13,caps);
 if(i%3!==1)cyl(x,y+h*.39,z,r*1.008,h*.24,label);
}
for(const x of [-2.8,1.25,3.2]){cyl(x,1.42,-5.15,.045,.35,brass);cyl(x,1.62,-5.05,.035,.25,brass,Math.PI/2);cyl(x,1.29,-4.87,.09,.055,glass);}
box(0,3.22,-12.68,8.8,.44,.19,trim);
function sign(text,x,y,z,color='#ffcf93',w=5,ry=0,parent=scene){
 const c=document.createElement('canvas');c.width=1024;c.height=160;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
 g.font='600 66px Segoe UI, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.shadowColor=color;g.shadowBlur=8;g.fillText(text,512,80,970);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const o=new THREE.Mesh(new THREE.PlaneGeometry(w,w*160/1024),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));
 o.position.set(x,y,z);o.rotation.y=ry;parent.add(o);return o;
}
sign('THE BURNING SPEAR',0,3.28,-12.51,'#ffca87',7.7);sign('MOTORCYCLE CLUB & DAIQUIRI BAR',0,2.98,-12.49,'#f4a861',6);
/* doors: each one is a real page */
const DOORS = [
  { id: 'court', name: 'THE COURTROOM', url: '/courtroom', x: -11.5, z: -9, color: 0xffd24a, ry: Math.PI / 2 },
  { id: 'dungeon', name: 'THE DUNGEON', url: '/dungeon', x: -11.5, z: -3, color: 0xff3b3b, ry: Math.PI / 2 },
  { id: 'prison', name: 'THE PRISON', url: '/prison-sim', x: -11.5, z: 3, color: 0x9bb0c8, ry: Math.PI / 2 },
  { id: 'breakout', name: 'BREAKOUT (WOLF)', url: '/prison-werewolf', x: -11.5, z: 7.5, color: 0xff7a2a, ry: Math.PI / 2 },
  { id: 'cave', name: 'THE CATHEDRAL CAVE', url: '/cave-world', x: 11.5, z: -9, color: 0x5ef2ff, ry: -Math.PI / 2 },
  { id: 'kit', name: 'CAVE EXPEDITION KIT', url: '/cave-kit', x: 11.5, z: -3, color: 0x7bffb0, ry: -Math.PI / 2 },
  { id: 'swim', name: 'THE LONG SWIM', url: '/crossing', x: 11.5, z: 3, color: 0x3fa0ff, ry: -Math.PI / 2 },
  { id: 'estates', name: 'THE ESTATES', url: '/estates', x: 11.5, z: 7.5, color: 0xc4b5fd, ry: -Math.PI / 2 },
];
const doorMeshes=[];
const hitMat=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
function portal(d,x,z,ry,w){
  // Keep the original, independently raycastable volumes and destinations.
  const side=Math.abs(x)>5,m=new THREE.Mesh(new THREE.BoxGeometry(side?.2:w,3,side?w:.2),hitMat);m.position.set(x,1.5,z);m.visible=false;m.userData={door:d};scene.add(m);doorMeshes.push(m);
  const use=(lx,y,lz,bw,bh,bd,material)=>{const X=x+Math.cos(ry)*lx+Math.sin(ry)*lz,Z=z-Math.sin(ry)*lx+Math.cos(ry)*lz;box(X,y,Z,bw,bh,bd,material,ry);};
  const accent=new THREE.MeshBasicMaterial({color:d.color??0xffe4b4,toneMapped:false});
  use(0,1.48,-.14,w,2.96,.24,trim);use(0,1.48,-.001,w-.26,2.75,.16,walnut);
  for(const sx of [-1,1]){use(sx*(w*.5+.08),1.51,.025,.21,3.02,.32,trim);use(sx*(w*.5-.09),1.51,.11,.045,2.86,.025,accent);use(sx*w*.47,1.5,-.78,.18,3,1.42,trim);}
  use(0,3.06,.04,w+.36,.18,.32,trim);use(0,2.97,.19,w-.18,.045,.03,accent);use(0,.12,.13,w-.31,.19,.025,brass);
  for(const y of [.69,2.05]){use(0,y,.095,w-.62,1.01,.05,trim);use(0,y,.129,w-.78,.85,.038,walnut);}
  use(w*.33,1.32,.18,.11,.28,.045,brass);use(w*.31,1.36,.24,.25,.045,.065,brass);
  sign(d.name,x+Math.sin(ry)*.27,3.38,z+Math.cos(ry)*.27,'#'+(d.color??0xffe4b4).toString(16).padStart(6,'0'),Math.max(2.6,w+.65),ry);
  return m;
}
for(const d of DOORS)portal(d,d.x,d.z,d.ry,2.2);
const upDoor=portal({name:'BACK UP TO THE STREET',url:'/casino-floor/truth-ave.html?city='+cityKey,color:0xffe4b4},0,8.8,Math.PI,2.6);
flush();

/* ---------------- patrons: original low-cost anatomical silhouettes, stable cached identity ---------------- */
const figs=new THREE.Group();scene.add(figs);let figMap=[];const cache=new Map();
const PAL=[0xe0a070,0x8d5a3a,0xc08050,0x6b4028,0xf0c090],wear=[0x435157,0x653c32,0x294d45,0x47405b,0x65533c];
const bodyMat=high?new THREE.MeshStandardMaterial({vertexColors:true,roughness:.81,metalness:0}):new THREE.MeshBasicMaterial({vertexColors:true});
function colored(parts){
 const positions=[],normals=[],color=[],indices=[];for(const [geo,c,x,y,z,sx,sy,sz,rx=0,rz=0] of parts){
  const geo2=geo.clone();const offset=positions.length/3;geo2.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,0,rz)),new THREE.Vector3(sx,sy,sz)));const ps=geo2.attributes.position.array,ns=geo2.attributes.normal.array,co=new THREE.Color(c);
  for(let j=0;j<ps.length;j+=3){positions.push(ps[j],ps[j+1],ps[j+2]);normals.push(ns[j],ns[j+1],ns[j+2]);const L=high?1:diffuseNormal(ns[j],ns[j+1],ns[j+2]);color.push(co.r*L,co.g*L,co.b*L);}if(geo2.index){for(const index of geo2.index.array)indices.push(offset+index);}else for(let j=0;j<ps.length/3;j++)indices.push(offset+j);geo2.dispose();
 }
 const g=new THREE.BufferGeometry();for(const [name,list] of [['position',positions],['normal',normals],['color',color]])g.setAttribute(name,new THREE.Float32BufferAttribute(list,3));g.setIndex(indices);g.computeBoundingSphere();return new THREE.Mesh(g,bodyMat);
}
const taper=new THREE.CylinderGeometry(.9,1.1,1,high?12:8);
function patron(a){
 const idx=[...a.id].reduce((n,c)=>n+c.charCodeAt(0),0),sk=PAL[idx%PAL.length],shirt=a.role==='COUNCIL'?0x3b465f:a.role==='MAYOR'?0x282b32:wear[idx%wear.length],pants=0x2b3032,shoe=0x201d1b;
 const h=.94+(idx%7)*.024,g=new THREE.Group();
 const torso=colored([[sphereGeo,shirt,0,1.13,0,.22,.34,.13],[sphereGeo,pants,0,.83,0,.18,.19,.12],
  [cylGeo,pants,-.10,.44,0,.085,.72,.094],[cylGeo,pants,.10,.44,0,.085,.72,.094],
  [sphereGeo,shoe,-.10,.075,.065,.092,.077,.15],[sphereGeo,shoe,.10,.075,.065,.092,.077,.15],
  [cylGeo,sk,0,1.46,0,.052,.12,.05],[boxGeo,0x75614e,0,.87,.119,.35,.045,.022]]);
 g.add(torso);const head=new THREE.Group();head.position.set(0,1.53,0);
 const face=[[sphereGeo,sk,0,.13,0,.104,.137,.105],[sphereGeo,sk,0,.055,.035,.08,.076,.075],[sphereGeo,sk,0,.11,.106,.026,.032,.037],[sphereGeo,0x221c18,0,.211,-.012,.107,.062,.106]];
 for(const s of [-1,1]){face.push([sphereGeo,sk,s*.104,.119,0,.018,.032,.019],[sphereGeo,0xe4d7c7,s*.04,.145,.096,.024,.011,.011],[sphereGeo,0x241b15,s*.04,.145,.105,.009,.009,.005],[sphereGeo,0x332921,s*.04,.169,.094,.025,.006,.007]);}
 face.push([sphereGeo,0x6e442e,0,.074,.102,.041,.008,.009]);head.add(colored(face));g.add(head);
 const arms=[];for(const s of [-1,1]){const arm=new THREE.Group();arm.position.set(s*.223,1.33,0);arm.rotation.z=s*.10;
 arm.add(colored([[sphereGeo,shirt,0,-.03,0,.088,.128,.089],[taper,shirt,0,-.17,0,.073,.28,.073],[sphereGeo,shirt,0,-.33,0,.065,.065,.065],[taper,shirt,0,-.43,.022,.056,.20,.061],[sphereGeo,sk,0,-.566,.037,.045,.075,.034]]));g.add(arm);arms.push(arm);}
 g.scale.setScalar(h);const hit=new THREE.Mesh(new THREE.BoxGeometry(.80/h,1.76/h,.56/h),hitMat);hit.position.y=.9/h;hit.name='patron-hit';hit.visible=false;g.add(hit);
 const tag=sign(a.name,0,2.03/h,0,'#ffe4ba',1.8/h,0,g);g.userData={agent:a,head,arms,tag,hit,phase:idx*.37};return g;
}
// Original softly feathered contact proxy, not a simulated shadow map.
const shData=new Uint8Array(64*64*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const r=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5),i=(y*64+x)*4;shData[i+3]=Math.round(125*Math.pow(Math.max(0,1-r),1.8));}
const shTex=new THREE.DataTexture(shData,64,64);shTex.needsUpdate=true;shTex.magFilter=THREE.LinearFilter;shTex.minFilter=THREE.LinearFilter;
const shGeo=new THREE.PlaneGeometry(2,2);shGeo.rotateX(-Math.PI/2);
const shadows=new THREE.InstancedMesh(shGeo,new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,toneMapped:false}),64);shadows.count=0;scene.add(shadows);
function refreshContacts(){let n=0;const put=(x,z,w,d)=>{m4.compose(vv.set(x,.008,z),qq.identity(),ss.set(w,1,d));shadows.setMatrixAt(n++,m4);};
 for(let i=0;i<6;i++)put(-3.6+i*1.45,-3.55,.52,.52);
 for(const g of figMap)put(g.position.x,g.position.z,.52,.44);
 shadows.count=n;shadows.instanceMatrix.needsUpdate=true;shadows.computeBoundingSphere();
}
function rebuild(){
 figs.clear();figMap=[];const here=world.here('bar').concat(world.here('mc').slice(0,3),world.here('echo').slice(0,2));
 here.forEach((a,i)=>{let g=cache.get(a.id);if(!g){g=patron(a);cache.set(a.id,g);}g.userData.agent=a;
 const ang=i/Math.max(here.length,1)*Math.PI*1.4-Math.PI*.7;g.position.set(Math.sin(ang)*6,0,-1+Math.cos(ang)*-2.5+(i%2)*2.5);g.rotation.y=0;figs.add(g);figMap.push(g);});refreshContacts();
}
rebuild();

/* ---------------- look + click ---------------- */
let yaw=0,pitch=0,drag=null,moved=0;const ray=new THREE.Raycaster(),mv=new THREE.Vector2(),keys=new Set(),touchKeys=new Map();
canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};moved=0;canvas.setPointerCapture?.(e.pointerId);});
canvas.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;if(moved<6)pick(e);drag=null;});
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved+=Math.abs(dx)+Math.abs(dy);yaw-=dx*.004;pitch=Math.max(-.6,Math.min(.6,pitch-dy*.003));drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
function step(k,dist){const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),f=k==='w'?1:k==='s'?-1:0,r=k==='d'?1:k==='a'?-1:0;camera.position.x=Math.max(-10,Math.min(10,camera.position.x+(fx*f+rx*r)*dist));camera.position.z=Math.max(-10,Math.min(8,camera.position.z+(fz*f+rz*r)*dist));}
function clear(){keys.clear();touchKeys.clear();drag=null;}
addEventListener('keydown',e=>{
 if(e.target?.closest?.('input,textarea,select'))return;const k=e.key.toLowerCase();
 if('wasd'.includes(k)&&k.length===1){e.preventDefault();if(!e.repeat)step(k,.5);keys.add(k);}
 else if(['arrowleft','arrowright','arrowup','arrowdown'].includes(k)){e.preventDefault();keys.add(k);}
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
for(const button of document.querySelectorAll('[data-move]')){
 const k=button.dataset.move;button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);touchKeys.set(e.pointerId,k);step(k,.5);});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>touchKeys.delete(e.pointerId));
}
function pick(e){
 const rect=canvas.getBoundingClientRect();mv.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);camera.updateMatrixWorld();scene.updateMatrixWorld(true);ray.setFromCamera(mv,camera);
 const hits=ray.intersectObjects([...doorMeshes,...figMap.map(g=>g.userData.hit)],false);if(!hits.length)return;const o=hits[0].object;
 if(o.userData.door){location.href=o.userData.door.url;return;}const a=o.parent?.userData?.agent;if(a)openTalk(a);
}

/* ---------------- talk */
let talkTo = null;
function openTalk(a) { clear(); talkTo = a; $('talk').hidden = false; $('talk-name').textContent = a.name + ' · ' + a.role; $('talk-text').textContent = world.talk(a.id, 'work'); }
$('talk-go').onclick = () => { if (!talkTo) return; const t = $('talk-in').value.trim(); if (!t) return; $('talk-text').textContent = world.talk(talkTo.id, t); $('talk-in').value = ''; };
$('talk-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('talk-go').click(); });
$('talk-x').onclick = () => { $('talk').hidden = true; talkTo = null; };

/* ---------------- panels */
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const TABS = ['Doors', 'Council', 'Roster', 'Nightlife', 'Depth', 'Manor'];
function panel(name) {
  const p = $('panel'); p.replaceChildren(); p.hidden = false; document.querySelectorAll('.tab').forEach(t=>{const on=t.dataset.t===name;t.classList.toggle('on',on);t.setAttribute('aria-expanded',String(on));});
  p.append(el('h3', '', name.toUpperCase()));
  if (name === 'Doors') { for (const d of DOORS) { const a = el('a', 'go', d.name); a.href = d.url; p.append(a); } const up = el('a', 'go', 'BACK UP TO THE STREET'); up.href = upDoor.userData.door.url; p.append(up); }
  if (name === 'Council') { p.append(el('div', 'dim', 'The Mayor and the 12-seat Council. Fictional members. The Council meets by itself every morning at 10:00; you, the Mayor, sign or veto what passes.'));
    const row = el('div', 'row'), conv = el('button', 'go', session ? 'IN SESSION…' : 'CONVENE THE COUNCIL NOW'), snd = el('button', 'go', speech.sound ? 'SOUND: ON' : 'SOUND: OFF'); conv.disabled = !!session;
    conv.onclick = () => convene(); snd.onclick = () => { speech.setSound(!speech.sound); panel('Council'); }; row.append(conv, snd); p.append(row);
    for (const b of [...world.council.bills].reverse().slice(0, 6)) { const r = el('div', 'row'); r.append(el('b', '', `#${b.id} ${b.title}`), el('span', 'dim', ` · ${b.status.toUpperCase()}${b.votes ? ` · ${b.yes}–${b.no}` : ''}`));
      if (b.status === 'passed') { const sg = el('button', 'go', 'SIGN'), vt = el('button', 'go', 'VETO'); sg.onclick = () => { world.council.mayor(b, 'sign'); speech.say({ who: 'CITY CLERK', text: `The Mayor has signed item ${b.id}. It is law.` }); panel('Council'); }; vt.onclick = () => { world.council.mayor(b, 'veto'); speech.say({ who: 'CITY CLERK', text: `The Mayor has vetoed item ${b.id}.` }); panel('Council'); }; r.append(sg, vt); }
      if (b.status === 'vetoed') { const ov = el('button', 'go', 'OVERRIDE VOTE'); ov.onclick = () => { world.council.override(b); speech.say({ who: 'COUNCIL CHAIR', text: b.status === 'law' ? `The veto is overridden, ${b.yes} votes. Item ${b.id} is law.` : `The override fails. The veto stands.` }); panel('Council'); }; r.append(ov); }
      p.append(r); }
    p.append(el('div', 'dim', 'Members')); for (const c of COUNCIL) { const r = el('div', 'row'); r.append(el('b', '', c.name), el('span', 'dim', ' · District ' + c.district + ' · ' + c.focus.join(', ') + ' · ' + c.temper)); p.append(r); } }
  if (name === 'Roster') {
    const C = cells(); const grid = (label, arr) => { p.append(el('div', 'dim', label + ' · ' + arr.filter(Boolean).length + ' of ' + arr.length + ' cells held')); const g = el('div', 'cells'); arr.forEach((o, i) => { const c = el('div', o ? 'cell held' : 'cell', String(i + 1)); c.title = o ? `${o.name} · ${o.offence.name} · ${o.daysLeft} days left` : 'Empty'; c.addEventListener('click', () => { const info = $('cellinfo'); if (info) info.textContent = o ? `${label} cell ${i + 1}: ${o.name}, ${o.offence.name}, ${o.sentenced ?? '?'} day sentence, ${o.daysLeft} left` : `${label} cell ${i + 1}: empty`; }); g.append(c); }); p.append(g); };
    grid('JAIL', C.jail); grid('PRISON', C.prison); p.append(el('div', 'row dim', 'Tap a cell for who and why.')); const ci = el('div', 'row'); ci.id = 'cellinfo'; p.append(ci);
  }
  if (name === 'Roster') { const R = roster(world); p.append(el('div', 'dim', `Held: ${R.jail} in the jail, ${R.prison} in the prison. Who, why and how long.`)); for (const r of R.rows) { const row = el('div', 'row'); row.append(el('b', '', r.name), el('span', 'dim', ` · ${r.facility} cell ${r.cell} · ${r.why} · ${r.sentenceDays == null ? 'no sentence yet' : r.sentenceDays + ' days'} · ${r.daysLeft} left`)); p.append(row); } const a = el('a', 'go', 'Take a case to the Courtroom'); a.href = '/courtroom'; p.append(a); }
  if (name === 'Nightlife') for (const n of NIGHTLIFE) { const r = el('div', 'row'); r.append(el('b', '', n.id === 'bar' ? 'Burning Spear' : n.name), el('div', 'dim', n.id === 'bar' ? 'A motorcycle club and daiquiri bar with a long walnut counter, neon over the shelves and a jazz piano nobody admits to hiring.' : n.what)); p.append(r); }
  if (name === 'Depth') for (const l of LEVELS) { const r = el('div', 'row'); r.append(el('b', '', `L${l.n} · ${l.name.replace('CIGAR BAR', 'MOTORCYCLE CLUB & DAIQUIRI BAR')}`), el('span', 'dim', ` · ${l.ft} ft · ${l.role}`)); p.append(r); }
  if (name === 'Manor') { for (const m of MANOR) p.append(el('div', 'row', m)); p.append(el('div', 'row', APEX.name + ' · ' + APEX.depth + ' · ' + APEX.note)); }
}
for (const t of TABS) { const b = el('button', 'tab', t); b.dataset.t = t; b.setAttribute('aria-controls','panel'); b.setAttribute('aria-expanded','false'); b.onclick = () => { if ($('panel').hidden || !b.classList.contains('on')) panel(t); else { $('panel').hidden = true; b.classList.remove('on'); b.setAttribute('aria-expanded','false'); } }; $('tabs').append(b); }

/* ---------------- the Council speaks for itself: captions always, voices once you turn sound on */
const cap = el('div', '', ''); cap.setAttribute('role', 'status'); cap.setAttribute('aria-live', 'polite'); cap.hidden = true;
Object.assign(cap.style, { position: 'fixed', left: '50%', bottom: '96px', transform: 'translateX(-50%)', width: 'min(640px, 92vw)', background: 'rgba(14,16,22,.9)', color: '#f2ede3', border: '1px solid #d9a441', borderRadius: '10px', padding: '10px 14px', font: '15px system-ui, sans-serif', zIndex: '20' });
document.body.append(cap);
const speech = new Speaker({ caption: (l) => { cap.hidden = false; cap.textContent = ''; const b = el('b', '', l.who + ': '); cap.append(el('div', 'dim', 'COUNCIL CHAMBER · LIVE'), b, document.createTextNode(l.text)); } });
let session = null, lastSessionDay = 0;
function convene(kind = null) {
  if (session) return; lastSessionDay = world.day; session = councilSession(world, kind);
  speech.say(session.lines.map((l) => ({ who: l.who, text: l.text })), () => { const b = session.bill; session = null; cap.hidden = true; if (b.status === 'passed') speech.say({ who: 'CITY CLERK', text: `Item ${b.id} is on the Mayor's desk. Open the Council tab to sign or veto.` }, () => { cap.hidden = true; }); if (!$('panel').hidden && document.querySelector('.tab.on')?.dataset.t === 'Council') panel('Council'); });
  if (!$('panel').hidden && document.querySelector('.tab.on')?.dataset.t === 'Council') panel('Council');
}

/* ---------------- loop: the world clock runs 1 game minute per 0.25 s */
let acc = 0, last = performance.now(), lastHour = world.hour;
function loop(now) {
  const dt = (now - last) / 1000; last = now; acc += dt;
  while (acc >= 0.25) { acc -= 0.25; world.tick(1); }
  if (world.hour !== lastHour) { lastHour = world.hour; rebuild(); if (world.hour === 10 && lastSessionDay !== world.day) convene(); }
  $('clock').textContent = 'Day ' + world.day + ' · ' + world.clock;
  const frameDt=Math.min(.05,Math.max(0,dt)),active=new Set([...keys,...touchKeys.values()]);
  for(const k of ['w','a','s','d'])if(active.has(k))step(k,3.5*frameDt);
  if(active.has('arrowleft'))yaw+=1.65*frameDt;if(active.has('arrowright'))yaw-=1.65*frameDt;
  if(active.has('arrowup'))pitch=Math.min(.6,pitch+1.3*frameDt);if(active.has('arrowdown'))pitch=Math.max(-.6,pitch-1.3*frameDt);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  for(const g of figMap){
    const {head,arms,tag,phase}=g.userData;
    if(!quiet){head.rotation.y=Math.sin(now*.00045+phase)*.15;head.rotation.x=Math.sin(now*.00065+phase)*.04;arms.forEach((a,i)=>a.rotation.x=Math.sin(now*.0008+phase+i)*.045);}
    // Keep names facing the view without moving the actual patron or hit volume.
    tag.rotation.y=Math.atan2(camera.position.x-g.position.x,camera.position.z-g.position.z)-g.rotation.y;
  }
  renderer.render(scene, camera); requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();resize();});
window.UG = { world, DOORS, openTalk, panel, camera, convene, speech, get session() { return session; } };

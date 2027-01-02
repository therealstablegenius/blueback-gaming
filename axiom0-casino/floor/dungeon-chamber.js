// DUNGEON CHAMBER — original fictional stone hall, presentation only.
// Existing quest, movement bounds, cabinet, empty props and gate rules retained.
import * as THREE from './three.module.js';
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const high=params.get('quality')==='high', low=params.get('quality')==='low'||(!high&&matchMedia('(pointer:coarse)').matches);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x171410); scene.fog = new THREE.FogExp2(0x171410, 0.019);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ antialias: high });
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
const stage=$('stage');stage.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Rendered fictional dungeon hall');
function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.35,Math.sqrt(1920*1080/(w*h))));renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI*31/180)*Math.max(1,1.1/camera.aspect))),62,82);camera.updateProjectionMatrix();}
const ambientLight = new THREE.AmbientLight(0xb9bcc7, high?.65:.72); scene.add(ambientLight);
const fill=new THREE.HemisphereLight(0xbac1cf,0x65533f,high?.6:.58);scene.add(fill);
if(high){
  // Synthetic radiance field, not photographed HDRI or scene-correct reflection.
  const w=128,h=64,a=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,v=y/h,u=x/w,t=Math.pow(Math.abs(Math.sin(4*Math.PI*u)),60)*Math.exp(-((v-.43)**2)/.009)*4;
    a[i]=.10+t;a[i+1]=.095+t*.51;a[i+2]=.09+t*.23;a[i+3]=1;
  }const env=new THREE.DataTexture(a,w,h,THREE.RGBAFormat,THREE.FloatType);env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.LinearSRGBColorSpace;env.needsUpdate=true;scene.environment=env;scene.environmentIntensity=.55;
}
// Periodic original color/height/roughness data. No copied photographs or assets.
const hash=(x,y)=>{let a=Math.imul(x+173,374761393)+Math.imul(y+57,668265263)|0;a=Math.imul(a^a>>>13,1274126177);return ((a^a>>>16)>>>0)/4294967295;};
const clamp=THREE.MathUtils.clamp, mix=THREE.MathUtils.lerp;
function noise(u,v,n,m=n){u*=n;v*=m;const x=Math.floor(u),y=Math.floor(v);let fx=u-x,fy=v-y;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);const H=(a,b)=>hash((a%n+n)%n+3*n,(b%m+m)%m+7*m);return mix(mix(H(x,y),H(x+1,y),fx),mix(H(x,y+1),H(x+1,y+1),fx),fy);}
function map(kind){
  const size=low?256:512,rgba=new Uint8Array(size*size*4),data=high?new Uint8Array(rgba.length):null;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=(y*size+x)*4,n=noise(u,v,7),f=noise(u,v,55),g=hash(x,y),grain=n*.48+f*.34+g*.18;
    let rgb,height,rough;
    if(kind==='stone'||kind==='floor'){
      const floor=kind==='floor',rows=floor?2:4,cols=floor?2:2,ry=v*rows, row=Math.floor(ry),cx=u*cols+(row%2)*.5,bx=cx%1,by=ry%1;
      const wobble=(noise(u,v,18)-.5)*.030;
      const border=Math.min(bx,1-bx,by,1-by)+wobble, seam=border<.016,bevel=clamp((border-.016)/.038,0,1),individual=hash(Math.floor(cx)%cols,row);
      const b=(floor?102:118)+individual*29+grain*39-(1-bevel)*25;const damp=noise(u,v,3,5)*12;
      rgb=seam?[53+grain*20,49+grain*18,43+grain*18]:[b-damp,b*.95-damp,b*.86-damp];height=seam?.21:.40+bevel*.18+f*.08;rough=floor?.77+.15*n:.88+.09*n;
    }else if(kind==='wood'){
      const vein=noise(u,v,9,65)*.35+noise(u,v,3,45)*.65;const w=57+vein*66+grain*18;rgb=[w,w*.67,w*.44];height=.45+.12*vein;rough=.72+.22*n;
    }else{
      const oxide=noise(u,v,12,6),scrape=noise(u,v,90,5);let b=61+grain*38+scrape*15;rgb=[b+oxide*17,b*.96+oxide*4,b*.92-oxide*4];height=.49+g*.05;rough=.52+oxide*.3;
    }
    for(let k=0;k<3;k++)rgba[i+k]=clamp(Math.round(rgb[k]),0,255);rgba[i+3]=255;
    if(data){data[i]=data[i+2]=Math.round(height*255);data[i+1]=Math.round(rough*255);data[i+3]=255;}
  }
  const tex=(bytes,cs)=>{const t=new THREE.DataTexture(bytes,size,size);t.colorSpace=cs;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
  return {map:tex(rgba,THREE.SRGBColorSpace),detail:data?tex(data,THREE.NoColorSpace):null};
}
const material=(p)=>high?new THREE.MeshStandardMaterial(p):new THREE.MeshLambertMaterial(Object.fromEntries(Object.entries(p).filter(([k])=>!['roughness','metalness','roughnessMap','bumpMap','bumpScale'].includes(k))));
function surface(kind,metre,metalness=0){const t=map(kind);const m=material({map:t.map,roughness:1,metalness,...(high?{roughnessMap:t.detail,bumpMap:t.detail,bumpScale:kind==='stone'?.075:kind==='floor'?.035:.012}:{})});m.userData.metre=metre;return m;}
const stoneMat=surface('stone',2.15),floorMat=surface('floor',2.8),darkWoodMat=surface('wood',1.5),ironMat=surface('iron',1,.67);
const steelMat=material({color:0xa4a6a2,metalness:.77,roughness:.42}),ropeMat=material({color:0x9c7c54,roughness:.95}),trimMat=material({color:0x857967,roughness:.89});
const boxGeo=new THREE.BoxGeometry(1,1,1);
// Merge static stone architecture by material into one draw per material.
const staticBatches=new Map(),temp=new THREE.Object3D(),normalMat=new THREE.Matrix3(),p=new THREE.Vector3(),n=new THREE.Vector3();
function batch(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 const b=staticBatches.get(m)||{p:[],n:[],uv:[]};staticBatches.set(m,b);temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz);temp.updateMatrix();normalMat.getNormalMatrix(temp.matrix);
 const po=g.attributes.position,no=g.attributes.normal,idx=g.index,s=m.userData.metre||1;
 for(let j=0;j<(idx?idx.count:po.count);j++){const i=idx?idx.getX(j):j;p.fromBufferAttribute(po,i).applyMatrix4(temp.matrix);n.fromBufferAttribute(no,i).applyMatrix3(normalMat).normalize();b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);const a=Math.abs(n.x),c=Math.abs(n.y),e=Math.abs(n.z);b.uv.push((a>c&&a>e?p.z:p.x)/s,(c>a&&c>e?p.z:p.y)/s);}
}
const box=(w,h,d,m,x,y,z)=>batch(boxGeo,m,x,y,z,w,h,d);
box(18,.5,32,floorMat,0,-.25,-4);box(18,.5,32,stoneMat,0,6.25,-4);
[-9,9].forEach(x=>box(.8,6.5,32,stoneMat,x,3,-4));box(18,6.5,.8,stoneMat,0,3,12);
[-6.2,6.2].forEach(x=>box(6.4,6.5,.8,stoneMat,x,3,-20));box(6,2.2,.8,stoneMat,0,5.15,-20);
// Architectural bands, column base/cap and shallow segmented overhead ribs.
// Added details stay outside original movement bounds and above head clearance.
for(const side of [-1,1]){
 box(.18,.34,31.2,trimMat,side*8.48,.18,-4);box(.22,.28,31.2,trimMat,side*8.46,5.25,-4);
 for(const z of [-14,-6,2,10]){
  box(.9,6,.9,stoneMat,side*8.3,3,z);box(1.04,.28,1.12,trimMat,side*8.3,.14,z);box(1.03,.27,1.05,trimMat,side*8.3,4.8,z);
 }
}
// Original stone voussoirs follow the existing elliptical rib instead of
// intersecting equal-length boxes. All dimensions are existing scene metres.
function ribLayout(){
 const a=8.24,b=1.08,steps=2048,arc=[0];
 for(let i=1;i<=steps;i++){
  const t0=Math.PI*(i-1)/steps,t1=Math.PI*i/steps;
  arc.push(arc[i-1]+Math.hypot(a*(Math.cos(t1)-Math.cos(t0)),b*(Math.sin(t1)-Math.sin(t0))));
 }
 const length=arc[steps],count=16,joint=.012;
 function angleAt(s){
  let l=0,h=steps;while(h-l>1){const m=(l+h)>>1;if(arc[m]<s)l=m;else h=m;}
  return Math.PI*(l+(s-arc[l])/(arc[h]-arc[l]))/steps;
 }
 const pieces=[];
 for(let i=0;i<count;i++){
  const start=i*length/count+(i?joint/2:0),end=(i+1)*length/count-(i<count-1?joint/2:0);
  pieces.push({from:angleAt(start),to:angleAt(end),mortar:false,length:end-start});
  if(i<count-1)pieces.push({from:angleAt(end),to:angleAt(end+joint),mortar:true,length:joint});
 }
 return pieces;
}
function ribSection(t){
 const a=8.24,b=1.08,x=a*Math.cos(t),y=4.86+b*Math.sin(t);
 const nx=Math.cos(t)/a,ny=Math.sin(t)/b,n=Math.hypot(nx,ny);
 const dx=.14*nx/n,dy=.14*ny/n;
 return [[x+dx,y+dy,.35],[x-dx,y-dy,.35],[x-dx,y-dy,-.35],[x+dx,y+dy,-.35]];
}
function ribStrip(from,to,coarse){
 // Uniform angular subdivision retains the tight springer curve at both tiers.
 const sections=Math.max(1,Math.ceil((to-from)/(coarse?.16:.10)));
 const vertices=[],quad=(a,b,c,d)=>vertices.push(...a,...b,...c,...a,...c,...d);
 let u=ribSection(from);quad(u[0],u[1],u[2],u[3]);
 for(let i=1;i<=sections;i++){
  const v=ribSection(i===sections?to:from+(to-from)*i/sections);
  for(let j=0;j<4;j++){const k=(j+1)%4;quad(u[j],v[j],v[k],u[k]);}
  u=v;
 }
 quad(u[3],u[2],u[1],u[0]);return vertices;
}
// Four existing ribs, same stone/trim batches, support locations and bounds.
for(const piece of ribLayout()){
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(ribStrip(piece.from,piece.to,low),3));g.computeVertexNormals();
 for(const z of [-14,-6,2,10])batch(g,piece.mortar?trimMat:stoneMat,0,0,z,1,1,1);
 g.dispose();
}
for(const x of [-3.15,3.15])box(.32,4.05,.33,trimMat,x,2.01,-19.46);
box(6.65,.30,.45,trimMat,0,4.15,-19.45);
// Continuous path beyond gate prevents a blank void on the existing exit.
box(6,.35,3.4,floorMat,0,-.175,-21.7);for(const x of [-3.4,3.4])box(.72,4.4,3.6,stoneMat,x,2.2,-21.8);
for(const [m,b] of staticBatches){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));g.computeBoundingSphere();scene.add(new THREE.Mesh(g,m));}
staticBatches.clear();
const portcullis = new THREE.Group(); portcullis.position.set(0, 0, -20);
for (let x = -2.6; x <= 2.6; x += 0.65) { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.1, 8), ironMat); v.position.set(x, 2.05, 0); portcullis.add(v); }
for (let y = 0.6; y <= 3.6; y += 1) { const h = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.12), ironMat); h.position.set(0, y, 0); portcullis.add(h); }
scene.add(portcullis);


const torches = [], flameMat = new THREE.MeshBasicMaterial({ color: 0xffa333, toneMapped:false });
[-14, -6, 2].forEach((z) => [-8, 8].forEach((x) => {
  const s = new THREE.Group(); s.position.set(x, 3.1, z + 0.6);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.65, 6), darkWoodMat); st.rotation.z = x < 0 ? -0.35 : 0.35; s.add(st);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.15,8,7), flameMat); fl.scale.y=1.65; const core=new THREE.Mesh(new THREE.SphereGeometry(.082,8,6),new THREE.MeshBasicMaterial({color:0xfff4c0,toneMapped:false}));core.position.set(0,-.055,.08); fl.add(core); fl.position.set(x < 0 ? 0.14 : -0.14, 0.38, 0); s.add(fl);
  const li = new THREE.PointLight(0xffb36f, high?65:27, 17, 2); li.position.set(x < 0 ? 0.45 : -0.45, 0.45, 0); s.add(li);
  scene.add(s); torches.push({ flame: fl, light: li, phase: Math.random() * 10 });
}));

const rack = new THREE.Group(); rack.position.set(-4.8, 0, -3.5);
[-0.75, 0.75].forEach((x) => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 3.6), darkWoodMat); r.position.set(x, 0.65, 0); rack.add(r); });
[[-0.75, -1.5], [0.75, -1.5], [-0.75, 1.5], [0.75, 1.5]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.16), darkWoodMat); l.position.set(x, 0.35, z); rack.add(l); });
const rollers = [];
[-1.55, 1.55].forEach((z) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 10), darkWoodMat); r.rotation.z = Math.PI / 2; r.position.set(0, 0.78, z); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 6), ironMat); sp.position.set(0.95, 0, 0); r.add(sp); rack.add(r); rollers.push(r); });
[-0.35, 0.35].forEach((x) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3, 6), ropeMat); r.rotation.x = Math.PI / 2; r.position.set(x, 0.78, 0); rack.add(r); });
scene.add(rack);

const maiden = new THREE.Group(); maiden.position.set(5.2, 0, -8.5); maiden.rotation.y = -0.55;
const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.6, 2.5, 12, 1, false, Math.PI * 0.5, Math.PI), ironMat); mb.position.y = 1.25; maiden.add(mb);
const md = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), ironMat); md.position.y = 2.48; maiden.add(md);
const door = (sx, off) => { const p = new THREE.Group(); p.position.set(sx, 1.25, 0.1); const d = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.3, 0.08), ironMat); d.position.set(off, 0, 0); p.add(d); return p; };
const leftDoor = door(-0.6, 0.3), rightDoor = door(0.6, -0.3);
const spikeGeo = new THREE.ConeGeometry(0.03, 0.25, 5); spikeGeo.rotateX(-Math.PI / 2);
for (let y = -0.8; y <= 0.8; y += 0.4) { const a = new THREE.Mesh(spikeGeo, steelMat); a.position.set(0.3, y, -0.14); leftDoor.add(a); const b = new THREE.Mesh(spikeGeo, steelMat); b.position.set(-0.3, y, -0.14); rightDoor.add(b); }
maiden.add(leftDoor, rightDoor);
const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.08), material({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.9 })); ledger.position.set(0, 1.25, 0.05); maiden.add(ledger);
const exitLight = new THREE.PointLight(0xfff0c0, 0, 30); exitLight.position.set(0, 3.4, -19); scene.add(exitLight);
const exitGlow = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), new THREE.MeshBasicMaterial({ color: 0xffe9b0 })); exitGlow.position.set(0, 2.2, -23.4); exitGlow.visible = false; scene.add(exitGlow);
const ledgerLight = new THREE.PointLight(0xfbbf24, 0, 6); ledgerLight.position.set(0, 1.3, 0.4); maiden.add(ledgerLight); scene.add(maiden);

const cages = [];
[{ p: [-2.4, 6, -11], len: 2.1 }, { p: [2.6, 6, -2], len: 1.8 }].forEach((c) => {
  const anchor = new THREE.Group(); anchor.position.set(...c.p);
  const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, c.len, 6), ironMat); ch.position.y = -c.len / 2; anchor.add(ch);
  const cage = new THREE.Group(); cage.position.y = -c.len - 0.8;
  [-0.55, 0, 0.55].forEach((ry, i) => { const h = new THREE.Mesh(new THREE.TorusGeometry(i === 1 ? 0.65 : 0.48, 0.035, 6, 16), ironMat); h.rotation.x = Math.PI / 2; h.position.y = ry; cage.add(h); });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), ironMat); r.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); cage.add(r); }
  anchor.add(cage); scene.add(anchor); cages.push({ anchor, phase: Math.random() * 6 });
});
const pillory = new THREE.Group(); pillory.position.set(-4.5, 0, 4.5); pillory.rotation.y = 0.4;
[-0.75, 0.75].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.85, 0.18), darkWoodMat); p.position.set(x, 0.925, 0); pillory.add(p); });
const plank = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.48, 0.12), darkWoodMat); plank.position.set(0, 1.45, 0); pillory.add(plank); scene.add(pillory);

const player = new THREE.Group(); player.position.set(0, 0, 8.5);player.rotation.y=Math.PI;
// Original adventurer made of jointed geometry; no borrowed character or skeletal mesh.
const attire=material({color:0x4d575a,roughness:.88}),leather=material({color:0x302b26,roughness:.78}),skin=material({color:0xa97552,roughness:.82}),hair=material({color:0x27231f,roughness:.91});
const sphere=new THREE.SphereGeometry(1,low?8:12,low?6:9),cyl=new THREE.CylinderGeometry(1,1,1,low?8:12);
const part=(parent,g,m,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;};
const pivot=(parent,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
const body=pivot(player,0,.91,0);
const torsoGeo=new THREE.LatheGeometry([[0,0],[.20,0],[.22,.05],[.24,.26],[.29,.47],[.28,.55],[.14,.62],[.09,.64],[0,.64]].map(([x,y])=>new THREE.Vector2(x,y)),low?10:16);
part(body,torsoGeo,attire,0,0,0,1,1,.66);part(body,cyl,leather,0,.02,0,.245,.08,.16);
part(body,boxGeo,steelMat,0,.025,.163,.07,.055,.024);
part(body,boxGeo,leather,0,.29,.174,.045,.49,.028,);
part(body,cyl,skin,0,.67,0,.08,.13,.08);part(body,sphere,skin,0,.82,.015,.13,.18,.125);part(body,sphere,hair,0,.91,-.012,.135,.12,.13);
part(body,sphere,skin,0,.79,.125,.028,.040,.029);
for(const u of [-1,1]){part(body,sphere,leather,u*.048,.846,.116,.023,.011,.015);}
part(body,sphere,leather,0,.75,.111,.036,.009,.012);
for(const x of [-.14,.14])part(body,sphere,skin,x,.82,.005,.032,.055,.027);
const limbs=[];
for(const side of [-1,1]){
 const shoulder=pivot(body,side*.26,.5,0);part(shoulder,sphere,attire,side*.025,-.14,0,.09,.19,.09);
 const elbow=pivot(shoulder,0,-.28,0);part(elbow,sphere,attire,0,-.13,0,.065,.17,.065);const hand=part(elbow,sphere,skin,0,-.27,.025,.056,.075,.048);
 const hip=pivot(body,side*.132,0,0);part(hip,sphere,attire,0,-.23,0,.112,.255,.105);
 const knee=pivot(hip,0,-.42,0);part(knee,sphere,attire,0,-.18,0,.078,.21,.075);const ankle=pivot(knee,0,-.40,0);const foot=part(ankle,sphere,leather,0,0,.065,.082,.08,.155);
 limbs.push({side,shoulder,elbow,hand,hip,knee,ankle,foot});
}
const shadowBytes=new Uint8Array(64*64*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const i=(y*64+x)*4,r=Math.hypot((x+.5)/32-1,(y+.5)/32-1);shadowBytes[i+3]=Math.round(180*Math.max(0,1-r)**.80);}
const shadowTex=new THREE.DataTexture(shadowBytes,64,64);shadowTex.needsUpdate=true;shadowTex.magFilter=shadowTex.minFilter=THREE.LinearFilter;
const contact=new THREE.Mesh(new THREE.PlaneGeometry(.85,.68),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));contact.rotation.x=-Math.PI/2;contact.position.y=.014;player.add(contact);
// Static soft contact proxies beneath existing props; not physically traced shadows.
const propContacts=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),contact.material,4);const contactDummy=new THREE.Object3D();
for(const [i,[x,z,w,d]] of [[-4.8,-3.5,2.5,4.5],[5.2,-8.5,2.3,2.2],[-4.5,4.5,2.6,1.5],[0,-19.82,6.2,.9]].entries()){
 contactDummy.position.set(x,.012,z);contactDummy.rotation.set(-Math.PI/2,0,0);contactDummy.scale.set(w,d,1);contactDummy.updateMatrix();propContacts.setMatrixAt(i,contactDummy.matrix);
}scene.add(propContacts);
// Original, presentation-only sagittal two-link IK. Game movement and collisions stay unchanged.
// Lengths are the existing hip/knee/foot offsets in metric scene units; flat sole radius is .08 m.
// Gait cycle begins in stance; its 60% support interval cancels straight-line player displacement.
const strideLength=1.05, stanceFraction=.60, thighLength=.42, shinLength=.40, soleRadius=.08;
let gait=0;
function strideTarget(phase) {
 const p=(phase%1+1)%1, half=strideLength*stanceFraction/2;
 if(p<stanceFraction)return {z:half-p*strideLength,y:soleRadius,stance:true};
 const t=(p-stanceFraction)/(1-stanceFraction), ease=t*t*(3-2*t);
 return {z:-half+2*half*ease,y:soleRadius+.12*Math.sin(Math.PI*t)**2,stance:false};
}
function legAngles(hipY,target) {
 const drop=hipY-target.y,z=target.z;
 const k=Math.acos(Math.max(-1,Math.min(1,(drop*drop+z*z-thighLength**2-shinLength**2)/(2*thighLength*shinLength))));
 const h=Math.atan2(-z,drop)-Math.atan2(shinLength*Math.sin(k),thighLength+shinLength*Math.cos(k));
 return {hip:h,knee:k,foot:-h-k};
}
function pose(distance){
 const moving=distance>0;
 gait=(gait+distance/strideLength)%1;
 const targets=limbs.map((l)=>moving?strideTarget(gait+(l.side>0?.5:0)):{z:0,y:soleRadius,stance:true});
 // Stay just inside full extension; reduced-motion keeps the existing torso bob disabled.
 // The pelvis moves only visually; player root, camera, quest and interaction radii are untouched.
 body.position.y=moving?(reduced.matches?.825:Math.min(.89,...targets.map(t=>t.y+Math.sqrt(.81**2-t.z**2)))):.90;
 for(let i=0;i<limbs.length;i++){
  const l=limbs[i],a=legAngles(body.position.y,targets[i]);
  const wave=moving?Math.sin((gait+(l.side>0?.5:0))*2*Math.PI):0,lift=Math.max(0,-wave);
  l.hip.rotation.x=a.hip;l.knee.rotation.x=a.knee;l.ankle.rotation.x=a.foot;
  l.shoulder.rotation.x=-wave*.42;l.elbow.rotation.x=-.12-lift*.25;
 }
}
const lantern = new THREE.PointLight(0xffe3a9, high?20:7, 15, 2);
const lamp=pivot(player,0,0,0),glass=new THREE.MeshBasicMaterial({color:0xffc669,toneMapped:false});
part(lamp,cyl,leather,0,-.12,0,.10,.05,.10);part(lamp,cyl,glass,0,0,0,.065,.18,.065);part(lamp,cyl,leather,0,.12,0,.10,.05,.10);
for(const x of [-.079,.079])for(const z of [-.079,.079])part(lamp,boxGeo,leather,x,0,z,.017,.22,.017);
// Original wire bail meets both top-cap edges; the hand grips its apex.
// Keep the suspended housing upright as the existing articulated arm swings.
const bailRadius=.095,bailY=.145,bailTube=.010,gripHeight=bailY+bailRadius;
const bail=new THREE.Mesh(new THREE.TorusGeometry(bailRadius,bailTube,low?5:8,low?8:14,Math.PI),steelMat);
bail.position.y=bailY;lamp.add(bail);
lamp.add(lantern); // Light originates in the existing glowing glass, not above the character.
const rightHand=limbs.find(l=>l.side===1).hand,gripPoint=new THREE.Vector3();
function placeLantern(){
 rightHand.getWorldPosition(gripPoint);
 player.worldToLocal(gripPoint);
 lamp.position.set(gripPoint.x,gripPoint.y-gripHeight,gripPoint.z);
}
scene.add(player);

const st = { open: false, claimed: false, wolf: false, t: 0 };
const badge = $('quest-badge'), promptEl = $('prompt'), keys = {};
const keySet=new Set(),touchKeys=new Map(),movement=['KeyW','KeyA','KeyS','KeyD','ShiftLeft'];
const syncKeys=()=>{for(const k of movement)keys[k]=keySet.has(k)||[...touchKeys.values()].includes(k);};
function clearKeys(){keySet.clear();touchKeys.clear();syncKeys();}
function action(code) {
 if(code==='KeyF'){st.wolf=!st.wolf;ambientLight.color.setHex(st.wolf?0xc55c50:0xb9bcc7);ambientLight.intensity=st.wolf?(high?1:1.0):(high?.65:.72);ledger.material.emissiveIntensity=st.wolf?2.5:.9;$('wolf').setAttribute('aria-pressed',String(st.wolf));}
 if(code==='KeyE'&&player.position.distanceTo(maiden.position)<3.4){
  if(!st.open){st.open=true;ledgerLight.intensity=3.5;}
  else if(!st.claimed){st.claimed=true;ledger.visible=false;ledgerLight.intensity=0;exitLight.intensity=40;exitGlow.visible=true;badge.textContent='LEDGER CLAIMED! EXIT GATE OPEN — WALK THROUGH IT';badge.className='done';}
 }
}
addEventListener('keydown',e=>{if(movement.includes(e.code)){if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return;e.preventDefault();keySet.add(e.code);syncKeys();}else if(!e.repeat&&['KeyF','KeyE'].includes(e.code))action(e.code);});
addEventListener('keyup',e=>{keySet.delete(e.code);syncKeys();});
addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys();});
for(const button of document.querySelectorAll('[data-move]')){
 button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);touchKeys.set(e.pointerId,button.dataset.move);syncKeys();});
 const release=e=>{touchKeys.delete(e.pointerId);syncKeys();};
 for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release);
 // Keyboard activation gives a short move, without changing the movement speed.
 button.addEventListener('keydown',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();keySet.add(button.dataset.move);syncKeys();}});
 button.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();keySet.delete(button.dataset.move);syncKeys();}});
 button.addEventListener('blur',()=>{keySet.delete(button.dataset.move);syncKeys();});
}
$('interact').addEventListener('click',()=>action('KeyE'));$('wolf').addEventListener('click',()=>action('KeyF'));
const follow=new THREE.Vector3(),look=new THREE.Vector3();camera.position.set(0,3.85,11.42);
const clock = new THREE.Clock();
function step(dt) {
  st.t += dt;
  const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), sp = keys.ShiftLeft ? 8.2 : 5;
  const mv = new THREE.Vector3(r, 0, -f);
  const oldX=player.position.x,oldZ=player.position.z;
  if (mv.lengthSq() > 0) { mv.normalize(); player.position.addScaledVector(mv, sp * dt); player.rotation.y = Math.atan2(mv.x, mv.z); }
  player.position.x = THREE.MathUtils.clamp(player.position.x, -7.8, 7.8);
  player.position.z = THREE.MathUtils.clamp(player.position.z, st.claimed ? -23 : -18.8, 10.8);
  pose(Math.hypot(player.position.x-oldX,player.position.z-oldZ));
  placeLantern();
  if (st.claimed && player.position.z < -22.5 && !st.leaving) { st.leaving = true; badge.textContent = 'LEAVING THE DUNGEON…'; setTimeout(() => { location.href = '/underground'; }, 700); }
  const near = player.position.distanceTo(maiden.position) < 3.4 && !st.claimed;
  promptEl.hidden=!near; $('interact').disabled=!near;
  if (near) { const message=!st.open?'Open the cabinet [E]':'Claim the Oracle Ledger [E]'; if(promptEl.textContent!==message)promptEl.textContent=message; }
  const dt2 = st.open ? 1.25 : 0.04, k = Math.min(1, 4 * dt);
  leftDoor.rotation.y = THREE.MathUtils.lerp(leftDoor.rotation.y, -dt2, k); rightDoor.rotation.y = THREE.MathUtils.lerp(rightDoor.rotation.y, dt2, k);
  if(!reduced.matches)ledger.rotation.y += dt * 1.8;
  portcullis.position.y = THREE.MathUtils.lerp(portcullis.position.y, st.claimed ? 4.2 : 0, Math.min(1, 2.5 * dt));
  torches.forEach((t) => { const fl = reduced.matches?0:Math.sin(st.t * 16 + t.phase) * 0.4 + Math.cos(st.t * 27 + t.phase) * 0.25; t.light.intensity = (high?65:27)*(1+fl*.10); t.flame.scale.set(1+fl*.06,1.65+fl*.12,1+fl*.06); });
  rollers.forEach((ro, i) => { ro.rotation.x = reduced.matches?0:Math.sin(st.t * 1.2 + i) * 0.35; });
  cages.forEach((c) => { c.anchor.rotation.z = reduced.matches?0:Math.sin(st.t * 1.4 + c.phase) * 0.08; c.anchor.rotation.x = reduced.matches?0:Math.cos(st.t * 1.1 + c.phase) * 0.06; });
  // Keep the camera inside the rear wall; preserve the north-facing movement frame.
  follow.set(player.position.x*.93,3.55+Math.max(0,player.position.z-7)*.20,Math.min(11.42,player.position.z+5.8));
  if(reduced.matches)camera.position.copy(follow);else camera.position.lerp(follow,Math.min(1,8*dt));
  const rear=Math.min(3.3,Math.max(.28,(11.42-player.position.z)*.66));
  camera.lookAt(look.set(player.position.x,player.position.z>8?1.20:1.65,player.position.z-rear));
}
function animate() { requestAnimationFrame(animate); step(Math.min(clock.getDelta(), 0.05)); renderer.render(scene, camera); }
addEventListener('resize',resize);resize();
window.DUNGEON = { player, maiden, st, step, portcullis };
animate();

// THE LONG SWIM — Channel crossing + SS Blueback. Fiction/education; play credits only.
import * as THREE from './three.module.js';
import { youtubeId, youtubeList } from './truth-ave-radio.js';
import * as C from './crossing-core.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---------- scene: original maritime kit; simulation coordinates untouched
const scene = new THREE.Scene(), skyColor = new THREE.Color(0x9aafbc), deepColor = new THREE.Color(0x164b58);
scene.background = skyColor.clone(); scene.fog = new THREE.Fog(skyColor, 70, 520);
const stage = $('stage'), quality = new URLSearchParams(location.search).get('quality') || 'auto';
const high = quality === 'high', low = quality === 'low' || (!high && matchMedia('(pointer:coarse)').matches);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const camera = new THREE.PerspectiveCamera(65, 1, 0.12, 900);
const renderer = new THREE.WebGLRenderer({ antialias: high, powerPreference:'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
stage.appendChild(renderer.domElement); renderer.domElement.setAttribute('aria-label','Three-dimensional open-water crossing');
const gl=renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
const software=debug&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)||'');
let scale=!high&&software?.78:1;
function resize(){
  const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
  camera.aspect=w/h;camera.fov=THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI*32.5/180)*Math.max(1,.85/camera.aspect))),60,83);camera.updateProjectionMatrix();
  renderer.setPixelRatio(scale*Math.min(devicePixelRatio,low?1:1.4,Math.sqrt(1920*1080/(w*h))));renderer.setSize(w,h,false);
}
resize();new ResizeObserver(resize).observe(stage);addEventListener('resize',resize);
let lastFrame=0,slow=0,good=0,frames=0;
function adapt(now){if(!high&&quality==='auto'&&lastFrame&&now-lastFrame<500){const dt=now-lastFrame;if(dt>37){slow++;good=0;}else if(dt<21){good++;slow=Math.max(0,slow-1);}else{slow=Math.max(0,slow-1);good=0;}
  if(++frames%30===0){if(slow>=20&&scale>.7){scale=Math.max(.7,scale*.86);resize();slow=0;}else if(good>=120&&!software&&scale<1){scale=Math.min(1,scale*1.08);resize();good=0;}}}lastFrame=now;}
const sunDir=new THREE.Vector3(-.4,.55,-.75).normalize();
scene.add(new THREE.HemisphereLight(0xc5e4f2,0x526b73,1.6));
const sun = new THREE.DirectionalLight(0xffe8c7, 2.3); sun.position.copy(sunDir).multiplyScalar(100); scene.add(sun);
const mat=(c,rough=.85,extra={})=>high?new THREE.MeshStandardMaterial({color:c,roughness:rough,...extra}):new THREE.MeshLambertMaterial({color:c,...Object.fromEntries(Object.entries(extra).filter(([k])=>['map','side','vertexColors','emissive','emissiveIntensity','transparent','opacity'].includes(k)))});
// Authored synthetic radiance, not a captured HDRI. High tier supplies a sky-lit
// PBR approximation; default tiers avoid extra environment preprocessing.
if(high){const w=128,h=64,a=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const phi=x/w*Math.PI*2,theta=y/h*Math.PI,yy=Math.cos(theta),xx=Math.sin(theta)*Math.cos(phi),zz=Math.sin(theta)*Math.sin(phi);const sky=Math.max(0,yy),sp=Math.pow(Math.max(0,xx*sunDir.x+yy*sunDir.y+zz*sunDir.z),450)*14,i=(y*w+x)*4;a[i]=.26+sky*.26+sp;a[i+1]=.38+sky*.40+sp*.87;a[i+2]=.44+sky*.67+sp*.67;a[i+3]=1;}const env=new THREE.DataTexture(a,w,h,THREE.RGBAFormat,THREE.FloatType);env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.LinearSRGBColorSpace;env.needsUpdate=true;scene.environment=env;scene.environmentIntensity=.75;}
const skyMat = new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{sunDir:{value:sunDir}},vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec3 vDir;uniform vec3 sunDir;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(vDir);float h=max(d.y,0.);vec3 c=mix(vec3(.34,.45,.52),vec3(.10,.28,.45),pow(h,.55));
float p=max(0.,dot(d,sunDir));c+=vec3(1.,.75,.42)*(.17*pow(p,30.)+3.*smoothstep(.99935,.9998,p));
vec2 uv=d.xz/max(.18,h)*2.3;float cloud=noise(uv)*.57+noise(uv*2.17)*.29+noise(uv*4.43)*.14;
float bank=smoothstep(.43,.70,cloud)*smoothstep(.015,.17,h)*(1.-smoothstep(.62,.94,h));
c=mix(c,vec3(.61,.64,.65),bank*.58);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(760,low?20:32,low?8:16),skyMat);sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);

// Analytic moving swell and wind-ripple normal, Fresnel sky approximation and
// sun glint. No rendered scene reflection or real refraction is claimed.
const SIZE=900, SEG=high?72:low?32:48;
const waterGeo=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG); waterGeo.rotateX(-Math.PI/2);
const oceanMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{time:{value:0},sunDir:{value:sunDir},under:{value:0}},
vertexShader:`uniform float time;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);w.y=.21*sin(w.x*.085+w.z*.035+time*1.2)+.16*cos(w.z*.073-w.x*.024+time*.9);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:`uniform float time,under;uniform vec3 sunDir;varying vec3 vW;
void main(){vec2 p=vW.xz;vec3 V=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);
float a=p.x*.085+p.y*.035+time*1.2,b=p.y*.073-p.x*.024+time*.9;
// Phase-warped, nonparallel ripples. Screen-space attenuation suppresses
// repetitive high-frequency aliasing at grazing angles.
float war=.82*sin(dot(p,vec2(.18,-.23))+time*.31)+.51*cos(dot(p,vec2(.31,.12))-time*.62);
float c=dot(p,vec2(1.48,.83))+time*1.55+war,d=dot(p,vec2(-.93,1.84))-time*1.1-war;
float e=dot(p,vec2(2.86,-1.67))+time*1.28+war*.73;
float detail=(1.-smoothstep(12.,78.,dist))*(1.-smoothstep(.42,1.8,max(fwidth(c),fwidth(d))));
float fine=detail*(1.-smoothstep(.36,1.2,fwidth(e)));
float nx=-.021*cos(a)+.011*sin(b)+detail*(.13*sin(c)-.074*cos(d))+fine*.036*sin(e);
float nz=-.009*cos(a)+.023*sin(b)+detail*(.072*sin(c)+.14*cos(d))-fine*.021*sin(e);
vec3 N=normalize(vec3(nx,1.,nz));
float fr=.025+.975*pow(1.-clamp(abs(dot(V,N)),0.,1.),5.);float spec=pow(max(0.,dot(reflect(-sunDir,N),V)),82.)*.43;
// Broad wave shading, instead of a repeating bright grid on the surface.
float crest=(sin(c)*.006+cos(d)*.006)*detail;
vec3 water=vec3(.016,.068,.083)+vec3(.012,.038,.041)*(.5+.29*sin(a)+.19*cos(b))+crest;
vec3 reflected=mix(vec3(.19,.33,.43),vec3(.32,.42,.49),fr);
vec3 result=mix(water,reflected,fr)+vec3(1.,.81,.55)*spec;
if(under>.5)result=mix(vec3(.014,.085,.109),vec3(.10,.26,.29),.31+.14*(sin(c)+cos(d))*detail+.2*fr);
result=mix(result,under>.5?vec3(.025,.12,.15):vec3(.34,.45,.52),smoothstep(125.,450.,dist));
gl_FragColor=vec4(result,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const water=new THREE.Mesh(waterGeo,oceanMat);scene.add(water);water.frustumCulled=false;
function waves(t,cx,cz,under){water.position.set(Math.round(cx/10)*10,0,Math.round(cz/10)*10);oceanMat.uniforms.time.value=motion.matches?0:t;oceanMat.uniforms.under.value=under?1:0;}
const seabed = new THREE.Mesh(new THREE.PlaneGeometry(SIZE*2,SIZE*2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x153e49}));seabed.position.y=-14;scene.add(seabed);

// Coast silhouettes: preserve original landing line and extent while replacing
// a single rectangular wall with continuous eroded chalk strata.
function coast(zEnd,dir) {
  const g=new THREE.Group(),land=new THREE.Mesh(new THREE.BoxGeometry(2400,4,300),mat(0x617b42));land.position.set(0,1,zEnd+dir*150);g.add(land);
  const beach=new THREE.Mesh(new THREE.BoxGeometry(2400,.85,40),mat(0xbcad87));beach.position.set(0,.22,zEnd-dir*10);g.add(beach);
  const p=[],col=[],idx=[],n=160,levels=9;
  for(let i=0;i<=n;i++){
    const x=-1200+2400*i/n, peak=17+4*Math.sin(x*.017)+3*Math.cos(x*.049);
    for(let j=0;j<levels;j++){const cap=j>=levels-2,v=Math.min(1,j/(levels-3)),z=zEnd+dir*(2+v*12+2*Math.sin(x*.035+j*.61)+1.2*Math.cos(x*.068-j*.9)+(cap?(j-levels+3)*30:0));p.push(x,.7+peak*v-(cap?(j-levels+3)*3:0),z);
      const tone=.72+.12*Math.sin(x*.17+j*2.1)+.10*Math.cos(x*.027-j*.8),shade=cap?.85:tone;const c=new THREE.Color(cap?0x63774b:0xe1d9c3).multiplyScalar(shade);col.push(c.r,c.g,c.b);}
  }
  for(let i=0;i<n;i++)for(let j=0;j<levels-1;j++){const a=i*levels+j,b=a+levels;idx.push(a,b,a+1,b,b+1,a+1);}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();g.add(new THREE.Mesh(geo,mat(0xffffff,.95,{vertexColors:true,side:THREE.DoubleSide})));scene.add(g);
}
coast(60,1);coast(-C.COURSE_U,-1);
const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,120,10),new THREE.MeshBasicMaterial({color:0x22ff88,transparent:true,opacity:.55}));beacon.position.set(0,60,-C.COURSE_U);scene.add(beacon);

// Original lofted ships: rounded keel, tapered bow, deck bulwarks, individual
// window openings, balconies, lifeboats and handrails. Shared geometry/materials.
const boxGeo=new THREE.BoxGeometry(1,1,1),sphereGeo=new THREE.SphereGeometry(1,high?16:10,high?10:7),coneGeo=new THREE.ConeGeometry(1,1,high?16:10);
const navy=mat(0x162d42,.52,{metalness:.15}),red=mat(0x9d2d33,.65),white=mat(0xdfe4e1,.66),glass=mat(0x263b49,.26,{metalness:.25}),wood=mat(0x947f65,.88),steel=mat(0xadb7bb,.36,{metalness:.65}),orange=mat(0xd16b2e,.75),dark=mat(0x253039,.9);
function part(g,geo,m,x,y,z,sx,sy,sz){const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);a.scale.set(sx,sy,sz);g.add(a);return a;}
function pivot(g,x,y,z){const p=new THREE.Group();p.position.set(x,y,z);g.add(p);return p;}
function loft(beam,length,depth,deck,paint=[0x203850,0xb84b40,0xd6dfe1]){
 const p=[],col=[],idx=[],n=high?24:16,section=[[0,-1],[.62,-.83],[.92,-.34],[1,.0],[1,.22],[.98,.84],[.96,1],[0,1],[-.96,1],[-.98,.84],[-1,.22],[-1,0],[-.92,-.34],[-.62,-.83],[0,-1]];
 for(let i=0;i<=n;i++){const u=i/n,z=(u-.5)*length;const w=Math.max(.025,Math.min(1,Math.pow(Math.min(1,u/.28),.58),Math.pow(Math.min(1,(1-u)/.15),.43)));
  for(const [x,y] of section){p.push(x*beam*.5*w,y<0?y*depth:y*deck,z);const c=new THREE.Color(y<0?paint[1]:y<.23?paint[1]:y<.85?paint[0]:paint[2]);col.push(c.r,c.g,c.b);}
 }
 const m=section.length;for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){let a=i*m+j,b=a+m;idx.push(a,b,a+1,b,b+1,a+1);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
}
const hullMat=mat(0xffffff,.55,{vertexColors:true,side:THREE.DoubleSide,metalness:.15});
const ship=new THREE.Group();
ship.add(new THREE.Mesh(loft(34,150,3.2,8),hullMat));
const batches=new Map(),dummy=new THREE.Object3D();
function batchBox(m,x,y,z,sx,sy,sz){if(!batches.has(m))batches.set(m,[]);batches.get(m).push([x,y,z,sx,sy,sz]);}
for(let i=0;i<9;i++){
 const w=30-i*1.3,len=126-i*7,y=9.6+i*3.5,z=3+i*.5;
 batchBox(white,0,y,z,w,3.1,len);
 batchBox(wood,0,y+1.66,z,w+.6,.23,len+1.1);
 for(const side of [-1,1]){
  // Repeated geometry is instanced; real separating mullions remain visible.
  const count=low?22:30;for(let j=0;j<count;j++){const pz=z-len*.465+j*len*.93/(count-1);
    batchBox(glass,side*(w*.5+.035),y+.15,pz,.12,1.38,len*.70/count);
  }
  batchBox(steel,side*(w*.5+.32),y+2.28,z,.09,.09,len*.98);
  for(let j=0;j<12;j++)batchBox(steel,side*(w*.5+.32),y+1.97,z-len*.45+j*len*.9/11,.08,.75,.08);
  if(i===1)for(let j=0;j<7;j++){const pz=z-len*.37+j*len*.74/6;batchBox(orange,side*(w*.5+.4),y+.2,pz,2,1.15,7.2);batchBox(white,side*(w*.5+.4),y+.96,pz,2.1,.36,6.2);}
 }
 // front bridge / stern windows
 for(let j=0;j<6;j++){const px=(j-2.5)*w*.12;batchBox(glass,px,y+.22,z-len*.5-.045,w*.095,1.3,.12);}
}
for(const [m,rows] of batches){const mesh=new THREE.InstancedMesh(boxGeo,m,rows.length);rows.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,0,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.computeBoundingSphere();ship.add(mesh);}
for(const x of [-6,6]){part(ship,new THREE.CylinderGeometry(2.7,3.5,9,16),red,x,43.5,10,1,1,1);part(ship,new THREE.CylinderGeometry(2.72,2.75,1.8,16),dark,x,48.7,10,1,1,1);}
part(ship,boxGeo,steel,0,41,-29,.28,10,.28);part(ship,boxGeo,white,0,45,-29,6,.2,.2);
part(ship,sphereGeo,white,0,48,-29,1.2,1.15,1.2);
ship.position.set(C.SHIP_SIDE_X-17,0,-C.SHIP_U);scene.add(ship);
const ladder=new THREE.Group();ladder.position.set(C.SHIP_SIDE_X,0,-C.SHIP_U);
for(const z of [-.72,.72])part(ladder,boxGeo,steel,0,4,z,.11,8,.11);
for(let i=0;i<17;i++)part(ladder,boxGeo,orange,0,.2+i*.46,0,.14,.10,1.55);
scene.add(ladder);

// Swimmer: original segmented anatomical approximation with shoulder, elbow,
// hip and knee articulation. Visual-only root orientation, no changes to core.
const swimmer=new THREE.Group(),skin=mat(0xb37a51,.8),trunks=mat(0x21354e,.9),capMat=mat(0xe1a929,.5),goggles=mat(0x1d3645,.22,{metalness:.35});
const trunk=pivot(swimmer,0,.12,0);
part(trunk,sphereGeo,skin,0,0,-.10,.33,.21,.49);
part(trunk,sphereGeo,trunks,0,-.015,.38,.26,.18,.28);
const head=pivot(trunk,0,.035,-.54);
part(head,sphereGeo,skin,0,.01,-.13,.19,.19,.26);
part(head,sphereGeo,capMat,0,.075,-.09,.198,.151,.245);
for(const x of [-.084,.084])part(head,sphereGeo,goggles,x,.003,-.33,.075,.065,.045);
part(head,boxGeo,dark,0,.03,-.18,.35,.045,.07);
const arms=[],legs=[];
for(const side of [-1,1]){
 const shoulder=pivot(trunk,side*.29,.03,-.31),elbow=pivot(shoulder,0,0,.44);
 part(shoulder,sphereGeo,skin,0,0,.21,.096,.094,.28);part(elbow,sphereGeo,skin,0,0,.17,.071,.072,.23);part(elbow,sphereGeo,skin,0,0,.42,.076,.047,.13);arms.push({shoulder,elbow});
 const hip=pivot(trunk,side*.135,-.025,.54),knee=pivot(hip,0,0,.42);
 part(hip,sphereGeo,skin,0,0,.20,.105,.10,.27);part(knee,sphereGeo,skin,0,0,.17,.075,.075,.23);part(knee,sphereGeo,skin,0,-.02,.41,.076,.048,.15);legs.push({hip,knee});
}
const swimRig={trunk,head,arms,legs,phase:0};
function poseSwimmer(dt,stroke,sprint,dive,steer){
 const r=swimRig,active=stroke>0;r.phase+=dt*(active?(sprint?9.2:6.4):1.5);trunk.rotation.z=motion.matches?0:active?.24*Math.sin(r.phase):0;
 head.rotation.y=motion.matches?0:active?.15*Math.sin(r.phase):0;
 for(let i=0;i<2;i++){const p=r.phase+i*Math.PI,side=i?1:-1,{shoulder,elbow}=arms[i],{hip,knee}=legs[i];
   shoulder.rotation.x=active?-Math.PI/2+Math.sin(p)*1.52:dive?.45:.25;shoulder.rotation.y=side*(active?.20+.17*Math.cos(p):.65);elbow.rotation.x=active?-.65-.50*Math.max(0,Math.sin(p)):-.5;
   hip.rotation.x=(active?.22:.06)*Math.sin(p*1.6);knee.rotation.x=-.30-.24*Math.max(0,Math.sin(p*1.6));
 }
 swimmer.rotation.y=THREE.MathUtils.lerp(swimmer.rotation.y,-steer*.26,Math.min(1,dt*6));swimmer.rotation.x=THREE.MathUtils.lerp(swimmer.rotation.x,dive?-.12:0,Math.min(1,dt*6));
}
scene.add(swimmer);
const pilot=new THREE.Group();
pilot.add(new THREE.Mesh(loft(3,8,1.0,1.45,[0xd8e1de,0x29526c,0xe8e3d2]),hullMat));
part(pilot,boxGeo,white,0,2.03,.8,2.1,1.35,2.6);
part(pilot,boxGeo,glass,0,2.2,-.55,1.85,.75,.09);
for(const x of [-1.08,1.08])part(pilot,boxGeo,glass,x,2.2,.7,.08,.75,1.95);
part(pilot,boxGeo,white,0,2.78,.75,2.35,.15,2.9);
part(pilot,boxGeo,steel,0,3.28,.8,.07,1.05,.07);part(pilot,boxGeo,orange,0,1.50,3,.8,.3,.55);
scene.add(pilot);

// Reuse hazard geometry/materials across resets. More readable silhouettes,
// original collision envelopes and motion from crossing-core remain unchanged.
const sharkMat=mat(0x52686b,.70),gatorMat=mat(0x52623c,.91),eyeMat=new THREE.MeshBasicMaterial({color:0xffdf75}),jellyMat=new THREE.MeshBasicMaterial({color:0xd4a1c7,transparent:true,opacity:.76}),tentacleMat=new THREE.MeshBasicMaterial({color:0xa675ad,transparent:true,opacity:.68});
const finGeo=new THREE.BufferGeometry();finGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.65,0,1.15,.10,0,0,.85,0,0,.85,0,1.15,.10,0,0,-.65],3));finGeo.computeVertexNormals();
const finMat=mat(0x536a6b,.76,{side:THREE.DoubleSide}),tentGeo=new THREE.CylinderGeometry(.035,.021,2,5),ferryGeo=loft(5,12,.9,2.3,[0x466b7c,0xa1483a,0xd7d9d5]);
let swim,hazMeshes=[];
function hazardMesh(h){
 const g=new THREE.Group();
 if(h.kind==='shark'){part(g,sphereGeo,sharkMat,0,-.30,0,.62,.49,2.15);part(g,finGeo,finMat,0,.08,.06,1,1,1);part(g,finGeo,finMat,0,-.26,2.02,1,.9,.74);const f=part(g,finGeo,finMat,.45,-.25,.3,1,.9,.6);f.rotation.z=-Math.PI/2;const f2=part(g,finGeo,finMat,-.45,-.25,.3,1,.9,.6);f2.rotation.z=Math.PI/2;}
 else if(h.kind==='gator'){part(g,sphereGeo,gatorMat,0,.13,.25,.71,.33,1.76);part(g,sphereGeo,gatorMat,0,.17,-1.52,.47,.26,.93);part(g,sphereGeo,gatorMat,0,.05,2.38,.37,.19,1.45);for(const x of [-.38,.38]){part(g,sphereGeo,gatorMat,x,.36,-1.85,.21,.19,.30);part(g,sphereGeo,eyeMat,x,.49,-2.02,.08,.055,.06);}}
 else if(h.kind==='jelly'){part(g,sphereGeo,jellyMat,0,.14,0,1.02,.58,1.02);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;part(g,tentGeo,tentacleMat,Math.cos(a)*.6,-.96,Math.sin(a)*.6,1,1,1);}}
 else {
  // The original loft's longer tapered end (-Z) is its bow. After rotating
  // the hull it faces local -X. The whole ferry (including its wheelhouse)
  // turns with lateral motion; collision and lane coordinates stay in core.
  const hu=new THREE.Mesh(ferryGeo,hullMat);hu.rotation.y=Math.PI/2;hu.scale.z=h.len/12;g.add(hu);
  const len=h.len, bridgeX=-len*.10, bridgeLength=len*.21;
  // Main deckhouse overlaps the deck by .20 visual units. A forward
  // wheelhouse rests on its roof, with separate front and side glazing.
  part(g,boxGeo,h.lane?red:white,0,3,0,len*.43,1.8,3.6);
  function boxBatch(material,rows){
   const mesh=new THREE.InstancedMesh(boxGeo,material,rows.length);
   rows.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,0,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
   mesh.computeBoundingSphere();g.add(mesh);
  }
  boxBatch(white,[
   [bridgeX,4.18,0,bridgeLength,.56,3.20],
   [bridgeX,4.51,0,bridgeLength+.14,.10,3.32]
  ]);
  // One glazing batch per ferry; low and medium use existing Lambert
  // materials and high uses existing PBR glass. No textures or new shaders.
  boxBatch(glass,[
   [bridgeX-bridgeLength/2-.025,4.18,0,.05,.38,2.84],
   [bridgeX,4.18,-1.625,bridgeLength-.22,.38,.05],
   [bridgeX,4.18, 1.625,bridgeLength-.22,.38,.05],
   // Passenger deck glazing, inset visually between the solid deck and roof.
   [-len*.215-.025,3.38,0,.05,.54,3.22],
   [ len*.215+.025,3.38,0,.05,.54,3.22],
   [0,3.38,-1.825,len*.38,.54,.05],
   [0,3.38, 1.825,len*.38,.54,.05]
  ]);
  g.rotation.y=h.vx>0?Math.PI:0;
 }
 g.position.set(h.x,0,-h.d);g.visible=false;scene.add(g);return g;
}
function resetWorld(){hazMeshes.forEach(m=>{m.traverse(o=>{if(o.isInstancedMesh)o.dispose();});scene.remove(m);});swim=new C.Swim(Math.floor(Math.random()*9999)+1);hazMeshes=swim.hazards.map(hazardMesh);shipT=0;}

// ---------- audio: original synth beat (no recordings)
let actx = null, beatOn = false, beatTimer = 0, step = 0;
function beatTick() {
  if (!actx || !beatOn) return;
  const t = actx.currentTime, bpm = 88, s16 = 60 / bpm / 4;
  const kick = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], bass = [55, 0, 0, 55, 0, 0, 65.4, 0, 0, 0, 49, 0, 0, 49, 0, 0];
  const g = actx.createGain(); g.connect(actx.destination);
  const tone = (f, type, dur, vol) => { const o = actx.createOscillator(), e = actx.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(e); e.connect(actx.destination); o.start(t); o.stop(t + dur); };
  const i = step % 16;
  if (kick[i]) { const o = actx.createOscillator(), e = actx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); e.gain.setValueAtTime(0.7, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.connect(e); e.connect(actx.destination); o.start(t); o.stop(t + 0.22); }
  if (snare[i]) tone(190, 'triangle', 0.12, 0.35);
  if (i % 2 === 0) tone(7000 + (i % 4) * 300, 'square', 0.03, 0.04);
  if (bass[i]) tone(bass[i], 'sawtooth', 0.28, 0.25);
  step++; beatTimer = setTimeout(beatTick, s16 * 1000);
}
function toggleBeat() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  beatOn = !beatOn; clearTimeout(beatTimer); if (beatOn) { actx.resume(); beatTick(); }
  $('beat-state').textContent = 'Beat: ' + (beatOn ? 'on' : 'off') + ' (B)';
}

// ---------- state
let mode = 'menu', shipT = 0, shipBase = 9, crowdCache = null;
const passengers = C.makePassengers(7, 600);
const lifts = new C.LiftChallenge();
const keys={},held=new Set(),pointers=new Map();
const supported=new Set(['KeyW','KeyA','KeyD','ArrowUp','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyB','KeyE','KeyF']);
function sync(code){keys[code]=held.has(code)||[...pointers.values()].includes(code);document.querySelectorAll('[data-key="'+code+'"]').forEach(b=>b.setAttribute('aria-pressed',String(!!keys[code])));}
function action(code){if(mode==='swim'){if(code==='KeyB')toggleBeat();if(code==='KeyE'&&swim.nearShip())boardShip();if(code==='KeyF')keys.feed=true;}
 if(mode==='ship'&&code==='Space'&&liftCtl.active)liftCtl.press();}
addEventListener('keydown',e=>{
 if(e.target.closest?.('input,textarea,select')||(e.code==='Space'&&e.target.closest?.('button,summary,a')))return;
 if(!supported.has(e.code))return;
 if(mode!=='swim'&&!(mode==='ship'&&e.code==='Space'))return;
 e.preventDefault();const was=!!keys[e.code];held.add(e.code);sync(e.code);if(!was)action(e.code);
});
addEventListener('keyup',e=>{held.delete(e.code);sync(e.code);});
function clearKeys(){held.clear();pointers.clear();for(const code of supported)sync(code);keys.feed=false;}
addEventListener('blur',clearKeys);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys();});
for(const b of document.querySelectorAll('[data-key]')){
 const code=b.dataset.key;
 if(['KeyE','KeyB','KeyF'].includes(code)){b.addEventListener('click',()=>action(code));continue;}
 b.addEventListener('pointerdown',e=>{e.preventDefault();if(e.pointerType==='mouse'&&e.button!==0)return;pointers.set(e.pointerId,code);b.setPointerCapture(e.pointerId);sync(code);});
 const release=e=>{pointers.delete(e.pointerId);sync(code);};for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,release);
 // Keyboard and assistive-technology clicks on hold buttons use the existing keys.
 b.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();held.add(code);sync(code);}});
 b.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();held.delete(code);sync(code);}});
}
function hudShow(on) { ['hud','compass','touch','swim-help'].forEach(i=>$(i).classList.toggle('hidden',!on));if(!on)clearKeys();resize(); }
$('start').onclick = () => { $('menu').classList.add('hidden'); resetWorld(); mode = 'swim'; hudShow(true); };
$('again').onclick = () => { $('end').classList.add('hidden'); resetWorld(); mode = 'swim'; hudShow(true); };
$('leave').onclick = () => { $('ship').classList.add('hidden'); liftCtl.stop(); mode = 'swim'; hudShow(true); swim.d = C.SHIP_U + 34; swim.x = C.SHIP_SIDE_X + 10; swim.say('You dive off the stern and swim on.'); };
function boardShip() { mode = 'ship'; hudShow(false); $('prompt').classList.add('hidden'); $('ship').classList.remove('hidden'); renderTabs(); openRoom('suite'); }

// ---------- ship UI
const store = (() => { let m = {}; try { m = JSON.parse(localStorage.getItem('crossing.links') || '{}'); } catch { /* ignore */ } return { get: (k) => m[k] || [], set(k, v) { m[k] = v; try { localStorage.setItem('crossing.links', JSON.stringify(m)); } catch { /* ignore */ } } }; })();
function hour() { return C.shipClock(shipT + (shipBase - 9) * 30); }
function renderTabs() {
  const tabs = $('tabs'); tabs.textContent = '';
  const items = [['suite', 'Howard’s Suite'], ['t1', 'Theater 1'], ['t2', 'Theater 2'], ['t3', 'Theater 3'], ['comedy', 'Comedy Club'], ['gym', 'Gym'], ['buffet', 'Buffet'], ['deck', 'Deck'], ['dir', 'Passengers']];
  items.forEach(([id, name]) => { const b = el('button', 'alt', name); b.onclick = () => openRoom(id); tabs.appendChild(b); });
}
function statsLine() { const c = crowd(); $('clock').textContent = 'Ship time ' + C.fmtHour(hour()) + ' · ' + passengers.length + ' passengers · 300 cabins'; $('aboard-stats').textContent = 'Stamina ' + Math.round(swim.stamina) + ' · Warmth ' + Math.round(swim.warmth) + ' · Health ' + Math.round(swim.health); return c; }
const crowd = () => C.crowd(passengers, hour());

function linkPlayer(key, search, label) {
  const box = el('div', 'player');
  box.appendChild(el('p', null, label));
  const a = el('a', null, 'Search YouTube for “' + search + '”'); a.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(search); a.target = '_blank'; a.rel = 'noopener noreferrer'; box.appendChild(a);
  const frame = el('div'); box.appendChild(frame);
  const row = el('div'); const inp = el('input'); inp.placeholder = 'Add your own YouTube link'; const add = el('button', null, 'ADD'); const nxt = el('button', 'alt', 'NEXT ▶'); const clr = el('button', 'alt', 'CLEAR MINE'); row.append(inp, add, nxt, clr); box.appendChild(row);
  const note = el('p', 'note', ''); box.appendChild(note);
  const queue = () => (C.DEFAULT_LINKS[key] || []).concat(store.get(key));
  let idx = 0;
  const play = () => {
    frame.textContent = ''; const q = queue(); if (!q.length) { note.textContent = 'Queue empty.'; return; }
    idx = ((idx % q.length) + q.length) % q.length;
    const url = q[idx], pl = youtubeList(url), id = youtubeId(url);
    const f = el('iframe'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.setAttribute('allowfullscreen', '');
    if (id) {
      // rest of the queue rides along as the embed's playlist, so the screen never goes dark and loops 24/7
      const rest = []; for (let i = 1; i < q.length; i++) { const r = youtubeId(q[(idx + i) % q.length]); if (r && r !== id) rest.push(r); }
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&loop=1&playlist=' + [id].concat(rest).join(',');
    } else f.src = 'https://www.youtube-nocookie.com/embed/videoseries?list=' + pl + '&autoplay=1&loop=1';
    frame.appendChild(f);
    const o = el('a', null, ' Open this one on YouTube ↗'); o.href = url; o.target = '_blank'; o.rel = 'noopener noreferrer'; frame.appendChild(o);
    note.textContent = 'Queue ' + (idx + 1) + ' of ' + q.length + ' — plays through and loops on its own. If a video refuses to embed, press NEXT.';
  };
  add.onclick = () => { const v = inp.value.trim(); if (!(youtubeId(v) || youtubeList(v))) { note.textContent = 'That is not a YouTube link I can embed.'; return; } const l = store.get(key); l.push(v); store.set(key, l); inp.value = ''; idx = queue().length - 1; play(); };
  nxt.onclick = () => { idx++; play(); };
  clr.onclick = () => { store.set(key, []); idx = 0; play(); };
  play(); return box;
}

const liftCtl = (() => {
  let raf = 0, t0 = 0, pip = null, msg = null, onRep = null, active = false;
  const loop = (ts) => { if (!active) return; const ph = ((ts - t0) / 1000) * (0.6 + lifts.idx * 0.12); const pos = Math.abs(((ph % 2) + 2) % 2 - 1); pip.style.left = (pos * 97) + '%'; pip._pos = pos; raf = requestAnimationFrame(loop); };
  return {
    get active() { return active; },
    start(pipEl, msgEl, cb) { pip = pipEl; msg = msgEl; onRep = cb; active = true; t0 = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { active = false; cancelAnimationFrame(raf); },
    press() { if (!active) return; onRep(pip._pos); }
  };
})();

function openRoom(id) {
  liftCtl.stop();
  const room = $('room'); room.textContent = ''; const c = statsLine();
  const head = (t) => room.appendChild(el('h3', null, t));
  const crowdLine = (k) => room.appendChild(el('p', 'note', 'People here right now: ' + c[k]));
  if (id === 'suite') {
    head('Howard’s Suite — Owner’s Deck');
    room.appendChild(el('p', null, 'A wall of high-tech screens, a rain shower, a bed bigger than the pilot boat. Rest to recover stamina, warmth and some health.'));
    ['sleep 2 h (nap)', 'sleep 8 h (full night)'].forEach((l, i) => { const b = el('button', null, l.toUpperCase()); b.onclick = () => { const h = i ? 8 : 2; shipT += h * 30; swim.rest(h); statsLine(); b.textContent = 'RESTED ✔'; }; room.appendChild(b); });
    room.appendChild(linkPlayer('suite', C.VENUES.suite.search, 'TV wall — queue MF DOOM videos you choose:'));
  } else if (/^t[123]$/.test(id)) {
    const th = C.THEATERS.find((t) => t.id === id); head(th.name + ' — 24/7 80s hip-hop'); crowdLine(id);
    room.appendChild(linkPlayer(id, th.search, 'Screen — queue the 80s hip-hop videos you choose:'));
  } else if (id === 'comedy') {
    head(C.VENUES.comedy.name); crowdLine('comedy');
    room.appendChild(el('p', null, 'Host Ollie Park keeps the crowd warm. The screen plays the Nate Jackson clips you queue.'));
    room.appendChild(linkPlayer('comedy', C.VENUES.comedy.search, 'Comedy screen:'));
  } else if (id === 'gym') gymRoom(room, head, crowdLine, c);
  else if (id === 'buffet') {
    head('The Grand Buffet'); crowdLine('buffet'); const g = el('div', 'grid');
    C.BUFFET.forEach((f) => { const d = el('div', 'card'); d.appendChild(el('b', null, f.name)); const b = el('button', null, 'EAT (+' + f.energy + ' stamina)'); b.onclick = () => { swim.stamina = Math.min(100, swim.stamina + f.energy); shipT += 6; statsLine(); b.textContent = 'MMM ✔'; }; d.appendChild(b); g.appendChild(d); });
    room.appendChild(g);
  } else if (id === 'deck') {
    head('The Promenade Deck'); crowdLine('deck');
    const on = passengers.filter((p) => C.whereIs(p, hour()) === 'deck').slice(0, 8), g = el('div', 'grid');
    if (!on.length) room.appendChild(el('p', null, 'Quiet out here at this hour.'));
    on.forEach((p) => { const d = el('div', 'card'); d.appendChild(el('p', null, C.talk(p, hour()).text)); g.appendChild(d); }); room.appendChild(g);
    room.appendChild(el('p', 'note', 'Scripted life stories, no LLM connected. Staff aboard: ' + C.STAFF.map((s) => s.name + ' (' + s.role + ')').join(' · ')));
  } else if (id === 'dir') {
    head('Passenger directory — ' + passengers.length + ' people, 300 cabins');
    const inp = el('input'); inp.placeholder = 'Search a name or cabin number'; const out = el('div', 'grid');
    inp.oninput = () => { out.textContent = ''; const q = inp.value.trim().toLowerCase(); if (!q) return; passengers.filter((p) => p.name.toLowerCase().includes(q) || String(p.cabin) === q).slice(0, 12).forEach((p) => { const d = el('div', 'card'); d.textContent = C.talk(p, hour()).text + ' Cabin ' + p.cabin + '.'; out.appendChild(d); }); };
    room.append(inp, out);
  }
}
function gymRoom(room, head, crowdLine, c) {
  head('The Iron Deck Gym — free weights up to 500 lb'); crowdLine('gym');
  const wrap = el('div'); room.appendChild(wrap);
  wrap.appendChild(el('p', 'big', 'Bar: ' + lifts.weight + ' lb'));
  wrap.appendChild(el('p', null, 'Press SPACE (or tap the button) when the gold marker sits in the green zone. 3 clean reps raise the bar. Heavier weight = tighter zone and more stamina. Best so far: ' + lifts.best + ' lb.'));
  const meter = el('div', 'meter'), zone = el('div', 'zone'), pip = el('div', 'pip'); const w = C.liftWindow(lifts.weight) * 100; zone.style.left = (50 - w / 2) + '%'; zone.style.width = w + '%'; meter.append(zone, pip); wrap.appendChild(meter);
  const msg = el('p', null, lifts.done ? 'You pulled 500 lb. The whole gym is cheering.' : 'Ready.'); wrap.appendChild(msg);
  const btn = el('button', null, 'LIFT (SPACE)'); wrap.appendChild(btn);
  const onRep = (pos) => {
    if (swim.stamina < 6) { msg.textContent = 'Too gassed — eat or rest first.'; return; }
    const r = lifts.rep(pos); swim.stamina = Math.max(0, swim.stamina - (r.cost || 6));
    if (r.fail) msg.textContent = 'Missed the groove — the spotter racks it. Streak reset.'; else if (r.levelUp) { msg.textContent = lifts.done ? 'FIVE HUNDRED POUNDS! Legend.' : 'Clean! Bar goes up to ' + lifts.weight + ' lb.'; openRoom('gym'); return; } else msg.textContent = 'Good rep (' + lifts.reps + '/3)';
    statsLine();
  };
  btn.onclick = () => liftCtl.press();
  if (!lifts.done) liftCtl.start(pip, msg, onRep);
  const tv = el('div'); tv.appendChild(el('h3', null, 'Gym TV — the ship’s staff workouts')); const g = el('div', 'grid');
  C.STAFF.forEach((s) => { const d = el('div', 'card'); d.appendChild(el('b', null, s.name)); d.appendChild(el('p', null, s.role + ' — ' + s.workout)); g.appendChild(d); }); tv.appendChild(g);
  tv.appendChild(linkPlayer('gym', C.VENUES.gym.search, 'Queue any workout video you like on the gym screen:')); room.appendChild(tv);
}

// ---------- main loop
const clock = new THREE.Clock(); let factTimer = 0, tt = 0;
function showFact(f) { $('fact-t').textContent = f.title + ' · km ' + f.km; $('fact-x').textContent = f.text; $('fact').classList.remove('hidden'); factTimer = 11; }
function endGame(win) {
  mode = 'end'; hudShow(false); $('prompt').classList.add('hidden'); $('end').classList.remove('hidden');
  $('end-t').textContent = win ? 'FRANCE!' : 'SWIM OVER';
  $('end-x').textContent = win ? 'You walked out at Cap Gris-Nez in ' + Math.round(swim.t / 60 * 10) / 10 + ' game-minutes of swimming. Health ' + Math.round(swim.health) + '. The ship’s crew is cheering from the horizon.' : swim.reason;
}
function frame() {
  requestAnimationFrame(frame);
  adapt(performance.now());
  simulateFrame(Math.min(clock.getDelta(),.05));
}
function simulateFrame(dt){tt+=dt;
  if (mode === 'ship') { shipT += dt; if (Math.floor(shipT * 2) % 20 === 0) statsLine(); }
  if (mode === 'swim') {
    const stroke = (keys.KeyW || keys.ArrowUp) ? 1 : 0, steer = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const ev = swim.update(dt, { stroke, steer, sprint: keys.ShiftLeft || keys.ShiftRight, dive: keys.Space, feed: keys.feed });
    keys.feed = false;
    for (const e of ev) { if (e.type === 'fact') showFact(e.fact); if (e.type === 'end') endGame(e.win); if (e.type === 'ship-sighted') swim.say('A huge ship ahead — the SS Blueback!'); }
    $('b-st').style.width = swim.stamina + '%'; $('b-wa').style.width = swim.warmth + '%'; $('b-he').style.width = Math.max(0, swim.health) + '%'; $('b-ai').style.width = swim.air + '%';
    $('km').textContent = (swim.d * C.UNIT_M / 1000).toFixed(1) + ' / ' + C.COURSE_KM + ' km'; $('feeds').textContent = 'Feeds: ' + swim.feeds + (swim.feedCd > 0 ? ' (wait)' : ' (F)');
    $('tide').textContent = 'Drift ' + (swim.x >= 0 ? 'E ' : 'W ') + Math.abs(Math.round(swim.x)) + ' u'; $('log').textContent = swim.log.length ? swim.log[swim.log.length - 1].m : '';
    $('cmp').textContent = 'Beacon: ' + (Math.abs(swim.x) < 25 ? 'dead ahead' : swim.x > 0 ? '◀ steer left' : 'steer right ▶');
    const near = swim.nearShip(); $('prompt').classList.toggle('hidden', !near); if (near) $('prompt').textContent = 'E / Board — climb the pilot ladder';
    $('board').disabled=!near;
    swimmer.position.set(swim.x,swim.diving?-1.6:.22,-swim.d);
    poseSwimmer(dt,stroke,keys.ShiftLeft||keys.ShiftRight,swim.diving,steer);
    pilot.position.set(swim.x+7,motion.matches?0:.08*Math.sin(tt*1.2),-swim.d+4);pilot.rotation.z=motion.matches?0:.025*Math.sin(tt*1.1);
    swim.hazards.forEach((h, i) => { const m = hazMeshes[i]; m.position.set(h.x, h.kind === 'jelly' ? -.12+(motion.matches?0:Math.sin(tt*2+i)*.18) : 0, -h.d); m.visible = Math.abs(h.d - swim.d) < 300; if (h.kind === 'boat' && h.vx !== 0) m.rotation.y = h.vx > 0 ? Math.PI : 0; if (h.kind === 'shark' || h.kind === 'gator') m.rotation.y = Math.atan2(-h.vx, -h.vd) + Math.PI; });
  }
  if (factTimer > 0) { factTimer -= dt; if (factTimer <= 0) $('fact').classList.add('hidden'); }
  const px=swimmer.position.x,pz=swimmer.position.z,under=mode==='swim'&&swim.diving;
  const target=new THREE.Vector3(px+.55,under?-2.75:2.5,pz+(under?5.4:6.8)),look=new THREE.Vector3(px,under?-1.65:.48,pz-7);
  if(motion.matches||camera.position.distanceTo(target)>25||camera.userData.under!==under)camera.position.copy(target);else camera.position.lerp(target,Math.min(1,6*dt));
  camera.userData.under=under;camera.lookAt(look);sky.position.copy(camera.position);sky.visible=!under;scene.background.copy(under?deepColor:skyColor);scene.fog.color.copy(under?deepColor:skyColor);scene.fog.near=under?4:70;scene.fog.far=under?58:520;
  waves(tt,px,pz,under);seabed.position.x=px;seabed.position.z=pz;
  renderer.render(scene,camera);
}
resetWorld(); frame();
window.CROSS = { get swim() { return swim; }, C, boardShip, openRoom, lifts, setMode(m) { mode = m; } };

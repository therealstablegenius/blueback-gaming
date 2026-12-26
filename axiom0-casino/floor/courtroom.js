// COURTROOM — 3D courtroom + dialogue/objection FSM. Fiction; scripted, no LLM connected. Play credits only.
import * as THREE from './three.module.js';
import { sentence, OFFENCES, admitMunicipalCase } from './underground-store.js';
import { Speaker } from './bb-speech.js';
import { CitizenWorld } from './kc-mind.js';
import { fileCase, caseScript, decide, verdictLines } from './kc-court.js';
import { municipalDocket,municipalOffense,municipalMinute } from './kc-municipal-justice.js';
import { soul } from './kc-souls.js';

// Original courtroom art; dimensions in metres. No external meshes, photographs or licensing.
const $ = (id) => document.getElementById(id);
const params=new URLSearchParams(location.search),high=['high','ultra'].includes(params.get('quality'));
const coarse=matchMedia('(pointer: coarse)').matches,low=params.get('quality')==='low'||(coarse&&!high),quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x171818);scene.fog=new THREE.Fog(0x171818,32,72);
const camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,100);
const renderer=new THREE.WebGLRenderer({antialias:high});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
const stage=$('court-stage');stage.append(renderer.domElement);renderer.domElement.setAttribute('aria-label','Rendered courtroom with selectable camera views');renderer.domElement.tabIndex=0;
function resize(){
 const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
 camera.aspect=w/h;camera.fov=THREE.MathUtils.clamp(2*THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(25))*1.15/camera.aspect)),50,86);camera.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.0:1.4,Math.sqrt(1920*1080/(w*h))));renderer.setSize(w,h,false);
}
// Procedural artwork in the authored court palette, sRGB color and linear bump/roughness.
const noise=(x,y)=>{let t=Math.imul(x+173,374761393)+Math.imul(y+37,668265263)|0;t=Math.imul(t^t>>>13,1274126177);return ((t^t>>>16)>>>0)/4294967295;};
function maps(kind,repeat=[1,1]){
 const size=low?128:256,rgba=new Uint8Array(size*size*4),detail=new Uint8Array(rgba.length),lerp=(a,b,t)=>a+(b-a)*t;
 const smoothNoise=(u,v,w,h=w)=>{u*=w;v*=h;const i=Math.floor(u),j=Math.floor(v),x=u-i,y=v-j,a=x*x*(3-2*x),b=y*y*(3-2*y),H=(i,j)=>noise((i%w+w)%w+w*3,(j%h+h)%h+h*7);return lerp(lerp(H(i,j),H(i+1,j),a),lerp(H(i,j+1),H(i+1,j+1),a),b);};
 const byte=v=>Math.min(255,Math.max(0,Math.round(v)));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=4*(y*size+x),n=smoothNoise(u,v,7),grain=noise(x,y),fine=smoothNoise(u,v,64);
  let r,g,b,height,rough;
  if(kind==='walnut'||kind==='oak'){
   const wave=.5+.5*Math.sin(2*Math.PI*(u*18+.65*smoothNoise(u,v,8,3)+.35*smoothNoise(u,v,16,5))),p=smoothNoise(u,v,44,5),a=wave*.17+p*.44+n*.39;
   r=(kind==='walnut'?47:75)+55*a;g=(kind==='walnut'?29:45)+34*a;b=(kind==='walnut'?19:30)+24*a;height=.48+.08*wave+.10*p;rough=.46+.19*p;
  }else if(kind==='carpet'){
   const t=((x+y)%4===0||(x-y)%4===0)?1:0,a=n*.23+fine*.32+grain*.45;
   r=31+a*13+t*5;g=43+a*17+t*6;b=49+a*19+t*6;height=.39+.21*t+.12*grain;rough=.92;
  }else if(kind==='marble'){
   const wave=Math.abs(Math.sin(2*Math.PI*(u*3+v*2+.75*smoothNoise(u,v,5,6)))),vein=Math.pow(Math.max(0,1-wave),12),a=n*.32+fine*.13+grain*.06;
   r=173+a*24-vein*48;g=163+a*24-vein*43;b=143+a*24-vein*38;height=.54+fine*.05;rough=.51+vein*.13;
  }else{
   const a=n*.5+fine*.35+grain*.15;r=179+a*27;g=166+a*28;b=147+a*26;height=.44+fine*.09;rough=.88;
  }
  rgba[i]=byte(r);rgba[i+1]=byte(g);rgba[i+2]=byte(b);rgba[i+3]=255;detail[i]=detail[i+2]=byte(height*255);detail[i+1]=byte(rough*255);detail[i+3]=255;
 }
 const tex=(data,srgb)=>{const t=new THREE.DataTexture(data,size,size);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
 return{map:tex(rgba,true),...(high?{detail:tex(detail,false)}:{})};
}
const textured=(kind,repeat,bump=.025)=>{const t=maps(kind,repeat);return high?new THREE.MeshStandardMaterial({map:t.map,bumpMap:t.detail,bumpScale:bump,roughnessMap:t.detail,roughness:1}):new THREE.MeshBasicMaterial({map:t.map,vertexColors:true});};
const mat=(color,roughness=.75,metalness=0)=>high?new THREE.MeshStandardMaterial({color,roughness,metalness}):new THREE.MeshBasicMaterial({color,vertexColors:true});
const walnut=textured('walnut',[1,1],.016),oak=textured('oak',[1,1],.022),carpet=textured('carpet',[18,22],.018),marble=textured('marble',[1,1],.012),plaster=textured('plaster',[5,3],.026);
const dark=mat(0x3c2115,.64),edge=mat(0x794522,.49),brass=mat(0xb18b4f,.35,.72),bronze=mat(0x61462d,.48,.45),leather=mat(0x243d45,.74),black=mat(0x161b1b,.86),paper=mat(0xd3c6a8,.88);
const green=mat(0x3a5551,.72),red=mat(0x702c2d,.7),glass=new THREE.MeshBasicMaterial({color:0x88a5b2,toneMapped:false}),lampGlow=new THREE.MeshBasicMaterial({color:0xffe4bd,toneMapped:false});
const lightField=[[-7,6.6,-10,0xffdeae,93],[7,6.6,-10,0xffdfb6,93],[0,6.2,-2,0xffecd1,100],[-7,6.8,5,0xe4ecff,80],[7,6.8,5,0xe4ecff,80]];
if(high){
 scene.add(new THREE.HemisphereLight(0xfff4e7,0x6c6255,.94));
 const sun=new THREE.DirectionalLight(0xfff3df,1.35);sun.position.set(4,12,5);scene.add(sun);
 for(const [x,y,z,color,intensity] of lightField.slice(0,3)){const l=new THREE.PointLight(color,intensity,22,2);l.position.set(x,y,z);scene.add(l);}
 // Original synthetic float HDR dome with overhead warm and cool window lobes.
 // This approximates room radiance; it is not a captured HDRI or scene reflection.
 const w=128,h=64,buf=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,over=Math.exp(-(((v-.22)/.11)**2)),a=Math.pow(Math.max(0,Math.cos((u-.24)*2*Math.PI)),40)*Math.exp(-(((v-.45)/.15)**2)),b=Math.pow(Math.max(0,Math.cos((u-.74)*2*Math.PI)),40)*Math.exp(-(((v-.45)/.15)**2)),i=(y*w+x)*4;
  buf[i]=.14+over*2.2+(a+b)*2.3;buf[i+1]=.115+over*1.8+(a+b)*2.9;buf[i+2]=.085+over*1.4+(a+b)*3.2;buf[i+3]=1;
 }
 const t=new THREE.DataTexture(buf,w,h,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.LinearSRGBColorSpace;t.needsUpdate=true;scene.environment=t;scene.environmentIntensity=.65;
}
const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,high?20:10),sphereGeo=new THREE.SphereGeometry(1,high?16:8,high?10:5),headGeo=new THREE.SphereGeometry(1,high?20:12,high?12:8),smallGeo=new THREE.SphereGeometry(1,high?10:6,high?7:4);
const taper=new THREE.CylinderGeometry(.77,1,1,high?14:10),discGeo=new THREE.CylinderGeometry(1,1,1,high?48:20);
const diffuse=(x,y,z)=>.52+.44*Math.max(0,y)+.18*Math.max(0,z)+.16*Math.max(0,-x);
if(!high)for(const geo of [boxGeo,cylGeo,sphereGeo,smallGeo,taper,discGeo]){const a=geo.attributes.normal,col=[];for(let i=0;i<a.count;i++){const s=diffuse(a.getX(i),a.getY(i),a.getZ(i));col.push(s,s,s);}geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));}
const batches=new Map(),temp=new THREE.Matrix4(),v3=new THREE.Vector3(),s3=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler();
function batch(geo,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){let byMat=batches.get(geo);if(!byMat)batches.set(geo,byMat=new Map());let list=byMat.get(m);if(!list)byMat.set(m,list=[]);temp.compose(v3.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s3.set(w,h,d));list.push(temp.clone());}
const box=(w,h,d,m,x,y,z,ry=0)=>batch(boxGeo,m,x,y,z,w,h,d,0,ry);
const tube=(r,h,m,x,y,z,rx=0,ry=0,rz=0)=>batch(cylGeo,m,x,y,z,r,h,r,rx,ry,rz);
function illumination(p,normal=null){
 const c=new THREE.Color().setRGB(.63,.59,.53),f=new THREE.Color(),d=new THREE.Vector3();
 for(const [x,y,z,lc,li] of lightField){d.set(x,y,z).sub(p);const dist=d.lengthSq(),facing=normal?Math.max(.1,normal.dot(d.normalize())):1;f.setHex(lc).multiplyScalar(li*.18*facing/(dist+3));c.add(f);}
 return c;
}
function flush(){
 if(high){for(const [geo,materials] of batches)for(const [m,items] of materials){const mesh=new THREE.InstancedMesh(geo,m,items.length);items.forEach((p,i)=>mesh.setMatrixAt(i,p));mesh.computeBoundingSphere();scene.add(mesh);}}
 else{
  // Static room geometry is transformed and shaded once, merged by material
  // and longitudinal room section to avoid submitting off-camera sections.
  const groups=new Map(),solidBatchMat=new THREE.MeshBasicMaterial({vertexColors:true}),p0=new THREE.Vector3(),p=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3();
  for(const [geo,materials] of batches)for(const [m,items] of materials)for(const matrix of items){
   p0.setFromMatrixPosition(matrix);const zone=p0.z<-8?0:p0.z<2?1:2;
   const solid=m.vertexColors&&!m.map,key=solid?solidBatchMat:m;let byZone=groups.get(key);if(!byZone)groups.set(key,byZone=new Map());let o=byZone.get(zone);if(!o)byZone.set(zone,o={p:[],uv:[],c:[],idx:[]});
   const c=illumination(p0);if(solid)c.multiply(m.color);const a=geo.attributes.position,b=geo.attributes.normal,uv=geo.attributes.uv,offset=o.p.length/3;nm.getNormalMatrix(matrix);
   for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i).applyMatrix4(matrix);n.fromBufferAttribute(b,i).applyNormalMatrix(nm);
    o.p.push(p.x,p.y,p.z);o.uv.push(uv.getX(i),uv.getY(i));const k=diffuse(n.x,n.y,n.z);o.c.push(c.r*k,c.g*k,c.b*k);
   }
   for(const i of geo.index.array)o.idx.push(i+offset);
  }
  for(const [m,zones] of groups)for(const o of zones.values()){
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(o.uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));geo.setIndex(o.idx);geo.computeBoundingSphere();scene.add(new THREE.Mesh(geo,m));
  }
 }
 batches.clear();
}
function panel(w,h,x,y,z,rx,ry,m){
 const geo=new THREE.PlaneGeometry(w,h,high?1:Math.ceil(w/1.4),high?1:Math.ceil(h/1.4)),o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);o.updateMatrixWorld(true);
 if(!high){const a=geo.attributes.position,colors=[],normal=new THREE.Vector3(0,0,1).transformDirection(o.matrixWorld);for(let i=0;i<a.count;i++){const col=illumination(v3.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld),normal);colors.push(col.r,col.g,col.b);}geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));}
 scene.add(o);
}
// Original court architecture: coffered ceiling, paneled stone/plaster shell, timber dado.
panel(26,32,0,0,0,-Math.PI/2,0,carpet);
panel(26,32,0,9,0,Math.PI/2,0,plaster);panel(26,9,0,4.5,-16,0,0,plaster);panel(26,9,0,4.5,16,0,Math.PI,plaster);
panel(32,9,-13,4.5,0,0,Math.PI/2,plaster);panel(32,9,13,4.5,0,0,-Math.PI/2,plaster);
for(const z of [-15.83,15.83]){
 box(26,3.10,.32,walnut,0,1.55,z);box(26,.18,.46,edge,0,3.12,z);box(26,.15,.46,dark,0,.12,z);
 for(let x=-11.5;x<=12;x+=2.3){box(2.02,2.52,.11,dark,x,1.59,z+Math.sign(-z)*.22);box(1.78,2.26,.14,oak,x,1.59,z+Math.sign(-z)*.29);}
 for(const x of [-10,-5,0,5,10]){box(.56,5.6,.38,marble,x,5.75,z);box(.81,.32,.56,edge,x,3.23,z);box(.9,.28,.6,edge,x,8.57,z);}
 box(26,.3,.65,edge,0,8.62,z);
}
for(const x of [-12.82,12.82]){
 box(.32,3.10,32,walnut,x,1.55,0);box(.46,.18,32,edge,x,3.12,0);box(.46,.15,32,dark,x,.12,0);
 for(let z=-14.5;z<=15;z+=2.35){box(.12,2.52,2.05,dark,x+Math.sign(-x)*.23,1.59,z);box(.14,2.26,1.79,oak,x+Math.sign(-x)*.29,1.59,z);}
 for(const z of [-12,-6,0,6,12]){
  box(.40,5.5,.57,marble,x,5.80,z);box(.6,.30,.84,edge,x,3.28,z);box(.65,.32,.90,edge,x,8.54,z);
  if(z<12){const mid=z+3;box(.15,3.55,3.4,dark,x+Math.sign(-x)*.26,5.65,mid);box(.10,3.23,3.13,glass,x+Math.sign(-x)*.36,5.65,mid);
   for(const dz of [-1.03,0,1.03])box(.16,3.23,.065,bronze,x+Math.sign(-x)*.43,5.65,mid+dz);box(.16,.08,3.13,bronze,x+Math.sign(-x)*.43,5.65,mid);}
 }box(.65,.3,32,edge,x,8.62,0);
}
for(const x of [-9,-3,3,9])box(.38,.45,32,dark,x,8.77,0);
for(const z of [-12,-6,0,6,12])box(26,.45,.38,dark,0,8.77,z);
// Brass pendant fixtures; deliberately high enough to leave sightlines clear.
for(const [x,y,z] of lightField){tube(.035,9-y-.3,bronze,x,(9+y+.3)/2,z);tube(.45,.14,brass,x,y,z);tube(.37,.20,lampGlow,x,y-.16,z);tube(.43,.04,bronze,x,y-.28,z);}
for(const x of [-2.0,2.0]){box(.075,.012,27,brass,x,.012,1.4);box(.17,.014,27,red,x+Math.sign(x)*.13,.014,1.4);}
// Judge's platform and millwork, witness stand, jury desk and counsels' tables.
box(8,.6,4.5,walnut,0,.3,-13.2);box(8.15,.10,4.62,oak,0,.57,-13.2);box(5.5,1.4,1.2,dark,0,1.3,-11.4);box(5.7,.14,1.43,oak,0,2.03,-11.4);box(5.56,.13,1.28,edge,0,.67,-11.4);
box(.45,.035,.34,paper,-.47,2.12,-11.5);box(.34,.058,.43,red,.46,2.14,-11.52);
batch(discGeo,dark,1.33,2.13,-11.44,.17,.06,.17);
tube(.065,.22,oak,1.33,2.25,-11.44,Math.PI/2);tube(.021,.38,walnut,1.52,2.25,-11.44,0,0,Math.PI/2);
for(const x of [-1.83,0,1.83]){box(1.58,1.01,.09,walnut,x,1.32,-10.77);box(1.32,.78,.09,oak,x,1.32,-10.70);}
for(const x of [-2.2,2.2]){box(1.2,1.4,2.5,walnut,x,1.3,-12.6);box(1.3,.14,2.57,oak,x,2.03,-12.6);}
box(2.6,.4,2.6,walnut,-4.6,.2,-10.8);box(2.2,1.1,.2,oak,-4.6,.95,-9.6);box(2.30,.15,.38,edge,-4.6,1.54,-9.55);box(.2,1.1,2.2,walnut,-3.6,.95,-10.6);box(.34,.15,2.31,edge,-3.6,1.54,-10.6);
box(2.6,.3,9.5,walnut,-10.8,.15,-4.5);box(1.3,.6,9.5,walnut,-11.5,.3,-4.5);box(.2,1.1,9.5,walnut,-9.5,.55,-4.5);box(.36,.11,9.6,oak,-9.5,1.12,-4.5);
for(let i=0;i<6;i++)box(.08,.78,1.32,oak,-9.36,.53,-8+i*1.4);
function chair(x,z,base,ry=0,seat=.46,wide=.52,back=.88){
 const tx=(a,b)=>[x+Math.cos(ry)*a+Math.sin(ry)*b,z-Math.sin(ry)*a+Math.cos(ry)*b];
 const B=(w,h,d,m,a,y,b)=>{const [X,Z]=tx(a,b);box(w,h,d,m,X,base+y,Z,ry);};
 B(wide,.11,wide,leather,0,seat,0);B(wide+.05,.10,wide+.05,edge,0,seat-.10,0);
 B(wide,.62,.12,walnut,0,back,-wide*.47);B(wide*.88,.51,.14,leather,0,back,-wide*.40);
 for(const a of [-1,1])for(const b of [-1,1])B(.055,seat-.12,.055,edge,a*wide*.41,(seat-.12)/2,b*wide*.41);
}
chair(0,-12.66,.60,0,.92,.84,1.43);
for(let i=0;i<6;i++)chair(-10.4,-8+i*1.4,.30,Math.PI/2,.47,.52,.88);
for(const x of [-3.4,3.4]){
 box(3.4,.14,1.6,oak,x,.85,-3.5);box(3.30,.10,1.52,walnut,x,.76,-3.5);
 for(const dx of [-1.5,1.5]){box(.13,.77,1.4,walnut,x+dx,.40,-3.5);box(.22,.11,1.48,edge,x+dx,.06,-3.5);}
 box(1.8,.03,.17,dark,x,.06,-3.5);box(.40,.028,.55,paper,x-.24,.937,-3.42);box(.35,.037,.44,green,x+.35,.943,-3.40);
 // Desk microphone and shaded lamp, not a gameplay device.
 tube(.08,.036,black,x+.8,.94,-3.65);tube(.018,.34,bronze,x+.8,1.09,-3.65,0,0,-.12);tube(.047,.10,black,x+.84,1.27,-3.65,Math.PI/2);
}
chair(4.3,-2.3,0,Math.PI,.46,.52,.88);
for(const x of [-6.8,6.8]){box(10.5,1,.25,walnut,x,.5,1.5);box(10.65,.11,.36,oak,x,1.02,1.5);for(let i=0;i<5;i++)box(.12,.84,.34,edge,x-4.7+i*2.35,.47,1.5);}
for(let row=0;row<4;row++){
 const z=4.2+row*2.4;for(const x of [-5.8,5.8]){
  box(8.5,.15,.79,walnut,x,.50,z);box(8.42,.09,.67,leather,x,.61,z);box(8.5,.65,.15,walnut,x,.85,z+.35);box(8.54,.09,.19,edge,x,1.22,z+.35);
  for(const dx of [-4.13,-2.1,0,2.1,4.13]){box(.16,.55,.83,dark,x+dx,.28,z);box(.17,.07,.55,edge,x+dx,.76,z);}
 }}
// Fictional seal and name plate; original vector-like relief, not official government insignia.
batch(discGeo,bronze,0,4.72,-15.49,1.13,.10,1.13,Math.PI/2);batch(discGeo,brass,0,4.72,-15.40,1.02,.075,1.02,Math.PI/2);batch(discGeo,dark,0,4.72,-15.34,.90,.06,.90,Math.PI/2);
tube(.035,1.22,brass,0,4.71,-15.27);box(1.23,.064,.035,brass,0,4.97,-15.26);box(.42,.065,.035,brass,0,4.18,-15.26);
for(const x of [-.46,.46]){tube(.013,.40,brass,x,4.73,-15.25);batch(discGeo,brass,x,4.49,-15.23,.24,.046,.24);}
function sign(text,w,h,x,y,z,ry=0){
 const c=document.createElement('canvas');c.width=1024;c.height=128;const t=c.getContext('2d');t.fillStyle='#f5d39b';t.font='600 70px Georgia,serif';t.textAlign='center';t.textBaseline='middle';t.fillText(text,512,64,984);
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,toneMapped:false}));o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);
}
sign('COURT OF THE CONCOURSE',7.6,.75,0,6.32,-15.46);
box(1.28,.19,.06,dark,0,1.97,-10.63);sign('HON. JUDGE VANCE',1.22,.16,0,1.97,-10.59);
flush();
// Original anatomy-aware, articulated low-poly actors with distinct attire and skin tones.
// Not skeletal skinning or performance-capture; frame-stable root positions.
const peopleMat=high?new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76}):new THREE.MeshBasicMaterial({vertexColors:true});
function merged(parts){
 const positions=[],normals=[],colors=[],indices=[];
 for(const [geo,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0] of parts){
  const g=geo.clone(),offset=positions.length/3;g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)));
  const p=g.attributes.position.array,n=g.attributes.normal.array,c=new THREE.Color(color);for(let i=0;i<p.length;i+=3){positions.push(p[i],p[i+1],p[i+2]);normals.push(n[i],n[i+1],n[i+2]);const a=high?1:diffuse(n[i],n[i+1],n[i+2])*1.35;colors.push(c.r*a,c.g*a,c.b*a);}
  if(g.index){for(const i of g.index.array)indices.push(i+offset);}else for(let i=0;i<p.length/3;i++)indices.push(i+offset);g.dispose();
 }
 const g=new THREE.BufferGeometry();for(const [name,a] of [['position',positions],['normal',normals],['color',colors]])g.setAttribute(name,new THREE.Float32BufferAttribute(a,3));g.setIndex(indices);g.computeBoundingSphere();return new THREE.Mesh(g,peopleMat);
}
function joinStatic(g,objects){
 g.updateMatrixWorld(true);const p=[],n=[],c=[],idx=[];
 for(const o of objects)o.traverse(mesh=>{
  if(!mesh.isMesh)return;const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);const a=geo.attributes.position.array,b=geo.attributes.normal.array,d=geo.attributes.color.array,offset=p.length/3;
  for(let i=0;i<a.length;i++){p.push(a[i]);n.push(b[i]);c.push(d[i]);}for(const i of geo.index.array)idx.push(i+offset);geo.dispose();mesh.geometry.dispose();
 });
 for(const o of objects)g.remove(o);
 const geo=new THREE.BufferGeometry();for(const [name,a] of [['position',p],['normal',n],['color',c]])geo.setAttribute(name,new THREE.Float32BufferAttribute(a,3));geo.setIndex(idx);geo.computeBoundingSphere();g.add(new THREE.Mesh(geo,peopleMat));
}
function person(role,color,skin,hair,x,y,z,ry,seated=false,seat=.46){
 const judge=role==='judge',suit=judge?0x222528:color,trouser=judge?0x242427:0x252e35,shoe=0x211c1a,hip=seated?seat+.12:.89,shoulder=hip+.53,neck=shoulder+.08,g=new THREE.Group();
 const parts=[[sphereGeo,suit,0,hip+.29,0,.238,.34,.139],[sphereGeo,trouser,0,hip,0,.194,.139,.127],[sphereGeo,suit,0,shoulder-.055,0,.27,.123,.135],[cylGeo,skin,0,neck,0,.052,.12,.052]];
 // Jacket lapels and collar, small details readable from the actual dialogue cameras.
 parts.push([boxGeo,0xe9dfca,0,shoulder-.085,.126,.095,.18,.018],[boxGeo,judge?0xf0e9dd:0x8a533c,0,shoulder-.20,.14,.039,.25,.019]);
 for(const s of [-1,1]){
  parts.push([boxGeo,judge?0x323337:color,s*.072,shoulder-.17,.132,.055,.25,.03,0,0,-s*.27]);
  if(seated){parts.push([sphereGeo,trouser,s*.105,hip-.095,.14,.092,.10,.26],[cylGeo,trouser,s*.105,hip-.32,.33,.073,.42,.086],[sphereGeo,shoe,s*.105,hip-.56,.39,.085,.064,.155]);}
  else{parts.push([cylGeo,trouser,s*.105,.45,0,.085,.78,.09],[sphereGeo,shoe,s*.105,.075,.06,.09,.071,.155]);}
 }
 const torso=merged(parts);g.add(torso);
 const head=new THREE.Group();head.position.set(0,neck+.015,0);
 const face=[[headGeo,skin,0,.134,0,.103,.137,.098],[headGeo,skin,0,.060,.022,.083,.076,.076],[headGeo,hair,0,.211,-.026,.108,.069,.105],[smallGeo,skin,0,.117,.096,.024,.036,.036],[smallGeo,skin,0,.084,.102,.033,.017,.022]];
 for(const s of [-1,1])face.push([smallGeo,skin,s*.105,.120,-.002,.018,.032,.022],[smallGeo,0xe2d9c8,s*.039,.149,.088,.023,.010,.011],[smallGeo,0x332520,s*.039,.149,.096,.009,.009,.006],[smallGeo,hair,s*.041,.17,.088,.027,.006,.009],[smallGeo,skin,s*.04,.098,.078,.045,.025,.029]);
 face.push([smallGeo,0x6e4334,0,.062,.096,.034,.006,.008]);if(judge)for(const s of [-1,1])face.push([smallGeo,0x50473c,s*.050,.152,.09,.032,.018,.008]);
 head.add(merged(face));g.add(head);
 let gesture,leftArm;for(const s of [-1,1]){
  const a=new THREE.Group();a.position.set(s*.235,shoulder-.035,0);
  const fore=seated?.15:.035,handY=seated?-.36:-.57;
  a.add(merged([[sphereGeo,suit,0,-.055,0,.086,.118,.086],[taper,suit,s*.02,-.19,.004,.069,.25,.069],[sphereGeo,suit,s*.025,-.315,.01,.063,.07,.063],[taper,suit,s*.024,(handY-.31)/2,fore*.48,.052,seated?.23:.23,.061,seated?1.0:.13],[taper,skin,s*.024,handY,fore,.043,.11,.035,seated?1.2:0]]));
  a.rotation.z=s*.10;
  if(s===1){gesture=a;g.add(a);}else{leftArm=a;g.add(a);}
 }
 joinStatic(g,role==='juror'||role==='defendant'?[torso,head,leftArm,gesture]:[torso,leftArm]);
 g.position.set(x,y,z);g.rotation.y=ry;g.userData={baseY:y,head,gesture,role,seated};scene.add(g);return g;
}
const actors={
 judge:person('judge',0x222528,0x976346,0x322e29,0,.6,-12.6,0,true,.92),
 witness:person('witness',0x985f46,0xb78056,0x35281f,-4.6,.4,-10.6,.57),
 prosecution:person('prosecution',0x304964,0x855336,0x241d1a,-3.4,0,-2.3,Math.PI),
 defense:person('defense',0x475c68,0xb98661,0x4a3830,3.4,0,-2.3,Math.PI),
 defendant:person('defendant',0x42606d,0x6b452f,0x231d19,4.3,0,-2.3,Math.PI,true,.46),
 jury:person('jury',0x4e6266,0xc38d62,0x47382b,-10.4,.3,-8,Math.PI/2,true,.47)
};
const juryColors=[0x6b4e36,0x394a59,0x6b5f50,0x384f46,0x77534d],skins=[0xb37d57,0x815034,0xe0b18a,0x9c6546,0x5c3825];
for(let i=1;i<6;i++)person('juror',juryColors[i-1],skins[i-1],i%2?0x34251e:0x5f5141,-10.4,.3,-8+i*1.4,Math.PI/2,true,.47);
// Soft, original analytic contact proxies under floor-contact furniture/actors.
const sd=new Uint8Array(64*64*4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const d=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5);sd[(y*64+x)*4+3]=Math.round(145*Math.pow(Math.max(0,1-d),1.6));}
const st=new THREE.DataTexture(sd,64,64);st.needsUpdate=true;st.magFilter=THREE.LinearFilter;const sg=new THREE.PlaneGeometry(2,2);sg.rotateX(-Math.PI/2);
const sh=new THREE.InstancedMesh(sg,new THREE.MeshBasicMaterial({map:st,transparent:true,depthWrite:false,toneMapped:false}),15);
let si=0;const contact=(x,y,z,w,d)=>sh.setMatrixAt(si++,temp.compose(v3.set(x,y+.008,z),q.identity(),s3.set(w,1,d)));
contact(0,.60,-12.6,.75,.70);contact(-4.6,.4,-10.6,.45,.42);for(const x of [-3.4,3.4,4.3])contact(x,0,-2.3,.46,.42);
for(let i=0;i<6;i++)contact(-10.4,.30,-8+i*1.4,.44,.42);for(const x of [-3.4,3.4])contact(x,0,-3.5,1.9,1.0);
sh.count=si;sh.computeBoundingSphere();scene.add(sh);

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const presets = {
  wide: { pos: V(0, 6.5, 8.5), target: V(0, 1.5, -8) }, judge: { pos: V(0, 2.84, -9.55), target: V(0, 2.43, -12.6) },
  witness: { pos: V(-2.25, 2.25, -8.15), target: V(-4.6, 1.95, -10.6) }, prosecution: { pos: V(-1.5, 2, -6.8), target: V(-3.4, 1.2, -2.3) },
  defense: { pos: V(1.5, 2, -6.8), target: V(3.6, 1.2, -2.3) }, jury: { pos: V(-3.5, 2.4, -4.5), target: V(-10.4, 1.3, -4.5) }
};
let tPos=presets.wide.pos.clone(),tLook=presets.wide.target.clone(),look=tLook.clone(),smoothPos=tPos.clone(),shake=0;
camera.position.copy(tPos);camera.lookAt(look);
function setCam(key,instant){
 const p=presets[key]||presets.wide;tPos.copy(p.pos);tLook.copy(p.target);
 for(const b of bar.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.camera===key));
 if(instant||quiet){smoothPos.copy(tPos);camera.position.copy(tPos);look.copy(tLook);camera.lookAt(look);}
}
const bar = $('cam-bar');
Object.keys(presets).forEach((k) => { const b = document.createElement('button'); b.className = 'cam-btn'; b.dataset.camera=k; b.setAttribute('aria-pressed','false'); b.textContent = k[0].toUpperCase() + k.slice(1); b.addEventListener('click', () => setCam(k)); bar.appendChild(b); });

const script = [
  { state: 'OPENING', speaker: 'judge', name: 'Hon. Judge Vance', cam: 'judge', canObject: false, text: 'Court is now in session. Prosecution, you may proceed with your witness examination.', alt: ['Be seated. This court is in session. Prosecution, call your witness.', 'Order. We are on the record. Prosecution, proceed.'] },
  { state: 'EXAMINATION', speaker: 'prosecution', name: 'Prosecutor Miller', cam: 'prosecution', canObject: false, text: 'Mr. Vance, please tell the court what you saw outside the warehouse at midnight.', alt: ['Mr. Vance, in your own words: what happened at the warehouse that night?', 'Walk the jury through midnight at the warehouse, Mr. Vance.'] },
  { state: 'TESTIMONY', speaker: 'witness', name: 'Witness (Marcus Vance)', cam: 'witness', canObject: true, isContradiction: false, text: 'I was walking my dog across the street when I heard glass shattering near the loading dock.' },
  { state: 'TESTIMONY', speaker: 'witness', name: 'Witness (Marcus Vance)', cam: 'witness', canObject: true, isContradiction: true, objectionReason: 'Hearsay & contradiction! Flight logs prove the witness was out of state that night.', text: 'And my neighbor told me the defendant was definitely holding a crowbar by the gate!' },
  { state: 'CLOSING_EXAM', speaker: 'prosecution', name: 'Prosecutor Miller', cam: 'prosecution', canObject: false, text: 'No further questions for this witness, Your Honor.', alt: ['That is all for this witness, Your Honor.', 'Nothing further. The witness may step down.'] },
  { state: 'VERDICT_DELIBERATION', speaker: 'jury', name: 'Jury Foreperson', cam: 'jury', canObject: false, text: 'We have weighed the testimony and objections carefully, Your Honor. We are ready.', alt: ['Your Honor, the jury has reached a decision.', 'We have talked it through, Your Honor. We are ready to be heard.'] }
];
class TrialFSM {
  constructor(s) { this.script = s; this.index = 0; this.state = 'IDLE'; this.speaker = null; this.sub = []; this.cred = 0; this.render(s[0]); }
  render(n) { if (n.kcVerdict && this.onVerdict && !n.text) this.onVerdict(n); this.line = n.alt && Math.random() < 0.67 ? [n.text, ...n.alt][Math.floor(Math.random() * (n.alt.length + 1))] : n.text; this.speaker = n.speaker; this.state = n.state; setCam(n.cam, !!n.instantCut); $('speaker-name').textContent = n.name; $('fsm-state').textContent = 'STATE: ' + n.state; $('dialogue-text').textContent = this.line; this.onLine?.(n, this.line); $('btn-object').disabled = !n.canObject; }
  next() { if (this.sub.length) { this.render(this.sub.shift()); return; } if (this.kc && this.index >= this.script.length - 1) { this.onEnd?.(); return; } this.index = (this.index + 1) % this.script.length; this.render(this.script[this.index]); }
  object() {
    const n = this.script[this.index];
    if (!n.canObject || this.state === 'OBJECTION_INTERRUPT' || this.sub.length) return;
    shake = quiet ? 0 : 0.12; const ban = $('objection-banner'); ban.classList.add('show'); setTimeout(() => ban.classList.remove('show'), 1100);
    const win = !!n.isContradiction; if (win) this.struck = true; this.cred += win ? 1 : -1; $('cred-n').textContent = this.cred;
    this.sub = [
      { state: 'OBJECTION_INTERRUPT', speaker: 'defense', name: 'Defense Counsel (You)', cam: 'defense', instantCut: true, canObject: false, text: win ? 'Objection! ' + n.objectionReason : 'Objection! Relevance, Your Honor!' },
      win ? { state: 'RULING_SUSTAINED', speaker: 'judge', name: this.kc ? 'Judge Howard' : 'Hon. Judge Vance', cam: 'judge', canObject: false, text: 'Sustained! The witness’s hearsay is stricken from the record. Jury, disregard that.' }
          : { state: 'RULING_OVERRULED', speaker: 'judge', name: this.kc ? 'Judge Howard' : 'Hon. Judge Vance', cam: 'judge', canObject: false, text: this.kc ? 'Overruled. The witness may continue.' : 'Overruled. The witness is establishing timeline context. Proceed, Mr. Vance.' }
    ];
    this.next();
  }
}
/* Autonomous speech: the court speaks for itself, each person in their own voice, and moves on when they finish. */
const voice = new Speaker();
let auto = !params.has('manual');
const speakNow = (n, text) => { voice.stop(); if (auto) voice.say({ who: n.name, text }, () => fsm.next()); else if (voice.sound) voice.say({ who: n.name, text }); };
TrialFSM.prototype.onLine = function (n, text) { speakNow(n, text); };
const fsm = new TrialFSM(script);
{
  const mk = (t, label) => { const b = document.createElement('button'); b.className = 'cam-btn'; b.textContent = t; b.setAttribute('aria-pressed', 'false'); b.title = label; return b; };
  const autoB = mk(auto ? 'Auto: on' : 'Auto: off', 'The trial runs by itself'), soundB = mk('Sound: off', 'Hear them speak');
  autoB.setAttribute('aria-pressed', String(auto)); autoB.addEventListener('click', () => { auto = !auto; autoB.textContent = auto ? 'Auto: on' : 'Auto: off'; autoB.setAttribute('aria-pressed', String(auto)); if (auto) speakNow(fsm.script[fsm.index], fsm.line); else voice.stop(); });
  soundB.addEventListener('click', () => { const on = voice.setSound(!voice.sound); soundB.textContent = on ? 'Sound: on' : 'speechSynthesis' in globalThis ? 'Sound: off' : 'No voice here'; soundB.setAttribute('aria-pressed', String(on)); speakNow(fsm.script[fsm.index], fsm.line); });
  $('court-tools').prepend(autoB, soundB);
}
$('btn-next').addEventListener('click', () => fsm.next());
$('btn-object').addEventListener('click', () => fsm.object());
addEventListener('keydown',(e)=>{
 if(e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,select,textarea,button,summary,a,[contenteditable=true]'))return;
 if(e.code==='Space'||e.code==='Enter'){fsm.next();e.preventDefault();}if(e.code==='KeyO'){fsm.object();e.preventDefault();}
});

/* Howard is judge, jury and executioner: pass sentence and the person is sent to a real cell. */
{
  const box = document.createElement('details'); box.id = 'sentence-panel';
  const mk = (tag, txt) => { const n = document.createElement(tag); if (txt) n.textContent = txt; return n; };
  const name = mk('input'); name.placeholder = 'Defendant name'; name.setAttribute('aria-label','Defendant name'); name.value = 'Marcus Vance';
  const off = mk('select'); off.setAttribute('aria-label','Offence'); for (const o of OFFENCES) { const op = mk('option', o.name); op.value = o.id; off.append(op); }
  const days = mk('input'); days.type = 'number'; days.setAttribute('aria-label','Sentence days'); days.min = 1; days.max = 720; days.value = 30;
  const go = mk('button', 'PASS SENTENCE'), out = mk('div'); out.id = 'sentence-out';
  go.addEventListener('click', () => { const r = sentence(name.value, off.value, Number(days.value) || 1); out.textContent = r.ok ? `${name.value}: ${r.days} days, ${r.offence}. Sent to the ${r.facility}, cell ${r.cell}.` : r.reason; if (r.ok) { const a = mk('a', 'See the cell in the Prison'); a.href = '/prison-sim'; out.append(' ', a); } });
  out.setAttribute('role','status');const fields=mk('div');fields.className='sentence-fields';
  fields.append(name,off,mk('span','Days'),days,go,out);
  box.append(mk('summary','Sentencing'),fields);$('court-tools').append(box);
}
const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(.08,clock.getDelta()),t=clock.elapsedTime,a=quiet?1:1-Math.exp(-7*dt);
 smoothPos.lerp(tPos,a);look.lerp(tLook,a);camera.position.copy(smoothPos);
 if(!quiet&&shake>.002){camera.position.x+=Math.sin(t*48)*shake;camera.position.y+=Math.sin(t*37)*shake*.55;shake*=Math.exp(-9*dt);}
 camera.lookAt(look);
 Object.entries(actors).forEach(([k,g])=>{
  const talking=k===fsm.speaker,head=g.userData.head,arm=g.userData.gesture;
  const hx=!quiet&&talking?Math.sin(t*2.2)*.035:0,hy=!quiet&&talking?Math.sin(t*1.45)*.055:0,ax=!quiet&&talking?-.04+.06*Math.sin(t*2.4):0;
  head.rotation.x=THREE.MathUtils.lerp(head.rotation.x,hx,a);head.rotation.y=THREE.MathUtils.lerp(head.rotation.y,hy,a);arm.rotation.x=THREE.MathUtils.lerp(arm.rotation.x,ax,a);
 });
 renderer.render(scene,camera);
}
addEventListener('resize',resize);new ResizeObserver(resize).observe(stage);resize();
/* The Kansas City docket: real cases between the 50,000, decided here and remembered back in their city. */
const WKEY = 'kc-world-v1';
const kcWorld = () => new CitizenWorld(() => { try { return JSON.parse(localStorage.getItem(WKEY) || 'null'); } catch { return null; } }, (v) => { try { localStorage.setItem(WKEY, JSON.stringify(v)); } catch { /* private mode: this session only */ } }, new Date().getHours() * 60);
const toNode = (l) => ({ state: l.verdict ? 'VERDICT' : { judge: 'BENCH', witness: 'TESTIMONY', jury: 'VERDICT' }[l.role] || 'ARGUMENT', speaker: l.role === 'defense' ? 'defendant' : l.role, name: l.name, cam: l.role, canObject: l.role === 'witness', isContradiction: !!l.lie, objectionReason: l.objection?.replace(/^Objection! /, ''), text: l.text, kcVerdict: !!l.verdict });
let docketWorld = null, docketTimer = 0;
const docketOut = document.createElement('div'); docketOut.id = 'docket-out'; docketOut.setAttribute('role', 'status');
function openDocket() {
  $('sentence-panel').hidden=false;
  clearTimeout(docketTimer); docketWorld = kcWorld(); const c = fileCase(docketWorld, docketWorld.day * 100 + docketWorld.cases.length + 1);
  if (!c) { docketOut.textContent = 'No case on the docket today.'; return; }
  fsm.kc = c; fsm.struck = false; fsm.sub = []; fsm.index = 0; fsm.script = caseScript(c).map(toNode);
  fsm.onVerdict = (n) => { decide(docketWorld, c, { struck: fsm.struck }); const [fore, judge] = verdictLines(c); n.text = fore.text; fsm.script.push(toNode(judge)); };
  fsm.onEnd = () => { docketOut.textContent = `Case ${c.id} decided: ${c.winner === 'plaintiff' ? 'plaintiff' : 'defendant'} wins, ${c.votes.plaintiff} to ${c.votes.defendant}. Everyone in it will remember, back in Kansas City.`; if (auto) docketTimer = setTimeout(openDocket, 7000); };
  docketOut.textContent = `Now hearing ${c.id}: ${c.title}.`; fsm.render(fsm.script[0]);
}
{
  const b = document.createElement('button'); b.className = 'cam-btn'; b.textContent = 'Kansas City docket'; b.title = 'Real cases between the 50,000 residents';
  const classic = document.createElement('button'); classic.className = 'cam-btn'; classic.textContent = 'Classic trial';
  b.addEventListener('click', openDocket); classic.addEventListener('click', () => { clearTimeout(docketTimer); $('sentence-panel').hidden=false; fsm.kc = null; fsm.onEnd = fsm.onVerdict = null; fsm.script = script; fsm.index = 0; fsm.sub = []; docketOut.textContent = ''; fsm.render(script[0]); });
  $('court-tools').append(b, classic, docketOut);
  if (params.get('docket') === 'kc') openDocket();
}
/* Reuse the original courtroom scene and trial FSM for fictional police referrals. */
const municipalPanel=document.createElement('details');municipalPanel.id='municipal-panel';
const title=document.createElement('summary');title.textContent='Municipal docket (SIM)';
const municipalBody=document.createElement('div');municipalBody.style.maxHeight='40vh';municipalBody.style.overflow='auto';
const municipalMessage=document.createElement('p');municipalMessage.setAttribute('role','status');
municipalPanel.append(title,municipalMessage,municipalBody);$('court-tools').append(municipalPanel);
const municipalName=id=>soul(id)?.name||'NPC '+id;
function renderMunicipal(){
 municipalBody.replaceChildren();
 const cases=municipalDocket.list();
 if(!cases.length){const empty=document.createElement('p');empty.textContent='No fictional referrals. Complete a police exercise on the KC Living Map, then file a referral.';municipalBody.append(empty);}
 const map=document.createElement('a');map.href='/kc-3d';map.textContent='KC Living Map';municipalBody.append(map);
 for(const c of cases.slice().reverse()){
  const row=document.createElement('section'),heading=document.createElement('p');
  heading.textContent=c.id+' · '+municipalName(c.npcId)+' (#'+c.npcId+') · '+municipalOffense(c.offense)+' · '+c.status+(c.verdict?' · '+c.verdict:'')+(c.sentenceDays?' · '+c.sentenceDays+' virtual days':'');row.append(heading);
  const details=document.createElement('small');details.textContent='SIM referral '+c.callId+' · '+c.policeUnit+' · '+c.evidence.filter(e=>e.kind==='DIRECT').length+' direct / '+c.evidence.filter(e=>e.kind==='HEARSAY').length+' hearsay'+(c.appeal?' · Appeal '+(c.appeal.granted?'granted':'denied'):'')+(c.releaseReason?' · '+c.releaseReason:'');row.append(details,document.createElement('br'));
  const action=(label,run)=>{const b=document.createElement('button');b.className='cam-btn';b.textContent=label;b.addEventListener('click',()=>{const r=run();if(r){municipalMessage.textContent=r.ok?label+' completed (SIM)':r.reason;renderMunicipal();}});row.append(b);};
  if(['FILED_SIM','HEARING_SIM'].includes(c.status))action('Hear case',()=>{openMunicipal(c.id);});
  if(c.status==='SENTENCED_SIM')action('Admit to existing jail',()=>admitMunicipalCase(c.id));
  if(['SENTENCED_SIM','IN_CUSTODY_SIM'].includes(c.status)&&!c.appeal)action('Review appeal',()=>municipalDocket.appeal(c.id));
  if(c.status==='IN_CUSTODY_SIM'){action('Parole review',()=>municipalDocket.parole(c.id));const jail=document.createElement('a');jail.href='/prison-sim?facility=jail';jail.textContent='View existing jail';row.append(jail);}
  municipalBody.append(row);
 }
}
function openMunicipal(id){
 municipalPanel.open=true;renderMunicipal();
 const r=municipalDocket.begin(id);if(!r.ok){municipalMessage.textContent=r.reason;return;}
 clearTimeout(docketTimer);$('sentence-panel').hidden=true;docketWorld=kcWorld();const c=r.case;
 const lines=[{role:'judge',name:'Judge Howard',text:'This fictional municipal hearing concerns '+municipalOffense(c.offense)+'. The defendant is presumed not responsible unless direct evidence supports a finding.'},{role:'prosecution',name:'Municipal prosecutor',text:'The police exercise referral is '+c.callId+'. The court will review the fictional witness record.'},...c.evidence.map(e=>({role:'witness',name:municipalName(e.witnessId),text:e.kind==='DIRECT'?'I observed the fictional incident identified in the exercise record.':'I heard somebody describe the incident, but did not see it.',lie:e.kind==='HEARSAY',objection:'Hearsay is not firsthand evidence.'})),{role:'defense',name:'Defense counsel',text:'Exclude hearsay from the decision and review witness conflicts before any finding.'},{role:'jury',name:'Jury foreperson',verdict:true}];
 fsm.kc=c;fsm.struck=false;fsm.sub=[];fsm.index=0;fsm.script=lines.map(toNode);
 fsm.onVerdict=n=>{const v=municipalDocket.adjudicate(id,{struck:fsm.struck,minute:municipalMinute()});n.text=v.ok?(v.case.verdict==='GUILTY_SIM'?'The fictional evidence supports a finding. A booking requires a separate court-approved action.':'Not guilty in this exercise. No custody.') :v.reason;if(v.ok){docketWorld.remember(c.npcId,'court',c.id+' '+v.case.verdict);docketWorld.save();}renderMunicipal();};
 fsm.onEnd=()=>{municipalMessage.textContent='Hearing finished. Review the written simulated finding in the municipal docket.';renderMunicipal();};
 municipalMessage.textContent='Hearing '+c.id+' · fictional municipal exercise';fsm.render(fsm.script[0]);renderMunicipal();
}
municipalPanel.addEventListener('toggle',()=>{if(municipalPanel.open)renderMunicipal();});renderMunicipal();
if(params.has('municipal')){municipalPanel.open=true;if(params.get('municipal'))openMunicipal(params.get('municipal'));}
window.COURT={fsm,setCam,actors,voice,openDocket,openMunicipal,get world(){return docketWorld;},get auto(){return auto;}};
animate();


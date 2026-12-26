// PRISON BREAKOUT — WEREWOLF + AFRO DRAC KIT. Fiction, play credits only. No LLM, no network.
import * as THREE from './three.module.js';
import { createAfroDrac } from './afro-drac.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const high = params.get('quality') === 'high';
const coarse = matchMedia('(pointer: coarse)').matches;
const low = params.get('quality') === 'low' || (coarse && !high);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = $('stage');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202629);
scene.fog = new THREE.Fog(0x202629, 37, 95);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 180);
const renderer = new THREE.WebGLRenderer({antialias:high});
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
if(high){renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;}
stage.append(renderer.domElement);
renderer.domElement.setAttribute('aria-label','Rendered fictional prison block with six cells and three character forms');
function resize(){
  const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
  camera.aspect=w/h;
  // Preserve a useful horizontal view instead of cropping the hall on a portrait phone.
  camera.fov=THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI*31/180)*Math.max(1,1.1/camera.aspect))),62,86);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.4,Math.sqrt(1920*1080/(w*h))));
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
}
const hemi=new THREE.HemisphereLight(0xe7f0ed,0x706858,high?1.1:1.8);scene.add(hemi);
const key=new THREE.DirectionalLight(0xffedd2,high?1.4:2.0);key.position.set(4,14,8);scene.add(key);
if(high){key.castShadow=true;key.target.position.set(0,0,-4);scene.add(key.target);Object.assign(key.shadow.camera,{left:-20,right:20,top:22,bottom:-22,near:.5,far:65});key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.035;key.shadow.bias=-.0002;}
const fixtureZ=[-16,-8,0,8];
if(high){
  for(const [x,z] of [[-7.5,-8],[7.5,-8],[-7.5,8],[7.5,8]]){const l=new THREE.PointLight(0xfff1d7,135,17,2);l.position.set(x,4.25,z);scene.add(l);}
  // Synthetic HDR ceiling/side-light radiance, not a captured HDRI or true scene reflection.
  const w=128,h=64,a=new Float32Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,i=(y*w+x)*4,roof=3.2*Math.exp(-((v-.17)**2)/.024),
      side=1.4*Math.pow(Math.abs(Math.cos(u*Math.PI*2)),36)*Math.exp(-((v-.48)**2)/.022);
    a[i]=.1+roof+side*.7;a[i+1]=.12+roof*.92+side*.9;a[i+2]=.13+roof*.8+side;a[i+3]=1;
  }
  const env=new THREE.DataTexture(a,w,h,THREE.RGBAFormat,THREE.FloatType);
  env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.LinearSRGBColorSpace;env.needsUpdate=true;scene.environment=env;scene.environmentIntensity=.65;
}
// Original periodic surface data. UVs below are projected in metres onto every face.
// Procedural albedo is sRGB; optional height/roughness are linear data.
const hash=(x,y)=>{let a=Math.imul(x+173,374761393)+Math.imul(y+57,668265263)|0;a=Math.imul(a^a>>>13,1274126177);return ((a^a>>>16)>>>0)/4294967295;};
const clamp=THREE.MathUtils.clamp;
function periodic(u,v,n,m=n){
  u*=n;v*=m;let x=Math.floor(u),y=Math.floor(v),fx=u-x,fy=v-y;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);
  const H=(x,y)=>hash((x%n+n)%n+3*n,(y%m+m)%m+7*m);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(H(x,y),H(x+1,y),fx),THREE.MathUtils.lerp(H(x,y+1),H(x+1,y+1),fx),fy);
}
function makeMap(kind){
  const size=low?256:512,rgba=new Uint8Array(size*size*4),detail=new Uint8Array(rgba.length);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=(y*size+x)*4,n=periodic(u,v,7),f=periodic(u,v,53),g=hash(x,y),mix=n*.54+f*.30+g*.16;
    let rgb,height,rough;
    if(kind==='wall'){
      const row=Math.floor(v*2),bx=(u+row*.5)%1,by=(v*2)%1,joint=Math.min(bx,1-bx,by*.5,(1-by)*.5)<.012;
      const stains=periodic(u,v,15,3)*13;
      rgb=joint?[101,105,100]:[148+mix*31-stains,151+mix*30-stains,143+mix*30-stains];height=joint?.31:.58+.07*f;rough=.9;
    }else if(kind==='floor'){
      const fx=(u*2)%1,fy=(v*2)%1,seam=Math.min(fx,1-fx,fy,1-fy)<.007,a=mix*16+g*5;rgb=seam?[83,87,85]:[91+a,96+a,96+a*.9];height=seam?.27:.55+.09*f;rough=.68+.22*n;
    }else if(kind==='enamel'){
      const chip=g>.965&&f>.55;rgb=chip?[99,98,89]:[68+mix*27,94+mix*25,89+mix*22];height=chip?.36:.57+.05*f;rough=chip?.88:.65+.15*n;
    }else if(kind==='steel'){
      const scratch=periodic(u,v,80,6)*12;rgb=[85+mix*43+scratch,91+mix*43+scratch,95+mix*42+scratch];height=.5+.07*g;rough=.45+.2*n;
    }else{
      const weave=(x%4===0||y%4===0)?8:0;rgb=[141+mix*23-weave,148+mix*21-weave,135+mix*24-weave];height=.48+g*.12;rough=.93;
    }
    for(let k=0;k<3;k++)rgba[i+k]=clamp(Math.round(rgb[k]),0,255);
    rgba[i+3]=255;detail[i]=detail[i+2]=Math.round(height*255);detail[i+1]=Math.round(rough*255);detail[i+3]=255;
  }
  const tex=(buf,colorSpace)=>{const t=new THREE.DataTexture(buf,size,size);t.colorSpace=colorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
  return {map:tex(rgba,THREE.SRGBColorSpace),...(high?{detail:tex(detail,THREE.NoColorSpace)}:{})};
}
const textureMat=(kind,scale,metalness=0)=>{
  const t=makeMap(kind);
  const mat=high?new THREE.MeshStandardMaterial({map:t.map,roughness:1,roughnessMap:t.detail,bumpMap:t.detail,bumpScale:kind==='wall'?.035:.018,metalness}):
    new THREE.MeshBasicMaterial({map:t.map,vertexColors:true});
  mat.userData.metre=scale;return mat;
};
const solid=(color,roughness=.75,metalness=0)=>high?new THREE.MeshStandardMaterial({color,roughness,metalness}):new THREE.MeshBasicMaterial({color,vertexColors:true});
const concreteMat=textureMat('wall',.58),floorMat=textureMat('floor',4.0),enamel=textureMat('enamel',1.8),steel=textureMat('steel',1,.65),fabric=textureMat('fabric',.9);
const dark=solid(0x343e41,.72,.2),trim=solid(0x899292,.56,.4),paint=solid(0xb8b6a2),blue=solid(0x3c5759),bedding=solid(0x536763),seat=solid(0x465c60),black=solid(0x252d30),yellow=solid(0xb5a271,.8);
const lampMat=new THREE.MeshBasicMaterial({color:0xfff2d5,toneMapped:false});
const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,high?16:8),sphereGeo=new THREE.SphereGeometry(1,high?16:low?8:10,high?12:low?5:7);
// Static batching by material and zone, with continuous world UVs and a cheap
// authored diffuse approximation on fallback. This is not solved indirect illumination.
const batches=new Map(),dummy=new THREE.Object3D(),normalMatrix=new THREE.Matrix3(),p=new THREE.Vector3(),n=new THREE.Vector3();
function lightAt(pos,normal){
  let e=.26+.11*Math.max(0,normal.y)+.12*Math.max(0,normal.z);
  for(const zx of fixtureZ)for(const lx of [-7.5,7.5]){
    const dx=lx-pos.x,dy=4.45-pos.y,dz=zx-pos.z,d2=dx*dx+dy*dy+dz*dz;
    const l=Math.max(0,(dx*normal.x+dy*normal.y+dz*normal.z)/Math.sqrt(Math.max(.1,d2)));
    e+=Math.min(.9,21/(7+d2))*l;
  }
  // Darker wall/floor junction and cutaway perimeter, plus a worn traffic path.
  if(normal.y>.9&&pos.y<.02){
    const edge=Math.min(14-Math.abs(pos.x),pos.z+21,13-pos.z);e*=.64+.36*clamp(edge/1.3,0,1);
    e*=.86+.14*Math.exp(-pos.x*pos.x/38);
  }else if(Math.abs(normal.y)<.1&&pos.y<1.5){e*=.69+.31*clamp(pos.y/1.5,0,1);}
  return clamp(e,.23,1.30);
}
function batch(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,zone='hall'){
  // The small hall is batched by wing rather than each individual cell.
  // This removes redundant draw submissions while retaining broad frustum culling.
  const section=zone.startsWith('cell')?(Number(zone.slice(4))%2?'west':'east'):zone;
  const id=section+':'+mat.uuid;
  if(!batches.has(id))batches.set(id,{mat,pos:[],norm:[],uv:[],color:[]});
  const b=batches.get(id),pos=geo.attributes.position,norm=geo.attributes.normal,idx=geo.index;
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();normalMatrix.getNormalMatrix(dummy.matrix);
  for(let j=0;j<(idx?idx.count:pos.count);j++){
    const i=idx?idx.getX(j):j;p.fromBufferAttribute(pos,i).applyMatrix4(dummy.matrix);n.fromBufferAttribute(norm,i).applyMatrix3(normalMatrix).normalize();
    b.pos.push(p.x,p.y,p.z);b.norm.push(n.x,n.y,n.z);
    const m=mat.userData.metre||1,ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
    b.uv.push((ax>ay&&ax>az?p.z:p.x)/m,(ay>ax&&ay>az?p.z:p.y)/m);
    const l=mat===lampMat?1:lightAt(p,n);b.color.push(l,l,l);
  }
}
const box=(mat,x,y,z,w,h,d,zone='hall')=>batch(boxGeo,mat,x,y,z,w,h,d,0,0,0,zone);
const tube=(mat,x,y,z,r,h,rx=0,rz=0,zone='hall')=>batch(cylGeo,mat,x,y,z,r,h,r,rx,0,rz,zone);
function flush(){
  for(const b of batches.values()){
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.norm,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(b.color,3));geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,b.mat);if(high){mesh.receiveShadow=true;mesh.castShadow=b.mat!==floorMat&&b.mat!==lampMat;}scene.add(mesh);
  }
  batches.clear();
}
// Soft contact occlusion approximations under furniture and feet.
const shadowN=64,shadowBytes=new Uint8Array(shadowN*shadowN*4);
for(let y=0;y<shadowN;y++)for(let x=0;x<shadowN;x++){const r=Math.hypot((x+0.5)/shadowN*2-1,(y+.5)/shadowN*2-1),i=(y*shadowN+x)*4;shadowBytes[i]=shadowBytes[i+1]=shadowBytes[i+2]=15;shadowBytes[i+3]=Math.round(172*Math.pow(Math.max(0,1-r),.9));}
const shadowTex=new THREE.DataTexture(shadowBytes,shadowN,shadowN);shadowTex.colorSpace=THREE.SRGBColorSpace;shadowTex.needsUpdate=true;shadowTex.magFilter=shadowTex.minFilter=THREE.LinearFilter;
const shadowMat=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false});
const shadowGeo=new THREE.PlaneGeometry(1,1),contacts=[];let contactBatch;
function contact(x,z,w,d){const o=new THREE.Object3D();o.rotation.x=-Math.PI/2;o.position.set(x,.011,z);o.scale.set(w,d,1);contacts.push(o);return o;}
function buildContacts(){contactBatch=new THREE.InstancedMesh(shadowGeo,shadowMat,contacts.length);contactBatch.frustumCulled=false;contactBatch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(contactBatch);}
function updateContacts(){contacts.forEach((o,i)=>{o.updateMatrix();contactBatch.setMatrixAt(i,o.matrix);});contactBatch.instanceMatrix.needsUpdate=true;}

// Architectural detail is original Blueback geometry; preserve the full original
// room footprint, central block and open north exit. No new collision rules.
const floorTop=new THREE.PlaneGeometry(28,36,low?14:28,low?18:36);
batch(floorTop,floorMat,0,.001,-4,1,1,1,-Math.PI/2);floorTop.dispose();
box(dark,0,-.30,-4,28,.5,36);
for(const x of [-14,14]){
  box(concreteMat,x,2.5,-4,.6,5,36);
  box(enamel,x*.976,.64,-4,.10,1.28,35.5);
  box(trim,x*.974,1.3,-4,.15,.07,35.5);
  box(dark,x,5,-4,.76,.16,36);
  for(const z of [-17,-8,1,10])box(dark,x*.972,2.5,z,.26,5,.46);
}
for(const x of [-8.75,8.75]){
  box(concreteMat,x,2.5,-21,10.5,5,.6);
  box(enamel,x,.64,-20.65,10.5,1.28,.1);
  box(dark,x,5,-21,10.5,.18,.73);
}
for(const x of [-3.5,3.5])box(steel,x,2.55,-21,.30,5.1,.75);
box(steel,0,4.82,-21,7.3,.38,.72);
box(dark,0,4.5,-20.55,2.3,.45,.18);
const exitSignCanvas=document.createElement('canvas');exitSignCanvas.width=256;exitSignCanvas.height=64;
const escCtx=exitSignCanvas.getContext('2d');escCtx.fillStyle='#164e35';escCtx.fillRect(0,0,256,64);escCtx.strokeStyle='#d3eed9';escCtx.lineWidth=4;escCtx.strokeRect(4,4,248,56);escCtx.fillStyle='#e3ffea';escCtx.textAlign='center';escCtx.font='bold 34px sans-serif';escCtx.fillText('EXIT',128,44);
const exitTexture=new THREE.CanvasTexture(exitSignCanvas);exitTexture.colorSpace=THREE.SRGBColorSpace;
const exitSign=new THREE.Mesh(new THREE.PlaneGeometry(2.15,.43),new THREE.MeshBasicMaterial({map:exitTexture,toneMapped:false}));exitSign.position.set(0,4.5,-20.43);scene.add(exitSign);
const exitBeacon = new THREE.PointLight(0x22c55e, 4, 14); exitBeacon.position.set(0, 3.2, -20.5); scene.add(exitBeacon);
for(const x of [-8.1,8.1])box(yellow,x,.005,-4,.065,.011,34);
for(const z of fixtureZ)for(const side of [-1,1]){
  const x=side*7.9;box(dark,x,4.42,z,.65,.22,2.10);box(lampMat,x-side*.1,4.27,z,.43,.08,1.82);box(trim,x-side*.06,4.47,z,.72,.08,2.22);
}
for(const x of [-7.7,7.7])box(steel,x,4.66,-4,.07,.07,31);
// Preserve the central solid island's original full dimensions.
box(enamel,0,.425,-4,3.2,.85,6);
box(steel,0,.855,-4,3.2,.06,6);box(dark,0,.085,-4,3.21,.17,6.01);contact(0,-4,3.9,6.8);
const barMat=high?new THREE.MeshStandardMaterial({color:0x899394,metalness:.72,roughness:.34}):new THREE.MeshLambertMaterial({color:0x929c9b});
const barGeo=new THREE.CylinderGeometry(.045,.045,3.8,high?12:8);
// ---- cells
const cells = [], shattered = [];
function cellPlaque(id,x,z,isLeft){
  const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#263437';g.fillRect(0,0,128,64);g.strokeStyle='#a4b2ab';g.lineWidth=3;g.strokeRect(3,3,122,58);g.fillStyle='#f0e8d8';g.font='bold 28px sans-serif';g.textAlign='center';g.fillText('CELL '+String(id).padStart(2,'0'),64,42);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.92,.46),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));m.position.set(x,3.72,z);m.rotation.y=isLeft?Math.PI/2:-Math.PI/2;scene.add(m);
}
function buildCell(id, side, zc) {
  const left = side === 'left', cx = left ? -11 : 11, fx = left ? -8.2 : 8.2;
  const sign=left?1:-1,zone='cell'+id;
  for(const o of [-3.4,3.4]){
    box(concreteMat,cx,2.1,zc+o,5.6,4.2,.35,zone);
    box(enamel,cx,.64,zc+o-Math.sign(o)*.18,5.6,1.28,.04,zone);
    box(trim,cx,4.20,zc+o,5.6,.12,.48,zone);
  }
  box(concreteMat,fx,2.1,zc-1.7,.35,4.2,3.4,zone);
  box(enamel,fx+sign*.19,.66,zc-1.7,.04,1.32,3.37,zone);
  box(dark,fx,4.13,zc,.45,.22,6.8,zone);
  for(const z of [zc-.03,zc+3.3])box(steel,fx,1.97,z,.43,3.94,.17,zone);
  box(dark,fx,.026,zc+1.6,.46,.052,3.42,zone);
  const bx=cx-sign*1.75,bz=zc-1.45;
  for(const x of [bx-.58,bx+.58])for(const z of [bz-1.05,bz+1.05])box(dark,x,.26,z,.10,.52,.10,zone);
  box(steel,bx,.52,bz,1.30,.15,2.45,zone);box(fabric,bx,.65,bz,1.25,.18,2.34,zone);
  box(bedding,bx,.758,bz+.42,1.27,.055,1.38,zone);box(fabric,bx,.80,bz-.86,.95,.17,.42,zone);
  box(dark,bx,.91,bz-1.20,1.35,.58,.08,zone);contact(bx,bz,1.9,3.0);
  const wx=cx-sign*2.05,wz=zc+2.15;
  // Original fictional wash station. Keep the authored 0.68 x 0.78 m
  // basin footprint and rim height, but recess the bowl instead of painting
  // a raised dark rectangle on a solid block. All pieces use existing
  // metre-projected batches and materials on every quality tier.
  box(steel,wx,.735,wz,.68,.04,.78,zone);
  box(steel,wx-sign*.26,.85,wz,.16,.19,.78,zone); // tap ledge
  box(steel,wx+sign*.305,.85,wz,.07,.19,.78,zone);
  for(const z of [wz-.345,wz+.345])box(steel,wx+sign*.045,.85,z,.45,.19,.09,zone);
  // Recessed visual drain (not simulated plumbing).
  tube(trim,wx+sign*.045,.758,wz,.042,.006,0,0,zone);
  tube(dark,wx+sign*.045,.763,wz,.023,.004,0,0,zone);
  // Backing meets the existing room wall/finish and the rear of the bowl.
  box(steel,wx-sign*.4525,.83,wz,.245,.23,.72,zone);
  tube(trim,wx-sign*.27,1.095,wz,.025,.30,0,0,zone);
  tube(trim,wx-sign*.18,1.23,wz,.022,.20,0,Math.PI/2,zone);
  tube(trim,wx-sign*.085,1.20,wz,.022,.065,0,0,zone);
  box(steel,wx,1.42,zc+.95,.60,.09,1.25,zone);
  for(const z of [zc+.51,zc+1.39])box(steel,wx-sign*.475,1.38,z,.37,.09,.075,zone);
  cellPlaque(id,fx+sign*.20,zc-1.75,left);
  box(black,fx+sign*.30,4.07,zc+1.6,.24,.28,.40,zone);
  const door = new THREE.Group(), closedZ = zc + 1.6, openZ = zc - 1.5;
  door.position.set(fx, 0, closedZ);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 3.2), barMat); rail.position.y = 3.8; door.add(rail);
  const bars = [];
  for (let b = -1.4; b <= 1.4; b += 0.35) {
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.set(0, 1.9, b); door.add(bar); bars.push(bar); bar.visible=false; if(high)bar.castShadow=true;
  }
  const intactBars=new THREE.InstancedMesh(barGeo,barMat,bars.length);
  bars.forEach((bar,i)=>{bar.updateMatrix();intactBars.setMatrixAt(i,bar.matrix);});
  intactBars.computeBoundingSphere();if(high){intactBars.castShadow=true;intactBars.receiveShadow=true;}
  door.add(intactBars);scene.add(door);
  const statusMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), statusMat);
  bulb.position.set(fx + (left ? 0.35 : -0.35), 4.1, zc + 1.6); scene.add(bulb);
  cells.push({ id, side, locked: true, smashed: false, door, bars, intactBars, closedZ, openZ, statusMat,
    doorPos: new THREE.Vector3(fx, 1.5, zc + 1.6),
    panelPos: new THREE.Vector3(fx + (left ? 1.5 : -1.5), 0, zc + 1.6),
    inside: new THREE.Vector3(cx, 0, zc) });
}
let cid = 1;
[-13, -4, 5].forEach((z) => { buildCell(cid++, 'left', z); buildCell(cid++, 'right', z); });
flush();

function setCellLock(c, lock) { if (c.smashed) return; c.locked = lock; c.statusMat.color.setHex(lock ? 0xff2244 : 0x22c55e); }
function smashCell(c) {
  if (c.smashed) return;
  c.smashed = true; c.locked = false; c.statusMat.color.setHex(0xfacc15);
  c.intactBars.visible=false;
  const dir = c.side === 'left' ? 1 : -1;
  c.bars.forEach((bar) => {
    const wp = new THREE.Vector3(); bar.getWorldPosition(wp);
    c.door.remove(bar); bar.position.copy(wp); bar.visible=true; scene.add(bar);
    shattered.push({ mesh: bar, vel: new THREE.Vector3(dir * (5 + Math.random() * 6), 3 + Math.random() * 4, (Math.random() - 0.5) * 6),
      rot: new THREE.Vector3(Math.random() * 10, Math.random() * 10, Math.random() * 10), life: 3 });
  });
}

// ---- Original articulated character kits. Player roots remain simulation roots.
const actors=[],actorParts=new Map(),actorFrustum=new THREE.Frustum(),actorVP=new THREE.Matrix4(),actorSphere=new THREE.Sphere(new THREE.Vector3(),1.35);
const actorMat=high?new THREE.MeshStandardMaterial({color:0xffffff,roughness:.77}):new THREE.MeshLambertMaterial({color:0xffffff});
const furSize=256,furBytes=new Uint8Array(furSize*furSize*4);
for(let y=0;y<furSize;y++)for(let x=0;x<furSize;x++){
  const u=x/furSize,v=y/furSize,i=(y*furSize+x)*4;
  const coarse=periodic(u,v,9,5),strands=periodic(u+.014*Math.sin(v*Math.PI*4),v,100,11),grain=hash(x+431,y+171);
  const value=Math.round(150+coarse*37+strands*50+grain*17);
  furBytes[i]=value;furBytes[i+1]=Math.round(value*.98);furBytes[i+2]=Math.round(value*.94);furBytes[i+3]=255;
}
const furTexture=new THREE.DataTexture(furBytes,furSize,furSize);
furTexture.colorSpace=THREE.SRGBColorSpace;furTexture.wrapS=furTexture.wrapT=THREE.RepeatWrapping;furTexture.generateMipmaps=true;furTexture.minFilter=THREE.LinearMipmapLinearFilter;furTexture.magFilter=THREE.LinearFilter;furTexture.needsUpdate=true;
const furSurface=high?new THREE.MeshStandardMaterial({color:0xffffff,map:furTexture,roughness:.94}):new THREE.MeshLambertMaterial({color:0xffffff,map:furTexture});
const tapered=new THREE.CylinderGeometry(.77,1,1,high?12:8);
const headGeo=new THREE.SphereGeometry(1,high?20:12,high?14:9);
function part(parent,geo,color,x,y,z,w,h,d){
  const o=new THREE.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);
  let root=parent;while(root.parent&&!root.userData.actorRoot)root=root.parent;
  const material=root.userData.coat&&[0x51483f,0x6c6258,0x948576,0x312d2a].includes(color)?furSurface:actorMat;
  const key=geo.uuid+material.uuid;
  if(!actorParts.has(key)){const list=[];list.geometry=geo;list.material=material;actorParts.set(key,list);}
  actorParts.get(key).push({o,root,color:new THREE.Color(color)});return o;
}
function pivot(parent,x,y,z){const o=new THREE.Object3D();o.position.set(x,y,z);parent.add(o);return o;}
function createCharacterMesh(role,id=0){
  const root=new THREE.Group();root.userData.actorRoot=true;const hip=pivot(root,0,.90,0),torso=pivot(hip,0,0,0);
  const uniform=role==='guard'?0x34445b:role==='player'?0x3c6b57:role==='drac'?0x16161d:0xaf6037, pants=role==='guard'?0x26333d:role==='player'?0x364b48:role==='drac'?0x16161d:0x965230;
  const skin=[0xa47755,0x67442e,0xb78b67,0x83583e,0xca9a76,0x73543f][id%6],hair=[0x382c26,0x2d2522,0x5d4c3d][id%3];
  const head=pivot(torso,0,.78,0);
  if(role!=='drac'){
  part(torso,sphereGeo,pants,0,.0,0,.225,.16,.147);
  part(torso,tapered,uniform,0,.30,0,.28,.53,.175);
  part(torso,sphereGeo,uniform,0,.47,0,.257,.115,.167);
  part(torso,boxGeo,0x313638,0,.015,0,.43,.068,.28);
  part(torso,cylGeo,skin,0,.61,0,.074,.13,.074);
  part(head,headGeo,skin,0,0,0,.108,.151,.115);
  part(head,sphereGeo,skin,0,-.066,.014,.094,.095,.100);
  part(head,sphereGeo,skin,0,-.018,.111,.034,.044,.032);
  for(const side of [-1,1]){
    part(head,sphereGeo,skin,side*.111,-.005,0,.022,.048,.031);
    part(head,sphereGeo,0x302a26,side*.043,.020,.103,.025,.014,.014);
  }
  part(head,sphereGeo,hair,0,.096,-.012,.112,.069,.113);
  if(role==='guard'){
    part(head,cylGeo,0x2e3945,0,.142,0,.128,.067,.123);
    part(head,boxGeo,0x202b36,0,.112,.112,.215,.023,.15);
    part(torso,boxGeo,0xb3a475,-.14,.39,.18,.055,.065,.012);
    part(torso,boxGeo,0x181f24,.23,.0,.025,.09,.14,.11);
  }else{
    part(torso,boxGeo,0x9caa9d,-.11,.37,.18,.11,.077,.012);
  }
  }
  const legs=[],arms=[];
  for(const side of [-1,1]){
    const thigh=pivot(hip,side*.125,-.056,0),shin=pivot(thigh,0,-.40,0);
    part(thigh,tapered,pants,0,-.198,0,.105,.39,.11);
    part(shin,sphereGeo,pants,0,0,0,.091,.085,.095);
    part(shin,tapered,pants,0,-.155,0,.082,.31,.080);
    const ankle=pivot(shin,0,-.365,0);
    part(ankle,sphereGeo,0x20292b,0,0,.045,.083,.065,.15);
    part(ankle,boxGeo,0x242c2d,0,-.038,.045,.15,.035,.25);
    legs.push({thigh,shin,ankle});
    const upper=pivot(torso,side*.283,.46,0),fore=pivot(upper,0,-.27,0);
    upper.rotation.z=side*.11;
    part(upper,tapered,uniform,0,-.135,0,.090,.27,.088);
    part(fore,sphereGeo,uniform,0,0,0,.077,.071,.077);
    part(fore,tapered,uniform,0,-.113,0,.066,.22,.069);
    part(fore,sphereGeo,skin,0,-.265,.009,.055,.085,.052);arms.push({upper,fore});
  }
  const actor={root,hip,torso,head,legs,arms,phase:0,last:new THREE.Vector3(),initialized:false,shadow:contact(0,0,.95,.85)};
  actors.push(actor);return root;
}
function buildActorBatches(){
  for(const [,parts] of actorParts){
    const inst=new THREE.InstancedMesh(parts.geometry,parts.material,parts.length);inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);inst.frustumCulled=false;if(high)inst.castShadow=true;
    parts.forEach(({color},i)=>inst.setColorAt(i,color));scene.add(inst);parts.inst=inst;
  }
}

const playerGroup = new THREE.Group(); playerGroup.position.set(0, 0, 10); scene.add(playerGroup);
const humanMesh=createCharacterMesh('player',1);playerGroup.add(humanMesh);

const wolfGroup=new THREE.Group();wolfGroup.userData.actorRoot=true;wolfGroup.userData.coat=true;wolfGroup.visible=false;playerGroup.add(wolfGroup);
const fur=0x51483f,backFur=0x6c6258,lightFur=0x948576,blackFur=0x312d2a,bone=0xe1d1af;
const wolfPelvis=pivot(wolfGroup,0,1.03,-.08),wolfChest=pivot(wolfPelvis,0,.50,.14);
wolfChest.rotation.x=.22;
part(wolfPelvis,sphereGeo,fur,0,.08,0,.36,.30,.26);
// Original lofted anatomical torso: contiguous waist, ribcage, scapulae and neck.
function loftBody(profile,segments){
  const vertices=[],uv=[],indices=[];
  for(let j=0;j<profile.length;j++){
    const [y,rx,rz,zc]=profile[j];
    for(let k=0;k<=segments;k++){const a=k/segments*Math.PI*2;vertices.push(Math.cos(a)*rx,y,zc+Math.sin(a)*rz);uv.push(k/segments,j/(profile.length-1));}
  }
  for(let j=0;j<profile.length-1;j++)for(let k=0;k<segments;k++){
    const a=j*(segments+1)+k,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
const torsoGeo=loftBody([[-.48,.10,.13,-.02],[-.34,.25,.22,-.02],[-.18,.32,.25,.01],[.02,.36,.28,.01],[.18,.44,.30,.01],[.33,.46,.31,-.01],[.46,.36,.25,-.02],[.56,.23,.20,.04],[.72,.19,.16,.10],[.78,.08,.08,.12]],high?24:16);
part(wolfChest,torsoGeo,fur,0,0,0,1,1,1);
part(wolfChest,sphereGeo,backFur,0,.33,-.13,.36,.24,.22);
part(wolfChest,sphereGeo,lightFur,0,.14,.19,.21,.32,.10);
const wolfHead=pivot(wolfChest,0,.73,.23);
part(wolfHead,headGeo,fur,0,.035,.005,.249,.269,.25);
part(wolfHead,sphereGeo,backFur,0,-.03,.25,.176,.135,.325);
part(wolfHead,sphereGeo,lightFur,0,-.142,.25,.162,.068,.255);
part(wolfHead,sphereGeo,0x211e1c,0,.012,.55,.092,.065,.055);
const clawGeo=new THREE.ConeGeometry(1,1,high?10:6);
for(const side of [-1,1]){
  const ear=part(wolfHead,clawGeo,fur,side*.19,.32,-.035,.125,.32,.10);ear.rotation.z=-side*.25;
  const inner=part(wolfHead,clawGeo,lightFur,side*.19,.315,.025,.063,.19,.056);inner.rotation.z=-side*.25;
  const brow=part(wolfHead,sphereGeo,blackFur,side*.126,.133,.212,.100,.045,.062);brow.rotation.z=side*.12;
  part(wolfHead,sphereGeo,0xb97135,side*.134,.087,.258,.043,.026,.026);
  part(wolfHead,sphereGeo,0x141011,side*.134,.087,.28,.018,.020,.012);
  // Jagged cheek ruff and nape tufts read as fur at silhouette scale.
  for(let i=0;i<3;i++){
    const tuft=part(wolfHead,clawGeo,backFur,side*(.21-i*.017),-.075-i*.055,-.065+i*.035,.092,.22,.09);
    tuft.rotation.z=side*(1.7-i*.19);
  }
  const fang=part(wolfHead,clawGeo,bone,side*.108,-.13,.365,.032,.095,.035);fang.rotation.z=Math.PI;
}
for(let i=0;i<5;i++){
  const ridge=part(wolfChest,clawGeo,backFur,0,.10+i*.10,-.24,.13,.22,.14);ridge.rotation.x=-1.05;
}
const wolfTail=pivot(wolfPelvis,0,.03,-.24);
wolfTail.rotation.x=.40;
part(wolfTail,sphereGeo,backFur,0,-.26,-.09,.12,.38,.13);
const wolfTailTip=pivot(wolfTail,0,-.53,-.13);part(wolfTailTip,sphereGeo,fur,0,-.13,0,.09,.21,.09);
const wolfLegs=[],wolfArms=[];
for(const side of [-1,1]){
  const thigh=pivot(wolfPelvis,side*.23,-.13,0),shin=pivot(thigh,0,-.43,0),ankle=pivot(shin,0,-.34,0);
  part(thigh,sphereGeo,fur,0,-.19,0,.205,.29,.19);
  part(shin,sphereGeo,backFur,0,-.13,-.015,.13,.24,.13);
  // Raised hock and elongated toes suggest digitigrade anatomy.
  part(ankle,sphereGeo,blackFur,0,-.035,.055,.125,.082,.19);
  for(let i=-1;i<=1;i++){const toe=part(ankle,clawGeo,bone,i*.064,-.055,.21,.026,.10,.028);toe.rotation.x=Math.PI/2;}
  wolfLegs.push({thigh,shin,ankle});
  const upper=pivot(wolfChest,side*.42,.32,.02),fore=pivot(upper,0,-.50,.02);
  part(upper,sphereGeo,backFur,0,-.05,0,.217,.23,.20);
  part(upper,sphereGeo,fur,0,-.29,0,.157,.30,.152);
  part(fore,sphereGeo,backFur,0,-.20,.01,.14,.255,.14);
  part(fore,sphereGeo,blackFur,0,-.46,.03,.13,.16,.105);
  for(let i=-1;i<=1;i++){const claw=part(fore,clawGeo,bone,i*.068,-.60,.06,.027,.16,.032);claw.rotation.z=Math.PI;}
  wolfArms.push({upper,fore});
}
const wolfRig={root:wolfGroup,hip:wolfPelvis,torso:wolfChest,head:wolfHead,legs:wolfLegs,arms:wolfArms,phase:0,last:new THREE.Vector3(),initialized:false,shadow:contact(0,0,1.4,1.15),wolf:true};
actors.push(wolfRig);
const slashArc = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 6, 16, Math.PI * 0.8), new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0 }));
slashArc.rotation.x = Math.PI / 2; slashArc.position.set(0, 1.1, 0.8); wolfGroup.add(slashArc);
const rageLight = new THREE.PointLight(0xf43f5e, 0, 10); rageLight.position.set(0, 1.4, 0); wolfGroup.add(rageLight);

const drac = createAfroDrac(playerGroup); drac.mesh.visible = false;
// Extend the existing local Drac representation only; preserve the shared ability module.
const dracLimbs=createCharacterMesh('drac',1);drac.mesh.add(dracLimbs);
drac.mesh.children[0].position.y=1.15;drac.mesh.children[0].scale.y=.66;
const pl = { form: 'human', rageOn: false, rage: 100, crouch: false, slash: 0, shake: 0, vy: 0, y: 0, mistV: new THREE.Vector3() };

function setForm(f) {
  pl.form = f;
  humanMesh.visible = f === 'human'; wolfGroup.visible = f === 'wolf'; drac.mesh.visible = f === 'drac';
  if (f !== 'wolf') pl.rageOn = false;
}
function startRage() { if (pl.rage < 25) return; if (pl.form !== 'wolf') setForm('wolf'); pl.rageOn = true; pl.shake = 0.35; }
function clawSlash() {
  if (pl.form !== 'wolf') return;
  pl.slash = 0.25; slashArc.material.opacity = 0.95;
  cells.forEach((c) => { if (!c.smashed && playerGroup.position.distanceTo(c.doorPos) < 3.4) { smashCell(c); pl.shake = 0.45; pl.rage = Math.min(100, pl.rage + 15); } });
}

// ---- prisoners & guards
const prisoners = [];
cells.forEach((c) => { const m = createCharacterMesh('prisoner',c.id); m.position.copy(c.inside); scene.add(m); prisoners.push({ mesh: m, home: c, target: c.inside.clone(), wait: Math.random() * 2, escaped: false }); });

const guards = [];
function spawnGuard(start, assigned) {
  const m = createCharacterMesh('guard',guards.length+2); m.position.copy(start);
  const cg = new THREE.CircleGeometry(7.2,24,Math.PI/2-.45,.9);cg.rotateX(Math.PI/2);
  const cone = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite:false }));
  cone.position.y = 0.018; m.add(cone); scene.add(m);
  const x = assigned[0].side === 'left' ? -5 : 5;
  guards.push({ mesh: m, cone, assigned, queue: [], cur: null, timer: 0, pi: 0, frozen: 0, pts: [new THREE.Vector3(x, 0, -14), new THREE.Vector3(x, 0, 6)] });
}
spawnGuard(new THREE.Vector3(-5, 0, -14), cells.filter((c) => c.side === 'left'));
spawnGuard(new THREE.Vector3(5, 0, 6), cells.filter((c) => c.side === 'right'));
buildActorBatches();buildContacts();
const sched = { lock: true };
function setSchedule(lock) { sched.lock = lock; guards.forEach((g) => { g.queue = g.assigned.filter((c) => !c.smashed).map((cell) => ({ cell, lock })); }); }

// ---- input
const keys = {};
const keyboardHeld=new Set(),pointerHeld=new Map();
const toggleCodes=new Set(['KeyQ','KeyV','KeyR','KeyF','KeyC','KeyT','KeyY','ShiftLeft','ShiftRight','KeyE','Space']);
function syncKey(code){keys[code]=keyboardHeld.has(code)||[...pointerHeld.values()].includes(code);}
function activate(code){
  if (code === 'KeyQ') setForm(pl.form === 'wolf' ? 'human' : 'wolf');
  if (code === 'KeyV') setForm(pl.form === 'drac' ? 'human' : 'drac');
  if (code === 'KeyR') startRage();
  if (code === 'KeyF') clawSlash();
  if (code === 'KeyC') pl.crouch = !pl.crouch;
  if (code === 'KeyT') setSchedule(!sched.lock);
  if (code === 'KeyY') resetAll();
  if (pl.form === 'drac') {
    if ((code === 'ShiftLeft' || code === 'ShiftRight') && drac.triggerMistDash()) {
      const f = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerGroup.rotation.y); pl.mistV.copy(f);
    }
    if (code === 'KeyE') { const hit = drac.triggerHypnosis(guards.map((g) => g.mesh)); hit.forEach((m) => { const g = guards.find((x) => x.mesh === m); if (g) g.frozen = 5; }); }
    if (code === 'Space' && pl.y <= 0.01) pl.vy = 7.5;
  }
}
addEventListener('keydown',e=>{
  if(e.target.closest?.('input,textarea,select')||(e.code==='Space'&&e.target.closest?.('button,summary')))return;
  if(!['KeyW','KeyA','KeyS','KeyD',...toggleCodes].includes(e.code))return;
  const was=!!keys[e.code];keyboardHeld.add(e.code);syncKey(e.code);
  if(!was||(e.repeat&&!['KeyQ','KeyV','KeyC','KeyT','KeyY'].includes(e.code)))activate(e.code);
  if(e.code==='Space')e.preventDefault();
});
addEventListener('keyup',e=>{keyboardHeld.delete(e.code);syncKey(e.code);});
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)clawSlash();});
function clearKeys(){keyboardHeld.clear();pointerHeld.clear();for(const code in keys)keys[code]=false;}
addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys();});
for(const b of document.querySelectorAll('[data-code]')){
  const code=b.dataset.code,hold=['KeyW','KeyA','KeyS','KeyD','Space'].includes(code);
  if(hold){
    b.addEventListener('pointerdown',e=>{e.preventDefault();if(!e.isPrimary&&e.pointerType==='mouse')return;const was=!!keys[code];pointerHeld.set(e.pointerId,code);b.setPointerCapture(e.pointerId);syncKey(code);if(!was)activate(code);});
    const release=e=>{pointerHeld.delete(e.pointerId);syncKey(code);};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,release);
    b.addEventListener('click',e=>{if(e.detail===0)activate(code);});
  }else b.addEventListener('click',()=>activate(code));
}

function resetAll() {
  cells.forEach((c) => { /* smashed bars are gone; reload for a fresh block */ });
  location.reload();
}

const actionButtons=Object.fromEntries([...document.querySelectorAll('[data-code]')].map(b=>[b.dataset.code,b]));
function markAction(code,on){const b=actionButtons[code],v=String(on);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);}
const formBadge = $('form-badge'), schedBadge = $('schedule-badge'), alertBadge = $('alert-badge');
const promptEl = $('prompt');
const clock = new THREE.Clock();
let escapedN = 0;
const tmp = new THREE.Vector3();

function updateActors(dt){
  dracLimbs.visible=pl.form==='drac'&&!drac.state.isMistDashing;
  const worldPos=new THREE.Vector3();
  camera.updateMatrixWorld();actorFrustum.setFromProjectionMatrix(actorVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const a of actors){
    const root=a.root;root.getWorldPosition(worldPos);
    let visible=true;for(let n=root;n;n=n.parent)if(!n.visible){visible=false;break;}
    const distance=a.initialized?Math.hypot(worldPos.x-a.last.x,worldPos.z-a.last.z):0;
    a.last.copy(worldPos);a.initialized=true;
    const speed=dt>0?Math.min(distance/dt,12):0,amount=clamp(speed/3,0,1),blend=dt?1-Math.exp(-13*dt):1;
    if(distance>.0001&&dt>0)a.phase=(a.phase+distance*(a.wolf?4.4:5.6))%(Math.PI*2);
    const crouch=root===humanMesh&&pl.crouch;
    const stance=a.wolf?1.02:crouch?.60:.90;
    a.hip.position.y=THREE.MathUtils.lerp(a.hip.position.y,stance,blend);
    a.torso.rotation.x=THREE.MathUtils.lerp(a.torso.rotation.x,a.wolf?.26+amount*.16:crouch?.36:Math.min(.12,speed*.018),blend);
    for(let i=0;i<2;i++){
      const side=i===0?-1:1,wave=Math.sin(a.phase+i*Math.PI),lift=Math.max(0,-wave);
      const {thigh,shin,ankle}=a.legs[i],{upper,fore}=a.arms[i];
      const l1=a.wolf?.43:.40,l2=a.wolf?.34:.365,hipOffset=a.wolf?.13:.056;
      const dz=wave*amount*(a.wolf?.30:crouch?.13:.20)+(crouch?.07:0),dy=(a.wolf?.138:.068)+lift*amount*(a.wolf?.15:.09)-(a.hip.position.y-hipOffset);
      const r=clamp(Math.hypot(dz,dy),Math.abs(l1-l2)+.005,l1+l2-.002);
      thigh.rotation.x=Math.atan2(-dz,-dy)-Math.acos(clamp((l1*l1+r*r-l2*l2)/(2*l1*r),-1,1));
      shin.rotation.x=Math.acos(clamp((r*r-l1*l1-l2*l2)/(2*l1*l2),-1,1));
      ankle.rotation.x=-(thigh.rotation.x+shin.rotation.x);
      const slash=a.wolf&&pl.slash>0?Math.sin(Math.PI*clamp(pl.slash/.25,0,1)):0;
      const gliding=root===dracLimbs&&drac.state.isGliding;
      if(gliding){thigh.rotation.x=-.25;shin.rotation.x=.45;ankle.rotation.x=-.2;}
      upper.rotation.x=THREE.MathUtils.lerp(upper.rotation.x,-wave*amount*(a.wolf?.65:.38)-slash*1.3,blend);
      upper.rotation.z=gliding?side*.85:a.wolf?side*(.18+slash*.42):side*.11;
      fore.rotation.x=THREE.MathUtils.lerp(fore.rotation.x,(a.wolf?-.38:-.13)-lift*amount*.26-slash*.5,blend);
    }
    a.head.rotation.y=reduced.matches?0:Math.sin(a.phase*.5)*amount*.035;
    a.shadow.position.x=worldPos.x;a.shadow.position.z=worldPos.z;
    a.shadow.scale.set(visible?(a.wolf?1.4:.95):0,visible?(a.wolf?1.15:.85):0,1);
    if(a.root===dracLimbs&&pl.y>.05)a.shadow.scale.multiplyScalar(1/(1+pl.y));
    root.updateWorldMatrix(true,true);actorSphere.center.copy(worldPos);actorSphere.center.y+=1;
    root.userData.inView=visible&&(high||actorFrustum.intersectsSphere(actorSphere));
  }
  wolfTail.rotation.z=reduced.matches?0:Math.sin(wolfRig.phase)*.15;
  wolfTailTip.rotation.x=reduced.matches?0:Math.sin(wolfRig.phase+.7)*.13;
  wolfGroup.updateWorldMatrix(true,true);
  updateContacts();
  for(const [,parts] of actorParts){
    let count=0;for(const {o,root,color} of parts){if(!root.userData.inView)continue;parts.inst.setMatrixAt(count,o.matrixWorld);parts.inst.setColorAt(count++,color);}
    parts.inst.count=count;parts.inst.instanceMatrix.needsUpdate=true;parts.inst.instanceColor.needsUpdate=true;
  }
}
function step(dt) {
  // rage & blood
  if (pl.rageOn) { pl.rage = Math.max(0, pl.rage - 16 * dt); rageLight.intensity = 3.5 + Math.sin(performance.now() * 0.02) * 1.2; if (pl.rage <= 0) pl.rageOn = false; }
  else { pl.rage = Math.min(100, pl.rage + 6 * dt); rageLight.intensity = pl.form === 'wolf' ? 1 : 0; }
  $('rage-val').textContent = Math.round(pl.rage) + '%'; $('rage-fill').style.width = pl.rage + '%';
  formBadge.textContent = pl.form === 'drac' ? 'FORM: AFRO DRAC' : pl.rageOn ? 'FORM: LUNAR RAGE!' : pl.form === 'wolf' ? 'FORM: WEREWOLF' : 'FORM: HUMAN';
  formBadge.style.color = pl.form === 'wolf' ? '#f43f5e' : pl.form === 'drac' ? '#d946ef' : '#38bdf8';
  schedBadge.textContent = sched.lock ? 'LOCKDOWN' : 'YARD UNLOCK';
  for(const [code,on] of [['KeyQ',pl.form==='wolf'],['KeyV',pl.form==='drac'],['KeyR',pl.rageOn],['KeyC',pl.crouch],['KeyT',sched.lock]])markAction(code,on);

  // movement
  const fwd = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), rt = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const moving = fwd !== 0 || rt !== 0;
  const airborne = pl.y > 0.05;
  let mult = 1, invuln = false;
  if (pl.form === 'drac') {
    const st = drac.update(dt, moving, airborne && keys.Space);
    mult = st.speedMultiplier; invuln = st.isInvulnerable;
    $('blood-val').textContent = st.bloodEnergy + '%'; $('blood-fill').style.width = st.bloodEnergy + '%';
    // jump + cape glide (holding Space while falling)
    const g = (pl.vy < 0 && keys.Space) ? 22 * st.gravityMultiplier : 22;
    pl.vy -= g * dt; pl.y += pl.vy * dt;
    if (pl.y <= 0) { pl.y = 0; pl.vy = 0; }
    playerGroup.position.y = pl.y;
  } else { drac.update(dt, false, false); pl.y = 0; pl.vy = 0; playerGroup.position.y = 0; $('blood-val').textContent = Math.round(drac.state.bloodEnergy) + '%'; $('blood-fill').style.width = drac.state.bloodEnergy + '%'; }
  const base = pl.rageOn ? 10.5 : pl.form === 'wolf' ? 7.8 : pl.form === 'drac' ? 6 : 5;
  const speed = (pl.crouch && pl.form === 'human' ? 2.6 : base) * mult;
  if (drac.state.isMistDashing && !moving) playerGroup.position.addScaledVector(pl.mistV, speed * dt);
  else if (moving) {
    tmp.set(rt, 0, -fwd).normalize();
    playerGroup.position.addScaledVector(tmp, speed * dt);
    playerGroup.rotation.y = Math.atan2(tmp.x, tmp.z);
  }
  playerGroup.position.x = THREE.MathUtils.clamp(playerGroup.position.x, -12.8, 12.8);
  playerGroup.position.z = THREE.MathUtils.clamp(playerGroup.position.z, -20.5, 12.5);
  // Crouch is now a joint pose, not a vertical squash; speed and detection remain unchanged.
  if (pl.slash > 0) { pl.slash -= dt; slashArc.rotation.z += dt * 18; if (pl.slash <= 0) slashArc.material.opacity = 0; }

  // prompt
  const near = cells.find((c) => !c.smashed && c.locked && playerGroup.position.distanceTo(c.doorPos) < 3.4);
  if (near) {
    promptEl.style.display = 'block';
    promptEl.textContent = pl.form === 'wolf' ? 'Claw / F to smash Cell #' + near.id : 'Wolf / Q to transform near Cell #' + near.id;
  } else promptEl.style.display = 'none';

  // doors & shards
  cells.forEach((c) => { if (!c.smashed) c.door.position.z = THREE.MathUtils.lerp(c.door.position.z, c.locked ? c.closedZ : c.openZ, Math.min(1, 6 * dt)); });
  for (let i = shattered.length - 1; i >= 0; i--) {
    const b = shattered[i]; b.life -= dt; b.vel.y -= 18 * dt;
    b.mesh.position.addScaledVector(b.vel, dt); b.mesh.rotation.x += b.rot.x * dt; b.mesh.rotation.z += b.rot.z * dt;
    if (b.mesh.position.y < 0.1) { b.mesh.position.y = 0.1; b.vel.multiplyScalar(0.5); }
    if (b.life <= 0) { scene.remove(b.mesh); shattered.splice(i, 1); }
  }

  // guards
  let spotted = false;
  guards.forEach((g) => {
    if (g.frozen > 0) {
      g.frozen -= dt; g.cone.material.color.setHex(0xd946ef); g.cone.material.opacity = 0.3; return; // hypnotised: no move, no sight
    }
    if (g.timer > 0) { g.timer -= dt; if (g.timer <= 0 && g.cur) { setCellLock(g.cur.cell, g.cur.lock); g.cur = null; } }
    else if (g.queue.length || g.cur) {
      if (!g.cur) g.cur = g.queue.shift();
      const to = tmp.subVectors(g.cur.cell.panelPos, g.mesh.position);
      if (to.length() > 0.35) { to.normalize(); g.mesh.position.addScaledVector(to, 3.6 * dt); g.mesh.rotation.y = Math.atan2(to.x, to.z); } else g.timer = 0.5;
    } else {
      const to = tmp.subVectors(g.pts[g.pi], g.mesh.position);
      if (to.length() > 0.4) { to.normalize(); g.mesh.position.addScaledVector(to, 2.6 * dt); g.mesh.rotation.y = Math.atan2(to.x, to.z); } else g.pi = (g.pi + 1) % 2;
    }
    const f = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.mesh.rotation.y);
    const tp = new THREE.Vector3().subVectors(playerGroup.position, g.mesh.position);
    const range = pl.form === 'wolf' ? 9.5 : pl.crouch && pl.form === 'human' ? 4 : 7.2;
    g.cone.scale.set(range/7.2,1,range/7.2);
    if (!invuln && tp.length() < range && f.angleTo(tp.normalize()) < 0.45) { spotted = true; g.cone.material.color.setHex(0xff2244); g.cone.material.opacity = 0.35; }
    else { g.cone.material.color.setHex(0xfacc15); g.cone.material.opacity = 0.16; }
  });
  alertBadge.textContent = spotted ? 'ALARM: SPOTTED!' : 'UNDETECTED';
  alertBadge.className = 'badge ' + (spotted ? 'bad' : 'ok');

  // prisoners riot
  prisoners.forEach((p) => {
    if (p.escaped) return;
    if (p.home.smashed) {
      p.target.set(0, 0, -22);
      const to = tmp.subVectors(p.target, p.mesh.position);
      if (to.length() > 0.6) { to.normalize(); p.mesh.position.addScaledVector(to, 5.2 * dt); p.mesh.rotation.y = Math.atan2(to.x, to.z); }
      else { p.escaped = true; p.mesh.visible = false; escapedN++; $('esc-n').textContent = escapedN; }
    } else if (!p.home.locked) {
      const to = tmp.subVectors(p.target, p.mesh.position);
      if (to.length() > 0.4) { to.normalize(); p.mesh.position.addScaledVector(to, 2.5 * dt); p.mesh.rotation.y = Math.atan2(to.x, to.z); }
      else { p.wait -= dt; if (p.wait <= 0) { p.target.set((Math.random() - 0.5) * 9, 0, -14 + Math.random() * 20); p.wait = 1.5 + Math.random() * 2; } }
    }
  });

  // camera
  let sx = 0, sy = 0;
  if (pl.shake > 0) { pl.shake -= dt; sx = (Math.random() - 0.5) * 0.4; sy = (Math.random() - 0.5) * 0.4; }
  if(reduced.matches){sx=0;sy=0;}
  camera.position.lerp(new THREE.Vector3(playerGroup.position.x*.80+sx,5.8+sy,playerGroup.position.z+7.3),reduced.matches?1:Math.min(1,8*dt));
  camera.lookAt(playerGroup.position.x*.88,1.05,playerGroup.position.z-1.6);
  updateActors(dt);
}
function animate() { requestAnimationFrame(animate); step(Math.min(clock.getDelta(), 0.05)); renderer.render(scene, camera); }
resize();new ResizeObserver(resize).observe(stage);addEventListener('resize',resize);
window.PW = { pl, cells, guards, prisoners, drac, setForm, clawSlash, startRage, step, playerGroup, get escaped() { return escapedN; } };
animate();

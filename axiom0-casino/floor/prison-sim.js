// Original Blueback prison-block simulation, with a presentation-only cutaway.
// Existing fictional schedule, six cell locks, AI, roster and player rules follow.
import * as THREE from './three.module.js';
import { cells as storeCells, inmate } from './underground-store.js';
let yourCase = null; const me = inmate(); // you, if Judge Howard sent you here

const params = new URLSearchParams(location.search);
const isJail=params.get('facility')==='jail';
if(isJail){document.title='Blueback · Simulated municipal jail';document.querySelector('#hud h1').textContent='Municipal jail simulation';}
const high = params.get('quality') === 'high';
const coarse = matchMedia('(pointer: coarse)').matches;
const low = params.get('quality') === 'low' || (coarse && !high);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.getElementById('prison-stage');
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
renderer.domElement.setAttribute('aria-label','Rendered prison block with six cells and a central dayroom');
function resize(){
  const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
  camera.aspect=w/h;
  // Preserve a useful horizontal view instead of cropping the hall on a portrait phone.
  camera.fov=THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI*31/180)*Math.max(1,1.1/camera.aspect))),62,86);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.4,Math.sqrt(1920*1080/(w*h))));
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
}
const hemi=new THREE.HemisphereLight(0xe7f0ed,0x706858,high?1.1:2.0);scene.add(hemi);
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
// Original soft pillow: a closed, rounded-rectangle cloth loft, not a hard box.
// Local coordinates are normalized to the old prop envelope; the bedding
// material and room batch are unchanged. A flat underside seats on the mattress.
function pillowLoft(segments){
  const rings=[[-.5,.68],[-.34,.90],[-.02,1],[.28,.86],[.46,.45]];
  const pos=[],indices=[];
  const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.55);
  for(const [y,r] of rings)for(let j=0;j<segments;j++){
    const a=j*Math.PI*2/segments;
    pos.push(.5*r*curve(Math.cos(a)),y,.5*r*curve(Math.sin(a)));
  }
  const bottom=pos.length/3;pos.push(0,-.5,0);
  const top=pos.length/3;pos.push(0,.5,0);
  for(let j=0;j<segments;j++){
    const k=(j+1)%segments;
    indices.push(bottom,j,k);
    for(let i=0;i<rings.length-1;i++){
      const a=i*segments+j,b=a+segments,c=i*segments+k,d=c+segments;
      indices.push(a,b,c,c,b,d);
    }
    const last=(rings.length-1)*segments;
    indices.push(top,last+k,last+j);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}
const pillowGeo=pillowLoft(high?24:low?16:20);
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
// Cutaway retains original gameplay footprints and height, with finished wall edges.
// Tessellated top samples the authored light field spatially; one material batch.
const floorTop=new THREE.PlaneGeometry(28,34,low?14:28,low?17:34);
batch(floorTop,floorMat,0,.001,-4,1,1,1,-Math.PI/2);floorTop.dispose();
box(dark,0,-.26,-4,28,.5,34);
box(concreteMat,0,2.5,-21,28,5,.6);
for(const x of [-14,14]){
  box(concreteMat,x,2.5,-4,.6,5,34);
  box(enamel,x*.976,.64,-4,.10,1.28,33.5);
  box(trim,x*.974,1.30,-4,.15,.07,33.5);
  box(dark,x,4.99,-4,.76,.16,34);
  for(const z of [-17,-8,1,10])box(dark,x*.972,2.5,z,.26,5,.46);
}
box(enamel,0,.64,-20.65,27.4,1.28,.1);box(dark,0,5.01,-21,28.3,.18,.73);
for(const x of [-8.7,-3,3,8.7])box(dark,x,2.5,-20.55,.38,5,.27);
for(const x of [-5.8,5.8]){
  box(dark,x,3.52,-20.58,3.80,.82,.14);box(blue,x,3.52,-20.48,3.55,.66,.06);
  for(const dx of [-1.21,-.40,.40,1.21])box(trim,x+dx,3.52,-20.40,.06,.71,.08);
  box(trim,x,3.52,-20.40,3.68,.07,.08);
}
box(dark,0,3.65,-20.60,2.1,.78,.14);box(steel,0,3.65,-20.49,1.94,.65,.08);for(let i=0;i<5;i++)box(black,0,3.40+i*.12,-20.42,1.80,.044,.045);
for(const x of [-8.1,8.1]){box(yellow,x,.005,-4,.065,.011,32);box(dark,x+(x>0?.18:-.18),.012,-4,.10,.025,32);}
for(const z of fixtureZ){
  // Supported light housings along each cell facade; no opaque roof over the camera.
  for(const side of [-1,1]){
    const x=side*7.9;box(dark,x,4.42,z,.65,.22,2.10);box(lampMat,x-side*.10,4.27,z,.43,.08,1.82);box(trim,x-side*.06,4.47,z,.72,.08,2.22);
  }
}
for(const x of [-7.7,7.7])box(steel,x,4.66,-4,.07,.07,31);
box(steel,0,.79,-4,3.2,.13,6.0,'dayroom');box(trim,0,.715,-4,3.10,.09,5.90,'dayroom');
for(const x of [-1.32,1.32])for(const z of [-6.5,-1.5])box(dark,x,.35,z,.13,.7,.13,'dayroom');
for(const x of [-2.05,2.05]){
  box(steel,x,.46,-4,.48,.14,5.3,'dayroom');
  for(const z of [-6.2,-1.8])box(dark,x,.23,z,.13,.46,.14,'dayroom');
}
contact(0,-4,7.1,7.5);
const cells=[],cellRowsZ=[-13,-4,5];
const doorMaterial=high?new THREE.MeshStandardMaterial({color:0x899394,metalness:.72,roughness:.34}):new THREE.MeshLambertMaterial({color:0x929c9b});
function barDoor(){
  const group=new THREE.Group(),parts=[];
  for(let b=-1.4;b<=1.401;b+=.35)parts.push([cylGeo,0,1.9,b,.042,3.8,.042]);
  for(const y of [.12,1.24,3.75])parts.push([boxGeo,0,y,0,.20,.13,3.2]);
  for(const z of [-1.54,1.54])parts.push([boxGeo,0,1.9,z,.19,3.82,.13]);
  for(const geo of [boxGeo,cylGeo]){
    const shapes=parts.filter(a=>a[0]===geo),inst=new THREE.InstancedMesh(geo,doorMaterial,shapes.length);
    shapes.forEach(([,x,y,z,w,h,d],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);});
    inst.computeBoundingSphere();if(high){inst.castShadow=true;inst.receiveShadow=true;}group.add(inst);
  }return group;
}
function cellPlaque(id,x,z,isLeft){
  const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#263437';g.fillRect(0,0,128,64);g.strokeStyle='#a4b2ab';g.lineWidth=3;g.strokeRect(3,3,122,58);g.fillStyle='#f0e8d8';g.font='bold 28px sans-serif';g.textAlign='center';g.fillText('CELL '+String(id).padStart(2,'0'),64,42);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.92,.46),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));m.position.set(x,3.72,z);m.rotation.y=isLeft?Math.PI/2:-Math.PI/2;scene.add(m);
}
function buildPrisonCell(id,side,zCenter){
  const isLeft=side==='left',sgn=isLeft?1:-1,cellCenterX=isLeft?-11:11,frontX=isLeft?-8.2:8.2,cellWidth=5.6,cellDepth=6.8,zone='cell'+id;
  for(const zOff of [-cellDepth/2,cellDepth/2]){
    const z=zCenter+zOff;box(concreteMat,cellCenterX,2.1,z,cellWidth,4.2,.35,zone);
    box(enamel,cellCenterX,.64,z+Math.sign(-zOff)*.18,cellWidth,1.28,.04,zone);
    box(trim,cellCenterX,4.20,z,cellWidth,.12,.48,zone);
  }
  const bx=cellCenterX-sgn*1.6,bz=zCenter-1.6;
  // Original bunk footprint; raised steel frame, mattress, blanket and pillow.
  for(const x of [bx-.60,bx+.60])for(const z of [bz-1.15,bz+1.15])box(dark,x,.26,z,.11,.52,.11,zone);
  box(steel,bx,.52,bz,1.4,.15,2.6,zone);box(fabric,bx,.65,bz,1.30,.18,2.46,zone);
  box(bedding,bx,.758,bz+.46,1.32,.055,1.43,zone);batch(pillowGeo,fabric,bx,.80,bz-.91,1.02,.17,.46,0,0,0,zone);
  box(dark,bx,.91,bz-1.26,1.42,.58,.08,zone);
  contact(bx,bz,2.15,3.25);
  // Small wall wash basin and book shelf, no collision/gameplay changes.
  const wx=cellCenterX-sgn*2.05,wz=zCenter+2.15;
  box(steel,wx,.83,wz,.68,.23,.78,zone);box(dark,wx,.955,wz,.50,.04,.57,zone);
  tube(trim,wx-sgn*.27,1.11,wz,.025,.26,0,0,zone);tube(trim,wx-sgn*.18,1.23,wz,.022,.20,0,Math.PI/2,zone);
  box(steel,wx,1.42,zCenter+.95,.60,.09,1.25,zone);
  // The original shelf is 350 mm clear of the outer wall. Seat its underside on
  // two wall-mounted steel brackets; keep the shelf footprint and existing batch.
  for(const z of [zCenter+.95-.44,zCenter+.95+.44]){
    box(steel,wx-sgn*.64,1.21,z,.04,.35,.10,zone);
    box(steel,wx-sgn*.21,1.35,z,.88,.05,.08,zone);
    const span=.75,rise=.22;
    batch(boxGeo,steel,wx-sgn*.255,1.22,z,Math.hypot(span,rise),.042,.065,
      0,0,Math.atan2(rise,sgn*span),zone);
  }
  box(concreteMat,frontX,2.1,zCenter-1.7,.35,4.2,3.4,zone);
  box(enamel,frontX+sgn*.19,.66,zCenter-1.7,.04,1.32,3.37,zone);
  box(dark,frontX,4.13,zCenter+.0,.45,.22,6.8,zone);
  for(const z of [zCenter-.03,zCenter+3.3])box(steel,frontX,1.97,z,.43,3.94,.17,zone);
  box(dark,frontX,.026,zCenter+1.6,.46,.052,3.42,zone);
  const doorGroup=barDoor(),closedZ=zCenter+1.6,openZ=zCenter-1.5;doorGroup.position.set(frontX,0,closedZ);scene.add(doorGroup);
  cellPlaque(id,frontX+sgn*.20,zCenter-1.75,isLeft);
  box(black,frontX+sgn*.31,3.96,zCenter+1.6,.21,.27,.37,zone);
  const statusMat=new THREE.MeshBasicMaterial({color:0xff2244,toneMapped:false});
  const statusBulb=new THREE.Mesh(sphereGeo,statusMat);statusBulb.scale.set(.095,.12,.12);statusBulb.position.set(frontX+sgn*.44,3.96,zCenter+1.6);scene.add(statusBulb);
  const guardPanelPos=new THREE.Vector3(frontX+sgn*1.5,0,zCenter+1.6),cellInteriorPos=new THREE.Vector3(cellCenterX,0,zCenter),cellExitPos=new THREE.Vector3(frontX+sgn*2.2,0,zCenter+1.6);
  const cellObj={id,side,locked:true,doorGroup,closedZ,openZ,statusMat,guardPanelPos,cellInteriorPos,cellExitPos};
  cells.push(cellObj);return cellObj;
}
let cellCounter=1;
cellRowsZ.forEach(z=>{buildPrisonCell(cellCounter++,'left',z);buildPrisonCell(cellCounter++,'right',z);});
flush();pillowGeo.dispose();
function setCellLock(cell,shouldLock){cell.locked=shouldLock;cell.statusMat.color.setHex(shouldLock?0xff2244:0x22c55e);}

// Original articulated human silhouettes. Instanced components share geometry and
// per-instance colors; root transforms remain exactly the existing simulation roots.
const actors=[],actorParts=new Map(),actorFrustum=new THREE.Frustum(),actorVP=new THREE.Matrix4(),actorSphere=new THREE.Sphere(new THREE.Vector3(),1.35);
const actorMat=high?new THREE.MeshStandardMaterial({color:0xffffff,roughness:.77}):new THREE.MeshLambertMaterial({color:0xffffff});
const tapered=new THREE.CylinderGeometry(.77,1,1,high?12:8);
const headGeo=new THREE.SphereGeometry(1,high?20:12,high?14:9);
function part(parent,geo,color,x,y,z,w,h,d){
  const o=new THREE.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);
  let root=parent;while(root.parent)root=root.parent;
  if(!actorParts.has(geo))actorParts.set(geo,[]);actorParts.get(geo).push({o,root,color:new THREE.Color(color)});return o;
}
function pivot(parent,x,y,z){const o=new THREE.Object3D();o.position.set(x,y,z);parent.add(o);return o;}
function createCharacterMesh(role,id=0){
  const root=new THREE.Group(),hip=pivot(root,0,.90,0),torso=pivot(hip,0,0,0);
  const uniform=role==='guard'?0x34445b:role==='player'?0x3c6b57:0xaf6037, pants=role==='guard'?0x26333d:role==='player'?0x364b48:0x965230;
  const skin=[0xa47755,0x67442e,0xb78b67,0x83583e,0xca9a76,0x73543f][id%6],hair=[0x382c26,0x2d2522,0x5d4c3d][id%3];
  part(torso,sphereGeo,pants,0,.0,0,.225,.16,.147);
  part(torso,tapered,uniform,0,.30,0,.28,.53,.175);
  part(torso,sphereGeo,uniform,0,.47,0,.257,.115,.167);
  part(torso,boxGeo,0x313638,0,.015,0,.43,.068,.28);
  part(torso,cylGeo,skin,0,.61,0,.074,.13,.074);
  const head=pivot(torso,0,.78,0);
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
  for(const [geo,parts] of actorParts){
    const inst=new THREE.InstancedMesh(geo,actorMat,parts.length);inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);inst.frustumCulled=false;if(high)inst.castShadow=true;
    parts.forEach(({color},i)=>inst.setColorAt(i,color));scene.add(inst);parts.inst=inst;
  }
}
function animateActors(dt,crouching){
  for(const a of actors){
    const root=a.root,d=a.initialized?root.position.distanceTo(a.last):0;a.last.copy(root.position);a.initialized=true;
    const speed=dt>0?d/dt:0,amount=clamp(speed/2.5,0,1),crouch=root===playerMesh&&crouching;
    const stance=crouch?.59:.90,blend=dt?1-Math.exp(-12*dt):1;
    a.hip.position.y=THREE.MathUtils.lerp(a.hip.position.y,stance,blend);
    a.torso.rotation.x=THREE.MathUtils.lerp(a.torso.rotation.x,crouch?.36:Math.min(.12,speed*.018),blend);
    if(d>.0001)a.phase=(a.phase+d*5.6)%(Math.PI*2);
    for(let i=0;i<2;i++){
      const wave=Math.sin(a.phase+i*Math.PI),lift=Math.max(0,-wave);
      const {thigh,shin,ankle}=a.legs[i],{upper,fore}=a.arms[i];
      // Analytic two-segment leg pose: foot target lifts in the swing half,
      // sole stays level. Visual gait only, not collision or physics.
      const dz=wave*amount*(crouch?.13:.20)+(crouch?.08:0),dy=.068+lift*amount*(crouch?.045:.09)-(a.hip.position.y-.056);
      const l1=.40,l2=.365,r=clamp(Math.hypot(dz,dy),Math.abs(l1-l2)+.005,l1+l2-.002);
      thigh.rotation.x=Math.atan2(-dz,-dy)-Math.acos(clamp((l1*l1+r*r-l2*l2)/(2*l1*r),-1,1));
      shin.rotation.x=Math.acos(clamp((r*r-l1*l1-l2*l2)/(2*l1*l2),-1,1));
      ankle.rotation.x=-(thigh.rotation.x+shin.rotation.x);
      upper.rotation.x=THREE.MathUtils.lerp(upper.rotation.x,-wave*amount*.38+(crouch?-.26:0),blend);
      fore.rotation.x=THREE.MathUtils.lerp(fore.rotation.x,-.13-lift*amount*.26,blend);
    }
    a.head.rotation.y=reduced.matches?0:Math.sin(a.phase*.5)*amount*.035;
    a.shadow.position.x=root.position.x;a.shadow.position.z=root.position.z;
  }
  updateContacts();
  camera.updateMatrixWorld();actorFrustum.setFromProjectionMatrix(actorVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const a of actors){a.root.updateWorldMatrix(true,true);actorSphere.center.copy(a.root.position);actorSphere.center.y+=.9;a.root.userData.inView=high||actorFrustum.intersectsSphere(actorSphere);}
  // Only submit figures in the current camera frustum on normal/low tiers.
  // High tier retains off-screen shadow casters.
  for(const [,parts] of actorParts){let count=0;for(const {o,root,color} of parts){if(!root.userData.inView)continue;parts.inst.setMatrixAt(count,o.matrixWorld);parts.inst.setColorAt(count++,color);}parts.inst.count=count;parts.inst.instanceMatrix.needsUpdate=true;parts.inst.instanceColor.needsUpdate=true;}
}
const prisoners=[];
    // Spawn 1 prisoner per cell
    cells.forEach((cell) => {
      const mesh = createCharacterMesh('prisoner',cell.id);
      mesh.position.copy(cell.cellInteriorPos);
      scene.add(mesh);

      prisoners.push({
        mesh,
        homeCell: cell,
        targetPos: cell.cellInteriorPos.clone(),
        waitTimer: Math.random() * 2.5,
        speed: 2.3 + Math.random() * 0.6
      });
    });

    // Name the prisoners from the shared justice store (what the courtroom sentenced) and list them on the board.
    {
      const all = storeCells()[isJail?'jail':'prison'].filter(Boolean), held = all, board = document.createElement('div'); board.id = 'inmate-board';
      const ttl = document.createElement('b'); ttl.textContent = (isJail?'SIMULATED MUNICIPAL JAIL':'PRISON')+' ROSTER'; board.append(ttl);if(isJail){const back=document.createElement('a');back.href='/courtroom?municipal=';back.textContent='Return to municipal docket';board.append(back,document.createElement('br'));}
      const mine = all.find((o) => o.you);
      if (me && !isJail) {
        const row = document.createElement('div'); row.textContent = `You (prison cell ${mine?.cell ?? 1}): ${me.charge} · ${me.term}`; board.append(row);
        const d = document.createElement('details'), s = document.createElement('summary'), t = document.createElement('div'), line = (text) => { const p = document.createElement('p'); p.textContent = text; t.append(p); }, link = (href, text) => { const a = document.createElement('a'); a.href = href; a.textContent = text; t.append(a); };
        d.id = 'your-case'; t.id = 'your-case-text'; s.textContent = 'Your case'; line(`Case ${me.id}: guilty of ${me.charge[0].toLowerCase() + me.charge.slice(1)}.`); line(`Judge Howard gave you ${me.term}. You are in cell 1 until the guards unlock it.`); link('/court-3d', 'Play ball in the yard'); link('/courtroom', 'Go back to court. Win your next case and you walk.'); d.append(s, t); d.open = true; yourCase = d; document.getElementById('panels').prepend(d);
      }
      held.forEach((o, i) => {
        const row = document.createElement('div'); row.textContent = `Cell ${o.cell}: ${o.name} · ${o.offence.name} · ${o.daysLeft} days left`+(o.municipalCaseId?' · '+o.municipalCaseId+' · SIM':''); board.append(row);if(i>=prisoners.length)return;
        const c = document.createElement('canvas'); c.width = 256; c.height = 48; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#ffd9a0'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText(o.name, 128, 32);
        const labelMap=new THREE.CanvasTexture(c);labelMap.colorSpace=THREE.SRGBColorSpace;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelMap, transparent: true })); sp.scale.set(2.4, 0.45, 1); sp.position.y = 2.2; prisoners[i].mesh.add(sp);
      });
      document.getElementById('roster').append(board);
    }
    function pickNextPrisonerTarget(p) {
      if (p.homeCell.locked) {
        // Stay inside home cell and pace near bunk or bars
        p.targetPos.set(
          p.homeCell.cellInteriorPos.x + (Math.random() - 0.5) * 2.6,
          0,
          p.homeCell.cellInteriorPos.z + (Math.random() - 0.5) * 3.6
        );
      } else {
        // Cell is unlocked: roam dayroom, yard area, or gather near central table
        const roamSpots = [
          new THREE.Vector3((Math.random() - 0.5) * 9, 0, -14 + Math.random() * 22),
          new THREE.Vector3(p.homeCell.side === 'left' ? -3.2 : 3.2, 0, -4 + (Math.random() - 0.5) * 6),
          p.homeCell.cellExitPos.clone()
        ];
        p.targetPos.copy(roamSpots[Math.floor(Math.random() * roamSpots.length)]);
      }
    }

    // ==========================================
    // 4. GUARD AI (PATROLS & LOCKS / UNLOCKS CELLS)
    // ==========================================
const visionConeMat = new THREE.MeshBasicMaterial({
  color:0xfacc15,transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
});
const guards=[];
function spawnGuard(name,startPos,assignedCells){
  const gMesh=createCharacterMesh('guard',guards.length+2);gMesh.position.copy(startPos);
  // Flat, readable game detection indicator (not physical light). Original AI unchanged.
  const positions=[0,.025,0],indices=[];
  for(let i=0;i<=24;i++){const angle=-.42+i*.84/24;positions.push(Math.sin(angle)*7.4,.025,Math.cos(angle)*7.4);if(i)indices.push(0,i,i+1);}
  const coneGeo=new THREE.BufferGeometry();coneGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));coneGeo.setIndex(indices);coneGeo.computeBoundingSphere();
  const visionCone=new THREE.Mesh(coneGeo,visionConeMat.clone());gMesh.add(visionCone);
scene.add(gMesh);
guards.push({
name,
mesh: gMesh,
visionCone,
assignedCells,
taskQueue: [],
currentTarget: null,
actionTimer: 0,
patrolIndex: 0,
patrolRoute: [
new THREE.Vector3(assignedCells[0].side === 'left' ? -5.0 : 5.0, 0, -14),
new THREE.Vector3(assignedCells[0].side === 'left' ? -5.0 : 5.0, 0, 6)
]
});
}
spawnGuard('Officer Vance', new THREE.Vector3(-5, 0, -14), cells.filter((c) => c.side === 'left'));
spawnGuard('Officer Miller', new THREE.Vector3(5, 0, 6), cells.filter((c) => c.side === 'right'));
// ==========================================
// 5. SCHEDULE MANAGER (AUTO UNLOCK / LOCKDOWN)
// ==========================================
const schedule = {
mode: 'LOCKDOWN', // 'LOCKDOWN' | 'YARD_TIME'
timer: 4.0,
cycleDuration: 18.0
};
const scheduleBadge = document.getElementById('schedule-badge');
const alertBadge = document.getElementById('alert-badge');
const promptEl = document.getElementById('prompt');
function triggerScheduleChange(newMode) {
schedule.mode = newMode;
schedule.timer = schedule.cycleDuration;
const shouldLock = newMode === 'LOCKDOWN';
scheduleBadge.textContent = shouldLock ? 'SCHEDULE: LOCKDOWN' : 'SCHEDULE: YARD / UNLOCK';
scheduleBadge.style.color = shouldLock ? '#f87171' : '#4ade80';
// Assign each guard to walk cell-by-cell and turn the locks
guards.forEach((g) => {
g.taskQueue = g.assignedCells.map((cell) => ({
cell,
shouldLock
}));
});
}
// Start by dispatching guards to unlock all cells
triggerScheduleChange('YARD_TIME');
// ==========================================
// 6. PLAYER INFILTRATOR CONTROLLER & INPUTS
// ==========================================
const playerMesh = createCharacterMesh(me ? 'prisoner' : 'player',4);
playerMesh.position.set(0, 0, 10);
if (me) playerMesh.position.copy(cells[0].cellInteriorPos).add(new THREE.Vector3(1, 0, 1.4)); // you wake up in cell 1
scene.add(playerMesh);
let youInside = !!me, cellView = me ? 1 : 0;
const playerState = {
isCrouching: false,
detected: false
};
const keys = {};
const touchKeys=new Map(),keyboardKeys=new Set(),buttonKeys=new Set();
const crouchButton=document.getElementById('crouch');
const doorButton=document.getElementById('door-action');
const scheduleButton=document.getElementById('schedule-action');
function action(code){
 if(code==='KeyC'){
  playerState.isCrouching=!playerState.isCrouching;crouchButton.setAttribute('aria-pressed',String(playerState.isCrouching));
 }else if(code==='KeyT'){
  triggerScheduleChange(schedule.mode==='LOCKDOWN'?'YARD_TIME':'LOCKDOWN');
 }else if(code==='KeyE'){
  const nearest=findNearestCell(playerMesh.position,3.2);if(nearest)setCellLock(nearest,!nearest.locked);
 }
}
const movementCodes=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft']);
const actionCodes=new Set(['KeyC','KeyE','KeyT']);
function updateKey(code){keys[code]=keyboardKeys.has(code)||buttonKeys.has(code)||[...touchKeys.values()].includes(code);}
window.addEventListener('keydown',e=>{
 if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable=true]'))return;
 if(movementCodes.has(e.code)){e.preventDefault();keyboardKeys.add(e.code);updateKey(e.code);}
 else if(actionCodes.has(e.code)&&!e.repeat){e.preventDefault();action(e.code);}
});
window.addEventListener('keyup',e=>{keyboardKeys.delete(e.code);updateKey(e.code);});
function clearInput(){for(const code of movementCodes)keys[code]=false;touchKeys.clear();keyboardKeys.clear();buttonKeys.clear();for(const b of document.querySelectorAll('[data-down]'))b.removeAttribute('data-down');}
window.addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
for(const b of document.querySelectorAll('[data-hold]')){
 const code=b.dataset.hold;
 b.addEventListener('pointerdown',e=>{
  e.preventDefault();b.setPointerCapture(e.pointerId);touchKeys.set(e.pointerId,code);updateKey(code);b.setAttribute('data-down','true');
 });
 const end=e=>{if(!touchKeys.has(e.pointerId))return;touchKeys.delete(e.pointerId);updateKey(code);if(![...touchKeys.values()].includes(code)&&!buttonKeys.has(code))b.removeAttribute('data-down');};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,end);
 // Native keyboard activation gives a bounded step for switch/keyboard users.
 b.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();buttonKeys.add(code);updateKey(code);b.setAttribute('data-down','true');}});
 b.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();buttonKeys.delete(code);updateKey(code);b.removeAttribute('data-down');}});
 b.addEventListener('blur',()=>{buttonKeys.delete(code);updateKey(code);if(![...touchKeys.values()].includes(code))b.removeAttribute('data-down');});
}
crouchButton.addEventListener('click',()=>action('KeyC'));doorButton.addEventListener('click',()=>action('KeyE'));scheduleButton.addEventListener('click',()=>action('KeyT'));
buildActorBatches();buildContacts();
resize();
camera.position.set(0,7.5,18.2);camera.lookAt(0,1,7);
animateActors(0,false);
function findNearestCell(pos, maxDist) {
let best = null;
let bestD = maxDist;
cells.forEach((c) => {
const d = pos.distanceTo(c.guardPanelPos);
if (d < bestD) {
bestD = d;
best = c;
}
});
return best;
}
// ==========================================
// 7. MAIN SIMULATION LOOP
// ==========================================
const clock = new THREE.Clock();
function animate() {
requestAnimationFrame(animate);
const dt = Math.min(clock.getDelta(), 0.05);
// 1. Update Schedule Countdown
schedule.timer -= dt;
if (schedule.timer <= 0) {
triggerScheduleChange(schedule.mode === 'LOCKDOWN' ? 'YARD_TIME' : 'LOCKDOWN');
}
// 2. Smoothly Slide Cell Doors Open / Closed
cells.forEach((c) => {
const targetZ = c.locked ? c.closedZ : c.openZ;
c.doorGroup.position.z = THREE.MathUtils.lerp(c.doorGroup.position.z, targetZ, 6.0 * dt);
});
// 3. Player Movement & Crouch Stealth
const forward = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
const right = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
const sprint = !!keys['ShiftLeft'] && !playerState.isCrouching;
const moveSpeed = playerState.isCrouching ? 2.6 : (sprint ? 7.8 : 5.0);
const moveDir = new THREE.Vector3(right, 0, -forward);
if (moveDir.lengthSq() > 0) {
moveDir.normalize();
playerMesh.position.addScaledVector(moveDir, moveSpeed * dt);
playerMesh.rotation.y = Math.atan2(moveDir.x, moveDir.z);
if (yourCase?.open) yourCase.open = false; // out of the way once you move
}
// An inmate can't walk through his own cell: the walls hold him, and so does the door until a guard unlocks it.
if (me && playerMesh.position.x < -8.2) { const c = cells[0], z = c.cellInteriorPos.z; if (youInside) { playerMesh.position.z = THREE.MathUtils.clamp(playerMesh.position.z, z - 2.9, z + 2.9); if (c.locked) playerMesh.position.x = Math.min(playerMesh.position.x, -8.7); } }
youInside = !!me && playerMesh.position.x < -8.2 && Math.abs(playerMesh.position.z - cells[0].cellInteriorPos.z) < 3;
// Clamp player inside hall bounds
playerMesh.position.x = THREE.MathUtils.clamp(playerMesh.position.x, -12.8, 12.8);
playerMesh.position.z = THREE.MathUtils.clamp(playerMesh.position.z, -19.5, 12.0);
// Crouched stance is articulated in the visual rig; root position/speed are unchanged.
// Show override prompt near any cell door
const nearCell = findNearestCell(playerMesh.position, 3.2);
if (nearCell) {
promptEl.hidden=false;const label=nearCell.locked?`Unlock Cell #${nearCell.id}`:`Lock Cell #${nearCell.id}`;
const hint=coarse?label:'E — '+label;if(promptEl.textContent!==hint)promptEl.textContent=hint;
} else {
promptEl.hidden=true;
}
doorButton.disabled=!nearCell;
// 4. Update Guard AI (Walk to Cell Panel -> Lock/Unlock -> Patrol)
let anyGuardSeesPlayer = false;
guards.forEach((g) => {
if (g.actionTimer > 0) {
// Guard is paused at cell panel turning the lock
g.actionTimer -= dt;
if (g.actionTimer <= 0 && g.currentTarget) {
setCellLock(g.currentTarget.cell, g.currentTarget.shouldLock);
g.currentTarget = null;
}
} else if (g.taskQueue.length > 0 || g.currentTarget) {
if (!g.currentTarget) g.currentTarget = g.taskQueue.shift();
const dest = g.currentTarget.cell.guardPanelPos;
const toDest = new THREE.Vector3().subVectors(dest, g.mesh.position);
if (toDest.length() > 0.35) {
toDest.normalize();
g.mesh.position.addScaledVector(toDest, 3.6 * dt);
g.mesh.rotation.y = Math.atan2(toDest.x, toDest.z);
} else {
// Arrived at cell panel: face cell bars and pause 0.6s to turn lock
const faceCell = new THREE.Vector3().subVectors(g.currentTarget.cell.cellInteriorPos, g.mesh.position);
g.mesh.rotation.y = Math.atan2(faceCell.x, faceCell.z);
g.actionTimer = 0.6;
}
} else {
// Standard Corridor Patrol Loop
const wp = g.patrolRoute[g.patrolIndex];
const toWp = new THREE.Vector3().subVectors(wp, g.mesh.position);
if (toWp.length() > 0.4) {
toWp.normalize();
g.mesh.position.addScaledVector(toWp, 2.5 * dt);
g.mesh.rotation.y = Math.atan2(toWp.x, toWp.z);
} else {
g.patrolIndex = (g.patrolIndex + 1) % g.patrolRoute.length;
}
}
// Vision Cone Line-of-Sight Check against Player
const guardForward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.mesh.rotation.y);
const toPlayer = new THREE.Vector3().subVectors(playerMesh.position, g.mesh.position);
const dist = toPlayer.length();
const detectRange = playerState.isCrouching ? 4.2 : 7.4;
g.visionCone.scale.set(detectRange/7.4,1,detectRange/7.4);
if (dist < detectRange) {
toPlayer.normalize();
const angle = guardForward.angleTo(toPlayer);
if (angle < 0.42) {
anyGuardSeesPlayer = true;
g.visionCone.material.color.setHex(0xff2244);
g.visionCone.material.opacity = 0.24;
} else {
g.visionCone.material.color.setHex(0xfacc15);
g.visionCone.material.opacity = 0.12;
}
} else {
g.visionCone.material.color.setHex(0xfacc15);
g.visionCone.material.opacity = 0.12;
}
});
playerState.detected = anyGuardSeesPlayer;
const alertText=anyGuardSeesPlayer?'STATUS: SPOTTED!':'STATUS: UNDETECTED';
if(alertBadge.textContent!==alertText)alertBadge.textContent=alertText;
alertBadge.style.background = anyGuardSeesPlayer ? '#7f1d1d' : '#14532d';
alertBadge.style.color = anyGuardSeesPlayer ? '#fca5a5' : '#4ade80';
// 5. Update Prisoner AI (Exit cells when unlocked, return to cells on lockdown)
prisoners.forEach((p) => {
// If lockdown starts while prisoner is outside, immediately send them back inside home cell
if (p.homeCell.locked && Math.abs(p.mesh.position.x) < 8.0) {
p.targetPos.copy(p.homeCell.cellInteriorPos);
}
const toTarget = new THREE.Vector3().subVectors(p.targetPos, p.mesh.position);
if (toTarget.length() > 0.35) {
toTarget.normalize();
p.mesh.position.addScaledVector(toTarget, p.speed * dt);
p.mesh.rotation.y = Math.atan2(toTarget.x, toTarget.z);
} else {
p.waitTimer -= dt;
if (p.waitTimer <= 0) {
pickNextPrisonerTarget(p);
p.waitTimer = 1.5 + Math.random() * 3.0;
}
}
});
// 6. Camera Follow (looks down into the cell while you're in it, over the walls)
cellView += ((youInside ? 1 : 0) - cellView) * (reduced.matches ? 1 : Math.min(1, 4 * dt));
camera.position.lerp(
new THREE.Vector3(playerMesh.position.x * (0.65 + 0.32 * cellView), 7.5 + 2.7 * cellView, playerMesh.position.z + 8.2 - 4.8 * cellView),
reduced.matches?1:Math.min(1,8.0*dt)
);
if (me) { const w = stage.clientWidth, h = stage.clientHeight; if (w < h && cellView > 0.01) camera.setViewOffset(w, h, w * 0.27 * cellView, 0, w, h); else if (camera.view?.enabled) camera.clearViewOffset(); } // on a phone, left of the radio
camera.lookAt(playerMesh.position.x * (0.5 + 0.47 * cellView), 1.0, playerMesh.position.z - 3.0 + 2.6 * cellView);
animateActors(dt,playerState.isCrouching);
renderer.render(scene, camera);
}
new ResizeObserver(resize).observe(stage);
window.addEventListener('resize',resize);
animate();


// Original Paseo roadside rendering helpers. No borrowed textures/models,
// network assets, or gameplay data. Route locations remain owned by paseo.js.
import * as THREE from './three.module.js';

export const PASEO_BAND_METRES = 320;
export function routeBands(items, metre = b => b.s, bandSize = PASEO_BAND_METRES) {
  const bands = new Map();
  for (const item of items) {
    const key = Math.floor(metre(item) / bandSize);
    if (!bands.has(key)) bands.set(key, []);
    bands.get(key).push(item);
  }
  return [...bands.values()];
}

// Each band gets its own world-space bounds: camera and shadow frusta can
// discard the kilometres of geometry outside the current neighbourhood.
export function roadsideInstances(parent, geometry, material, items, write, {castShadow=false, receiveShadow=false} = {}) {
  const dummy = new THREE.Object3D();
  for (const band of routeBands(items)) {
    const mesh = new THREE.InstancedMesh(geometry, material, band.length);
    mesh.castShadow = castShadow; mesh.receiveShadow = receiveShadow;
    band.forEach((item, i) => {
      dummy.position.set(0,0,0); dummy.rotation.set(0,0,0); dummy.scale.set(1,1,1);
      write(item, dummy, mesh, i); dummy.updateMatrix(); mesh.setMatrixAt(i,dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }
}

// Three facade scales and a roof tile. Painted albedo includes original
// masonry, lintels, sills, frames and glass breakup; only glass emits at night.
// These are texture details, not modeled window recesses or real reflections.
const TILE=512;
const tiles=[{cols:3,rows:3,base:'#b2a89c'},{cols:4,rows:6,base:'#b9aca0'},{cols:4,rows:12,base:'#b7b8b5'}];
function hash(x,y){let h=Math.imul(x+19,374761393)+Math.imul(y+7,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function facade(ctx, i, emissive){
  const {cols,rows,base}=tiles[i], ox=i%2*TILE, oy=Math.floor(i/2)*TILE;
  ctx.save();ctx.translate(ox,oy);
  ctx.fillStyle=emissive?'#000000':base;ctx.fillRect(0,0,TILE,TILE);
  if(!emissive){
    // Subtle offset masonry joints. All detail is deterministically authored.
    const bh=i===2?16:11,bw=i===2?64:29;
    for(let y=0,row=0;y<TILE;y+=bh,row++)for(let x=-(row%2)*bw/2;x<TILE;x+=bw){
      ctx.fillStyle=`rgba(65,52,40,${0.025+hash(Math.round(x),y)*.075})`;
      ctx.fillRect(x+1,y+1,bw-2,bh-2);
    }
    ctx.strokeStyle='rgba(239,231,218,.25)';ctx.lineWidth=2;
    for(let y=0;y<TILE;y+=bh){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(TILE,y);ctx.stroke();}
  }
  const dx=(TILE-20)/cols,dy=(TILE-20)/rows;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const w=dx*(i===0?.60:.64),h=dy*(i===2?.66:.58),x=10+col*dx+(dx-w)/2,y=10+row*dy+(dy-h)/2;
    const v=hash(row*11+col,i*17+col);
    if(emissive){
      if(v>.57){ctx.fillStyle=v>.82?'#be9765':'#6e552e';ctx.fillRect(x+4,y+4,w-8,h-8);
        ctx.fillStyle='#000';ctx.fillRect(x+w*.49,y+4,Math.max(2,w*.035),h-8);}
      continue;
    }
    ctx.fillStyle='#7d7366';ctx.fillRect(x-4,y-4,w+8,h+7);
    ctx.fillStyle='#d6cdbd';ctx.fillRect(x-3,y-4,w+6,Math.max(3,h*.075));
    ctx.fillStyle='#383d40';ctx.fillRect(x,y,w,h);
    const gl=ctx.createLinearGradient(x,y,x+w*.3,y+h);gl.addColorStop(0,v>.4?'#657c91':'#536674');gl.addColorStop(.5,'#354553');gl.addColorStop(1,'#22272b');
    ctx.fillStyle=gl;ctx.fillRect(x+3,y+3,w-6,h-6);
    ctx.fillStyle='rgba(204,222,232,.12)';ctx.fillRect(x+5,y+6,w-10,h*.19);
    ctx.fillStyle='#656664';ctx.fillRect(x+w*.49,y+2,Math.max(2,w*.035),h-4);
    if(i!==2){ctx.fillStyle='#777a76';ctx.fillRect(x+2,y+h*.45,w-4,3);}
    ctx.fillStyle='#bdb2a3';ctx.fillRect(x-5,y+h,w+10,Math.max(3,h*.06));
  }
  ctx.restore();
}
export function paseoFacadeTextures(size=1024, maxAnisotropy=1){
  if(size!==512&&size!==1024)throw new RangeError('Paseo atlas tier must be 512 or 1024');
  function make(emissive){
    const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');
    ctx.scale(size/1024,size/1024);
    for(let i=0;i<3;i++)facade(ctx,i,emissive);
    ctx.fillStyle=emissive?'#000':'#777977';ctx.fillRect(TILE,TILE,TILE,TILE);
    if(!emissive){
      for(let y=TILE;y<1024;y+=32)for(let x=TILE;x<1024;x+=32){ctx.fillStyle=`rgba(28,31,31,${.04+hash(x,y)*.13})`;ctx.fillRect(x+1,y+1,30,30);}
    }
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(4,maxAnisotropy);return tex;
  }
  return {map:make(false),emissiveMap:make(true)};
}
export function paseoFacadeTier(height){return height<14?0:height<27?1:2;}
export function paseoFacadeGeometry(tier){
  if(!Number.isInteger(tier)||tier<0||tier>2)throw new RangeError('Invalid facade tier');
  const g=new THREE.BoxGeometry(1,1,1),uv=g.attributes.uv;
  for(let face=0;face<6;face++){
    const tile=face===2||face===3?3:tier;
    const x=(tile%2)*.5,y=(1-Math.floor(tile/2))*.5, inset=6/1024;
    for(let v=0;v<4;v++){
      const i=face*4+v;
      uv.setXY(i,x+inset+uv.getX(i)*(.5-2*inset),y+inset+uv.getY(i)*(.5-2*inset));
    }
  }
  uv.needsUpdate=true;return g;
}
export function paseoCrownGeometry(low=false){
  const g=low?new THREE.SphereGeometry(2.3,7,4):new THREE.IcosahedronGeometry(2.3,1),p=g.attributes.position;
  // Original broadleaf silhouette: mild lobes, not a faceted uniform sphere.
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=1+.11*Math.sin(x*2.8+y*1.2)*Math.cos(z*2.7-y*2.1);p.setXYZ(i,x*f,y*f,z*f);}
  p.needsUpdate=true;g.computeBoundingSphere();return g;
}

// Original metric cantilever support. +Z points towards the carriageway.
// Pole stays centred at y=4 m; the arm joins its shaft to the existing head
// at y=7.9 m and 1.4 m inboard. Two closed cylinders share one indexed mesh,
// one material and the existing per-route-band instance draw.
export function paseoLampSupportGeometry(low = false) {
  const pole = new THREE.CylinderGeometry(.12, .16, 8, 6);
  const arm = new THREE.CylinderGeometry(.065, .065, 1.4, low ? 6 : 8);
  arm.rotateX(Math.PI / 2).translate(0, 3.9, .7);
  const g = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = pole.attributes[name], b = arm.attributes[name];
    const values = new Float32Array(a.array.length + b.array.length);
    values.set(a.array); values.set(b.array, a.array.length);
    g.setAttribute(name, new THREE.BufferAttribute(values, a.itemSize));
  }
  const offset = pole.attributes.position.count;
  g.setIndex([...pole.index.array, ...Array.from(arm.index.array, i => i + offset)]);
  g.computeBoundingBox(); g.computeBoundingSphere();
  pole.dispose(); arm.dispose();
  return g;
}

// Keep all authored lamp locations, lamp pool intensity and height intact.
// Align both visual pieces with the inboard horizontal unit normal.
export function paseoLampYaw(n, side) {
  return Math.atan2(-n.x * side, -n.z * side);
}

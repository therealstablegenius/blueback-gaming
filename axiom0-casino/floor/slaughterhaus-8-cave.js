// Original fictional Missouri carbonate-rock lining, authored for Blueback Gaming.
// General geology references only: Missouri DNR, Caves; NPS, Solution Caves.
// No scanned rocks, real chamber survey, textures or other third-party assets.
import * as THREE from './three.module.js';

const TIER = Object.freeze({
  mobile: [0.82, 0.38],
  medium: [0.52, 0.25],
  high: [0.32, 0.20],
});
export function limestoneTier(low, quality) {
  return low ? 'mobile' : ['high', 'ultra'].includes(quality) ? 'high' : 'medium';
}
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x); };

// Continuous, deterministic layers with weathered horizontal seams and vertical joints.
// x,y are metres on the wall. Return relief towards the room from the backing face.
// Keep all vertices within the existing collision perimeter, not within player space.
export function limestoneSample(x, y, width, height, phase) {
  const bend = 0.065*Math.sin(x*0.83+phase) + 0.035*Math.sin(x*1.71-phase);
  const bed = y+bend;
  const seams = [0.61, 1.18, 1.96, 2.37, 3.22, 4.08, 4.52, 5.36];
  const seam = Math.max(...seams.map(s => Math.exp(-Math.pow((bed-s)/0.085,2))));
  const joint = Math.pow(0.5+0.5*Math.cos(x*1.02 + 0.46*Math.sin(y*0.74+phase)+phase), 18);
  const wav = 0.5+0.5*Math.sin(x*2.17+phase*Math.cos(y*1.4))*Math.cos(y*5.31+x*0.26);
  const coarse = 0.5+0.5*Math.sin(x*0.48+phase)*Math.sin(y*1.53+phase*0.4);
  const edge = smooth((width/2-Math.abs(x))/0.68)*smooth(y/0.18)*smooth((height-y)/0.18);
  const relief = 0.014 + edge * (0.045 + 0.103*wav + 0.084*coarse) * (1-0.64*seam) * (1-0.38*joint);
  const shade = Math.max(0, Math.min(1, 0.31 + 0.24*coarse + 0.23*wav - 0.26*seam - 0.17*joint));
  const damp = Math.max(0, Math.min(1, 0.28*joint + 0.18*(1-smooth(y/1.4)) + seam*0.16));
  return { relief, shade, damp };
}

export const LIMESTONE_TILE = Object.freeze({ size: 128, metres: 1.6 });
let stone;
function tileData() {
  const N=LIMESTONE_TILE.size, d=new Float32Array(N*N);
  const hash=(x,y)=>{let n=Math.imul((x+N)%N+17,73856093)^Math.imul((y+N)%N+71,19349663);n=Math.imul(n^(n>>>15),2246822519);return ((n^(n>>>13))>>>0)/4294967295;};
  const noise=(x,y,scale)=>{
    const fx=x/scale,fy=y/scale,ix=Math.floor(fx),iy=Math.floor(fy),a=smooth(fx-ix),b=smooth(fy-iy),period=N/scale;
    const h=(u,v)=>hash((u+period)%period,(v+period)%period);
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(ix,iy),h(ix+1,iy),a),THREE.MathUtils.lerp(h(ix,iy+1),h(ix+1,iy+1),a),b);
  };
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){
    d[y*N+x]=0.55*noise(x,y,16)+0.27*noise(x,y,4)+0.12*hash(x,y)+0.06*Math.sin(2*Math.PI*y/N*11+0.8*Math.sin(2*Math.PI*x/N*3));
  }
  const albedo=new Uint8Array(N*N*4), normal=new Uint8Array(N*N*4), rough=new Uint8Array(N*N*4);
  const at=(x,y)=>d[((y+N)%N)*N+(x+N)%N], n=new THREE.Vector3();
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){
    const i=(y*N+x)*4, q=at(x,y), v=Math.round(203+50*q), r=Math.round(205+40*q);
    albedo.set([v,v,v,255],i);rough.set([r,r,r,255],i);
    n.set((at(x-1,y)-at(x+1,y))*1.65,(at(x,y-1)-at(x,y+1))*1.65,1).normalize();
    normal.set([n.x,n.y,n.z].map(t=>Math.round(127.5*(t+1))).concat(255),i);
  }
  function tex(bytes,srgb=false){
    const t=new THREE.DataTexture(bytes,N,N,THREE.RGBAFormat);
    if(srgb)t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
    t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
  }
  return {map:tex(albedo,true),normalMap:tex(normal),roughnessMap:tex(rough)};
}
function stoneMaterial() {
  // One lazy, reusable original micro-material. 128 texels per 1.6m tile,
  // no external images or per-stage texture allocations. Geometry carries the
  // physical centimeter-scale relief; maps add mineral grains and micro-normals.
  return stone ||= new THREE.MeshStandardMaterial({
    ...tileData(), color: 0xffffff, vertexColors: true, roughness: 0.89,
    metalness: 0, normalScale: new THREE.Vector2(0.48,0.48)
  });
}
function wall(width, height, tier, phase) {
  const [dx,dy] = TIER[tier], nx = Math.ceil(width/dx), ny = Math.ceil(height/dy);
  const geo = new THREE.PlaneGeometry(width,height,nx,ny);
  const p = geo.attributes.position, uv = geo.attributes.uv, rgb = new Float32Array(p.count*3);
  const dark = new THREE.Color(0x53504a), pale = new THREE.Color(0xada394);
  const damp = new THREE.Color(0x4c4c45), c = new THREE.Color();
  for(let i=0; i<p.count; i++){
    const x=p.getX(i), y=p.getY(i)+height/2;
    const q=limestoneSample(x,y,width,height,phase);
    p.setZ(i,q.relief);
    uv.setXY(i,x/LIMESTONE_TILE.metres,y/LIMESTONE_TILE.metres);
    c.copy(dark).lerp(pale,q.shade).lerp(damp,q.damp*0.6);
    c.toArray(rgb,i*3);
  }
  geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
  geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
  return new THREE.Mesh(geo,stoneMaterial());
}
/** Visual-only lining over the original 0.2 m structural walls. The same room
 * bounds, ground, ceiling, lamps, player collision and objective locations stay intact.
 * Per-scene geometries are owned/disposed by story-kit.stage(). */
export function buildLimestoneLining({w,d,h=6}, tier='medium') {
  if(!Object.hasOwn(TIER,tier) || ![w,d,h].every(n=>Number.isFinite(n)&&n>=2&&n<=80)) throw new RangeError('Invalid limestone set dimensions or tier');
  const group=new THREE.Group();
  group.name='slaughterhaus8-limestone-lining';
  const placements=[
    ['north', w-0.2, 0, -d/2+0.1, 0],
    ['south', w-0.2, 0, d/2-0.1, Math.PI],
    ['west', d-0.2, -w/2+0.1, 0, Math.PI/2],
    ['east', d-0.2, w/2-0.1, 0, -Math.PI/2],
  ];
  for(const [i,[name,span,x,z,yaw]] of placements.entries()){
    const m=wall(span,h,tier,i*1.71+0.27);
    m.name='limestone-'+name; m.position.set(x,h/2,z); m.rotation.y=yaw; group.add(m);
  }
  group.userData={tier, provenance:'blueback-original-fictional-carbonate', units:'m'};
  return group;
}


// Original damp sediment / worn carbonate surface for the existing fictional set.
// This never moves the floor plane or changes collision. The tile is periodic in
// both axes, authored in metres, and distinct from the vertical bedding texture.
export const LIMESTONE_FLOOR_TILE = Object.freeze({ size: 128, metres: 2.4 });
let floorMaterial;
function floorTextures() {
  const N=LIMESTONE_FLOOR_TILE.size, wrap=(v,n)=>((v%n)+n)%n;
  const hash=(x,y)=>{
    let v=Math.imul(x+23,374761393)^Math.imul(y+47,668265263);
    v=Math.imul(v^(v>>>13),1274126177);
    return ((v^(v>>>16))>>>0)/4294967295;
  };
  function noise(x,y,grid) {
    const u=x*grid/N,v=y*grid/N,ix=Math.floor(u),iy=Math.floor(v);
    const a=smooth(u-ix),b=smooth(v-iy);
    const h=(i,j)=>hash(wrap(i,grid),wrap(j,grid));
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(ix,iy),h(ix+1,iy),a),
      THREE.MathUtils.lerp(h(ix,iy+1),h(ix+1,iy+1),a),b);
  }
  const heights=new Float32Array(N*N), albedo=new Uint8Array(N*N*4),
    normals=new Uint8Array(N*N*4), roughness=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){
    const i=y*N+x, broad=noise(x,y,4), fine=noise(x,y,16), grain=noise(x,y,64);
    // Nonmetal mineral variation, no specular "wet mirror" or actual puddles.
    const damp=smooth((broad-.32)/.50), tone=0.68+0.23*fine+0.09*grain-0.23*damp;
    albedo.set([Math.round(151*tone),Math.round(140*tone),Math.round(122*tone),255],i*4);
    const r=Math.round(242-58*damp+10*(grain-.5));
    roughness.set([r,r,r,255],i*4);
    heights[i]=.003*broad+.0022*fine+.0016*grain;
  }
  const at=(x,y)=>heights[wrap(y,N)*N+wrap(x,N)], step=LIMESTONE_FLOOR_TILE.metres/N;
  const normal=new THREE.Vector3();
  for(let y=0;y<N;y++) for(let x=0;x<N;x++){
    normal.set((at(x-1,y)-at(x+1,y))/(2*step),(at(x,y-1)-at(x,y+1))/(2*step),1).normalize();
    normals.set([normal.x,normal.y,normal.z].map(v=>Math.round(127.5*(v+1))).concat(255),(y*N+x)*4);
  }
  const texture=(bytes,srgb=false)=>{
    const t=new THREE.DataTexture(bytes,N,N,THREE.RGBAFormat);
    if(srgb)t.colorSpace=THREE.SRGBColorSpace;
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
    t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
  };
  return {map:texture(albedo,true),normalMap:texture(normals),roughnessMap:texture(roughness)};
}
export function styleLimestoneFloor(mesh) {
  // Only the existing horizontal top's UVs change. Vertices, indices, normals,
  // world transform, ground height and original box silhouette remain exact.
  const {position:p,normal:n,uv}=mesh.geometry.attributes;
  for(let i=0;i<p.count;i++) if(n.getY(i)>.99)
    uv.setXY(i,p.getX(i)/LIMESTONE_FLOOR_TILE.metres,-p.getZ(i)/LIMESTONE_FLOOR_TILE.metres);
  uv.needsUpdate=true;
  floorMaterial ||= new THREE.MeshStandardMaterial({
    ...floorTextures(),color:0xffffff,roughness:1,metalness:0,normalScale:new THREE.Vector2(1,1)
  });
  mesh.material=floorMaterial;
  mesh.name='slaughterhaus8-limestone-floor';
  return mesh;
}

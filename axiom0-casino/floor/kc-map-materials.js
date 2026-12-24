/**
 * Original, repeatable material study for the KC exploration map. The texels are
 * authored here (not photographs of actual properties); dimensions are estimates.
 * Linear albedo multipliers preserve the existing building palette. One shared
 * tile per surface, with mipmaps; the low tier omits relief and roughness maps.
 */
import * as THREE from './three.module.js';
const SIZE = 256;
const fract = v => v - Math.floor(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rand = (x, y, seed = 0) => {
  let n = Math.imul(x + seed * 19, 374761393) ^ Math.imul(y + seed * 53, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
const mix = (a,b,t) => a+(b-a)*t;
const smooth = t => t*t*(3-2*t);
function valueNoise(u,v,n,seed) {
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=smooth(fract(x)),b=smooth(fract(y));
  return mix(mix(rand(i%n,j%n,seed),rand((i+1)%n,j%n,seed),a),
    mix(rand(i%n,(j+1)%n,seed),rand((i+1)%n,(j+1)%n,seed),a),b);
}
const cells = (u,v,cols,rows,edgeX,edgeY) => {
  const y=v*rows,i=Math.floor(y),x=u*cols+(i%2)*.5;
  const X=fract(x),Y=fract(y);
  return { joint: Math.min(X,1-X)<edgeX || Math.min(Y,1-Y)<edgeY, shade:rand(Math.floor(x)%cols,i%rows,7)-.5, y:Y };
};
const surfaces = {
  road: {scale:[3,3], relief:.026, sample(u,v,n,s) { const grain=rand(Math.floor(u*SIZE),Math.floor(v*SIZE),19); return [0.76+.21*n+.20*(grain-.5)+.12*(s-.5), .48+.4*(grain-.5)+.12*n, .88+.1*n]; }},
  walk: {scale:[3,3], relief:.018, sample(u,v,n,s) { const c=cells(u,v,2,2,.006,.008);return [c.joint ? .61 : .88+.14*n+.08*c.shade, c.joint ? .18 : .65+.16*s, .85+.08*n]; }},
  siding: {scale:[2,1.08], relief:.02, sample(u,v,n,s) { const y=fract(v*6), edge=y<.075;return [edge ? .63 : .93+.05*n+.045*(s-.5), edge ? .12 : .45+.48*y+.05*n, .77+.15*n]; }},
  brick: {scale:[1.92,.64], relief:.017, sample(u,v,n,s) { const c=cells(u,v,8,8,.022,.065);return [c.joint ? .77 : .83+.15*n+.21*c.shade, c.joint ? .12 : .63+.21*s, c.joint ? .96 : .79+.16*n]; }},
  stone: {scale:[2.4,1.2], relief:.028, sample(u,v,n,s) { const c=cells(u,v,4,4,.018,.035);return [c.joint ? .67 : .84+.14*n+.14*c.shade, c.joint ? .15 : .64+.25*s, .82+.16*n]; }},
  roof: {scale:[2,1.28], relief:.018, sample(u,v,n,s) { const c=cells(u,v,6,8,.025,.065);return [c.joint ? .68 : .82+.17*n+.16*c.shade+.08*(s-.5), c.joint ? .1 : .4+.36*c.y+.18*s, .83+.15*n]; }},
  flat: {scale:[3,3], relief:.012, sample(u,v,n,s) { const c=cells(u,v,2,2,.01,.024);return [c.joint ? .74 : .86+.16*n+.1*(s-.5), c.joint ? .2 : .62+.12*s,.91+.06*n]; }},
  leaf: {scale:[.65,.65], relief:0, sample(u,v,n,s) {return [.73+.25*n+.15*s,.5,.94];}},
};
function texture(bytes, anisotropy, size) {
  const t = new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter;
  t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true;
  t.anisotropy=anisotropy; t.colorSpace=THREE.NoColorSpace; t.needsUpdate=true;
  return t;
}
export function mapMaterials(materials,{low=false,anisotropy=1}={}) {
  const maxAniso=Math.min(low ? 2 : 8,anisotropy), size=low ? 128 : SIZE;
  for(const [key,def] of Object.entries(surfaces)) {
    const m=materials[key]; if(key==='road')m.color.set(0x414348);
    // Preserve the material cues nearest the player, without paying for roof/foliage sampling on phones.
    if(low&&!['road','walk','siding','brick','stone'].includes(key))continue;
    const color=new Uint8Array(size*size*4),packed=!low&&def.relief?new Uint8Array(color.length):null;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=(x+.5)/size,v=(y+.5)/size,n=valueNoise(u,v,6,13),s=valueNoise(u,v,48,31);
      const [a,h,r]=def.sample(u,v,n,s),i=(y*size+x)*4,c=Math.round(clamp(a,0,1)*255);
      color.set([c,c,c,255],i);
      if(packed)packed.set([Math.round(clamp(h,0,1)*255),Math.round(clamp(r,0,1)*255),0,255],i);
    }
    m.map=texture(color,maxAniso,size);
    if(packed){m.bumpMap=m.roughnessMap=texture(packed,maxAniso,size);m.bumpScale=def.relief;}
    m.userData.mapSurface=key;
    m.needsUpdate=true;
  }
  return materials;
}
/** World-aligned metre-scale UVs for flat/vertical surfaces without modifying any vertex or collision. */
export function mapSurfaceUV(layer,kind,origin) {
  const def=surfaces[kind]; if(!def)return null;
  const [sx,sy]=def.scale,uv=new Float32Array(layer.pos.length/3*2);
  for(let i=0,j=0;i<layer.pos.length;i+=3,j+=2){
    const x=layer.pos[i]+origin.x,y=layer.pos[i+1],z=layer.pos[i+2]+origin.z;
    const nx=layer.nor[i],ny=layer.nor[i+1],nz=layer.nor[i+2],l=Math.hypot(nx,nz);
    // Wall tangent; world-anchored horizontal projection for sloping roofs and ground.
    if(kind==='siding'||kind==='brick'||kind==='stone'){
      uv[j]=l>.1?(-nz*x+nx*z)/(l*sx):x/sx;uv[j+1]=l>.1?y/sy:z/sy;
    }else if(kind==='leaf'){uv[j]=(x+y*.73)/sx;uv[j+1]=(z+y*.51)/sy;}else{uv[j]=x/sx;uv[j+1]=z/sy;}
  }
  return uv;
}
/**
 * Material LOD: preserve the paved/architecture color at a distance, but omit
 * UV texture work that cannot resolve at overview scale. The original geometry,
 * tile, light uniforms and colliders remain; both variants are pooled.
 */
export function createSurfaceLOD(materials) {
  const plain = new Map(), detailed = new Map();
  for (const m of Object.values(materials)) {
    if (!m.userData.mapSurface) continue;
    const p = m.clone(); p.map = p.bumpMap = p.roughnessMap = null;
    // Cloning does not retain custom window shader hooks; keep those intact.
    p.onBeforeCompile = m.onBeforeCompile; p.customProgramCacheKey = m.customProgramCacheKey;
    plain.set(m,p); detailed.set(p,m);
  }
  return (group, near) => {
    if (group.userData.surfaceDetail === near) return;
    const replacements = near ? detailed : plain;
    for (const o of group.children) if(replacements.has(o.material))o.material=replacements.get(o.material);
    group.userData.surfaceDetail = near;
  };
}

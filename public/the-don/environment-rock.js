// Original fictional rock forms; no geographic reconstruction, copied mesh,
// photo, texture or scan. Reference vocabulary: NPS City of Rocks, Station 1
// (rounded weathered surfaces) and Station 4 (joint-controlled silhouettes).
// Arena-unit dimensions are nominal metric equivalents, not calibrated GIS.
import * as T from '../casino-floor/three.module.js';
export const ROCK_TIERS=Object.freeze({
 high:Object.freeze({sides:12,rings:7}),
 medium:Object.freeze({sides:10,rings:5}),
 mobile:Object.freeze({sides:8,rings:4})
});
export const ARENA_GROUND=-.06;
export const ROCK_EMBED=.015;
// Original r170 DodecahedronGeometry(r,0) has +/- this normalized AABB.
export const ROCK_HALF_WIDTH=.9341723589627157;
const TAU=2*Math.PI;
const variants=6;
function hash(x,z){return ((Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663))>>>0)%variants;}
const base=new T.Color(0x8b765e),light=new T.Color(0xab967b),dark=new T.Color(0x665c4d);
function rockGeometry(tier,variant){
 const {sides,rings}=ROCK_TIERS[tier],positions=[],colors=[],indices=[];
 const phase=variant*2.39996323;
 function point(x,y,z){
  const i=positions.length/3;
  positions.push(x,y,z);
  // Mineral variation and weathered face bands, not painted lighting.
  const band=.5+.5*Math.sin(10*y+1.25*x-.7*z+phase);
  const noise=.5+.5*Math.sin(17*x+13*z+9*y+phase);
  const c=base.clone().lerp(band>.5?light:dark,.13+.24*Math.abs(band-.5)*2+.08*noise);
  colors.push(c.r,c.g,c.b);return i;
 }
 for(let k=0;k<rings;k++){
  const y=k/(rings-1);
  // Broad shoulders, narrow weathered crown and a broad buried base.
  const radius=.58+.40*Math.sin(Math.PI*(.20+.76*y))-.16*y;
  const cx=.13*y*Math.sin(phase),cz=.14*y*Math.cos(phase);
  for(let j=0;j<sides;j++){
   const a=TAU*j/sides;
   const profile=1+.11*Math.cos(3*a+phase+.85*y)+.07*Math.sin(5*a-phase+.65*y);
   const xx=cx+Math.cos(a)*radius*profile,zz=cz+Math.sin(a)*radius*profile;
   const elevation=k===rings-1?.86+.09*(.5+.5*Math.cos(a+phase)):y;
   point(xx,elevation,zz);
  }
 }
 // Preserve the original footprint envelope exactly at every quality tier;
 // do not rotate that AABB or use the arena layout's random stream.
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(let i=0;i<positions.length;i+=3){minX=Math.min(minX,positions[i]);maxX=Math.max(maxX,positions[i]);minZ=Math.min(minZ,positions[i+2]);maxZ=Math.max(maxZ,positions[i+2]);}
 for(let i=0;i<positions.length;i+=3){
  positions[i]=((positions[i]-minX)/(maxX-minX)*2-1)*ROCK_HALF_WIDTH;
  positions[i+2]=((positions[i+2]-minZ)/(maxZ-minZ)*2-1)*ROCK_HALF_WIDTH;
 }
 for(let k=0;k<rings-1;k++)for(let j=0;j<sides;j++){
  const a=k*sides+j,b=k*sides+(j+1)%sides,c=a+sides,d=b+sides;
  indices.push(a,c,b,b,c,d);
 }
 // Fan centres use the mean ring position so that both caps remain within
 // the irregular outline; bottom faces point down and top faces point up.
 const centroid=k=>{
  let x=0,z=0;
  for(let j=0;j<sides;j++){const i=(k*sides+j)*3;x+=positions[i];z+=positions[i+2];}
  return [x/sides,k/(rings-1),z/sides];
 };
 const bottom=point(...centroid(0)),top=point(...centroid(rings-1)),off=(rings-1)*sides;
 for(let j=0;j<sides;j++){const n=(j+1)%sides;indices.push(bottom,j,n,top,off+n,off+j);}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 return g;
}
// Scoped to a single arena build. No cross-episode cache of disposed objects.
export function createRockFactory({low=false,tier=low?'mobile':'high'}={}){
 if(!Object.hasOwn(ROCK_TIERS,tier))throw new RangeError('unknown rock tier');
 const cache=new Map(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,flatShading:true});
 return ({x,z,r,h})=>{
  if(![x,z,r,h].every(Number.isFinite)||r<=0||h<=0)throw new RangeError('invalid rock dimensions');
  const variant=hash(x,z);
  if(!cache.has(variant))cache.set(variant,rockGeometry(tier,variant));
  const rock=new T.Mesh(cache.get(variant),material);
  rock.name='don-weathered-rock';rock.position.set(x,ARENA_GROUND-ROCK_EMBED,z);
  rock.scale.set(r,h+ROCK_EMBED,r);rock.castShadow=true;rock.receiveShadow=true;
  rock.userData.rock={tier,variant,nominalRadius:r,exposedHeight:h,ground:ARENA_GROUND,embed:ROCK_EMBED};
  return rock;
 };
}


// Original read-only dice display geometry. No random numbers, outcome
// generation, rules, or state mutation. The supplied front value is authoritative.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// One consistent right-handed cube, facing +Z=1. Each basis has u × v = n.
const faces=[
 {value:3,n:[1,0,0],u:[0,0,-1],v:[0,1,0]},
 {value:4,n:[-1,0,0],u:[0,0,1],v:[0,1,0]},
 {value:2,n:[0,1,0],u:[1,0,0],v:[0,0,-1]},
 {value:5,n:[0,-1,0],u:[1,0,0],v:[0,0,1]},
 {value:1,n:[0,0,1],u:[1,0,0],v:[0,1,0]},
 {value:6,n:[0,0,-1],u:[-1,0,0],v:[0,1,0]}
];
const pips=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const shellColor=new T.Color(0xe6dfce),inkColor=new T.Color(0x241e1a);
const tau=Math.PI*2;
const vec=a=>new T.Vector3(...a);

// Fill each planar face with real holes, flared walls and a recessed
// pigmented floor. RoundedBoxGeometry supplies only the edge/corner patches.
// All geometry uses one vertex-colored dielectric material (one draw/die).
export function createDieGeometry(value,{detail=false,size=1}={}){
 const face=faces.find(f=>f.value===value);
 if(!face)throw new RangeError('Invalid die presentation value');
 const radius=.032,flat=.5-radius,pipRadius=.079,innerRadius=.061,depth=.019,segments=detail?20:10;
 const shell=new RoundedBoxGeometry(1,1,1,detail?2:1,radius);
 const pos=[],nor=[],col=[];
 const add=(p,n,c)=>{pos.push(...p);nor.push(...n);col.push(c.r,c.g,c.b)};
 for(let k=0;k<faces.length;k++){
  const f=faces[k],axis=k>>1,n=f.n,u=f.u,v=f.v;
  const point=(x,y,z)=>n.map((a,i)=>a*z+u[i]*x+v[i]*y);
  const norm=(x,y,z)=>{const w=point(x,y,z),l=Math.hypot(...w);return w.map(a=>a/l)};
  const g=shell.groups[k],p=shell.attributes.position,a=shell.attributes.normal;
  // The two triangles with entirely axial normals are the flat face.
  // Retain the original bevel patches; replace only those triangles.
  for(let i=g.start;i<g.start+g.count;i+=3){
   if([i,i+1,i+2].every(j=>Math.abs(a.array[j*3+axis])>1-1e-6))continue;
   for(let j=i;j<i+3;j++)add(p.array.slice(j*3,j*3+3),a.array.slice(j*3,j*3+3),shellColor);
  }
  const shape=new T.Shape();shape.moveTo(-flat,-flat);shape.lineTo(flat,-flat);shape.lineTo(flat,flat);shape.lineTo(-flat,flat);shape.closePath();
  const centers=pips[f.value].map(j=>[(j%3-1)*.264,(1-Math.floor(j/3))*.264]);
  for(const [cx,cy] of centers){
   const hole=new T.Path();
   for(let j=0;j<segments;j++){
    const t=-j*tau/segments,x=cx+pipRadius*Math.cos(t),y=cy+pipRadius*Math.sin(t);
    if(j===0)hole.moveTo(x,y);else hole.lineTo(x,y);
   }
   hole.closePath();shape.holes.push(hole);
  }
  const surface=new T.ShapeGeometry(shape,1),s=surface.attributes.position;
  for(const i of surface.index.array)add(point(s.getX(i),s.getY(i),.5),n,shellColor);
  surface.dispose();
  // Face is +Z in local space. Hole wall winding points into the cavity,
  // and the flat dark floor has the same outward normal as the face.
  for(const [cx,cy] of centers){
   const sample=(j,r,z)=>point(cx+r*Math.cos(j*tau/segments),cy+r*Math.sin(j*tau/segments),z);
   const wallNormal=j=>norm(-depth*Math.cos(j*tau/segments),-depth*Math.sin(j*tau/segments),pipRadius-innerRadius);
   for(let j=0;j<segments;j++){
    const a=sample(j,pipRadius,.5),b=sample(j+1,pipRadius,.5),c=sample(j+1,innerRadius,.5-depth),d=sample(j,innerRadius,.5-depth),na=wallNormal(j),nb=wallNormal(j+1);
    add(a,na,shellColor);add(b,nb,shellColor);add(c,nb,inkColor);
    add(a,na,shellColor);add(c,nb,inkColor);add(d,na,inkColor);
    add(point(cx,cy,.5-depth),n,inkColor);add(d,n,inkColor);add(c,n,inkColor);
   }
  }
 }
 shell.dispose();
 const raw=new T.BufferGeometry();
 for(const [key,array] of [['position',pos],['normal',nor],['color',col]])raw.setAttribute(key,new T.Float32BufferAttribute(array,3));
 const out=mergeVertices(raw,1e-6);raw.dispose();
 // Proper rotation, not reflection: inverse basis sends chosen outward
 // normal to +Z. The original opposite-face topology is preserved.
 const basis=new T.Matrix4().makeBasis(vec(face.u),vec(face.v),vec(face.n)).transpose();
 out.applyMatrix4(basis);out.scale(size,size,size);out.computeBoundingBox();out.computeBoundingSphere();
 out.userData={frontValue:value,faceValues:faces.map(f=>({value:f.value,normal:vec(f.n).transformDirection(basis).toArray()})),segments,pips:21};
 return out;
}

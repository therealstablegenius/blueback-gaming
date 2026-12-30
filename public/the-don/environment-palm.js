// Original fictional scenery. Shape vocabulary informed by UF/IFAS FOR 246
// (pinnate foliage, paired leaflets and persistent trunk scars); no source
// model, image, texture, or geographic footprint imported.
// Nominal metric-equivalent design dimensions, not a calibrated arena scale.
import * as T from '../casino-floor/three.module.js';
export const PALM_TIERS=Object.freeze({
 high:Object.freeze({rings:32,sides:12,fronds:16,pairs:14,segments:12}),
 mobile:Object.freeze({rings:18,sides:8,fronds:10,pairs:9,segments:8})
});
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const v=(x,y,z)=>new T.Vector3(x,y,z);
const trunkCenter=t=>v(.27*t*t,-.075+4.575*t,-.12*t*t);
function builder(){
 const positions=[],colors=[],indices=[];
 return {
  point(p,c){const i=positions.length/3;positions.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);return i},
  tri(a,b,c){indices.push(a,b,c)},
  mesh(name,material){
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
   const m=new T.Mesh(geometry,material);m.name=name;m.castShadow=true;m.receiveShadow=true;return m;
  }
 };
}
function material(roughness,double=false){
 return new T.MeshStandardMaterial({vertexColors:true,roughness,metalness:0,side:double?T.DoubleSide:T.FrontSide});
}
export function buildPalm({x=0,z=0,low=false}={}){
 const cfg=low?PALM_TIERS.mobile:PALM_TIERS.high,root=new T.Group();
 root.name='don-pinnate-palm';root.position.set(x,0,z);
 // Seed variation from position only: the shared layout RNG is never consumed.
 const angle=(((Math.round(x*100)*73856093)^ (Math.round(z*100)*19349663))>>>0)/4294967296*TAU;
 root.rotation.y=angle;
 const bark=builder(),leaf=builder(),barkC=new T.Color(0x846a4d),barkDark=new T.Color(0x594a39);
 for(let i=0;i<=cfg.rings;i++){
  const t=i/cfg.rings,center=trunkCenter(t);
  // Flared root collar, broad crown attachment and staggered leaf-base relief.
  const radius=.145+.09*Math.exp(-t*9)+.07*Math.pow(t,8);
  for(let j=0;j<cfg.sides;j++){
   const a=TAU*j/cfg.sides,scar=.5+.5*Math.cos(i*2.8+j*2.2);
   const relief=radius*(1+.07*scar);
   const c=barkC.clone().lerp(barkDark,.13+.30*scar);
   bark.point(center.clone().add(v(Math.cos(a)*relief,0,Math.sin(a)*relief)),c);
  }
 }
 for(let i=0;i<cfg.rings;i++)for(let j=0;j<cfg.sides;j++){
  const a=i*cfg.sides+j,b=i*cfg.sides+(j+1)%cfg.sides,c=a+cfg.sides,d=b+cfg.sides;
  bark.tri(a,c,b);bark.tri(b,c,d);
 }
 const bottom=bark.point(trunkCenter(0),barkDark),top=bark.point(trunkCenter(1),barkC);
 for(let j=0;j<cfg.sides;j++){
  const k=(j+1)%cfg.sides,off=cfg.rings*cfg.sides;
  bark.tri(bottom,j,k);bark.tri(top,off+k,off+j);
 }
 const trunk=bark.mesh('palm-scarred-trunk',material(.91));root.add(trunk);
 const midrib=new T.Color(0x74834c),young=new T.Color(0x648454),older=new T.Color(0x3e6248),highlight=new T.Color(0x7b9861);
 const crown=trunkCenter(1);
 const anchors=[];
 for(let f=0;f<cfg.fronds;f++){
  // Golden-angle rotation creates natural stagger instead of a radial star.
  const a=f*2.39996323,dir=v(Math.cos(a),0,Math.sin(a)),side=v(-Math.sin(a),0,Math.cos(a));
  const upper=f%3===0,mid=f%3===1;
  const length=upper?1.85:mid?2.35:2.65,arch=upper?1.70:mid?1.07:.73,drop=upper?.30:mid?.86:1.64;
  // All stems begin inside the crown. No floating leaves.
  const start=crown.clone().addScaledVector(dir,.08);
  anchors.push(start.toArray());
  const curve=t=>start.clone().addScaledVector(dir,length*t).add(v(0,arch*Math.sin(Math.PI*t*.83)-drop*t*t,0));
  const c=young.clone().lerp(older,upper?.1:mid?.45:.70);
  // Use the sampled, rendered rachis as the attachment surface.
  const rachis=Array.from({length:cfg.segments+1},(_,j)=>curve(j/cfg.segments));
  let prev;
  for(let j=0;j<=cfg.segments;j++){
   const t=j/cfg.segments,p=rachis[j],w=.029*(1-t)+.003;
   const a=leaf.point(p.clone().addScaledVector(side,-w),midrib),b=leaf.point(p.clone().addScaledVector(side,w),midrib);
   if(prev){leaf.tri(prev[0],prev[1],a);leaf.tri(prev[1],b,a)}
   prev=[a,b];
  }
  // Paired tapered folded leaflets. Every leaflet base lies on the actual
  // rachis, with a raised crease and downward-curving distal tip.
  for(let j=0;j<cfg.pairs;j++){
   const t=.20+.75*(j+.5)/cfg.pairs,segment=t*cfg.segments,k=Math.floor(segment);
   const base=rachis[k].clone().lerp(rachis[k+1],segment-k);
   const reach=(.16+.43*Math.sin(Math.PI*(t-.10)/.95))*(1-.22*(upper?1:0));
   for(const sign of [-1,1]){
    const edge=side.clone().multiplyScalar(sign);
    const tip=base.clone().addScaledVector(edge,reach).addScaledVector(dir,.24).add(v(0,-.12-.19*t,0));
    const middle=base.clone().lerp(tip,.48);
    const width=clamp(length/cfg.pairs*.40,.043,.092)*(1-.35*t);
    const i=leaf.point(base,c),l=leaf.point(middle.clone().addScaledVector(dir,-width),c),
      ridge=leaf.point(middle.clone().add(v(0,.035,0)),c.clone().lerp(highlight,.38)),
      r=leaf.point(middle.clone().addScaledVector(dir,width),c),end=leaf.point(tip,c);
    leaf.tri(i,l,ridge);leaf.tri(i,ridge,r);leaf.tri(l,end,ridge);leaf.tri(ridge,end,r);
   }
  }
 }
 const foliage=leaf.mesh('palm-pinnate-crown',material(.83,true));root.add(foliage);
 root.userData.palm={tier:low?'mobile':'high',trunkHeight:4.575,fronds:cfg.fronds,leafletPairs:cfg.pairs,anchors};
 return root;
}

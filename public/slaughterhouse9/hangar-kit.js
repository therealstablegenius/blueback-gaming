// Slaughterhouse 9 • procedural models, keyed lighting and geometry batching.
import * as T from '/casino-floor/three.module.js';
export {T};
export const TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const smooth = v => (v=clamp(v,0,1),v*v*(3-2*v));
export const ivory=0xffefd0, orange=0xff872c, aqua=0x4effe7, scarlet=0xff3933;
export const steel=0x415462,iron=0x1f2e39,black=0x0b111a;
const Y=new T.Vector3(0,1,0);
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();
  g.position.set(x,y,z); parent.add(g); return g;
}
export function light(scene,color,intensity,x,y,z) {
  const l=new T.DirectionalLight(color,intensity);
  l.position.set(x,y,z); scene.add(l); return l;
}
export function fixture(scene,color,intensity,x,y,z,reach=16){
  const l=new T.PointLight(color,intensity,reach);
  l.position.set(x,y,z); scene.add(l); return l;
}
// Batch parts in each moving assembly by primitive and shading.
export function workshop(renderer) {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(51,1,.12,1400);
  const geometries=new Map(), materials=new Map(), instances=[];
  function shape(key,factory){
    if(!geometries.has(key)) geometries.set(key,factory());
    return geometries.get(key);
  }
  const cube=shape('cube',()=>new T.BoxGeometry());
  const ball=shape('ball',()=>new T.SphereGeometry(1,16,10));
  const cylinder=shape('drum',()=>new T.CylinderGeometry(1,1,1,16));
  const cone=shape('cone',()=>new T.CylinderGeometry(.08,1,1,12));
  function style(color,lit){
    if(color?.isMaterial) return color;
    const key=lit?'glow'+color:'metal'+color;
    if(!materials.has(key)) materials.set(key,lit?new T.MeshBasicMaterial({color}):
      new T.MeshPhongMaterial({color,shininess:33,specular:0x465369}));
    return materials.get(key);
  }
  function mesh(p,geo,m,x,y,z,w=1,h=1,d=1) {
    const v=new T.Mesh(geo,m);
    v.position.set(x,y,z); v.scale.set(w,h,d); p.add(v); return v;
  }
  const box=(p,c,x,y,z,w,h,d,on=false)=>mesh(p,cube,style(c,on),x,y,z,w,h,d);
  const orb=(p,c,x,y,z,w,h=w,d=w,on=false)=>mesh(p,ball,style(c,on),x,y,z,w,h,d);
  const drum=(p,c,x,y,z,r,h,on=false)=>mesh(p,cylinder,style(c,on),x,y,z,r,h,r);
  const peak=(p,c,x,y,z,r,h)=>mesh(p,cone,style(c),x,y,z,r,h,r);
  function tube(p,c,a,b,r,on=false,taper=false){
    const A=new T.Vector3(...a),B=new T.Vector3(...b);
    const center=A.clone().lerp(B,.5), delta=B.clone().sub(A);
    const v=mesh(p,taper?cone:cylinder,style(c,on),center.x,center.y,center.z,r,delta.length(),r);
    v.quaternion.setFromUnitVectors(Y,delta.normalize()); return v;
  }
  function ring(p,c,x,y,z,r,w,on=false,arc=TAU){
    const geo=shape('torus'+[r,w,arc],()=>new T.TorusGeometry(r,w,8,Math.max(12,Math.ceil(68*arc/TAU)),arc));
    return mesh(p,geo,style(c,on),x,y,z);
  }
  function batch(parent){
    parent.updateWorldMatrix(true,true);
    const inverse=parent.matrixWorld.clone().invert(), bins=new Map();
    parent.traverse(v=>{
      if(!v.isMesh || v.isInstancedMesh || v.material.transparent) return;
      const key=v.geometry.id+v.material.type;
      if(!bins.has(key)) bins.set(key,[]);
      bins.get(key).push(v);
    });
    for(const parts of bins.values()){
      if(parts.length<2) continue;
      const v=new T.InstancedMesh(parts[0].geometry,style(0xffffff,parts[0].material.isMeshBasicMaterial),parts.length);
      const relative=new T.Matrix4();
      parts.forEach((part,i)=>{
        v.setMatrixAt(i,relative.multiplyMatrices(inverse,part.matrixWorld));
        v.setColorAt(i,part.material.color);
        part.removeFromParent();
      });
      instances.push(v);
      parent.add(v);
    }
  }
  const data=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++) for(let x=0;x<64;x++){
    const i=(y*64+x)*4,d=Math.hypot(x-31.5,y-31.5)/32;
    data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=255*Math.pow(Math.max(0,1-d),3.2);
  }
  const shine=new T.DataTexture(data,64,64); shine.needsUpdate=true;
  shine.magFilter=T.LinearFilter;
  function glow(p,color,x,y,z,w,h=w,opacity=.55){
    const key='sprite'+[color,opacity];
    if(!materials.has(key)) materials.set(key,new T.SpriteMaterial({map:shine,color,
      opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    const s=new T.Sprite(materials.get(key));
    s.position.set(x,y,z); s.scale.set(w,h,1); p.add(s); return s;
  }
  function render(aspect){
    camera.aspect=aspect; camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function dispose(){
    const cleanup=new Set([...geometries.values(),...materials.values(),...instances,shine]);
    scene.traverse(v=>{
      if(v.geometry && !v.isSprite) cleanup.add(v.geometry);
      if(v.material) cleanup.add(v.material);
    });
    cleanup.forEach(item=>item.dispose()); scene.clear();
  }
  return {scene,camera,box,orb,drum,tube,peak,ring,glow,batch,style,render,dispose};
}

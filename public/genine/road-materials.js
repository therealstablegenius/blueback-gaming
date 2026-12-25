// GENINE only: preserve existing shared, already shipped Blueback material assets.
// Packed ORM data follows glTF's R=occlusion, G=roughness, B=metalness convention.
// Three r170 uses a single texture object for all three channels and UV channel 0.
export function loadRoadMaterials(T,loader,root,bindings,onChange=()=>{},{lowCost=false}={}){
 let complete=0,revision=0;
 for(const [mat,name,repeat] of bindings){
  let ready=0;
  function loaded(){
   if(++ready===3)complete++;
   onChange({complete,revision:++revision});
  }
  function tile(texture,space){
   texture.colorSpace=space;
   texture.wrapS=texture.wrapT=T.RepeatWrapping;
   texture.repeat.set(...repeat);
  }
  loader.load(root+name+'_basecolor.webp',t=>{
   tile(t,T.SRGBColorSpace);
   mat.map=t;mat.color.set(0xd3d3d3);mat.needsUpdate=true;loaded();
  },undefined,()=>{});
  loader.load(root+name+'_normal.webp',t=>{
   tile(t,T.NoColorSpace);
   mat.normalMap=t;mat.normalScale.set(.45,.45);mat.needsUpdate=true;loaded();
  },undefined,()=>{});
  loader.load(root+name+'_orm.webp',t=>{
   tile(t,T.NoColorSpace);t.channel=0;
   mat.roughnessMap=t;mat.roughness=1;
   // These nonconductive source surfaces have almost-white red and almost-zero
   // blue channels. On coarse-pointer devices keep per-texel wetness but skip
   // the two marginal channel samples; use a dielectric scalar instead.
   if(lowCost){mat.metalness=0;}
   else{
    mat.aoMap=t;mat.aoMapIntensity=.7;
    mat.metalnessMap=t;mat.metalness=1;
   }
   mat.needsUpdate=true;loaded();
  },undefined,()=>{});
 }
}

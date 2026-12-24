// Original stylized Blueback models, rendered using the already shipped Three.js r170.
// All sizes are fictional arena units. No real-world component dimensions or weapon schematics.
import * as T from '../casino-floor/three.module.js';
const palettes={
 iris:[0x3c5960,0x81e8ed],echo:[0x352b52,0xb58af2],whisper:[0x7d6b42,0xf2c46f],
 mender:[0xbfcfd0,0x78d3ad],harbor:[0x28575d,0x71e9e5],glimpse:[0x534840,0xffc974],
 glyph:[0xd5cbb2,0xffae69],supply:[0x39796e,0xe8cf88],lifeline:[0x3c5f4b,0x9be6aa],cairn:[0x5a665b,0xe1bc72],wren:[0x63766c,0x80e0c0],
 zephyr:[0x64737c,0x8dd9f1],silt:[0x536f72,0xffbd71],mosaic:[0x57605c,0x9be4ab]
};
export const MODEL_IDS=Object.freeze(Object.keys(palettes));
const vehicleIds=new Set(['cairn','wren','zephyr','silt','mosaic']);
const std=(color,roughness,metalness,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
const mesh=(g,geometry,material,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m
};
const b=(g,m,w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z,rx,ry,rz);
const c=(g,m,r1,r2,h,n,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>mesh(g,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z,rx,ry,rz);
const ring=(g,m,r,t,n,x=0,y=0,z=0,rx=Math.PI/2)=>mesh(g,new T.TorusGeometry(r,t,6,n),m,x,y,z,rx);
const shape=(g,m,points,depth,x=0,y=0,z=0)=>{
 const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,steps:1});geo.rotateX(-Math.PI/2);geo.translate(0,-depth/2,0);
 return mesh(g,geo,m,x,y,z)
};
function utility(id,high,m){
 const g=new T.Group(),n=high?20:8,{shell,dark,edge,light}=m;
 if(id==='iris'){
   c(g,shell,.44,.6,.27,6,0,.27);c(g,edge,.34,.44,.14,6,0,.44);c(g,light,.055,.27,.29,3,0,.66);
   if(high){ring(g,dark,.41,.035,n,0,.39);for(let i=0;i<3;i++)b(g,edge,.1,.04,.21,Math.sin(i*2.094)*.41,.43,Math.cos(i*2.094)*.41,0,i*2.094)}
 }else if(id==='echo'){
   mesh(g,new T.OctahedronGeometry(.56,0),shell,0,.59,0,0,.2);
   mesh(g,new T.OctahedronGeometry(.19,0),light,0,1.12,0,0,.2);ring(g,edge,.35,.04,n,0,.11);
   if(high){ring(g,light,.53,.03,n,0,.59,0,.7);ring(g,edge,.53,.025,n,0,.59,0,2.1)}
 }else if(id==='whisper'){
   c(g,shell,.3,.3,.65,n,0,.45,0,0,0,Math.PI/2);c(g,dark,.26,.26,.15,n,.37,.45,0,0,0,Math.PI/2);
   c(g,light,.14,.14,.03,n,.46,.45,0,0,0,Math.PI/2);b(g,edge,.23,.08,.36,-.2,.74);
   if(high){for(const x of [-.23,.08])c(g,edge,.307,.307,.035,n,x,.45,0,0,0,Math.PI/2)}
 }else if(id==='mender'){
   c(g,shell,.33,.33,.62,n,0,.46);c(g,edge,.22,.33,.16,n,0,.85);c(g,dark,.35,.35,.14,n,0,.13);
   b(g,light,.1,.32,.04,0,.48,.335);b(g,light,.26,.1,.04,0,.48,.335);
   if(high){ring(g,light,.34,.025,n,0,.69);ring(g,edge,.34,.03,n,0,.26)}
 }else if(id==='harbor'){
   c(g,dark,.58,.46,.18,6,0,.2);c(g,shell,.49,.52,.16,6,0,.36);c(g,light,.34,.34,.045,6,0,.46);
   if(high){ring(g,edge,.46,.03,6,0,.46);for(let i=0;i<6;i++)b(g,edge,.08,.045,.12,Math.sin(i*Math.PI/3)*.43,.51,Math.cos(i*Math.PI/3)*.43)}
 }else if(id==='glimpse'){
   b(g,shell,.92,.23,.64,0,.23);b(g,dark,.79,.06,.52,0,.38);c(g,edge,.22,.22,.14,n,.13,.44);
   c(g,light,.15,.15,.025,n,.13,.53);
   if(high){ring(g,edge,.22,.035,n,.13,.52);b(g,light,.18,.025,.09,-.26,.42,.14);b(g,edge,.1,.05,.36,-.38,.25)}
 }else if(id==='glyph'){
   // Original ceramic archive medallion: stepped hex shell, rotating emblem disc.
   c(g,dark,.47,.55,.16,6,0,.13);c(g,shell,.51,.51,.2,6,0,.29);
   c(g,edge,.425,.425,.045,n,0,.415);
   const dial=new T.Group();dial.position.y=.47;g.add(dial);g.userData.glyphDial=dial;
   c(dial,dark,.36,.36,.06,n);
   c(dial,light,.062,.062,.045,high?12:6,0,.05,.22);
   b(dial,light,.15,.045,.04,-.19,.05,-.10,0,.32);
   b(dial,light,.15,.045,.04,-.19,.05,-.145,0,-.32);
   mesh(dial,new T.OctahedronGeometry(.095,0),light,.19,.05,-.13,0,0,.65);
   b(g,light,.06,.065,.14,0,.49,.46);
   if(high){
     ring(g,edge,.43,.025,n,0,.45);
     for(let i=0;i<6;i++)b(g,dark,.045,.045,.075,Math.sin(i*Math.PI/3)*.46,.377,Math.cos(i*Math.PI/3)*.46,0,i*Math.PI/3);
   }
 }else if(id==='supply'){
   // Original interlocking relief cases. The animated seal is a decorative game light.
   b(g,dark,1.16,.14,.78,0,.15);
   b(g,shell,1.05,.53,.71,0,.49);
   b(g,edge,1.12,.09,.76,0,.79);
   b(g,shell,.88,.26,.6,0,.97);
   b(g,dark,.73,.05,.46,0,1.125);
   b(g,light,.29,.11,.035,0,.56,.367);
   const seal=new T.Group();seal.position.set(0,1.145,0);g.add(seal);g.userData.supplySeal=seal;
   c(seal,light,.1,.15,.09,high?16:6);
   if(high){
     for(const x of [-.39,.39])for(const z of [-.345,.345])b(g,edge,.12,.43,.065,x,.48,z);
     for(const x of [-.53,.53])b(g,dark,.08,.14,.36,x,.65);
     ring(seal,edge,.2,.028,n,0,.045);
     for(const x of [-.21,.21])b(g,light,.08,.025,.18,x,1.12);
   }
 }else if(id==='lifeline'){
   c(g,dark,.28,.43,.2,6,0,.13);c(g,shell,.22,.27,.54,n,0,.5);c(g,light,.26,.26,.28,n,0,.88);
   c(g,edge,.15,.29,.11,n,0,1.075);
   if(high){for(let i=0;i<3;i++)b(g,edge,.045,.37,.04,Math.sin(i*2.094)*.285,.91,Math.cos(i*2.094)*.285)}
 }
 return g;
}
function vehicle(id,high,m){
 const g=new T.Group(),{shell,dark,edge,light,glass}=m,n=high?14:8;
 if(id==='cairn'||id==='mosaic'){
   const rover=id==='mosaic',w=rover?1.3:2.0,d=rover?2.0:3.5,h=rover?.62:1.2;
   b(g,dark,w,.34,d,0,.45);b(g,shell,w,h,d*.89,0,.68+h/2);b(g,edge,w*.87,.12,d*.82,0,.78+h);
   for(const x of [-w*.53,w*.53])for(const z of [-d*.31,0,d*.31]){c(g,dark,.38,.38,.28,n,x,.4,z,0,0,Math.PI/2);if(high)c(g,edge,.19,.19,.30,n,x,.4,z,0,0,Math.PI/2)}
   b(g,glass,w*.75,.24,.07,0,.8+h-.28,d*.45);b(g,light,w*.72,.075,.08,0,.75,d*.46);
   if(rover){c(g,edge,.09,.09,.32,8,0,1.47);c(g,light,.2,.2,.14,8,0,1.68)}else if(high){for(const x of [-w*.36,w*.36])b(g,edge,.23,.75,.06,x,.9,-d*.45)}
 }else if(id==='wren'){
   b(g,shell,1.38,1.18,2.9,0,1.15);b(g,glass,1.18,.66,.12,0,1.37,1.5,Math.PI/9);b(g,shell,.36,.38,2.7,0,1.17,-2.35);
   for(const x of [-.73,.73]){b(g,dark,.12,.13,2.6,x,.13);b(g,edge,.1,.5,.1,x,.45,.77);b(g,edge,.1,.5,.1,x,.45,-.77)}
   c(g,edge,.11,.11,.38,8,0,1.9);const rotor=new T.Group();rotor.position.y=2.15;g.add(rotor);b(rotor,dark,5.4,.065,.14);b(rotor,dark,.14,.065,5.4);if(high)b(rotor,light,.5,.075,.15,2.35);
   g.userData.rotor=rotor; b(g,edge,.1,.66,.6,0,1.5,-3.55);
 }else if(id==='zephyr'){
   shape(g,shell,[[0,-2.7],[.55,-.8],[.62,1.9],[-.62,1.9],[-.55,-.8]],.45,0,.48); // +Z facing
   shape(g,edge,[[-2.3,1.4],[-.45,-1.1],[.45,-1.1],[2.3,1.4],[.45,1.0],[-.45,1.0]],.12,0,.62);
   b(g,glass,.48,.22,.82,0,.84,.6);for(const x of [-.38,.38])b(g,shell,.13,.64,.7,x,1.02,-1.2,0,0,x*.3);
   b(g,light,.45,.075,.1,0,.5,-1.95);if(high){b(g,dark,.16,.05,1.5,0,.26,.43);for(const x of [-1.5,1.5])b(g,light,.14,.06,.1,x,.71,-.65)}
 }else if(id==='silt'){
   shape(g,shell,[[0,-2.1],[.92,-.83],[.94,1.7],[-.94,1.7],[-.92,-.83]],.67,0,.42);
   b(g,dark,1.30,.17,2.65,0,.79,-.05);b(g,shell,1.10,.6,.94,0,1.03,.25);b(g,glass,1.0,.32,.08,0,1.26,.76);
   for(const x of [-.96,.96]){b(g,edge,.10,.14,2.45,x,.86,-.05);if(high)for(const z of [-.92,.5])b(g,edge,.09,.26,.09,x,1.02,z)}
   b(g,light,.36,.12,.12,0,.94,-1.27);
 }
 return g;
}
export function createAssetModel(id){
 if(!MODEL_IDS.includes(id))return null;
 const [base,accent]=palettes[id];
 const materials={shell:std(base,.48,.46),dark:std(0x202a2d,.81,.15),edge:std(0xadb8b9,.35,.75),light:std(accent,.37,.24,{emissive:accent,emissiveIntensity:.65}),glass:std(0x426975,.18,.35)};
 const lod=new T.LOD(),build=high=>(vehicleIds.has(id)?vehicle:utility)(id,high,materials);
 const near=build(true),far=build(false);lod.addLevel(near,0);lod.addLevel(far,vehicleIds.has(id)?70:58,.15);
 lod.userData={id,materials,near,far};return lod;
}
export function animateAsset(model,time){
 if(!model)return;
 for(const level of [model.userData.near,model.userData.far]){
   if(level.userData.rotor)level.userData.rotor.rotation.y=time*7;
   if(level.userData.glyphDial)level.userData.glyphDial.rotation.y=time*1.8;
   if(level.userData.supplySeal){level.userData.supplySeal.position.y=1.145+.055*Math.sin(time*5);level.userData.supplySeal.rotation.y=time*2;}
 }
}
export function disposeAsset(model){
 if(!model)return;
 model.removeFromParent();model.traverse(o=>o.geometry?.dispose());
 for(const m of Object.values(model.userData.materials))m.dispose();
}
export function modelTriangleBudget(model){
 const count=g=>{let triangles=0,meshes=0;g.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});return {triangles,meshes}};
 return {near:count(model.userData.near),far:count(model.userData.far)};
}

export function setAssetLOD(model,low){
 model.autoUpdate=false;model.levels[0].object.visible=!low;model.levels[1].object.visible=!!low;
}

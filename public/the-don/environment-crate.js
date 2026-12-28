// Fictional civilian cargo prop, original mesh and generated grain.
// Reference for structural vocabulary only: USDA FPL Agriculture Handbook 252,
// Wood Crate Design Manual, figs. 16, 18, 39 (skids, cleated panels).
// No diagram, model, image, texture, or crate specification copied.
// Nominal metric-equivalent design units; no calibrated arena scale.
import * as T from '../casino-floor/three.module.js';
export const CRATE_TIERS=Object.freeze({
 high:Object.freeze({boards:6,grain:128,fasteners:true}),
 medium:Object.freeze({boards:5,grain:64,fasteners:false}),
 mobile:Object.freeze({boards:4,grain:32,fasteners:false})
});
const color=x=>new T.Color(x);
function grainTexture(size){
 const rgba=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;
  const grain=.52*Math.sin(Math.PI*2*(10*u+.18*Math.sin(Math.PI*2*v)))+
   .27*Math.sin(Math.PI*2*(23*u+.20*Math.cos(Math.PI*4*v)))+
   .14*Math.cos(Math.PI*2*(31*u+v));
  const b=Math.round(222+20*grain);
  const i=(y*size+x)*4;
  rgba.set([b,Math.round(b*.95),Math.round(b*.86),255],i);
 }
 const tex=new T.DataTexture(rgba,size,size,T.RGBAFormat);
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;tex.needsUpdate=true;tex.name='Original directional grain';
 return tex;
}
function batches(parts,material,name){
 const pos=[],normal=[],uv=[],col=[];
 for(const p of parts){
  const {size,at,tint,axis='y'}=p;const g=new T.BoxGeometry(...size);
  const a=g.attributes.position,n=g.attributes.normal,ix=g.index;
  const grainAxis={x:0,y:1,z:2}[axis];const c=color(tint);
  for(let i=0;i<ix.count;i++){
   const k=ix.getX(i),v=[a.getX(k),a.getY(k),a.getZ(k)],no=[n.getX(k),n.getY(k),n.getZ(k)];
   let across=[0,1,2].find(j=>j!==grainAxis&&Math.abs(no[j])<.5);
   if(across===undefined)across=(grainAxis+1)%3;
   // Grain runs along each board instead of the entire world.
   uv.push(v[across]/.21+.5+(p.phase||0),v[grainAxis]/.72+.5);
   pos.push(v[0]+at[0],v[1]+at[1],v[2]+at[2]);normal.push(...no);
   // Darken undersides and lower edges, with no baked world-direction light.
   const oc=(no[1]<-.5?.82:1)*(v[1]<0?.94:1);
   col.push(c.r*oc,c.g*oc,c.b*oc);
  }
  g.dispose();
 }
 const geometry=new T.BufferGeometry();
 for(const [k,a,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',col,3]])
  geometry.setAttribute(k,new T.Float32BufferAttribute(a,n));
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;
 return mesh;
}
export function buildCrate({x,z,low=false,tier=low?'mobile':'high'}){
 const cfg=CRATE_TIERS[tier];if(!cfg)throw new RangeError('unknown crate tier');
 const root=new T.Group();root.name='don-cleated-cargo-crate';root.position.set(x,0,z);
 const wood=[],hardware=[];const add=(kind,size,at,tint,axis='y')=>wood.push({kind,size,at,tint,axis,phase:(wood.length*.173)%1});
 const board=[0xa58c63,0xb29a71,0x9e835d,0xac8e61,0xbb9e76,0xa68a64];
 const dark=0x6b5841,rail=0x947b55;
 // Two skids provide the only ground contact: 15 mm nominal embed at y=-.06.
 for(const side of [-1,1])add('skid',[.18,.17,1.28],[side*.46,.01,0],dark,'z');
 add('floor',[1.32,.095,1.22],[0,.1375,0],rail,'x');
 // Dark backing prevents daylight through the visible vertical plank seams.
 add('backing',[1.22,1.006,1.12],[0,.678,0],dark);
 for(const s of [-1,1]){
  for(let i=0;i<cfg.boards;i++){
   const w=1.26/cfg.boards,d=1.12/cfg.boards;
   add('front-board',[w-.008,1.006,.045],[-.63+w*(i+.5),.678,s*.5825],board[i%board.length]);
   add('side-board',[.045,1.006,d-.008],[s*.6325,.678,-.56+d*(i+.5)],board[(i+2)%board.length]);
  }
  for(const y of [.23,1.12]){
   add('front-cleat',[1.34,.095,.055],[0,y,s*.620],rail,'x');
   add('side-cleat',[.05,.095,1.21],[s*.675,y,0],rail,'z');
  }
  // Corner uprights overlap the plank sheathing, not the outer footprint.
  for(const s2 of [-1,1])add('corner-cleat',[.095,.80,.045],[s2*.605,.675,s*.625],rail);
 }
 // Lid slats are backed by a solid top, with two cross-cleats.
 add('lid-backing',[1.36,.055,1.26],[0,1.205,0],dark,'x');
 for(let i=0;i<cfg.boards;i++){
  const w=1.40/cfg.boards;
  add('lid-board',[w-.006,.035,1.30],[-.70+w*(i+.5),1.25,0],board[(i+1)%board.length],'z');
 }
 for(const z2 of [-.39,.39])add('lid-cleat',[1.40,.035,.095],[0,1.2725,z2],rail,'x');
 if(cfg.fasteners)for(const s of [-1,1])for(const y of [.23,1.12])for(const x2 of [-.55,0,.55])
  hardware.push({kind:'fastener',size:[.018,.018,.004],at:[x2,y,s*.648],tint:0x53504a});
 // One wood draw item for all members. Only high adds a second, tiny hardware mesh.
 const material=new T.MeshStandardMaterial({vertexColors:true,map:grainTexture(cfg.grain),roughness:.86,metalness:0});
 root.add(batches(wood,material,'crate-wood'));
 if(hardware.length)root.add(batches(hardware,new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.58}),'crate-fasteners'));
 root.userData.crate={tier,nominalDimensions:[1.4,1.365,1.3],members:wood.concat(hardware).map(({kind,size,at})=>({kind,size,at})),grain:cfg.grain};
 return root;
}

// One template for each arena rebuild; do not cache a disposed GPU resource
// across episodes. Clones share exact geometry, material and grain texture.
export function createCrateFactory({low=false,tier=low?'mobile':'high'}={}){
 let template=null;
 return ({x,z})=>{
  if(!template){template=buildCrate({x:0,z:0,tier});}
  const root=template.clone();root.position.set(x,0,z);return root;
 };
}

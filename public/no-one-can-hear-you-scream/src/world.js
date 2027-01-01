import * as THREE from '../vendor/three.module.js';
const geom=new Map();
const boxGeo=(w,h,d)=>{const k=[w,h,d].join(',');if(!geom.has(k))geom.set(k,new THREE.BoxGeometry(w,h,d));return geom.get(k);};
const mat=(c,r=.84,m=.12)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const colors={iron:0x30373a,dark:0x181c20,brass:0x99734d,wood:0x654331,concrete:0x555554};
function texture(base,brick=false){
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
 let s=887;const rand=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);
 for(let i=0;i<26000;i++){ctx.fillStyle=rand()>.5?'rgba(255,255,255,.08)':'rgba(0,0,0,.13)';ctx.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*3);}
 if(brick){for(let y=0;y<256;y+=32){ctx.fillStyle='#181818';ctx.fillRect(0,y,256,3);for(let x=-(y%64?32:0);x<256;x+=64)ctx.fillRect(x,y,3,32);}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function makeActor({enemy=false,rescue=false}={}){
 const group=new THREE.Group(),clothes=mat(enemy?0xa4a398:rescue?0x665a4b:0x725244),pants=mat(enemy?0x191c20:0x252c30),skin=mat(enemy?0xb0a59b:0x9b6950),boot=mat(0x141617);
 const part=(w,h,d,x,y,z,m,parent=group)=>{const rounded=h>.21&&w<.65;const o=new THREE.Mesh(rounded?new THREE.CapsuleGeometry(Math.min(w,d)/2,Math.max(.01,h-Math.min(w,d)),5,10):boxGeo(w,h,d),m);if(rounded)o.scale.x=w/Math.min(w,d);o.position.set(x,y,z);parent.add(o);return o;};
 const torso=part(.48,.57,.27,0,1.2,0,clothes);part(.4,.16,.24,0,.86,0,pants);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.19,14,10),skin);head.scale.set(.86,1.15,.91);head.position.y=1.7;group.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.192,14,10,0,Math.PI*2,0,Math.PI*.55),mat(0x151413));hair.position.y=1.76;group.add(hair);
 if(enemy){part(.46,.49,.29,0,.72,0,clothes);part(.28,.16,.16,0,1.66,.15,mat(0x394247));part(.27,.035,.03,0,1.76,.18,new THREE.MeshBasicMaterial({color:0xdf724a}));}
 else {const pony=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),mat(0x161416));pony.scale.set(.7,1.5,.7);pony.position.set(0,1.57,-.16);group.add(pony);part(.27,.30,.12,0,1.19,-.19,mat(0x252e30));part(.1,.09,.06,.06,1.12,.16,mat(0x9c987c));}
 const legs=[],arms=[];
 for(const sign of [-1,1]){
  const l=new THREE.Group();l.position.set(sign*.13,.83,0);group.add(l);part(.18,.39,.19,0,-.19,0,pants,l);part(.16,.36,.17,0,-.55,0,pants,l);part(.19,.13,.28,0,-.75,.05,boot,l);legs.push(l);
  const a=new THREE.Group();a.position.set(sign*.32,1.48,0);group.add(a);part(.15,.33,.15,0,-.15,0,clothes,a);part(.12,.28,.13,0,-.43,0,skin,a);arms.push(a);
 }
 return {group,legs,arms,torso};
}
export function animateActor(actor,time,speed=0,pose="stand"){
 const s=Math.sin(time*9)*(Math.min(1,speed/3)*.65);actor.legs[0].rotation.x=s;actor.legs[1].rotation.x=-s;actor.arms[0].rotation.x=-s*.6;actor.arms[1].rotation.x=s*.6;
 if(pose==="strike"){actor.arms[1].rotation.x=-1.65;actor.torso.rotation.y=.28;}else{actor.torso.rotation.y=0;}
 actor.group.scale.y=pose==="crouch"?.76:1;
}
export function makeWorld(lvl,positions){
 const group=new THREE.Group(),obstacles=[],moving=[],lights=[];
 const m={wall:mat(lvl.wallColor),floor:mat(lvl.floorColor,.48),iron:mat(colors.iron,.6,.55),dark:mat(colors.dark),brass:mat(colors.brass,.45,.65),wood:mat(colors.wood),concrete:mat(colors.concrete),glass:mat(0x465e56,.19,.25)};
 const brick=texture('#8e7b72',true),grit=texture('#a0a0a0');const wallTex=brick.clone();wallTex.repeat.set(7,2);wallTex.needsUpdate=true;m.wall.map=wallTex;grit.repeat.set(6,9);m.floor.map=grit;
 const B=(w,h,d,x,y,z,material=m.iron,solid=false)=>{const o=new THREE.Mesh(boxGeo(w,h,d),material);o.position.set(x,y,z);group.add(o);if(solid)obstacles.push({x,z,w,d,h:y+h/2});return o;};
 const C=(r,h,x,y,z,material=m.iron,r2=r)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r2,h,12),material);o.position.set(x,y,z);group.add(o);return o;};
 const glowing=(c)=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.4,roughness:.4});
 const lamp=(x,y,z,c=lvl.keyLight)=>{B(.24,.12,.48,x,y,z,glowing(c));const l=new THREE.PointLight(c,28,20,1.6);l.position.set(x,y-.23,z);group.add(l);lights.push(l);};
 const plank=(x,z,w=2.2,d=1.2)=>B(w,.22,d,x,.11,z,m.wood);
 const pipe=(x,z,h=4)=>{C(.25,h,x,h/2,z,m.iron);C(.34,.15,x,.65,z,m.brass);C(.34,.15,x,h-.55,z,m.brass);};
 const sign=(label,x,y,z,c='#d4c2a0',rot=0)=>{
  const tex=document.createElement('canvas');tex.width=512;tex.height=112;const g=tex.getContext('2d');g.fillStyle='#11181b';g.fillRect(0,0,512,112);g.strokeStyle=c;g.lineWidth=4;g.strokeRect(4,4,504,104);g.font='bold 32px monospace';g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(label,256,56,480);
  const t=new THREE.CanvasTexture(tex);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.74),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));s.position.set(x,y,z);s.rotation.y=rot;group.add(s);
 };
 B(24,.22,40,0,-.11,0,m.floor);B(.4,5,40,-12,2.5,0,m.wall);B(.4,5,40,12,2.5,0,m.wall);B(24,5,.4,0,2.5,-20,m.wall);B(24,3,.4,0,1.5,20,m.wall);
 // The main route stays open; cover and jump barriers sit between side objectives.
 for(const x of [-9.5,9.5])for(const z of [-13,-1,11]){B(1.1,4.6,1.1,x,2.3,z,m.concrete,true);lamp(x,3.8,z);}
 for(const z of [-10,1,11]){B(2.3,.65,1.1,0,.325,z,m.dark,true);}
 const theme=lvl.theme;const glow=glowing(lvl.keyLight);
 if(theme==='street'){
  B(8,.035,39,0,.035,0,mat(0x23282b,.2));for(let z=-17;z<=18;z+=4)B(.11,.045,1.7,0,.065,z,mat(0xc2a873));
  for(const x of [-7.6,7.6]){B(4,.16,40,x,.08,0,m.concrete);for(let z=-16;z<18;z+=7){B(3.7,5,6,x+(x<0?-2:2),2.5,z,m.wall,true);B(1.2,2,.09,x+(x<0?.05:-.05),1,z,m.dark).rotation.y=Math.PI/2;for(let k=0;k<2;k++)B(.08,1.1,1.4,x+(x<0?-.1:.1),3,z+k*2-1,glow);}}
  for(const [x,z] of [[-3,-3],[4,12]]){B(2,.65,4.2,x,.65,z,mat(0x424849,.34,.4),true);B(1.7,.15,.08,x,.66,z-2.12,m.iron);for(const off of [-.7,.7]){B(.42,.16,.09,x+off,.78,z-2.16,new THREE.MeshBasicMaterial({color:0xd6c3a4}));B(.42,.16,.09,x+off,.78,z+2.16,new THREE.MeshBasicMaterial({color:0x9b291c}));}B(1.7,.65,2.25,x,1.25,z,mat(0x37434a,.2));for(const q of [-1,1])for(const p of [-1,1]){const w=C(.43,.32,x+q, .43,z+p*1.32,m.dark);w.rotation.z=Math.PI/2;}}
  sign('31ST STREET / PROSPECT',0,4.6,-19.8,'#e4b36e');
 }else{
  for(const z of [-16,-8,0,8,16]){B(24,.35,.5,0,5.1,z,m.iron);lamp(0,4.85,z);}
  if(theme==='basement'){for(let z=-15;z<18;z+=7){B(3,.85,1.4,-7,.42,z,m.wood,true);B(2,2.4,.45,10,1.2,z,m.wood,true);pipe(-10,z);}}
  if(theme==='cistern'||theme==='church'){const w=mat(theme==='church'?0x211c38:0x193a30,.16,.45);for(const x of [-7,7]){B(4,.06,34,x,.035,0,w);for(let z=-15;z<17;z+=4)plank(x,z,3.8,1.6);}if(theme==='church'){
   // Original fictional pews retain the exact seat, back and obstacle geometry.
   // Generic timber end supports close the existing 245 mm gap to the floor.
   // One instance batch and the existing cached box/material; no new texture.
   const pewSupports=new THREE.InstancedMesh(boxGeo(.18,.245,.60),m.wood,24);
   pewSupports.name='church-pew-end-supports';const placement=new THREE.Matrix4();let supportIndex=0;
   for(let z=-12;z<15;z+=5)for(const x of [-4,4]){
    B(2,.45,.7,x,.47,z,m.wood,true);B(2,.85,.15,x,.8,z+.3,m.wood);
    for(const dx of [-.78,.78])pewSupports.setMatrixAt(supportIndex++,placement.makeTranslation(x+dx,.1225,z));
   }
   pewSupports.instanceMatrix.needsUpdate=true;pewSupports.computeBoundingBox();pewSupports.computeBoundingSphere();group.add(pewSupports);
   B(5,1.05,2,0,.53,-15,m.wall,true);
  }}
  if(theme==='tunnel'){for(const x of [-1.3,1.3])B(.15,.09,39,x,.06,0,m.iron);for(let z=-19;z<19;z+=1.7)B(3.4,.08,.35,0,.05,z,m.wood);for(const z of [-15,-4,8]){pipe(-8,z);pipe(8,z);}}
  if(theme==='gallery'){
   // Original open shelving, unchanged 2.8 × 2.6 × .7 m collision envelopes.
   // Generic half-gallon-scale jars; one instanced body and lid batch for all six cases.
   const bodyGeometry=new THREE.LatheGeometry([
    [0,0],[.049,0],[.057,.009],[.057,.175],[.052,.19],[.042,.206],[.042,.22],[0,.22]
   ].map(([r,y])=>new THREE.Vector2(r,y)),12);
   const lidGeometry=new THREE.CylinderGeometry(.043,.043,.012,12);
   const jars=new THREE.InstancedMesh(bodyGeometry,m.glass,96);
   const lids=new THREE.InstancedMesh(lidGeometry,m.brass,96);
   jars.name='gallery-jar-bodies';lids.name='gallery-jar-lids';
   const matrix=new THREE.Matrix4();let instance=0;
   for(const x of [-8.5,8.5])for(const z of [-12,-3,8]){
    obstacles.push({x,z,w:2.8,d:.7,h:2.6});
    const piece=(name,w,h,d,px,py,pz,material=m.wood)=>{
     const mesh=B(w,h,d,x+px,py,z+pz,material);mesh.name='gallery-'+name;return mesh;
    };
    piece('back',2.8,2.6,.08,0,1.3,-.31);
    for(const side of [-1,1])piece('side',.10,2.6,.62,side*1.35,1.3,.04);
    piece('base',2.6,.10,.62,0,.05,.04);
    piece('top',2.6,.10,.62,0,2.55,.04);
    for(let j=0;j<4;j++){
     const y=.35+j*.58,top=y+.04;
     piece('shelf',2.6,.08,.62,0,y,.04,m.dark);
     for(let i=0;i<4;i++){
      const px=x-1+i*.65,pz=z+.17;
      jars.setMatrixAt(instance,matrix.makeTranslation(px,top,pz));
      lids.setMatrixAt(instance,matrix.makeTranslation(px,top+.226,pz));
      instance++;
     }
    }
   }
   for(const batch of [jars,lids]){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();group.add(batch);}
  }
  if(theme==='boiler'||theme==='foundry'){
   // Original fictional side cylinders already terminate 0.50 m above the floor.
   // Give each a grounded, generic flanged pedestal within its existing footprint.
   // One unit-cylinder batch, the existing iron finish, and no new collision.
   const supports=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,12),m.iron,18);
   supports.name='industrial-side-cylinder-pedestals';const matrix=new THREE.Matrix4();let supportIndex=0;
   const supportPart=(radius,h,x,y,z)=>{
    matrix.makeScale(radius,h,radius).setPosition(x,y,z);
    supports.setMatrixAt(supportIndex++,matrix);
   };
   for(const x of [-7.8,7.8])for(const z of [-13,-4,10]){
    C(1.35,3.7,x,1.85,z,m.iron);obstacles.push({x,z,w:2.7,d:2.7,h:3.7});
    const p=C(.56,1.2,x,4,z,m.brass);moving.push(p);C(.3,3,x+1.5,2,z,m.brass);
    supportPart(.29,.09,x+1.5,.045,z);
    supportPart(.18,.33,x+1.5,.255,z);
    supportPart(.27,.08,x+1.5,.46,z);
   }
   supports.instanceMatrix.needsUpdate=true;supports.computeBoundingBox();supports.computeBoundingSphere();group.add(supports);
  }
  if(theme==='sanctum'){
   // Original fictional fixed equipment stands: contact the floor and existing
   // observation-monitor underside without moving screens, tables or colliders.
   // All 18 pieces share the cached unit box and existing iron PBR material.
   const stands=new THREE.InstancedMesh(boxGeo(1,1,1),m.iron,18);
   stands.name='sanctum-observation-stands';const standMatrix=new THREE.Matrix4();let standIndex=0;
   const standPart=(w,h,d,x,y,z)=>{
    standMatrix.makeScale(w,h,d).setPosition(x,y,z);
    stands.setMatrixAt(standIndex++,standMatrix);
   };
   for(const x of [-7,7])for(const z of [-12,1,12]){
    B(2.1,.12,1,x,.85,z,m.iron,true);for(const ox of [-.8,.8])B(.13,.8,.13,x+ox,.4,z,m.iron);
    B(1,.65,.52,x,1.7,z+.8,m.dark);B(.85,.4,.05,x,1.7,z+1.08,glow);
    standPart(.72,.06,.46,x,.03,z+.8);
    standPart(.14,1.255,.14,x,.6875,z+.8);
    standPart(.48,.06,.30,x,1.345,z+.8);
   }
   stands.instanceMatrix.needsUpdate=true;stands.computeBoundingBox();stands.computeBoundingSphere();group.add(stands);
   sign('RESTRICTED / OBSERVATION',0,3.6,-19.7,'#89b9ce');
  }
 }
 const markers=positions.map((p,i)=>{const g=new THREE.Group();g.position.set(p.x,0,p.z);group.add(g);const ring=new THREE.Mesh(new THREE.TorusGeometry(.7,.045,8,40),glowing(i===2?0x8edbb2:0xffb968));ring.rotation.x=Math.PI/2;ring.position.y=.09;g.add(ring);
  if(i<2){const item=new THREE.Mesh(boxGeo(.46,.22,.34),glowing(0xffa64d));item.position.y=.82;g.add(item);const pedestal=new THREE.Mesh(boxGeo(.65,.65,.65),m.dark);pedestal.position.y=.325;g.add(pedestal);}else{const frame=new THREE.Mesh(boxGeo(2.3,3.2,.20),m.dark);frame.position.set(0,1.6,-.8);g.add(frame);const panel=new THREE.Mesh(boxGeo(1.7,2.5,.25),m.iron);panel.position.set(0,1.25,-.63);g.add(panel);g.userData.panel=panel;}
  return g;});
 if([2,4,6].includes(lvl.id)){const p=positions[1];for(const dx of [-.5,.5])B(.09,2.8,.09,p.x+dx,1.4,p.z-.7,m.iron);for(let y=.2;y<2.8;y+=.32)B(1,.07,.08,p.x,y,p.z-.7,m.brass);B(3,.18,2,p.x,2.8,p.z-1.5,m.iron);}
 const gasCount=300+lvl.id*30,arr=new Float32Array(gasCount*3);for(let i=0;i<gasCount;i++){arr[i*3]=(Math.random()-.5)*23;arr[i*3+1]=Math.random()*3;arr[i*3+2]=(Math.random()-.5)*39;}
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(arr,3));const gas=new THREE.Points(pg,new THREE.PointsMaterial({color:lvl.gasColor,size:.075,transparent:true,opacity:.25,depthWrite:false}));group.add(gas);
 return {group,obstacles,markers,gas,moving,lights};
}
export function disposeWorld(world){if(!world)return;const mats=new Set(),geos=new Set(),textures=new Set();world.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!Array.from(geom.values()).includes(o.geometry))geos.add(o.geometry);if(o.material){mats.add(o.material);if(o.material.map)textures.add(o.material.map);}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}

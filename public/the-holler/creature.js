/* Original procedural creature art and articulated limbs, not a copied game model. */
import * as T from './vendor/three.module.js';
import * as A from './art.js';
const V=A.V;
// Boots are unit boxes scaled by A.box, with X-only hip/knee rotation.
// Work in rig coordinates: yaw and the creature's positive uniform scale do not change local contact.
// The lowest rotated sole corner is the support point; no allocations or scene traversal per frame.
function bootBottom({leg,shin,boot}){
 const hip=leg.rotation.x,a=hip+shin.rotation.x,c=Math.cos(a),s=Math.sin(a);
 return leg.position.y+shin.position.y*Math.cos(hip)+boot.position.y*c-boot.position.z*s
  -Math.abs(c)*boot.scale.y*.5-Math.abs(s)*boot.scale.z*.5;
}
function groundRig(rig,legs){rig.position.y=-Math.min(bootBottom(legs[0]),bootBottom(legs[1]));}
export function creature(parent,m,level,x=0,z=-15){
 const boss=level.mode==='boss'||level.id===6||level.id===49,variant=boss?'fallen-king':level.c===4?'double':level.c===6?'furnace-warden':level.c===5?'chain-keeper':level.c===3?'hollow-host':'watcher';
 const g=A.group(parent,x,0,z),rig=A.group(g,0,0,0),cloth=new T.MeshStandardMaterial({color:variant==='furnace-warden'?0x321b10:0x101413,roughness:.54,metalness:.16}),skeleton=new T.MeshStandardMaterial({color:0x746951,roughness:.77}),glow=new T.MeshBasicMaterial({color:variant==='double'?0x894ca7:0xea4718}),radius=variant==='hollow-host'?.5:.39;
 let torso=A.group(rig,0,1.25,0);const geo=new T.CylinderGeometry(radius*.72,radius*1.65,1.45,18,7,true);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){let y=pos.getY(i),angle=Math.atan2(pos.getZ(i),pos.getX(i));if(y<-.41)pos.setY(i,y+Math.sin(angle*7)*.15+Math.sin(angle*13)*.07);let r=1+.09*Math.sin(angle*6+y*3);pos.setX(i,pos.getX(i)*r);pos.setZ(i,pos.getZ(i)*r)}geo.computeVertexNormals();const robe=A.add(torso,geo,cloth,0,-.15,0);robe.material.side=T.DoubleSide;
 A.beam(torso,skeleton,V(0,-.45,.18),V(0,.55,.18),.045);
 for(let j=0;j<6;j++){const y=.32-j*.111;for(const k of [-1,1]){let pts=[V(0,y,.23),V(k*(.21+j*.012),y-.04,.28),V(k*(.30+j*.012),y-.1,.11)];A.beam(torso,skeleton,pts[0],pts[1],.029);A.beam(torso,skeleton,pts[1],pts[2],.027)}}
 const neck=A.group(rig,0,1.99,0);const head=boss?A.crownSkull(neck,m,0,0,0,.47):A.skull(neck,m,0,0,0,.43);
 for(const k of [-1,1]){const eye=A.add(neck,new T.SphereGeometry(.035,8,6),glow,k*.10,.105,.189);eye.name='ember-eye'}
 const arms=[],legs=[];
 for(const k of [-1,1]){let arm=A.group(rig,k*.39,1.69,0),fore=A.group(arm,0,-.52,0);A.beam(arm,cloth,V(0,0,0),V(0,-.52,0),.105);A.beam(fore,skeleton,V(0,0,0),V(0,-.41,.025),.055);A.box(fore,cloth,0,-.42,.04,.14,.11,.10);
  for(let j=0;j<4;j++){let a=(j-1.5)*.05;A.beam(fore,skeleton,V(a,-.44,.05),V(a*1.3,-.60,.11),.017);A.beam(fore,skeleton,V(a*1.3,-.60,.11),V(a*1.34,-.66,.19),.013)}arms.push({arm,fore,k});
  const leg=A.group(rig,k*.17,.81,0),shin=A.group(leg,0,-.4,0);A.beam(leg,cloth,V(),V(0,-.4,0),.10);A.beam(shin,skeleton,V(),V(0,-.37,0),.065);const boot=A.box(shin,cloth,0,-.37,.09,.14,.1,.28);boot.name='creature-boot';legs.push({leg,shin,boot,k});
  if(variant==='chain-keeper')A.chain(arm,m.iron,V(0,-.21,.06),V(k*.28,-.72,.06),6);
 }
 if(variant==='furnace-warden')for(let i=0;i<5;i++){let a=(i-2)*.15;A.beam(torso,m.iron,V(a,.42,-.09),V(a*2,.8,-.2),.041)}
 let size=level.mode==='boss'?1.65:level.id===6?1.3:level.mode==='survive'?.91:1.04;g.scale.setScalar(size);groundRig(rig,legs);
 // Independent expanding attack radius indicator in real 3D.
 const dangerRing=new T.Mesh(new T.RingGeometry(.79,1,56),new T.MeshBasicMaterial({color:0xba4b29,transparent:true,opacity:.0,side:T.DoubleSide,depthWrite:false}));dangerRing.rotation.x=-Math.PI/2;dangerRing.position.set(x,.035,z);parent.add(dangerRing);dangerRing.visible=false;
 return {g,variant,size,rig,dangerRing,animate(t,speed,wind=0){const s=Math.sin(t*6.2)*speed;torso.rotation.x=.04*Math.sin(t*2)+wind*.14;neck.rotation.y=Math.sin(t*1.45)*.09;neck.rotation.x=-wind*.16;for(const {arm,fore,k}of arms){arm.rotation.x=k*s*.41-wind*1.13;arm.rotation.z=k*(.12+wind*.17);fore.rotation.x=-.19-wind*.86}for(const {leg,shin,k}of legs){leg.rotation.x=-k*s*.44;shin.rotation.x=Math.max(0,k*s)*.44}groundRig(rig,legs)},telegraph(radius,ratio,active){dangerRing.visible=active;dangerRing.position.set(g.position.x,.035,g.position.z);dangerRing.scale.setScalar(Math.max(.1,radius));dangerRing.material.opacity=active?.28+.32*ratio:0}}
}
